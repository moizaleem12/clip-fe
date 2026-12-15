import { useSyncExternalStore } from "react";

const key = "cliploom.theme";
const changed = "cliploom:theme";
let temporaryTheme: boolean | undefined;

function isDark() {
  if (temporaryTheme !== undefined) return temporaryTheme;
  try {
    return localStorage.getItem(key) === "dark";
  } catch {
    return false;
  }
}

function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
  };
}

function toggleTheme() {
  const next = !isDark();
  try {
    localStorage.setItem(key, next ? "dark" : "light");
    temporaryTheme = undefined;
  } catch {
    // Keep the toggle usable when the browser blocks storage.
    temporaryTheme = next;
  }
  window.dispatchEvent(new Event(changed));
}

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return { dark, toggleTheme };
}
