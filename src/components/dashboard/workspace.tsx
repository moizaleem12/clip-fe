"use client";
import { useProfile } from "@/src/lib/use-profile";
import { videoGenerationEnabled } from "@/src/lib/features";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTheme } from "./use-theme";
import { Sidebar } from "@/src/components/sidebar/sidebar";

import { PromptComposer } from "@/src/components/composer/prompt-composer";
import { ProjectLibrary } from "@/src/components/projects/project-library";
import { GenerateStudio } from "@/src/components/generate/generate-studio";
import { VideoDetailDialog } from "@/src/components/media/video-detail-dialog";
import type { PreviewOrigin } from "@/src/components/generate/studio-video-card";
import { SettingsDialog } from "./settings-dialog";
import { Icon } from "@/src/components/ui/icon";
import { ApiClientError, checkHealth, createProject, getProject, listProjects } from "@/src/lib/api-client";
import {
  isProjectIngestionActive,
  mapBackendProjectToUi,
  toCreateProjectRequest,
} from "@/src/lib/project-mapper";
import type { CreationMode, Project, WorkspaceView } from "@/src/types/project";

export function Workspace() {
  const [view, setView] = useState<WorkspaceView>("home");
  const [mode, setMode] = useState<CreationMode>("highlights");
  const { dark, toggleTheme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [selected, setSelected] = useState<Project | null>(null);
  const { profile } = useProfile();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [previewOrigin, setPreviewOrigin] = useState<PreviewOrigin>();
  const [promptRequest, setPromptRequest] = useState({ text: "", key: 0 });
  const creatingRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setIsLoadingProjects(true);
      try {
        const [health, response] = await Promise.all([
          checkHealth().catch(() => null),
          listProjects(),
        ]);
        if (!active) return;

        if (health?.status !== "ok") {
          setNotice("Backend API reported a non-healthy status.");
        }
        const mapped = response.projects.map(mapBackendProjectToUi);
        // A creation can finish before the initial list request.
        setProjects(current => {
          const existing = new Set(current.map(project => project.id));
          return [...current, ...mapped.filter(project => !existing.has(project.id))];
        });
      } catch (err) {
        if (!active) return;
        setNotice(
          err instanceof ApiClientError
            ? err.message
            : "Could not load projects from the backend API.",
        );
      } finally {
        if (active) {
          setIsLoadingProjects(false);
        }
      }
    }

    // Strict Mode cleans up its first effect before this microtask runs.
    queueMicrotask(() => { if (active) void loadInitialData(); });
    return () => {
      active = false;
    };
  }, []);

  // Progress changes should not restart timers or interrupt other active jobs.
  const notifyReady = useEffectEvent((title: string) => {
    if (profile.notify) setNotice("Source video ready for playback: " + title);
  });
  const activeIds = projects.filter(isProjectIngestionActive).map(project => project.id);
  const pollers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const running = pollers.current;
    return () => {
      running.forEach(controller => controller.abort());
      running.clear();
    };
  }, []);

  useEffect(() => {
    const running = pollers.current;
    for (const [id, controller] of running) {
      if (!activeIds.includes(id)) {
        controller.abort();
        running.delete(id);
      }
    }

    for (const id of activeIds) {
      if (running.has(id)) continue;
      const controller = new AbortController();
      running.set(id, controller);
      const { signal } = controller;
      let delay = 1500;
      let timer: ReturnType<typeof setTimeout>;

      async function poll(load: (id: string, signal: AbortSignal) => ReturnType<typeof getProject>) {
        try {
          const item = await load(id, signal);
          if (signal.aborted) return;
          const next = mapBackendProjectToUi(item);
          setProjects(current => current.map(p => p.id === id ? next : p));
          setSelected(current => current?.id === id ? next : current);
          if (!isProjectIngestionActive(next)) {
            if (next.status === "Ready") {
              notifyReady(next.title);
            } else if (next.status === "Failed") {
              setNotice(next.errorMessage || "Ingestion failed for " + next.title);
            }
            return;
          }
          delay = 1500;
        } catch (error) {
          if (signal.aborted) return;
          if (error instanceof ApiClientError && error.status === 404) {
            setProjects(current => current.filter(p => p.id !== id));
            setSelected(current => current?.id === id ? null : current);
            setNotice(error.message);
            return;
          }
          delay = Math.min(delay * 2, 15000);
        }
        timer = setTimeout(() => poll(getProject), delay);
      }

      timer = setTimeout(() => poll(getProject), delay);
      signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    }
  }, [activeIds]);

  function openProject(project: Project, origin?: PreviewOrigin) {
    setPreviewOrigin(origin);
    setSelected(project);
  }

  function reusePrompt(project: Project) {
    setSelected(null);
    setMode(project.kind);
    navigate(videoGenerationEnabled ? "generate" : "home");
    setPromptRequest(current => ({ text: project.prompt || "", key: current.key + 1 }));
    setNotice("Prompt loaded. Adjust it in the composer.");
  }

  function importVideo() {
    setNotice("Local video uploads are not supported yet. Paste a video URL or create a draft instead.");
  }

  function navigate(next: WorkspaceView) {
    window.scrollTo(0, 0);
    setView(next);
    if (next === "highlights" || next === "generate") setMode(next);
    setExpanded(false);
  }

  async function persistProject(draft: Project, nextView?: WorkspaceView): Promise<void> {
    if (creatingRef.current) {
      throw new Error("A project submission is already in progress.");
    }
    creatingRef.current = true;

    try {
      const requestPayload = toCreateProjectRequest({
        title: draft.title,
        kind: draft.kind,
        sourceUrl: draft.source,
        rightsConfirmed: draft.rightsConfirmed,
        ratio: draft.aspectRatio ?? "9:16",
        mood: draft.contentStyle ?? "Auto",
        prompt: draft.prompt,
      });
      const response = await createProject(requestPayload);
      const created = mapBackendProjectToUi(response.project);
      setProjects(current => [created, ...current.filter(p => p.id !== created.id)]);
      if (nextView) {
        setPromptRequest({ text: "", key: 0 });
        navigate(nextView);
      }
      setNotice(
        response.project.job_status === "queued"
          ? "Project saved and queued for source video download."
          : "Draft created and saved to backend.",
      );
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Failed to create project in the backend API.";
      setNotice(message);
      throw err instanceof Error ? err : new Error(message);
    } finally {
      creatingRef.current = false;
    }
  }

  async function saveProject(project: Project) {
    await persistProject(
      project,
      project.kind === "generate" ? "generate" : "projects",
    );
  }

  async function handleStudioGenerate(project: Project) {
    await persistProject(project);
  }

  const showStudio = videoGenerationEnabled && view === "generate";

  return (
    <div className={`app-shell ${dark ? "dark" : ""} ${expanded ? "nav-expanded" : ""}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Sidebar projects={projects} onOpenProject={project => { setExpanded(false); openProject(project); }} view={view} expanded={expanded} onToggle={() => setExpanded(!expanded)} onNavigate={navigate} onSettings={() => setSettingsOpen(true)} dark={dark} onToggleTheme={toggleTheme} />
      <div className="workspace-main">

        <main id="main" aria-busy={isLoadingProjects} className={showStudio ? "generate-page-wrap" : (view === "projects" ? "projects-page" : "prompt-home")}>
          {showStudio ? (
            <GenerateStudio
              projects={projects}
              onOpen={openProject}
              onGenerate={handleStudioGenerate}
              onImport={importVideo}
              onReuse={reusePrompt}
              promptRequest={promptRequest}
              mode={mode}
              onModeChange={setMode}
            />
          ) : view === "projects" ? (
            <ProjectLibrary projects={projects} view="projects" onOpen={openProject} onViewAll={() => setView("projects")} />
          ) : (
            <section className="creation-stage" aria-labelledby="home-title">
              <div className="composer-heading"><p>cliploom<span>.</span></p><h1 id="home-title">AI Highlights</h1></div>
              <PromptComposer key={promptRequest.key} initialPrompt={promptRequest.text} mode={mode} onModeChange={setMode} onSave={saveProject} />
            </section>
          )}
        </main>
      </div>
      {selected && <VideoDetailDialog project={selected} origin={previewOrigin} onClose={() => setSelected(null)} onReuse={reusePrompt} />}
      {settingsOpen && (
        <SettingsDialog onClose={() => setSettingsOpen(false)} />
      )}
      {notice && <div className="toast" role="status"><Icon name="check" size={18} />{notice}<button className="icon-button" aria-label="Dismiss notification" onClick={() => setNotice("")}><Icon name="close" size={17} /></button></div>}
    </div>
  );
}


