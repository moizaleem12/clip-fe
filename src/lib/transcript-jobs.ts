import { ApiClientError, getTranscript, startTranscription } from "@/src/lib/api-client";
import { subscribeToTranscript } from "./project-events";
import type { Transcript } from "@/src/types/api";
import type { Project } from "@/src/types/project";

export type TranscriptState = {
  data?: Transcript;
  loading?: boolean;
  error?: string;
};

const key = (id: string) => "cliploom.transcribe." + id;

function remember(id: string, phase?: "waiting" | "started") {
  try {
    if (phase) sessionStorage.setItem(key(id), phase);
    else sessionStorage.removeItem(key(id));
  } catch { /* The current tab can still track jobs without storage. */ }
}

// One owner for automatic and manual requests, independent of the open viewer.
export class TranscriptJobs {
  private states = new Map<string, TranscriptState>();
  private listeners = new Set<() => void>();
  private waiting = new Set<string>();
  private running = new Map<string, AbortController>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  get(id: string) { return this.states.get(id); }

  private update(id: string, state: TranscriptState) {
    this.states.set(id, state);
    this.listeners.forEach(listener => listener());
  }

  created(project: Project) {
    if (project.kind !== "highlights" || !project.rightsConfirmed || !project.source) return;
    this.waiting.add(project.id);
    remember(project.id, "waiting");
    this.observe(project);
  }

  observe(project: Project) {
    const { id, status } = project;
    if (project.kind !== "highlights" || this.running.has(id) || this.states.has(id)) return;
    let phase = this.waiting.has(id) ? "waiting" : null;
    try { phase ??= sessionStorage.getItem(key(id)); } catch { /* Storage disabled. */ }
    if (!phase || status === "Preparing") return;
    this.waiting.delete(id);
    if (status !== "Ready" || !project.videoUrl) {
      remember(id);
      return;
    }
    void this.load(id, phase === "waiting");
  }

  async load(id: string, generate = false) {
    if (this.running.has(id)) return;
    const controller = new AbortController();
    const { signal } = controller;
    this.running.set(id, controller);
    this.update(id, { loading: true });
    if (generate) remember(id, "started");

    const finish = (state: TranscriptState) => {
      if (signal.aborted) return;
      this.running.delete(id);
      controller.abort();
      remember(id);
      this.update(id, state);
    };
    const receive = (data: Transcript) => {
      if (signal.aborted) return;
      if (data.status === "ready" || data.status === "failed") finish({ data });
      else this.update(id, { data });
    };

    try {
      const data = await (generate ? startTranscription : getTranscript)(id, signal);
      receive(data);
      if (signal.aborted) return;
      remember(id, "started");
      const close = subscribeToTranscript(id, receive, () => {
        finish({ error: "Live updates disconnected. Check the transcript status." });
      });
      signal.addEventListener("abort", close, { once: true });
    } catch (error) {
      if (!generate && error instanceof ApiClientError && error.status === 404) finish({});
      else finish({ error: "Couldn’t confirm transcription status. Please check again." });
    }
  }

  remove(id: string) {
    this.running.get(id)?.abort();
    this.running.delete(id);
    this.states.delete(id);
    this.waiting.delete(id);
    remember(id);
  }

  dispose() {
    this.running.forEach(controller => controller.abort());
    this.running.clear();
    this.states.clear();
    this.waiting.clear();
  }
}
