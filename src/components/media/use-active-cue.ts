import { useEffect, useState, type RefObject } from "react";
import type { TranscriptSegment } from "@/src/types/api";

// A hidden metadata track lets the browser schedule cue boundaries on play,
// pause, seeks and rate changes without a polling timer or a second subtitle layer.
export function useActiveCue(player: RefObject<HTMLVideoElement | null>, segments?: TranscriptSegment[]) {
  const [active, setActive] = useState<TranscriptSegment>();

  useEffect(() => {
    const video = player.current;
    if (!video || !segments?.length) return;
    const track = video.addTextTrack("metadata", "Transcript");
    track.mode = "hidden";
    segments.forEach(segment => {
      if (segment.end <= segment.start || !segment.text.trim()) return;
      const cue = new VTTCue(segment.start, segment.end, "");
      track.addCue(cue);
    });
    const sync = () => {
      // Use the playhead for exact seeks between adjacent segments.
      const time = Math.round(video.currentTime * 1000) / 1000;
      setActive(video.ended || video.error ? undefined :
        segments.find(cue => cue.start <= time && time < cue.end && cue.text.trim()));
    };
    const events = new AbortController();
    const options = { signal: events.signal };
    track.addEventListener("cuechange", sync, options);
    for (const name of ["timeupdate", "seeking", "seeked", "ended", "error", "loadedmetadata"]) {
      video.addEventListener(name, sync, options);
    }
    sync();
    return () => {
      events.abort();
      for (const cue of Array.from(track.cues ?? [])) track.removeCue(cue);
      track.mode = "disabled";
    };
  }, [player, segments]);
  return active;
}
