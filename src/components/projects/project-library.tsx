import { useState } from "react";
import { Icon } from "@/src/components/ui/icon";
import { videoGenerationEnabled } from "@/src/lib/features";
import type { Project } from "@/src/types/project";
import { ProjectSkeleton } from "./project-skeleton";
import { ProjectCard } from "./project-card";

type Props = {
  projects: Project[];
  state: "loading" | "ready" | "error";
  onRetry: () => void;
  onStart: () => void;
  onOpen: (project: Project) => void;
  onDelete: (project: Project) => void;
  notify: (message: string) => void;
  onReuse: (project: Project) => void;
};

export function ProjectLibrary({ projects, state, onRetry, onStart, onOpen, onReuse, onDelete, notify }: Props) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const visible = videoGenerationEnabled ? projects : projects.filter(p => p.kind === "highlights");
  const search = query.trim().toLowerCase();
  const filtered = visible.filter(project =>
    (filter === "all" || project.kind === filter) && project.title.toLowerCase().includes(search),
  );

  function clearFilters() {
    setQuery("");
    setFilter("all");
  }

  return (
    <section className="project-library" aria-labelledby="projects-title">
      <div className="section-heading">
        <div>
          <h2 id="projects-title">Your projects
            {visible.length > 0 && <span className="projects-count">{visible.length}</span>}
          </h2>
          <p>Track your highlights projects and preview source videos.</p>
        </div>
        {(visible.length > 0 || state === "loading") && (
          <label className="search-field">
            <Icon name="search" size={17} />
            <input disabled={!visible.length} value={query} onChange={event => { setPreviewId(null); setQuery(event.target.value); }}
              placeholder="Search projects…" aria-label="Search projects" />
          </label>
        )}
      </div>
      {videoGenerationEnabled && visible.length > 0 && (
        <div className="library-toolbar">
          <div className="filter-tabs" aria-label="Filter projects">
            {Object.entries({ all: "All projects", highlights: "Highlights", generate: "AI videos" }).map(([id, label]) => (
              <button key={id} aria-pressed={filter === id} className={filter === id ? "selected" : ""}
                onClick={() => setFilter(id)}>
                {label}{id === "all" && <span>{visible.length}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {state === "loading" && !visible.length && (
        <ProjectSkeleton />
      )}
      {state === "error" && (
        <div className="project-feedback" role="alert">
          <span>We couldn’t load {visible.length ? "all your projects" : "your projects"}.</span>
          <button className="text-button" onClick={onRetry}>
            <Icon name="refresh" size={16} /> Try again
          </button>
        </div>
      )}
      {visible.length > 0 && (
        <>
          <div className="project-grid">
            {filtered.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                active={previewId === project.id}
                onPreview={active => setPreviewId(current =>
                  active ? project.id : current === project.id ? null : current
                )}
                onOpen={onOpen}
                onDelete={onDelete}
                notify={notify}
                onReuse={onReuse}
              />
            ))}
          </div>
        </>
      )}
      {state === "ready" && !filtered.length && (
        <div className="empty-state">
          <Icon name={visible.length ? "search" : "library"} size={28} />
          <h3>{visible.length ? "No matching projects" : "No projects yet"}</h3>
          <p>{visible.length ? "Try another search." : "Paste a YouTube link on Home to start your first project."}</p>
          <button className="text-button" onClick={visible.length ? clearFilters : onStart}>
            {visible.length ? "Clear search" : "Go to Home"}
          </button>
        </div>
      )}
    </section>
  );
}
