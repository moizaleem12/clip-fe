import { useEffect, useRef, useState } from "react";
import { deleteProject } from "@/src/lib/api-client";
import type { Project } from "@/src/types/project";

type Props = {
  project: Project;
  onClose: () => void;
  onDeleted: (id: string) => void;
};

export function DeleteProjectDialog({ project, onClose, onDeleted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function confirmDelete() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await deleteProject(project.id);
    } catch {
      setError("Couldn’t delete this project. Please try again later.");
      setPending(false);
      return;
    }
    try { localStorage.removeItem("cliploom.favorite." + project.id); } catch { /* Storage may be disabled. */ }
    onDeleted(project.id);
  }

  return (
    <dialog ref={dialog} className="delete-project" aria-labelledby="delete-heading"
      onCancel={event => { if (pending) event.preventDefault(); else onClose(); }}>
      <h2 id="delete-heading">Delete project?</h2>
      <p>“{project.title}” will be permanently removed from your projects. This cannot be undone.</p>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button disabled={pending} onClick={onClose}>Cancel</button>
        <button disabled={pending} onClick={confirmDelete}>{pending ? "Deleting…" : "Delete"}</button>
      </footer>
    </dialog>
  );
}
