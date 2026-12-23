import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/montserrat/latin-900.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/jetbrains-mono/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";
import "@fontsource/playfair-display/latin-400-italic.css";
import { useEffect, useMemo, useState, type CSSProperties, type RefObject } from "react";
import { captionFrames, frameAt, type CaptionFrame } from "@/src/lib/caption-timing";
import type { TranscriptSegment } from "@/src/types/api";
import { fonts, type Look } from "./caption-presets";

export function CaptionText({ words, look, token }: { words: string[]; look: Look; token?: number }) {
  const style = {
    "--highlight": look.accent, "--ink": look.ink, "--shadow": look.shadow,
    fontFamily: fonts[look.font], color: look.color,
    fontWeight: look.weight === "Bold" ? 900 : 400,
    textTransform: look.casing === "Uppercase" ? "uppercase" : "none",
  } as CSSProperties;
  return (
    <span className="caption-text" dir="auto" style={style} data-style={look.style} data-effect={look.effect}>
      {words.map((word, index) => (
        <span key={index === words.length - 1 ? "current-" + token : index}>
          {index > 0 && " "}<b>{word}</b>
        </span>
      ))}
    </span>
  );
}

type Props = { player: RefObject<HTMLVideoElement | null>; segment: TranscriptSegment; look: Look };

export function LiveCaption({ player, segment, look }: Props) {
  const frames = useMemo(() => captionFrames(segment, look.count), [segment, look.count]);
  const [current, setCurrent] = useState<CaptionFrame>();

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      const time = video.currentTime;
      setCurrent(frameAt(frames, time));
      if (video.paused || video.ended || video.playbackRate <= 0) return;
      const next = frames.find(frame => frame.end > time);
      if (!next) return;
      const boundary = next.start > time ? next.start : next.end;
      timer = window.setTimeout(sync, Math.max(12, (boundary - time) * 1000 / video.playbackRate));
    };
    const events = new AbortController();
    for (const name of ["playing", "pause", "timeupdate", "ratechange", "seeking", "seeked"]) {
      video.addEventListener(name, sync, { signal: events.signal });
    }
    sync();
    return () => { window.clearTimeout(timer); events.abort(); };
  }, [frames, player]);

  if (!current || !frames.includes(current)) return null;
  return (
    <div className="live-caption" aria-hidden="true">
      <div style={{ fontSize: look.size + "%" }}>
        <CaptionText words={current.words} look={look} token={current.start} />
      </div>
    </div>
  );
}
