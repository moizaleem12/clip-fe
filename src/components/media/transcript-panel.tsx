import { createPortal } from "react-dom";
import { LiveCaption } from "./live-caption";
import { CaptionStyles, useCaptionPreferences } from "./caption-styles";
import { useActiveCue } from "./use-active-cue";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useTranscript } from "@/src/lib/use-transcript";
import type { TranscriptSegment } from "@/src/types/api";
import { Icon } from "@/src/components/ui/icon";
import "./transcript-panel.css";

type Player = RefObject<HTMLVideoElement | null>;
type Props = { host: HTMLDivElement | null; projectId: string; player: Player };

export function TranscriptPanel({ host, projectId, player }: Props) {
  const id = useId();
  const [open, setOpen] = useState(true);
  const preferences = useCaptionPreferences(projectId);
  const { jobs, state } = useTranscript(projectId);
  const { data, loading, error } = state ?? {};
  const ready = data?.status === "ready";
  const failed = data?.status === "failed";
  const segments = ready ? data.segments : undefined;
  const active = useActiveCue(player, segments);

  useEffect(() => {
    if (!state) void jobs.load(projectId);
  }, [jobs, projectId, state]);

  const generate = !error && (!data || failed);

  return (
    <>
      {host && preferences.enabled && active && createPortal(
        <LiveCaption key={active.id} player={player} segment={active} look={preferences.look} />, host
      )}
      {!!segments?.length && <CaptionStyles {...preferences} />}
      <section className="transcript-panel">
        <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          Transcript {data && !ready && !failed && <span>{data.progress ?? 0}%</span>} <Icon name="chevron" size={16} />
        </button>
        <div id={id} hidden={!open} aria-busy={loading}>
          {open && ready && data.segments?.length ? (
            <TranscriptCues active={active?.id} player={player} segments={data.segments} />
          ) : (
            <p role="status">
              {loading ? "Checking transcription…" : error || (
                !data ? "No transcript yet." :
                failed ? data.error_message || "Transcription failed." :
                ready ? data.text?.trim() || "No speech detected." :
                data.stage + " · " + (data.progress ?? 0) + "%"
              )}
            </p>
          )}
          {!ready && (generate || error || loading) && (
            <button className="transcript-action" disabled={loading} onClick={() => void jobs.load(projectId, generate)}>
              {loading ? "Please wait…" : generate ? failed ? "Retry transcription" : "Generate transcript" : "Refresh status"}
            </button>
          )}
        </div>
      </section>
    </>
  );
}

function timestamp(time: number) {
  const seconds = Math.floor(time);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function TranscriptCues({ player, segments, active }: { player: Player; segments: TranscriptSegment[]; active?: number }) {
  const list = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const container = list.current;
    const cue = container?.querySelector<HTMLElement>("[aria-current=time]");
    if (!container || !cue || container.matches(":hover, :focus-within")) return;
    const bounds = container.getBoundingClientRect();
    const row = cue.getBoundingClientRect();
    if (row.top < bounds.top || row.bottom > bounds.bottom) {
      container.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
    }
  }, [active]);

  return (
    <>
      {error && <p role="status">{error}</p>}
      <div ref={list} className="transcript-cues">
        {segments.map(cue => (
          <button key={cue.id} aria-current={cue.id === active ? "time" : undefined}
            onClick={() => {
              const video = player.current;
              if (!video || video.error || cue.start > video.duration) {
                setError("Video unavailable at this timestamp.");
                return;
              }
              setError("");
              video.currentTime = cue.start;
            }}
            onKeyDown={event => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              const button = event.currentTarget;
              const next = event.key === "ArrowDown" ? button.nextElementSibling : button.previousElementSibling;
              if (next instanceof HTMLButtonElement) next.focus();
            }}>
            <span>{timestamp(cue.start)}</span>
            <bdi>{cue.text}</bdi>
          </button>
        ))}
      </div>
    </>
  );
}
