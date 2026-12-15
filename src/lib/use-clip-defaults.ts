import { useSyncExternalStore } from "react";
import { moods } from "./projects";
import { ratioOptions } from "./composer-options";
import type { BackendAspectRatio, BackendContentStyle } from "@/src/types/api";

const key = "cliploom.clipDefaults";
let fallback: string | undefined;

function read() {
  try {
    return fallback ?? localStorage.getItem(key) ?? "";
  } catch {
    return fallback ?? "";
  }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

export function useClipDefaults() {
  const [format, style] = useSyncExternalStore(subscribe, read, () => "").split("|");
  const ratio = ratioOptions.find(option => option.value === format)?.value ?? "9:16";
  const mood = moods.find(value => value === style) ?? "Auto";

  function save(nextRatio: BackendAspectRatio, nextMood: BackendContentStyle) {
    const value = nextRatio + "|" + nextMood;
    try {
      localStorage.setItem(key, value);
      fallback = undefined;
    } catch {
      fallback = value;
    }
    window.dispatchEvent(new Event(key));
  }

  return { ratio, mood, save };
}
