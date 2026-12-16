import { getApiBaseUrl, isProject } from "@/src/lib/api-client";
import type { BackendProject } from "@/src/types/api";

export function subscribeToProject(
  id: string,
  onProject: (project: BackendProject) => void,
  onUnavailable: () => void,
) {
  const url = getApiBaseUrl() + "/api/v1/projects/" + encodeURIComponent(id) + "/events";
  const stream = new EventSource(url);
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    stream.close();
  }

  function receive(event: MessageEvent<string>) {
    if (closed) return;
    let project: unknown;
    try {
      project = JSON.parse(event.data);
    } catch {
      return;
    }
    if (!isProject(project) || project.id !== id) return;
    if (event.type !== "project_update" ||
        project.status === "ready" || project.status === "failed" ||
        project.job_status === "ready" || project.job_status === "failed") {
      close();
    }
    onProject(project);
  }

  stream.addEventListener("project_update", receive);
  stream.addEventListener("project_ready", receive);
  stream.addEventListener("project_failed", receive);
  stream.onerror = () => {
    // EventSource retries transient failures automatically while CONNECTING.
    if (!closed && stream.readyState === EventSource.CLOSED) {
      close();
      onUnavailable();
    }
  };
  return close;
}
