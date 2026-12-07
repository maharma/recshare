/** This deployment's public address, without a trailing slash. SITE_URL lets the dev site point at itself. */
export const SITE_URL = (process.env.SITE_URL?.trim() || "https://www.gotipster.app").replace(/\/+$/, "");

/** Only the live site should be in search results, not the dev deployment. */
export const IS_LIVE_SITE = new URL(SITE_URL).hostname.endsWith("gotipster.app");
