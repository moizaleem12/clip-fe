import { useTranscript } from "@/src/lib/use-transcript";
import { ProjectActions } from "./project-actions";
import { useState } from "react";
import { VideoPreview } from "@/src/components/media/video-preview";
import { Icon } from "@/src/components/ui/icon";
import type { Project } from "@/src/types/project";

type Props = {
  project: Project;
  active: boolean;
  onPreview: (active: boolean) => void;
  onOpen: (project: Project) => void;
  onDelete: (project: Project) => void;
  notify: (message: string) => void;
  onReuse: (project: Project) => void;
};

export function ProjectCard({ project, active, onPreview, onOpen, onReuse, onDelete, notify }: Props) {
  const { state } = useTranscript(project.id);
  const transcript = state?.data;
  const [brokenPoster, setBrokenPoster] = useState<string>();
  const [brokenSource, setBrokenSource] = useState<string>();
  const poster = project.posterUrl !== brokenPoster ? project.posterUrl : undefined;
  const ready = project.status === "Ready" || project.status === "Completed";
  const playable = ready && Boolean(project.videoUrl) && project.videoUrl !== brokenSource;
  const previewing = active && playable;

  function startPreview() {
    if (playable && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onPreview(true);
    }
  }

  function open() {
    onPreview(false);
    onOpen(project);
  }

  const source = poster || (project.kind === "generate" ? `/art/${project.artwork}.svg` : undefined);
  const prompt = project.prompt?.trim();
  const label = prompt && !/^https?:/i.test(prompt) ? prompt : project.title;
  const reuse = () => onReuse({ ...project, prompt: prompt || project.source || project.title });

  return (
    <article
      className="project-card preview-card"
      style={source ? { backgroundImage: `url("${source}")` } : undefined}
      onPointerEnter={event => { if (event.pointerType !== "touch") startPreview(); }}
      onPointerLeave={() => onPreview(false)}
      onPointerCancel={() => onPreview(false)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) onPreview(false);
      }}
    >
      <button type="button" className="project-thumbnail" aria-label={`Open ${project.title}, ${project.status}, ${project.duration}`}
        onClick={open} onFocus={event => { if (event.currentTarget.matches(":focus-visible")) startPreview(); }}>
        {source ? (
          // Backend posters are served directly by the media endpoint.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="project-poster" src={source} alt="" onError={() => setBrokenPoster(source)} />
        ) : (
          <span className="project-fallback">
            <Icon name="video" size={24} />
            {project.status === "Failed" ? "Ingestion failed"
              : ready ? (playable ? "Open video" : "Preview unavailable")
              : project.jobStage || "Preparing source video…"}
            {!ready && <small>{project.status === "Preparing" ? `${project.progress ?? 0}%` : project.detail}</small>}
          </span>
        )}
        {previewing && (
          <VideoPreview key={project.videoUrl} project={project} active
            onPlaybackError={() => setBrokenSource(project.videoUrl)} />
        )}
        {!previewing && transcript && transcript.status !== "ready" && (
          <span className="project-duration" style={{ left: 10, right: "auto" }}>
            {transcript.status === "failed" ? "Transcript failed" : "Transcribing · " + (transcript.progress ?? 0) + "%"}
          </span>
        )}
        {!previewing && <span className="project-duration">{project.duration}</span>}
      </button>
      <ProjectActions project={project} onOpen={open} onReuse={reuse} onDelete={onDelete} notify={notify} />
      <div className="project-strip">
        <button type="button" className="project-label" onClick={open} title={label} tabIndex={-1}>
          <span className="project-mini" style={source ? { backgroundImage: `url("${source}")` } : undefined}>
            {!source && <Icon name="video" size={16} />}
          </span>
          <span>{label}</span>
        </button>
        <button type="button" className="project-edit" onClick={reuse} title="Edit prompt" aria-label="Edit prompt">
          <Icon name="pencil" size={17} />
        </button>
      </div>
    </article>
  );
}
