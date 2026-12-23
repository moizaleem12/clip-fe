import { useState } from "react";
import { Presets } from "./caption-gallery";
import { defaults, styles, type Look } from "./caption-presets";
import { CaptionEditor } from "./caption-editor";
import "./caption-styles.css";

type Preferences = { enabled: boolean; look: Look };

export function useCaptionPreferences(projectId: string) {
  const key = "cliploom.captions." + projectId;
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      const style = saved?.look?.style ?? saved?.style;
      if (style === "Chip") {
        return { enabled: saved.enabled !== false, look: { ...defaults("Glide"), accent: "#ffcf24",
          ink: "#121216", font: "Sans", ...saved.look, style: "Glide" } };
      }
      if (styles.includes(style)) {
        return { enabled: saved.enabled !== false, look: { ...defaults(style), ...saved.look } };
      }
    } catch { /* Use defaults if browser storage is unavailable. */ }
    return { enabled: true, look: defaults("Marker Sweep") };
  });

  function change(patch: Partial<Preferences>) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* In-memory preview still works. */ }
  }
  return { ...preferences, change };
}

export function CaptionStyles({ enabled, look, change }: ReturnType<typeof useCaptionPreferences>) {
  const [editing, setEditing] = useState<Look | null>(null);
  return (
    <section className="caption-settings" aria-label="Caption styles">
      <header>
        <span aria-hidden="true">CC</span> Captions
        <button type="button" role="switch" aria-label="Captions" aria-checked={enabled}
          onClick={() => change({ enabled: !enabled })} />
      </header>
      {enabled && <Presets edit={setEditing} look={look} select={next => change({ look: next })} />}
      {editing && <CaptionEditor initial={editing} onClose={() => setEditing(null)}
        apply={next => { change({ look: next }); setEditing(null); }} />}
    </section>
  );
}
