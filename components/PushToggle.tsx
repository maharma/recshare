"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Loader2, Smartphone } from "lucide-react";
import { deletePushSubscription, savePushSubscription, sendTestPush } from "@/lib/actions";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type Status = "loading" | "unsupported" | "install" | "denied" | "off" | "on";

function base64UrlToBytes(base64Url: string) {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Whether a subscription was made with the server's current VAPID key (after a key change, old ones can't receive). */
function madeWithCurrentKey(sub: PushSubscription) {
  const key = sub.options?.applicationServerKey;
  if (!key || !VAPID_PUBLIC_KEY) return true; // can't tell; let the server find out
  const have = new Uint8Array(key);
  const want = base64UrlToBytes(VAPID_PUBLIC_KEY);
  return have.length === want.length && have.every((b, i) => b === want[i]);
}

/** This device's usable subscription, dropping one made with an old key. */
async function currentSubscription(reg: ServiceWorkerRegistration | undefined) {
  const sub = await reg?.pushManager.getSubscription();
  if (sub && !madeWithCurrentKey(sub)) {
    await sub.unsubscribe().catch(() => {});
    return null;
  }
  return sub ?? null;
}

const SAVE_FAILED = { error: "Couldn't turn on notifications. Please try again." };

/** The service worker, registering it if needed (ServiceWorker.tsx registers it on load only in production). */
async function registration() {
  return (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
}

/** Stops push on this device for the signed-in account. Safe to call when push was never turned on. */
export async function unsubscribeThisDevice() {
  try {
    if (!pushSupported()) return;
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (!sub) return;
    await deletePushSubscription(sub.endpoint);
    await sub.unsubscribe();
  } catch {
    // Signing out must still work if this fails.
  }
}

/** "Turn on notifications for this device", with the states each browser can be in. */
export function PushToggle() {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    (async () => {
      if (!pushSupported()) return setStatus(isIOS() && !isInstalled() ? "install" : "unsupported");
      if (Notification.permission === "denied") return setStatus("denied");
      const sub = await currentSubscription(await navigator.serviceWorker.getRegistration());
      if (sub && Notification.permission === "granted") {
        // Re-save so the server's copy is current (the browser may have rotated it, or another account used
        // this device), and only show "on" if the server actually has it.
        const res = await savePushSubscription(sub.toJSON()).catch(() => SAVE_FAILED);
        setStatus(res.error ? "off" : "on");
      } else {
        setStatus("off");
      }
    })().catch(() => setStatus("unsupported"));
  }, []);

  async function turnOn() {
    setBusy(true);
    setNote(null);
    try {
      // Ask first, straight from the tap: iOS only shows the prompt in response to a user gesture.
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub =
        (await currentSubscription(reg)) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(VAPID_PUBLIC_KEY!) }));
      const res = await savePushSubscription(sub.toJSON()).catch(() => SAVE_FAILED);
      if (res.error) {
        // Don't leave the browser subscribed when the server doesn't have it.
        await sub.unsubscribe().catch(() => {});
        setNote({ text: res.error, error: true });
        return;
      }
      setStatus("on");
      setNote({ text: "Notifications are on for this device." });
    } catch {
      setNote({ text: "Couldn't turn on notifications in this browser.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setNote(null);
    await unsubscribeThisDevice();
    setStatus("off");
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    setNote(null);
    const res = await sendTestPush().catch(() => ({ error: "Couldn't send a test notification." }));
    setNote(res.error ? { text: res.error, error: true } : { text: "Sent! It should arrive in a few seconds." });
    setBusy(false);
  }

  if (!VAPID_PUBLIC_KEY || status === "loading" || status === "unsupported") return null;

  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          {status === "on" ? <BellRing size={18} /> : status === "install" ? <Smartphone size={18} /> : <BellOff size={18} />}
        </span>
        <div className="min-w-0 flex-1 text-sm">
          {status === "install" ? (
            <>
              <p className="font-semibold">Get notifications on your iPhone</p>
              <p className="mt-0.5 text-muted">
                Add Tipster to your Home Screen first: tap <span className="font-medium text-ink">Share</span>, then{" "}
                <span className="font-medium text-ink">Add to Home Screen</span>. Open it from there and turn
                notifications on here.
              </p>
            </>
          ) : status === "denied" ? (
            <>
              <p className="font-semibold">Notifications are blocked</p>
              <p className="mt-0.5 text-muted">Allow notifications for Tipster in your browser or phone settings, then come back.</p>
            </>
          ) : status === "on" ? (
            <>
              <p className="font-semibold">Notifications are on</p>
              <p className="mt-0.5 text-muted">This device gets friend requests and recommendations even when Tipster is closed.</p>
            </>
          ) : (
            <>
              <p className="font-semibold">Get notified on this device</p>
              <p className="mt-0.5 text-muted">Hear about friend requests and recommendations even when Tipster is closed.</p>
            </>
          )}
        </div>
      </div>

      {(status === "off" || status === "on") && (
        <div className="flex flex-wrap gap-2 pl-12">
          {status === "off" ? (
            <button type="button" onClick={turnOn} disabled={busy} className="btn-primary py-2">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <BellRing size={16} />} Turn on
            </button>
          ) : (
            <>
              <button type="button" onClick={test} disabled={busy} className="btn-ghost py-2">
                {busy && <Loader2 size={16} className="animate-spin" />} Send a test
              </button>
              <button type="button" onClick={turnOff} disabled={busy} className="btn-ghost py-2 text-muted">
                Turn off
              </button>
            </>
          )}
        </div>
      )}

      {note && (
        <p role="status" className={note.error ? "pl-12 text-sm text-danger" : "pl-12 text-sm text-muted"}>
          {note.text}
        </p>
      )}
    </div>
  );
}
