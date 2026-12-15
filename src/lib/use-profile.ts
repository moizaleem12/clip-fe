import { useSyncExternalStore } from "react";

const key = "cliploom.profile";
const defaults = { name: "", email: "", nickname: "", photo: "", recent: true, notify: true };
let fallback: string | undefined;

function read() {
  try {
    return fallback ?? localStorage.getItem(key);
  } catch {
    return fallback ?? null;
  }
}

function parse(raw: string | null): typeof defaults {
  try {
    const data = JSON.parse(raw ?? "{}");
    return {
      name: typeof data.name === "string" ? data.name : "",
      email: typeof data.email === "string" ? data.email : "",
      nickname: typeof data.nickname === "string" ? data.nickname : "",
      photo: typeof data.photo === "string" && data.photo.startsWith("data:image/jpeg;base64,") ? data.photo : "",
      recent: data.recent !== false,
      notify: data.notify !== false,
    };
  } catch {
    return defaults;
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

function update(changes: Partial<typeof defaults>) {
  const value = JSON.stringify({ ...parse(read()), ...changes });
  try {
    localStorage.setItem(key, value);
    fallback = undefined;
  } catch {
    fallback = value;
  }
  window.dispatchEvent(new Event(key));
}

export function useProfile() {
  const profile = parse(useSyncExternalStore(subscribe, read, () => null));
  const displayName = profile.nickname.trim() || profile.name.trim() || "Cliploom";
  return { profile, displayName, update, temporary: fallback !== undefined };
}
