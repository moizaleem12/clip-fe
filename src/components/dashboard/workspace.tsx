"use client";
import "./toast.css";
import { TranscriptContext } from "@/src/lib/use-transcript";
import { TranscriptJobs } from "@/src/lib/transcript-jobs";
import { useProfile } from "@/src/lib/use-profile";
import { videoGenerationEnabled } from "@/src/lib/features";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useTheme } from "./use-theme";
import { Sidebar } from "@/src/components/sidebar/sidebar";

import { PromptComposer } from "@/src/components/composer/prompt-composer";
import { DeleteProjectDialog } from "@/src/components/projects/delete-project-dialog";
import { ProjectLibrary } from "@/src/components/projects/project-library";
import { GenerateStudio } from "@/src/components/generate/generate-studio";
import { VideoDetailDialog } from "@/src/components/media/video-detail-dialog";
import type { PreviewOrigin } from "@/src/components/generate/studio-video-card";
import { SettingsDialog } from "./settings-dialog";
import { Icon } from "@/src/components/ui/icon";
import { ApiClientError, checkHealth, createProject, listProjects } from "@/src/lib/api-client";
import {
  isProjectIngestionActive,
  mapBackendProjectToUi,
  toCreateProjectRequest,
} from "@/src/lib/project-mapper";
import { subscribeToProject } from "@/src/lib/project-events";
import type { BackendProject } from "@/src/types/api";
import type { CreationMode, Project, WorkspaceView } from "@/src/types/project";

