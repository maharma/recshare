"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, MailCheck, Smartphone, ArrowLeft, Loader2, Send, Users, Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { RETURN_COOKIE, safeReturnPath } from "@/lib/returnTo";
import { toE164 } from "@/lib/types";

const COUNTRY_CODES = [
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+91", label: "🇮🇳 +91" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+61", label: "🇦🇺 +61" },
  { code: "+971", label: "🇦🇪 +971" },
  { code: "+65", label: "🇸🇬 +65" },
  { code: "+49", label: "🇩🇪 +49" },
  { code: "+33", label: "🇫🇷 +33" },
  { code: "+81", label: "🇯🇵 +81" },
  { code: "+55", label: "🇧🇷 +55" },
  { code: "+234", label: "🇳🇬 +234" },
  { code: "+27", label: "🇿🇦 +27" },
];

type Method = "email" | "phone";

// Mobile sign-in is off: Twilio can't text Australian numbers until the business is registered for Australia's SMS
// sender rules (Twilio error 60250), and Supabase's Phone provider is off. Turn both on to bring the Mobile tab back.
const PHONE_SIGN_IN = false;

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState("");
  const [cc, setCc] = useState("+1");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"enter" | "verify">("enter");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  /** The page to go back to after signing in, e.g. a recommendation someone shared. */
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err === "link")
      setError("That link has expired, was already used or was opened in a different browser. Request a new one below.");
    if (err === "oauth") setError("Google sign-in didn't complete. Please try again.");

    // Remembered in a cookie so it survives the trip to Google or the email inbox (read by /auth/confirm).
    const back = safeReturnPath(params.get("next"));
    if (back) {
      document.cookie = `${RETURN_COOKIE}=${encodeURIComponent(back)}; path=/; max-age=3600; samesite=lax`;
      setReturnTo(back);
    } else if (!err) {
      document.cookie = `${RETURN_COOKIE}=; path=/; max-age=0; samesite=lax`;
    }
  }, []);

  async function signInWithGoogle() {
    setError(null);
    setBusy(true);
    setGoogleBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/confirm` },
    });
    // On success the browser navigates away to Google, so we only get here on failure.
    if (error) {
      setBusy(false);
      setGoogleBusy(false);
      setError(error.message);
    }
  }

  const fullPhone = toE164(cc, phone);
  const target = method === "email" ? email.trim().toLowerCase() : fullPhone;

  /** Emails a sign-in link, or texts a code. */
  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setResent(false);
    if (method === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) return setError("Enter a valid email.");
    if (method === "phone" && fullPhone.length < 8) return setError("Enter a valid mobile number.");

    setBusy(true);
    const supabase = createClient();
    const { error } =
      method === "email"
        ? await supabase.auth.signInWithOtp({
            email: target,
            options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
          })
        : await supabase.auth.signInWithOtp({ phone: target });
    setBusy(false);
    if (error) {
      return setError(
        error.status === 429
          ? method === "email"
            ? "Too many emails sent recently. Please wait a bit and try again, or use the last email you received."
            : "Too many codes sent recently. Please wait a bit and try again, or use the last code you received."
          : error.message,
      );
    }
    setResent(step === "verify");
    setStep("verify");
    setCode("");
  }

  /** Checks a texted code. Email sign-in finishes in app/auth/confirm when the link is opened. */
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ phone: target, token: code.trim(), type: "sms" });
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    router.replace(returnTo ?? "/");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-2xl">
            ⭐
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Tipster</h1>
          <p className="mt-1">Tips from the people closest to you.</p>
          <ul className="mx-auto mt-5 w-fit space-y-2.5 text-left text-sm text-balance text-muted">
            <li className="flex items-start gap-2.5">
              <Send size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              Recommend movies, books, places and more
            </li>
            <li className="flex items-start gap-2.5">
              <Users size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              See all your loved ones&apos; picks in one feed
            </li>
            <li className="flex items-start gap-2.5">
              <Bookmark size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              Save picks to your watch list or ignore them
            </li>
          </ul>
        </div>

        {returnTo?.startsWith("/r/") && (
          <p className="mb-4 rounded-xl bg-accent-soft px-4 py-3 text-center text-sm">
            Sign in to like, save or pass on that recommendation. We&apos;ll take you right back to it.
          </p>
        )}
        {returnTo?.startsWith("/explore") && (
          <p className="mb-4 rounded-xl bg-accent-soft px-4 py-3 text-center text-sm">
            Sign in to explore recommendations from everyone on Tipster. We&apos;ll take you there right after.
          </p>
        )}

        <div className="card p-6 shadow-sm">
          {step === "enter" ? (
            <form onSubmit={send} className="space-y-4">
              <button type="button" onClick={signInWithGoogle} className="btn-ghost w-full" disabled={busy}>
                {googleBusy ? <Loader2 size={16} className="animate-spin" /> : <GoogleLogo />}
                {googleBusy ? "Opening Google…" : "Continue with Google"}
              </button>
              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>

              {PHONE_SIGN_IN && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-soft p-1" role="tablist">
                  {(["email", "phone"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={method === m}
                      onClick={() => {
                        setMethod(m);
                        setError(null);
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                        method === m ? "bg-card text-ink shadow-sm" : "text-muted"
                      }`}
                    >
                      {m === "email" ? <Mail size={16} /> : <Smartphone size={16} />}
                      {m === "email" ? "Email" : "Mobile"}
                    </button>
                  ))}
                </div>
              )}

              {method === "email" ? (
                <div>
                  <label htmlFor="email" className="label">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoFocus
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="phone" className="label">
                    Mobile number
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country code"
                      className="input w-28 shrink-0"
                      value={cc}
                      onChange={(e) => setCc(e.target.value)}
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel-national"
                      inputMode="tel"
                      className="input"
                      placeholder="555 555 0100"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      autoFocus
                    />
                  </div>
                </div>
              )}

              {error && <p className="text-sm text-danger">{error}</p>}

              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy && <Loader2 size={16} className="animate-spin" />}
                {method === "email" ? "Email me a link" : "Send me a code"}
              </button>
              <p className="text-center text-xs text-muted">No password needed. New here? Either option creates your account.</p>
            </form>
          ) : method === "email" ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setStep("enter");
                  setError(null);
                }}
                className="flex items-center gap-1 text-sm text-muted hover:text-ink"
              >
                <ArrowLeft size={14} /> Change email
              </button>
              <div className="text-center">
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <MailCheck size={24} aria-hidden />
                </span>
                <h2 className="text-lg font-bold tracking-tight">Check your email</h2>
                <p className="mt-1.5 text-sm text-muted">
                  We sent a confirmation email to <span className="font-medium break-words text-ink">{target}</span>. Just
                  click the link in it to continue.
                </p>
                <p className="mt-3 text-xs text-muted">
                  Open it on this device, in this browser. Can&apos;t find it? Check your spam folder.
                </p>
              </div>
              {error && <p className="text-center text-sm text-danger">{error}</p>}
              <p role="status" className="text-center text-sm text-muted empty:hidden">
                {resent && "Sent again."}
              </p>
              <button type="button" onClick={() => send()} className="btn-ghost w-full" disabled={busy}>
                {busy && <Loader2 size={16} className="animate-spin" />}
                Resend email
              </button>
            </div>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep("enter")}
                className="flex items-center gap-1 text-sm text-muted hover:text-ink"
              >
                <ArrowLeft size={14} /> Change number
              </button>
              <div>
                <p className="text-sm text-muted">
                  We sent a 6-digit code to <span className="font-medium text-ink">{target}</span>.
                </p>
              </div>
              <div>
                <label htmlFor="code" className="label">
                  Verification code
                </label>
                <input
                  id="code"
                  className="input text-center text-lg tracking-[0.5em]"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
                  autoFocus
                />
              </div>
              {error && <p className="text-sm text-danger">{error}</p>}
              <button type="submit" className="btn-primary w-full" disabled={busy || code.length < 6}>
                {busy && <Loader2 size={16} className="animate-spin" />}
                Verify &amp; continue
              </button>
              <button type="button" onClick={() => send()} className="w-full text-sm text-muted hover:text-ink" disabled={busy}>
                Resend code
              </button>
            </form>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-muted">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
            Terms of service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
            Privacy policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
