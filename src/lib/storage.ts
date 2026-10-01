// Safe Local Storage Wrapper to prevent QuotaExceededError when dataset is large (e.g., 1700+ leads)

export function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err: any) {
    // If quota exceeded, try clearing old cached data or ignore silently
    console.warn(`[Storage] Failed to save key "${key}" to localStorage:`, err?.message || err);
    try {
      if (key.includes('cache')) {
        // Clear only cache keys if needed, preserve auth tokens
        sessionStorage.setItem(key, value);
      }
    } catch (_) {}
  }
}

export function safeGetItem(key: string): string | null {
  try {
    const val = localStorage.getItem(key);
    if (val !== null) return val;
    return sessionStorage.getItem(key);
  } catch (err) {
    return null;
  }
}

export function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (_) {}
  try {
    sessionStorage.removeItem(key);
  } catch (_) {}
}
