/** Browser-only checks for what kind of device/browser the app is running in. Call from effects and event handlers. */

export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

export const isAndroid = () => /Android/.test(navigator.userAgent);

/** Running from the home screen rather than in a browser tab. */
export const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** A browser inside another app (Instagram, Facebook, Gmail…), which can't add sites to the home screen. */
export const isInAppBrowser = () => {
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|Instagram|Line\/|GSA\//.test(ua)) return true;
  if (isAndroid()) return /; wv\)/.test(ua);
  // Real iOS browsers all say "Safari/"; bare web views don't.
  return isIOS() && !ua.includes("Safari/");
};

/**
 * Inline script for <head>: keeps Android's install event, which can fire before React has loaded, for
 * InstallPrompt's button. Desktop browsers keep their own install UI.
 */
export const CAPTURE_INSTALL_EVENT =
  'if(/Android/.test(navigator.userAgent))addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installEvent=e})';
