import { useEffect, useRef, useState } from "react";
import { ApiClientError, projectUploadPath, uploadProjectVideo } from "@/src/lib/api-client";
import { mapBackendProjectToUi } from "@/src/lib/project-mapper";
import type { Project } from "@/src/types/project";
import { Button } from "@/src/components/ui/button";

export type UploadTarget = {
  projects: Project[];
  add: (project: Project) => void;
  viewProjects: () => void;
};

function errorText(error: unknown) {
  if (!(error instanceof ApiClientError)) return "Upload failed. Please try again.";
  if (error.status === 413) return "This video is too large. Choose a smaller file.";
  if (error.status === 415) return "The server does not support this video format.";
  if ([404, 405].includes(error.status)) return "Video uploads are unavailable on this server.";
  if (error.code === "network_error") return "Connection lost. Check Projects before retrying.";
  return error.message;
}

export function VideoUpload({ file, ready, target }: { file: File; ready: boolean; target?: UploadTarget }) {
  const request = useRef<AbortController | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState<Project>();
  useEffect(() => () => request.current?.abort(), []);

  async function upload() {
    if (!target || !confirmed || !ready || request.current || created) return;
    const controller = new AbortController();
    request.current = controller;
    setSending(true);
    setNotice("");
    try {
      const result = await uploadProjectVideo(file, controller.signal);
      if (controller.signal.aborted) return;
      const project = mapBackendProjectToUi(result);
      target.add(project);
      setCreated(project);
    } catch (error) {
      if (!controller.signal.aborted) setNotice(errorText(error));
    } finally {
      if (request.current === controller && !controller.signal.aborted) {
        request.current = null;
        setSending(false);
      }
    }
  }

  function cancel() {
    request.current?.abort();
    request.current = null;
    setSending(false);
    setNotice("Upload canceled. Your preview is still available.");
  }

  if (!target || !projectUploadPath()) {
    return <p>Local preview only. Video uploads are not available yet.</p>;
  }

  if (created) {
    const job = target.projects.find(item => item.id === created.id) ?? created;
    return (
      <div className="video-upload">
        <div role="status">
          <strong>{job.status}</strong>
          <p>{job.errorMessage || job.jobStage || job.detail}</p>
          {job.status === "Preparing" && <progress aria-label="Processing video" max={100} value={job.progress} />}
        </div>
        <Button type="button" onClick={target.viewProjects}>View projects</Button>
      </div>
    );
  }

  return (
    <div className="video-upload">
      {sending ? <>
        <div role="status">Uploading video…<progress aria-label="Uploading video" /></div>
        <Button type="button" variant="secondary" onClick={cancel}>Cancel upload</Button>
      </> : <>
        <p>The full source video will be uploaded. Edits stay in this preview.</p>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
          I have permission to upload and process this video.
        </label>
        <Button type="button" disabled={!confirmed || !ready} onClick={upload}>
          {notice ? "Retry upload" : "Upload video"}
        </Button>
        {notice && <p role="status">{notice}</p>}
      </>}
    </div>
  );
}
