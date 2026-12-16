import { useRef } from "react";
import { Icon } from "@/src/components/ui/icon";
import type { BackendAspectRatio } from "@/src/types/api";

export type PreviewRatio = BackendAspectRatio | "4:5";
type Layout = "cover" | "contain";
export function PreviewLayout({ratio, fit, onRatio, onFit}: {
  ratio: PreviewRatio; fit: Layout; onRatio: (ratio: PreviewRatio) => void; onFit: (fit: Layout) => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  return <details className="preview-layout" ref={menu}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
    onKeyDown={e => { if (e.key === "Escape") { menu.current!.open = false; menu.current!.querySelector("summary")?.focus(); } }}>
    <summary className="select-menu-trigger"><Icon name="layers" size={17} />{ratio}, {fit === "cover" ? "Fill" : "Fit"}<Icon name="chevron" size={18} /></summary>
    <div>
      <strong>Select ratio</strong>
      <div className="ratio-grid">{(["9:16","16:9","1:1","4:5"] as const).map(item =>
        <button type="button" key={item} aria-pressed={item === ratio} onClick={() => {onRatio(item); menu.current!.open = false;}}>
          <i style={{aspectRatio:item.replace(":","/"),width:item==="16:9"? "100%" : item==="9:16"?"34px":"44px"}} />{item}
        </button>)}</div>
      <strong>Framing</strong>
      <div className="ratio-grid">{(["cover","contain"] as const).map(item =>
        <button type="button" key={item} aria-pressed={fit === item} onClick={() => {onFit(item); menu.current!.open = false;}}>
          <i className={item} />{item === "cover" ? "Fill" : "Fit"}
        </button>)}</div>
    </div>
  </details>;
}