export function Workspace({ initialView }: { initialView: "home" | "projects" }) {
  const [view, setView] = useState<WorkspaceView>(initialView);
  const [mode, setMode] = useState<CreationMode>("highlights");
  const { dark, toggleTheme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [transcripts] = useState(() => new TranscriptJobs());
  useEffect(() => () => transcripts.dispose(), [transcripts]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [selected, setSelected] = useState<Project | null>(null);
  const { profile } = useProfile();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<{ message: string } | null>(null);
  const showNotice = useCallback((message: string) => setNotice({ message }), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const [previewOrigin, setPreviewOrigin] = useState<PreviewOrigin>();
  const [promptRequest, setPromptRequest] = useState({ text: "", key: 0 });
  const creatingRef = useRef(false);

  useEffect(() => {
    function restoreView() {
      const params = new URLSearchParams(window.location.search);
      setView(params.get("view") === "projects" ? "projects" : "home");
      setSelected(null);
      setExpanded(false);
    }
    window.addEventListener("popstate", restoreView);
    return () => window.removeEventListener("popstate", restoreView);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadProjects() {
      try {
        const response = await listProjects(signal);
        if (signal.aborted) return;
        const mapped = response.projects.map(mapBackendProjectToUi);
        // Preserve creations and live updates received during the initial request.
        setProjects(current => {
          const existing = new Set(current.map(project => project.id));
          return [...current, ...mapped.filter(project => !existing.has(project.id))];
        });
        setListState("ready");
      } catch {
        if (!signal.aborted) setListState("error");
      }
    }

    // Strict Mode cleans up its first effect before this microtask runs.
    queueMicrotask(() => {
      if (signal.aborted) return;
      void loadProjects();
      if (attempt === 0) {
        void checkHealth().catch(() => null).then(health => {
          if (!signal.aborted && health && health.status !== "ok") showNotice("Service temporarily unavailable.");
        });
      }
    });
    return () => controller.abort();
  }, [attempt, showNotice]);

  function retryProjects() {
    setListState("loading");
    setAttempt(value => value + 1);
  }

  const receiveProject = useEffectEvent((item: BackendProject) => {
    const next = mapBackendProjectToUi(item);
    setProjects(current => current.map(p => p.id === next.id ? next : p));
    setSelected(current => current?.id === next.id ? next : current);
    if (next.status === "Ready" && profile.notify) {
      showNotice("Source video ready for playback: " + next.title);
    } else if (next.status === "Failed") {
      showNotice(next.errorMessage || "Ingestion failed for " + next.title);
    }
  });

  const subscriptions = useRef(new Map<string, () => void>());
  useEffect(() => {
    const running = subscriptions.current;
    return () => {
      running.forEach(close => close());
      running.clear();
    };
  }, []);

  useEffect(() => {
    const running = subscriptions.current;
    projects.forEach(project => transcripts.observe(project));
    const active = new Set(projects.filter(isProjectIngestionActive).map(p => p.id));
    for (const [id, close] of running) {
      if (!active.has(id)) {
        close();
        running.delete(id);
      }
    }
    for (const id of active) {
      if (running.has(id)) continue;
      const close = subscribeToProject(id, item => receiveProject(item), () => {
        showNotice("Live updates unavailable. Refresh the page to reconnect.");
      });
      running.set(id, close);
    }
  }, [projects, showNotice, transcripts]);

  function openProject(project: Project, origin?: PreviewOrigin) {
    setPreviewOrigin(origin);
    setSelected(project);
  }

  function reusePrompt(project: Project) {
    setSelected(null);
    setMode(project.kind);
    navigate(videoGenerationEnabled ? "generate" : "home");
    setPromptRequest(current => ({ text: project.prompt || "", key: current.key + 1 }));
    showNotice("Prompt loaded. Adjust it in the composer.");
  }

  function importVideo() {
    showNotice("Local video uploads are not supported yet. Paste a video URL or create a draft instead.");
  }

  function navigate(next: WorkspaceView) {
    window.scrollTo(0, 0);
    const url = new URL(window.location.href);
    if (next === "projects") url.searchParams.set("view", "projects");
    else url.searchParams.delete("view");
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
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
      transcripts.created(created);
      addProject(created);
      if (nextView) {
        setPromptRequest({ text: "", key: 0 });
        navigate(nextView);
      }
      showNotice(
        response.project.job_status === "queued"
          ? "Project saved and queued for source video download."
          : "Draft created and saved to backend.",
      );
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Failed to create project in the backend API.";
      showNotice(message);
      throw err instanceof Error ? err : new Error(message);
    } finally {
      creatingRef.current = false;
    }
  }

  function addProject(created: Project) {
    setProjects(current => [created, ...current.filter(p => p.id !== created.id)]);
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
      <TranscriptContext.Provider value={transcripts}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Sidebar projects={projects} onOpenProject={project => { setExpanded(false); openProject(project); }} view={view} expanded={expanded} onToggle={() => setExpanded(!expanded)} onNavigate={navigate} onSettings={() => setSettingsOpen(true)} dark={dark} onToggleTheme={toggleTheme} />
      <div className="workspace-main">

        <main id="main" aria-busy={listState === "loading"} className={showStudio ? "generate-page-wrap" : (view === "projects" ? "projects-page" : "prompt-home")}>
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
            <ProjectLibrary
              onDelete={setDeleting}
              notify={showNotice}
              projects={projects}
              state={listState}
              onRetry={retryProjects}
              onOpen={openProject}
              onStart={() => navigate("home")}
              onReuse={reusePrompt}
            />
          ) : (
            <section className="creation-stage" aria-labelledby="home-title">
              <div className="composer-heading"><p>cliploom<span>.</span></p><h1 id="home-title">AI Highlights</h1></div>
              <PromptComposer key={promptRequest.key} initialPrompt={promptRequest.text} mode={mode} onModeChange={setMode} onSave={saveProject}
                uploadTarget={{ projects, add: addProject, viewProjects: () => navigate("projects") }} />
            </section>
          )}
        </main>
      </div>
      {deleting && <DeleteProjectDialog project={deleting} onClose={() => setDeleting(null)}
        onDeleted={id => {
          transcripts.remove(id);
          setProjects(current => current.filter(project => project.id !== id));
          setDeleting(null);
          showNotice("Project deleted");
        }} />}
      {selected && <VideoDetailDialog project={selected} origin={previewOrigin} onClose={() => setSelected(null)} onReuse={reusePrompt} />}
      </TranscriptContext.Provider>
      {settingsOpen && (
        <SettingsDialog onClose={() => setSettingsOpen(false)} />
      )}
      {notice && <div className="toast" role="status">{notice.message}<button className="icon-button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><Icon name="close" size={17} /></button></div>}
    </div>
  );
}


