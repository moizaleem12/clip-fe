import { useId, useState } from "react";
import { HexAlphaColorPicker, HexColorInput } from "react-colorful";
import type { Look } from "./caption-presets";
import { Icon } from "@/src/components/ui/icon";

const channels = { color: "Text color", accent: "Highlight", ink: "Highlight text", shadow: "Shadow" };

export function CaptionColors({ look, change }: { look: Look; change: (patch: Partial<Look>) => void }) {
  const id = useId();
  const [active, setActive] = useState<keyof typeof channels>("color");
  const value = look[active];
  const alpha = value.slice(7) || "ff";
  const update = (hex: string) => change({ [active]: hex });

  return (
    <div className="caption-palette">
      <button type="button" popoverTarget={id} aria-label="Caption colors">
        <i style={{ background: look.color }} /> Colors
      </button>
      <div id={id} popover="auto" className="caption-paint">
        <div className="paint-channels">
          {(Object.keys(channels) as (keyof typeof channels)[]).map(key => (
            <button type="button" key={key} aria-pressed={active === key} onClick={() => setActive(key)}>
              <i style={{ background: look[key] }} />{channels[key]}<Icon name="chevron" size={14} />
            </button>
          ))}
        </div>
        <div className="paint-picker">
          <HexAlphaColorPicker color={value} onChange={update} />
          <div>
            <HexColorInput aria-label="Hex color" prefixed color={value.slice(0,7)}
              onChange={hex => update(hex + alpha)} />
            <label>Opacity {Math.round(parseInt(alpha,16) * 100 / 255)}%</label>
          </div>
        </div>
      </div>
    </div>
  );
}
