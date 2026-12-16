import { useRef, useState } from "react";
import { Icon } from "@/src/components/ui/icon";

export type Cue = { start: number; end: number; text: string };
function seconds(time: string) {
  const [h,m,s] = time.replace(",", ".").split(":").map(Number);
  return h*3600 + m*60 + s;
}
export function LocalSubtitles({ onChange }: {onChange: (items: Cue[]) => void}) {
  const input = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  return <>
    <button type="button" onClick={() => {
      if (!loaded) return input.current?.click();
      setLoaded(false); onChange([]);
    }}>{loaded ? "Remove SRT" : "Upload SRT"}<Icon name={loaded ? "close" : "upload"} size={16} /></button>
    <input type="file" hidden accept=".srt" ref={input} onChange={async e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const content = file.size <= 2000000 ? await file.text().catch(() => "") : "";
      const items = content.trim().split(/\r?\n\s*\r?\n/).flatMap(block => {
        const match = block.match(/(\d+:\d+:\d+[,.]\d+)\s*-->\s*(\d+:\d+:\d+[,.]\d+).*\r?\n([\s\S]+)/);
        return match ? [{start:seconds(match[1]),end:seconds(match[2]),text:match[3].replace(/<[^>]*>/g,"")}] : [];
      });
      setError(!items.length);
      if (items.length) { setLoaded(true); onChange(items); }
    }} />
    {error && <small role="alert">Choose a valid SRT file up to 2 MB.</small>}
  </>;
}
