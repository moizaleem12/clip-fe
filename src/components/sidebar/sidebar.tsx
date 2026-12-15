import { useProfile } from "@/src/lib/use-profile";
import { AccountMenu } from "./account-menu";
import { useEffect } from "react";
import { videoGenerationEnabled } from "@/src/lib/features";
import { Icon } from "@/src/components/ui/icon";
import type { IconName } from "@/src/components/ui/icon";
import type { Project, WorkspaceView } from "@/src/types/project";

const navigation: { id: WorkspaceView; label: string; icon: IconName }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "generate", label: "Generate", icon: "sparkle" },
  { id: "highlights", label: "Highlights", icon: "scissors" },
  { id: "projects", label: "Projects", icon: "library" },
];

type Props = {
  projects: Project[];
  onOpenProject: (project: Project) => void;
  view: WorkspaceView;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onSettings: () => void;
  dark: boolean;
  onToggleTheme: () => void;
};

export function Sidebar({ projects, onOpenProject, view, expanded, onToggle, onNavigate, onSettings, dark, onToggleTheme }: Props) {
  const { profile } = useProfile();
  const visible = projects.filter(project => videoGenerationEnabled || project.kind === "highlights").slice(0, 4);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b" &&
          !document.querySelector('dialog[open], :popover-open') &&
          !(event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input, textarea")))) {
        event.preventDefault();
        if (!event.repeat) onToggle();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [onToggle]);

  const toggleLabel = expanded ? "Collapse sidebar" : "Expand sidebar";
  const mark = <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>;

  return (
    <aside className={`sidebar ${expanded ? "is-expanded" : ""}`} aria-label="Main navigation">
      <div className="rail-header">
        {expanded && (
          <button className="rail-brand" onClick={() => onNavigate("home")} aria-label="Cliploom home">
            {mark}
          </button>
        )}
        <button className="rail-toggle" aria-label={toggleLabel} aria-expanded={expanded}
          onClick={onToggle} aria-keyshortcuts="Control+B Meta+B" data-tip="Expand sidebar   Ctrl B">
          {!expanded && mark}
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <rect x="2" y="3" width="20" height="18" rx="3" />
            <path d="M7 8v8" />
          </svg>
        </button>
      </div>
      <div className="rail-scroll">
        <nav aria-label="Workspace">
          {navigation.filter(item => videoGenerationEnabled || item.id === "home" || item.id === "projects").map(item => (
            <button key={item.id} className={`rail-item ${view === item.id ? "active" : ""}`} aria-current={view === item.id ? "page" : undefined} onClick={() => onNavigate(item.id)} aria-label={item.label} data-tip={item.label} data-motion={item.id}>
              <Icon name={item.icon} size={21} strokeWidth={1.6} /><span>{item.label}</span>
            </button>
          ))}
        </nav>
        {expanded && profile.recent && visible.length > 0 && (
          <section className="rail-recent" aria-label="Recent projects">
            <h2>Recent projects</h2>
            {visible.map(project => (
              <button className="rail-item" key={project.id} title={project.title}
                onClick={() => onOpenProject(project)}>
                <svg className="recent-video" width="19" height="19" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <rect x="2" y="4" width="20" height="16" rx="5" />
                    <path d="M10 8.8 15.5 12 10 15.2Z" strokeLinejoin="round" fill="currentColor" />
                  </svg>
                <span>{project.title}</span>
              </button>
            ))}
            <button className="rail-item recent-all" onClick={() => onNavigate("projects")}>
              <Icon name="chevron" size={19} />
              <span>View all</span>
            </button>
          </section>
        )}
      </div>
      <div className="rail-bottom">
        {expanded && <h2>Account</h2>}
        <button className="rail-item" onClick={onToggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} data-motion="theme" data-tip={dark ? "Switch to light theme" : "Switch to dark theme"}><Icon name={dark ? "sun" : "moon"} size={expanded ? 18 : 21} /><span>{dark ? "Light" : "Dark"}</span></button>
        <AccountMenu expanded={expanded} onPreferences={onSettings} onNavigate={onNavigate} />
      </div>
    </aside>
  );
}

