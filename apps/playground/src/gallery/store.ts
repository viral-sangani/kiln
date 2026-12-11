/** The playground's saved settings. Storage can be blocked (private mode), so every access is guarded and a setting
 * that can't be saved is simply not remembered. */
export const store = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      /* private mode or blocked storage */
    }
  },
};
