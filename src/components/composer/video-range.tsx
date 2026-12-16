import { useEffect, useRef } from "react";

export function timestamp(seconds: number) {
  const tenths = Math.round(seconds * 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  return [Math.floor(tenths / 36000), Math.floor(tenths / 600) % 60, Math.floor(tenths / 10) % 60]
    .map(pad).join(":") + "." + tenths % 10;
}

function Filmstrip({ source, duration }: { source: string; duration: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    // Sample with a separate decoder so seeking never interrupts playback.
    const decoder = document.createElement("video");
    decoder.muted = true;
    decoder.playsInline = true;
    const count = 12;
    let index = 0;
    const seek = () => { decoder.currentTime = duration * (index + 0.5) / count; };
    decoder.onloadedmetadata = seek;
    decoder.onseeked = () => {
      const { videoWidth: w, videoHeight: h } = decoder;
      const side = Math.min(w, h);
      if (!side) return;
      ctx.drawImage(decoder, (w-side)/2, (h-side)/2, side, side, index*100, 0, 100, 100);
      if (++index < count) seek();
      else release();
    };
    function release() {
      decoder.onloadedmetadata = decoder.onseeked = null;
      decoder.removeAttribute("src");
      decoder.load();
    }
    decoder.src = source;
    return release;
  }, [source, duration]);
  return <canvas ref={canvas} width={1200} height={100} aria-hidden="true" />;
}

type Props = {
  source: string;
  duration: number;
  start: number;
  end: number;
  onChange: (start: number, end: number, seekTo: number) => void;
};

export function VideoRange({ source, duration, start, end, onChange }: Props) {
  const minLength = Math.min(1, duration);
  return (
    <section className="video-range">
      <header>
        <h2>Adjust range</h2>
        <button type="button" disabled={!start && end === duration} onClick={() => onChange(0, duration, 0)}>Reset</button>
      </header>
      <div className="range-track">
        <Filmstrip source={source} duration={duration} />
        <div className="range-bounds">
          <div className="range-window" style={{ left: start / duration * 100 + "%", right: (1 - end / duration) * 100 + "%" }} />
        </div>
        {(["Start", "End"] as const).map(label => {
          const value = label === "Start" ? start : end;
          return (
            <input key={label} type="range" min={0} max={duration} step="0.01"
              aria-label={label + " time"} aria-valuetext={timestamp(value)} value={value}
              onChange={event => {
                const next = event.target.valueAsNumber;
                if (label === "Start") {
                  const from = Math.max(0, Math.min(next, end - minLength));
                  onChange(from, end, from);
                } else {
                  const to = Math.min(duration, Math.max(next, start + minLength));
                  onChange(start, to, to);
                }
              }}
            />
          );
        })}
      </div>
      <div className="range-times">
        <output>{timestamp(start)}</output>
        <span>{timestamp(end - start)} selected</span>
        <output>{timestamp(end)}</output>
      </div>
    </section>
  );
}
