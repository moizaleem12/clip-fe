import { useEffect, useState } from "react";
import { Icon } from "@/src/components/ui/icon";
import { CaptionText } from "./live-caption";
import { defaults, styles, type Look } from "./caption-presets";

function AnimatedSample({ look }: { look: Look }) {
  const [step, setStep] = useState(2);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    function refresh() {
      window.clearInterval(timer);
      if (!motion.matches) timer = window.setInterval(() => setStep(n => (n + 1) % 4), 550);
    }
    refresh();
    motion.addEventListener("change", refresh);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener("change", refresh);
    };
  }, []);
  const end = Math.min(step + 1, 3);
  const start = Math.floor((end - 1) / look.count) * look.count;
  const words = [look.style === "Editorial" ? "to" : "To", "get", "started"];
  return <CaptionText words={words.slice(start, end)} token={end} look={look} />;
}

export function Presets({ look, select, edit }: { look: Look; select: (look: Look) => void; edit?: (look: Look) => void }) {
  const shown = edit ? [...styles.slice(0, 2), styles.slice(0, 2).includes(look.style) ? styles[2] : look.style] : styles;
  return (
    <div className="caption-presets">
      {shown.map((name, index) => {
        const selected = name === look.style;
        const draft = selected ? look : defaults(name);
        const more = edit && index === 2;
        const label = more ? `+${styles.length - shown.length} more` : name;
        return (
          <div className="caption-tile" key={name}>
            <button type="button" aria-label={label} aria-pressed={selected}
              onClick={() => { if (more) edit(look); else if (!selected) select(draft); }}>
              <span className="caption-sample" aria-hidden="true">
                {selected && edit ? <>
                  <small>Selected</small>
                  <AnimatedSample look={draft} />
                </> : <CaptionText words={name === "Simple" ? ["To get"] : [name === "Editorial" ? "to get" : "To get", "started"]} look={draft} />}
              </span>
              {label}
            </button>
            {edit && <button type="button" className="caption-pencil" aria-label={`Edit ${name}`}
              onClick={() => edit(draft)}><Icon name="pencil" size={13} /></button>}
          </div>
        );
      })}
    </div>
  );
}
