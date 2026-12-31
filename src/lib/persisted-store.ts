"use client";

import { useSyncExternalStore } from "react";

/**
 * A small localStorage-backed store shared by the basket and the studio.
 * Server renders and first paint use `empty`; other tabs stay in sync.
 */
export function createPersistedStore<T>(key: string, empty: T, parse: (raw: unknown) => T) {
  let state = empty;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());

  function read(): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? parse(JSON.parse(raw)) : empty;
    } catch {
      return empty;
    }
  }

  function get(): T {
    if (!loaded) {
      loaded = true;
      state = read();
    }
    return state;
  }

  function set(next: T) {
    state = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Private browsing or full storage: keep working in memory.
    }
    emit();
  }

  function subscribe(listener: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      state = read();
      emit();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  const useStore = () => useSyncExternalStore(subscribe, get, () => empty);
  return { get, set, useStore };
}