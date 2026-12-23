"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { PlaybackControls } from "./playback-controls";
import type { Project } from "@/src/types/project";
import { Icon } from "@/src/components/ui/icon";

type Props = { captionHost?: (node: HTMLDivElement | null) => void; playerRef?: RefObject<HTMLVideoElement | null>; project: Project; active?: boolean; expanded?: boolean; onPlaybackError?: () => void };

export function VideoPreview({ captionHost, playerRef, project, active = false, expanded = false, onPlaybackError }: Props) {
  const localVideo = useRef<HTMLVideoElement>(null);
  const video = playerRef ?? localVideo;
  const [customControls] = useState(() =>
    expanded && typeof window !== "undefined" && document.fullscreenEnabled &&
    window.matchMedia("(pointer: fine)").matches
  );
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(project.videoUrl && failedUrl === project.videoUrl);
  const [brokenPoster, setBrokenPoster] = useState<string>();
  const posterUrl =
    project.posterUrl ||
    (project.kind === "generate" ? `/art/${project.artwork}.svg` : undefined);
  const poster = posterUrl === brokenPoster ? undefined : posterUrl;

  useEffect(() => {
    const player = video.current;
    if (!player || !project.videoUrl) return;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if ((active && !reducedMotion) || expanded) {
      player.play().catch(() => {
        // Keep controls usable if the browser blocks autoplay in the dialog.
        if (!cancelled && !expanded) setFailedUrl(project.videoUrl ?? null);
      });
    } else {
      player.pause();
      if (player.readyState > 0) player.currentTime = 0;
    }
    return () => { cancelled = true; player.pause(); };
  }, [active, expanded, project.videoUrl, video]);

  useEffect(() => {
    if (failed) onPlaybackError?.();
  }, [failed, onPlaybackError]);

  let placeholderText = "Preview artwork · No video yet";
  if (failed) {
    placeholderText = "This video cannot be played";
  } else if (project.kind === "highlights") {
    if (project.status === "Failed") {
      placeholderText = project.errorMessage || "Source video ingestion failed.";
    } else if (project.status === "Preparing") {
      placeholderText = `${project.jobStage || "Downloading source video"} (${project.progress ?? 0}%)`;
    } else {
      placeholderText = "Source video is not available yet.";
    }
  }

  return (
    <div data-playing={playing} className={`media-preview ${expanded ? "is-expanded" : ""}`}>
      {poster && (
        <div
          className="media-backdrop"
          style={{ backgroundImage: `url(${poster})` }}
        />
      )}
      {project.videoUrl && !failed ? (
        <video
          ref={video}
          src={project.videoUrl}
          poster={project.posterUrl}
          muted={!expanded}
          playsInline
          loop={!expanded}
          controls={expanded && !customControls}
          preload="metadata"
          aria-label={project.title}
          onPlaying={expanded ? undefined : () => setPlaying(true)}
          onPause={expanded ? undefined : () => setPlaying(false)}
          onError={() => setFailedUrl(project.videoUrl ?? null)}
          onTimeUpdate={expanded ? undefined : event => {
            const player = event.currentTarget;
            setProgress(player.duration ? player.currentTime / player.duration : 0);
          }}
        />
      ) : (
        <>
          {poster ? (
            // Local poster and blob previews must not pass through image optimization.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt={project.title} onError={() => setBrokenPoster(poster)} />
          ) : null}
          <span
            className="media-placeholder"
            style={
              poster
                ? undefined
                : {
                    top: "50%",
                    bottom: "auto",
                    transform: "translateY(-50%)",
                    fontSize: "13px",
                    paddingInline: "16px",
                  }
            }
          >
            {placeholderText}
          </span>
        </>
      )}
      {captionHost && !failed && <div ref={captionHost} />}
      {customControls && project.videoUrl && !failed && (
        <PlaybackControls key={project.videoUrl} video={video} />
      )}
      {!expanded && project.videoUrl && !failed && (
        <>
          <span className="media-play-hint"><Icon name="play" size={17} /></span>
          <div className="media-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>
        </>
      )}
    </div>
  );
}
