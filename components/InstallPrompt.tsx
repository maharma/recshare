"use client";

import { useEffect, useRef, useState } from "react";
import { Download, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { iconSrc } from "@/lib/appIcon";
import { isAndroid, isInAppBrowser, isInstalled, isIOS } from "@/lib/device";

/** After "Not now", don't ask again on this device for this long. */
const SNOOZE_DAYS = 3;
const STORAGE_KEY = "tipster-install-prompt"; // "never", or the time (ms) to start asking again

/** Chromium's install event (not in TypeScript's DOM types). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    /** Set by CAPTURE_INSTALL_EVENT (lib/device.ts). */
    __installEvent?: BeforeInstallPromptEvent;
  }
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

type Kind = "ios" | "android" | "in-app";

function isSnoozed() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "never" || Number(value) > Date.now();
  } catch {
    return false;
  }
}

function snooze(forever: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, forever ? "never" : String(Date.now() + SNOOZE_DAYS * 86_400_000));
  } catch {
    // Storage is blocked: it'll just ask again next time.
  }
}

/** Whether it's already on this phone's home screen. Only Chromium can tell, through related_applications in app/manifest.ts. */
async function isInstalledElsewhere() {
  const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
  try {
    return ((await nav.getInstalledRelatedApps?.()) ?? []).length > 0;
  } catch {
    return false;
  }
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
        {n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-ink">{children}</span>;
}

const inlineIcon = "inline-block align-[-0.2em] text-accent";

/**
 * Asks signed-in phone users to add Tipster to their home screen when it opens in a browser (app/(app)/layout.tsx).
 * Android gets an Install button once the browser offers one; everyone else gets the steps, since
 * browsers don't let a page install itself.
 */
export function InstallPrompt() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const neverRef = useRef(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (isInstalled() || isSnoozed() || !(isIOS() || isAndroid())) return;

    let cancelled = false;
    isInstalledElsewhere().then((installed) => {
      if (cancelled || installed) return;
      setInstallEvent(window.__installEvent ?? null);
      setKind(isInAppBrowser() ? "in-app" : isIOS() ? "ios" : "android");
    });

    const onEvent = (e: BeforeInstallPromptEvent) => setInstallEvent(e);
    const onInstalled = () => dialogRef.current?.close();
    window.addEventListener("beforeinstallprompt", onEvent);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      cancelled = true;
      window.removeEventListener("beforeinstallprompt", onEvent);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!kind || !dialog || dialog.open) return;
    dialog.showModal?.();
    dialog.focus(); // otherwise "Not now" gets focused, and outlined
  }, [kind]);

  if (!kind) return null;

  const close = () => dialogRef.current?.close();

  async function install() {
    if (!installEvent) return;
    window.__installEvent = undefined; // it only works once
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } catch {
      // Already used or no longer valid; nothing more to do here.
    }
    close();
  }

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby="install-title"
      onClose={() => {
        snooze(neverRef.current);
        setKind(null);
      }}
      // The content fills the dialog, so a click on the dialog itself is on the backdrop.
      onClick={(e) => e.target === e.currentTarget && close()}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl border border-b-0 border-line bg-card text-ink shadow-2xl outline-none backdrop:bg-black/50"
    >
      <div className="space-y-5 px-6 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-4">
          <img src={iconSrc("192.png")} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl" />
          <div>
            <h2 id="install-title" className="text-lg leading-snug font-bold tracking-tight text-balance">
              Add Tipster to your home screen
            </h2>
            <p className="mt-0.5 text-sm text-muted">Open it in one tap and get notified when friends send you tips.</p>
          </div>
        </div>

        {installEvent ? (
          <button type="button" onClick={install} className="btn-primary w-full">
            <Download size={16} /> Install
          </button>
        ) : (
          <ol className="space-y-3 rounded-2xl bg-soft p-4 text-sm">
            {kind === "in-app" ? (
              <>
                <Step n={1}>
                  Use this app&apos;s menu to open the page in <Key>{isIOS() ? "Safari" : "Chrome"}</Key>
                </Step>
                <Step n={2}>We&apos;ll show you how to add it from there</Step>
              </>
            ) : kind === "ios" ? (
              <>
                <Step n={1}>
                  Tap <Share size={18} className={inlineIcon} aria-hidden /> <Key>Share</Key> (it may be under{" "}
                  <Key>•••</Key>)
                </Step>
                <Step n={2}>
                  Choose <SquarePlus size={18} className={inlineIcon} aria-hidden /> <Key>Add to Home Screen</Key> (you may
                  need to scroll down or tap <Key>View More</Key>)
                </Step>
                <Step n={3}>
                  Tap <Key>Add</Key>, then open Tipster from your home screen
                </Step>
              </>
            ) : (
              <>
                <Step n={1}>
                  Tap your browser&apos;s menu <EllipsisVertical size={18} className={inlineIcon} aria-hidden />
                </Step>
                <Step n={2}>
                  Choose <Key>Add to Home screen</Key> or <Key>Install</Key>
                </Step>
                <Step n={3}>Open Tipster from your home screen</Step>
              </>
            )}
          </ol>
        )}

        <div className="flex gap-2">
          <button type="button" onClick={close} className="btn-ghost flex-1">
            Not now
          </button>
          {/* With an install event we know it isn't installed. */}
          {!installEvent && kind !== "in-app" && (
            <button
              type="button"
              onClick={() => {
                neverRef.current = true;
                close();
              }}
              className="btn-ghost flex-1"
            >
              Already added
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
