import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/src/components/ui/icon";
import type { Project } from "@/src/types/project";
import { FavoriteButton } from "./favorite-button";
import "./project-menu.css";

type Props = {
  project: Project;
  onOpen: () => void;
  onReuse: () => void;
  onDelete: (project: Project) => void;
  notify: (message: string) => void;
};

export function ProjectActions({ project, onOpen, onReuse, onDelete, notify }: Props) {
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const menu = popup.current;
    const card = trigger.current?.closest<HTMLElement>(".preview-card");
    if (!open || !menu || !card) return;

    const events = new AbortController();
    const options = { signal: events.signal };
    let timer: number | undefined;
    const cancel = () => window.clearTimeout(timer);
    const close = () => {
      if (menu.matches(":popover-open")) menu.hidePopover();
    };
    // Allow the pointer to cross the gap between the card and the floating menu.
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      cancel();
      timer = window.setTimeout(close, 120);
    };
    for (const target of [card, menu] as HTMLElement[]) {
      target.addEventListener("pointerenter", cancel, options);
      target.addEventListener("pointerleave", leave, options);
    }
    window.addEventListener("scroll", event => {
      if (event.target !== menu) close();
    }, { ...options, capture: true });
    window.addEventListener("resize", close, options);
    return () => {
      cancel();
      events.abort();
    };
  }, [open]);

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(project.prompt || project.source || project.title);
      notify("Prompt copied");
    } catch {
      notify("Could not copy prompt");
    }
  }

  const download = project.videoUrl && (
    <a href={project.videoUrl} download aria-label="Download source video" title="Download source video">
      <Icon name="download" size={17} />
    </a>
  );

  return (
    <div className="project-actions" data-open={open}>
      <FavoriteButton id={project.id} notify={notify} />
      {download}
      <button type="button" aria-label="Copy prompt" title="Copy prompt" onClick={copyPrompt}>
        <Icon name="quote" size={17} />
      </button>
      <button ref={trigger} type="button" popoverTarget={menuId} aria-label="More options" title="More options">
        <Icon name="more" size={18} />
      </button>
      {typeof document !== "undefined" && createPortal(
      <div ref={popup} id={menuId} popover="auto" className="project-menu"
        onBeforeToggle={event => {
          // The browser can paint a popover before the queued toggle event.
          if (event.newState === "open") event.currentTarget.style.visibility = "hidden";
        }}
        onToggle={event => {
        const menu = event.currentTarget;
        const visible = menu.matches(":popover-open");
        setOpen(visible);
        if (!visible || !trigger.current) return;
        const rect = trigger.current.getBoundingClientRect();
        const below = window.innerHeight - rect.bottom - 14;
        const above = rect.top - 14;
        const flip = below < menu.scrollHeight && above > below;
        menu.style.maxHeight = Math.max(above, below) + "px";
        menu.style.right = Math.max(8, window.innerWidth - rect.right) + "px";
        menu.style.top = (flip ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6) + "px";
        menu.style.visibility = "visible";
        if (trigger.current.matches(":focus-visible")) {
          menu.querySelector("button")?.focus({ preventScroll: true });
        }
      }} onClick={event => {
        if ((event.target as Element).closest("button,a")) event.currentTarget.hidePopover();
      }}>
        <FavoriteButton id={project.id} notify={notify} labeled />
        {project.videoUrl && <a href={project.videoUrl} download><Icon name="download" size={18} />Download</a>}
        <button onClick={onOpen}><Icon name="video" size={18} />View details</button>
        <hr />
        <button onClick={copyPrompt}><Icon name="quote" size={18} />Copy prompt</button>
        <button onClick={onReuse}><Icon name="pencil" size={18} />Reuse prompt</button>
        <hr />
        <button className="delete-action" onClick={() => onDelete(project)}><Icon name="trash" size={18} />Delete</button>
      </div>, document.querySelector(".app-shell") ?? document.body)}
    </div>
  );
}
