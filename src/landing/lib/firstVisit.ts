export const LANDING_SEEN_KEY = "karigar_landing_seen_v1";
export const LANDING_SEEN_COOKIE = "karigar_landing_seen_v1";
export const APP_RETURN_COOKIE = "karigar_app_return";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isLocalStorageWritable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const probeKey = "__karigar_storage_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function readLandingSeenLocal(): boolean {
  if (typeof window === "undefined") return false;
  if (isLocalStorageWritable()) {
    try {
      return window.localStorage.getItem(LANDING_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  }
  try {
    return window.sessionStorage.getItem(LANDING_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeLandingSeenCookie(seen: boolean): void {
  if (typeof document === "undefined") return;
  try {
    const secure =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    if (seen) {
      document.cookie = `${LANDING_SEEN_COOKIE}=1; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
    } else {
      document.cookie = `${LANDING_SEEN_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
    }
  } catch {
    // Ignore cookie errors if disabled.
  }
}

export function clearAppReturnCookie(): void {
  if (typeof document === "undefined") return;
  try {
    const secure =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${APP_RETURN_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors.
  }
}

export function markLandingSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANDING_SEEN_KEY, "1");
  } catch {
    // Storage unavailable (e.g. private browsing restrictions).
  }
  try {
    window.sessionStorage.setItem(LANDING_SEEN_KEY, "1");
  } catch {
    // Ignore unavailable sessionStorage.
  }
  writeLandingSeenCookie(true);
}
