import { useSyncExternalStore } from "react";
import { Icon } from "@/src/components/ui/icon";

const changed = "cliploom:favorite";

function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
  };
}

export function FavoriteButton({ id, notify, labeled }: { labeled?: boolean; id: string; notify: (message: string) => void }) {
  const key = "cliploom.favorite." + id;
  const favorite = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) === "1"; }
    catch { return false; }
  }, () => false);

  function toggle() {
    try {
      if (favorite) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      window.dispatchEvent(new Event(changed));
      notify(favorite ? "Removed from favorites" : "Saved on this device");
    } catch {
      notify("Could not save favorite");
    }
  }

  return (
    <button type="button" aria-label={labeled ? undefined : "Favorite"} title="Favorite" aria-pressed={favorite} onClick={toggle}>
      <Icon name="star" size={18} fill={favorite ? "currentColor" : "none"} />
      {labeled && (favorite ? "Unfavorite" : "Favorite")}
    </button>
  );
}
