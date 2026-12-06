export const STORAGE_KEYS = {
  profile: "invoice-and-chop.profile.v1",
  stamp: "invoice-and-chop.stamp.v1",
  doc: "invoice-and-chop.doc.v1",
  saved: "invoice-and-chop.saved.v1",
  clients: "invoice-and-chop.clients.v1",
  legacyProfile: "my_invoice_profile_v1",
} as const;

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked (private mode). The app still works.
  }
}

export function loadProfile<T extends object>(key: string, fallback: T): T {
  const raw = loadJson<Partial<T> | null>(key, null);
  if (!raw || typeof raw !== "object") return fallback;
  return { ...fallback, ...raw };
}
