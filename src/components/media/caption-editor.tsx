import { CaptionColors } from "./caption-colors";
import { useEffect, useRef, useState } from "react";
import { SelectMenu } from "@/src/components/ui/select-menu";
import { Icon } from "@/src/components/ui/icon";
import { CaptionText } from "./live-caption";
import { Presets } from "./caption-gallery";
import { defaults, effects, fonts, type Look } from "./caption-presets";

const fontOptions = (Object.keys(fonts) as Look["font"][]).map(value => ({
  value, label: value, fontFamily: fonts[value],
}));

const options = <T extends string>(values: readonly T[]) => values.map(value => ({ value, label: value }));
type Props = { initial: Look; apply: (next: Look) => void; onClose: () => void };

export function CaptionEditor({ initial, apply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [look, setLook] = useState(initial);
  const [step, setStep] = useState(0);
  const change = (patch: Partial<Look>) => setLook(current => ({ ...current, ...patch }));

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const timer = window.setInterval(() => setStep(value => (value + 1) % 5), 550);
    return () => { clearInterval(timer); element.close(); };
  }, []);

  const sample = ["To", "get", "started", "today"];
  const end = Math.min(step + 1, sample.length);
  const start = Math.floor((end - 1) / look.count) * look.count;

  return (
    <dialog ref={dialog} className="caption-editor" aria-label="Edit captions"
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
      <header>Captions<button aria-label="Close caption editor" onClick={onClose}><Icon name="close" /></button></header>
      <div className="caption-workspace">
        <Presets look={look} select={setLook} />
        <section className="caption-controls">
          <div className="caption-demo" aria-hidden="true">
            <div style={{ fontSize: look.size + "%" }}>
              <CaptionText words={sample.slice(start, end)} look={look} token={end} />
            </div>
          </div>
          <div className="caption-fields">
            <div>Font<SelectMenu label="Font" value={look.font} options={fontOptions}
              onChange={font => change({ font })} /></div>
            <div>Weight<SelectMenu label="Weight" value={look.weight} options={options(["Regular", "Bold"])}
              onChange={weight => change({ weight })} /></div>
            <div>Animation<SelectMenu label="Animation" value={look.effect} options={options(effects)}
              onChange={effect => change({ effect })} /></div>
            <div>Case<SelectMenu label="Case" value={look.casing} options={options(["As typed", "Uppercase"] as const)}
              onChange={casing => change({ casing })} /></div>
          </div>
          <CaptionColors look={look} change={change} />
          <label>Size <input type="range" min="70" max="130" step="5" value={look.size}
            onChange={e => change({ size: +e.target.value })} />{look.size}%</label>
          <label>Words per group <input type="range" min="1" max="4" value={look.count}
            onChange={e => change({ count: +e.target.value })} />{look.count}</label>
        </section>
      </div>
      <footer>
        <button onClick={() => setLook(defaults(look.style))}>Reset style</button>
        <button onClick={onClose}>Cancel</button>
        <button onClick={() => apply(look)}>Apply</button>
      </footer>
    </dialog>
  );
}
