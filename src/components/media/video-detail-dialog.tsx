"use client";
import { useEffect, useRef, useState } from "react";
import { TranscriptPanel } from "./transcript-panel";
import { VideoPreview } from "./video-preview";
import { Icon } from "@/src/components/ui/icon";
import { FavoriteButton } from "@/src/components/projects/favorite-button";
import type { Project } from "@/src/types/project";
import type { PreviewOrigin } from "@/src/components/generate/studio-video-card";

type Props = { project: Project; origin?: PreviewOrigin; onClose: () => void; onReuse: (project: Project) => void };

const scrollTimers = new WeakMap<HTMLElement, number>();

function showScrollbar(target: EventTarget) {
  if (!(target instanceof HTMLElement)) return;
  window.clearTimeout(scrollTimers.get(target));
  target.dataset.scrolling = "true";
  scrollTimers.set(target, window.setTimeout(() => {
    delete target.dataset.scrolling;
    scrollTimers.delete(target);
  }, 650));
}

export function VideoDetailDialog({ project, origin, onClose, onReuse }: Props) {
  const [captionHost, setCaptionHost] = useState<HTMLDivElement | null>(null);
  const player = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const originTransform = useRef("scale(.96)");
  const [notice, setNotice] = useState("");
  const [brokenPoster, setBrokenPoster] = useState<string>();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    element.showModal();
    const rect = element.getBoundingClientRect();
    if (origin) {
      const dx = origin.x + origin.width / 2 - rect.x - rect.width / 2;
      const dy = origin.y + origin.height / 2 - rect.y - rect.height / 2;
      originTransform.current = `translate(${dx}px, ${dy}px) scale(${Math.max(.3, origin.width / rect.width)})`;
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.animate([{ transform: originTransform.current, opacity: .1 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    return () => { element.close(); previousFocus?.focus({ preventScroll: true }); };
  }, [origin]);

  async function close() {
    if (closing.current) return;
    closing.current = true;
    if (dialog.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await dialog.current.animate([{ transform: "none", opacity: 1 }, { transform: originTransform.current, opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    }
    onClose();
  }

  const media = project.mediaMetadata;
  const prompt = project.prompt?.trim() || project.source;
  const source = project.source && /^https?:\/\//i.test(project.source) ? project.source : null;
  const poster = project.posterUrl !== brokenPoster ? project.posterUrl : null;
  const dimensions = media?.width && media.height ? media.width / media.height : 16 / 9;

  async function copyPrompt() {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice("Copied to clipboard");
    } catch {
      setNotice("Copy unavailable. Select the text instead.");
    }
  }

  return (
    <dialog ref={dialog} onScrollCapture={event => showScrollbar(event.target)} className="video-detail-dialog" aria-labelledby="video-detail-title"
      onCancel={event => { event.preventDefault(); void close(); }}>
      <button className="viewer-close" aria-label="Close video" onClick={() => void close()}>
        <Icon name="close" size={23} />
      </button>
      <div className="video-detail-layout">
        <section className="video-detail-stage" aria-label="Video player"
          onClick={event => { if (event.target === event.currentTarget) void close(); }}>
          <div className="viewer-frame" style={{ aspectRatio: dimensions, width: `min(100%, ${dimensions * 100}cqh)` }}>
            <VideoPreview captionHost={setCaptionHost} playerRef={player} project={project} expanded />
          </div>
        </section>
        <aside className="video-detail-panel">
          <header className="viewer-toolbar">
            {project.videoUrl && (
              <a href={project.videoUrl} download={`${project.title}.mp4`} aria-label="Download source video">
                <Icon name="download" size={18} /> Download
              </a>
            )}
            <FavoriteButton id={project.id} notify={setNotice} />
            {prompt && (
              <button onClick={copyPrompt} title="Copy prompt" aria-label="Copy prompt">
                <Icon name="quote" size={19} />
              </button>
            )}
            {poster && (
              // The source poster is served by the project API.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poster} alt="" onError={() => setBrokenPoster(poster)} />
            )}
          </header>
          <div className="viewer-description">
            <h2 id="video-detail-title">{project.title}</h2>
            {prompt && prompt !== source && prompt !== project.title && (
              <p className="video-full-prompt">{prompt}</p>
            )}
            {source && <a className="viewer-source" href={source} target="_blank" rel="noreferrer">
              <Icon name="link" size={16} />{source}
            </a>}
            {!project.videoUrl && <p>{project.errorMessage || project.jobStage || project.detail}</p>}
          </div>
          {project.kind === "highlights" && project.videoUrl && (project.status === "Ready" || project.status === "Completed") && (
            <TranscriptPanel host={captionHost} key={project.id} projectId={project.id} player={player} />
          )}
          <div className="viewer-bottom">
            <span role="status">{notice}</span>
            <div className="viewer-tags">
              <span>{project.videoUrl ? "Source video" : project.status}</span>
              {media?.height && <span>{media.height}p</span>}
              <span>{project.duration}</span>
              {project.contentStyle && <span>{project.contentStyle}</span>}
            </div>
            <details className="viewer-info">
              <summary>More info <Icon name="help" size={15} /></summary>
              <dl>
                <dt>Created</dt><dd>{project.createdAt}</dd>
                {media && <><dt>Resolution</dt><dd>{media.width} × {media.height}</dd></>}
                {media?.fps && <><dt>Frame rate</dt><dd>{media.fps} fps</dd></>}
                {project.aspectRatio && <><dt>Clip ratio</dt><dd>{project.aspectRatio}</dd></>}
              </dl>
            </details>
            {prompt && (
              <button className="viewer-reuse" onClick={() => onReuse({ ...project, prompt })}>
                <Icon name="pencil" size={18} /> Reuse prompt
              </button>
            )}
          </div>
        </aside>
      </div>
    </dialog>
  );
}
