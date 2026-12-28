import { useSyncExternalStore } from "react";

export type ChatLanguage = "en" | "ar" | "tr";
type ChatLanguagePreference = ChatLanguage | "auto";

const storageKey = "smartcity.chat.language";
const listeners = new Set<() => void>();
let sessionPreference: ChatLanguagePreference = "auto";
let storageWriteFailed = false;

export function isChatLanguage(value: unknown): value is ChatLanguage {
  return value === "en" || value === "ar" || value === "tr";
}

function readPreference(): ChatLanguagePreference {
  if (!storageWriteFailed) {
    try {
      const saved = localStorage.getItem(storageKey);
      return isChatLanguage(saved) ? saved : "auto";
    } catch {
      // Storage can be blocked without preventing changes in this session.
    }
  }
  return sessionPreference;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function chooseLanguage(value: string) {
  if (value !== "auto" && !isChatLanguage(value)) return;
  sessionPreference = value;
  try {
    localStorage.setItem(storageKey, value);
    storageWriteFailed = false;
  } catch {
    storageWriteFailed = true;
  }
  for (const listener of listeners) listener();
}

export function useChatLanguage() {
  const preference = useSyncExternalStore(
    subscribe,
    readPreference,
    () => "auto" as const,
  );
  return { preference, chooseLanguage };
}
