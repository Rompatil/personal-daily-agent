/**
 * Simple localStorage-backed store.
 * When Supabase credentials are added later, swap these helpers for API calls.
 */

export function getStore<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}

export function setStore<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

export function addItem<T extends { id: string }>(key: string, item: T): T[] {
  const current = getStore<T>(key);
  const next = [item, ...current];
  setStore(key, next);
  return next;
}

export function updateItem<T extends { id: string }>(key: string, id: string, patch: Partial<T>): T[] {
  const next = getStore<T>(key).map((i) => (i.id === id ? { ...i, ...patch } : i));
  setStore(key, next);
  return next;
}

export function removeItem<T extends { id: string }>(key: string, id: string): T[] {
  const next = getStore<T>(key).filter((i) => i.id !== id);
  setStore(key, next);
  return next;
}
