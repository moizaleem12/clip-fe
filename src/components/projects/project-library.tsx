import { videoGenerationEnabled } from "@/src/lib/features";
import { useState } from "react";
import { Icon } from "@/src/components/ui/icon";
import { ProjectCard } from "./project-card";
import type { Project, WorkspaceView } from "@/src/types/project";
export function ProjectLibrary({
  projects,
  view,
  onOpen,
  onViewAll,
}: {
  projects: Project[];
  view: WorkspaceView;
  onOpen: (project: Project) => void;
  onViewAll: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const visible = videoGenerationEnabled ? projects : projects.filter(p => p.kind === "highlights");
  const filtered = visible.filter(
    (project) =>
      ((view !== "highlights" && view !== "generate") ||
        project.kind === view) &&
      (filter === "all" || project.kind === filter) &&
      project.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="project-library" aria-labelledby="projects-title">
      <div className="section-heading">
        <div>
          <h2 id="projects-title">
            {view === "home" ? "Your creative corner" : "Your projects"}
          </h2>
          <p>Track your highlights projects and preview source videos.</p>
        </div>
        {view === "home" && (
          <button className="text-button" onClick={onViewAll}>
            View all projects <Icon name="grid" size={16} />
          </button>
        )}
      </div>
      <div className="library-toolbar">
        {videoGenerationEnabled ? (
        <div className="filter-tabs" aria-label="Filter projects">
          {[
            { id: "all", label: "All projects" },
            { id: "highlights", label: "Highlights" },
            { id: "generate", label: "AI videos" },
          ].map((tab) => (
            <button
              key={tab.id}
              aria-pressed={filter === tab.id}
              className={filter === tab.id ? "selected" : ""}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
              {tab.id === "all" && (
                <span>
                  {
                    projects.filter(
                      (p) =>
                        view === "home" ||
                        view === "projects" ||
                        p.kind === view,
                    ).length
                  }
                </span>
              )}
            </button>
          ))}
        </div>
        ) : (
          <span>{visible.length} {visible.length === 1 ? "project" : "projects"}</span>
        )}
        <label className="search-field">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects…"
            aria-label="Search projects"
          />
        </label>
      </div>
      <div className="project-grid">
        {filtered.map((project) => (
          <ProjectCard key={project.id} project={project} onOpen={onOpen} />
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Icon name="search" size={28} />
          <h3>No projects found</h3>
          <p>{query ? "Try another search." : "Paste a YouTube link on Home to start your first project."}</p>
          {(query || filter !== "all") && (
          <button
            className="text-button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            Clear search
          </button>
          )}
        </div>
      )}
    </section>
  );
}
