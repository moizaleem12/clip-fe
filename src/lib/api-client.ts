import type {
  BackendErrorResponse,
  BackendProject,
  CreateProjectRequest,
  CreateProjectResponse,
  HealthResponse,
  ListProjectsResponse,
  Transcript,
} from "@/src/types/api";

const DEFAULT_API_BASE_URL = "http://localhost:8000";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status = 0, code = "api_error", details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function extractErrorMessage(payload: BackendErrorResponse | null, status: number): {
  message: string;
  code: string;
  details?: unknown;
} {
  const error = payload?.error;
  const details = error?.details ?? payload?.detail;
  const message = Array.isArray(details)
    ? details.find(item => typeof item?.msg === "string")?.msg
    : details;
  return {
    message: (typeof message === "string" && message) ||
      (typeof error?.message === "string" && error.message) ||
      `Request failed with status ${status}.`,
    code: error?.code || "http_error",
    details,
  };
}

export function isProject(value: unknown): value is BackendProject {
  const p = value as Partial<BackendProject> | null;
  return typeof p?.id === "string" && !!p.id && typeof p.title === "string" &&
    (p.kind === "highlights" || p.kind === "generate") &&
    typeof p.created_at === "string" && typeof p.aspect_ratio === "string" &&
    typeof p.content_style === "string" &&
    ["draft", "pending", "processing", "ready", "failed"].includes(p.status ?? "") &&
    (p.source_video_url == null || typeof p.source_video_url === "string") &&
    (p.poster_url == null || typeof p.poster_url === "string");
}

async function requestJson<T>(path: string, validate: (body: T) => boolean, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiClientError(
      "Could not reach the Cliploom backend API. Make sure the FastAPI server is running.",
      0,
      "network_error",
    );
  }

  let parsedBody: unknown = null;
  try {
    parsedBody = await response.json();
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    const { message, code, details } = extractErrorMessage(
      parsedBody as BackendErrorResponse | null,
      response.status,
    );
    throw new ApiClientError(message, response.status, code, details);
  }

  if (!parsedBody || !validate(parsedBody as T)) {
    throw new ApiClientError("Unexpected API response.", response.status, "invalid_response");
  }
  return parsedBody as T;
}

export function checkHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/v1/health", body => typeof body.status === "string");
}

export function listProjects(signal?: AbortSignal): Promise<ListProjectsResponse> {
  return requestJson<ListProjectsResponse>("/api/v1/projects", body =>
    Array.isArray(body.projects) && body.projects.every(isProject) && Number.isInteger(body.total),
    { signal },
  );
}

export function getProject(projectId: string, signal?: AbortSignal): Promise<BackendProject> {
  return requestJson<BackendProject>(
    `/api/v1/projects/${encodeURIComponent(projectId)}`,
    isProject,
    { signal },
  );
}

export function createProject(payload: CreateProjectRequest): Promise<CreateProjectResponse> {
  return requestJson<CreateProjectResponse>("/api/v1/projects", body => isProject(body.project) && typeof body.message === "string", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: string): Promise<void> {
  const response = await fetch(getApiBaseUrl() + "/api/v1/projects/" + encodeURIComponent(id), {
    method: "DELETE",
    signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 204) throw new ApiClientError("Could not delete project.", response.status);
}

export function validTranscript(body: Transcript, id: string) {
  return body.project_id === id && typeof body.stage === "string" &&
    ["queued", "extracting_audio", "transcribing", "ready", "failed"].includes(body.status) &&
    (body.progress === undefined || Number.isFinite(body.progress)) &&
    (body.text == null || typeof body.text === "string") &&
    (body.error_message == null || typeof body.error_message === "string") &&
    (body.segments === undefined || (Array.isArray(body.segments) && body.segments.every(cue =>
      cue && Number.isInteger(cue.id) && Number.isFinite(cue.start) && cue.start >= 0 &&
      Number.isFinite(cue.end) && cue.end >= cue.start && typeof cue.text === "string"
    )));
}

export function getTranscript(id: string, signal?: AbortSignal) {
  return requestJson<Transcript>(`/api/v1/projects/${encodeURIComponent(id)}/transcript`,
    body => validTranscript(body, id), { signal });
}

export function startTranscription(id: string, signal?: AbortSignal) {
  return requestJson<Transcript>(`/api/v1/projects/${encodeURIComponent(id)}/transcribe`,
    body => validTranscript(body, id), { method: "POST", signal });
}

// CLIP-49 will supply the multipart route. Keep uploads opt-in until it is confirmed.
export function projectUploadPath() {
  const path = process.env.NEXT_PUBLIC_PROJECT_UPLOAD_PATH?.trim();
  return path && /^\/api\/v1\/projects\/[\w/-]+$/.test(path) ? path : null;
}

export async function uploadProjectVideo(file: File, signal: AbortSignal): Promise<BackendProject> {
  const path = projectUploadPath();
  if (!path) throw new ApiClientError("Video uploads are unavailable.");
  if (!file.size || !["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
    throw new ApiClientError("Choose a non-empty MP4, MOV or WebM video.");
  }
  const body = new FormData();
  body.append("file", file);
  body.append("rights_confirmed", "true");
  const response = await requestJson<{ project: BackendProject }>(path, data =>
    isProject(data.project) && data.project.kind === "highlights" && data.project.status !== "draft",
    { method: "POST", body, signal, redirect: "error" },
  );
  return response.project;
}
