import { useProfile } from "@/src/lib/use-profile";
import { useEffect, useId, useRef } from "react";
import { Icon } from "@/src/components/ui/icon";
import type { WorkspaceView } from "@/src/types/project";

type Props = {
  expanded: boolean;
  onPreferences: () => void;
  onNavigate: (view: WorkspaceView) => void;
};

export function AccountMenu({ expanded, onPreferences, onNavigate }: Props) {
  const { profile, displayName } = useProfile();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || !event.shiftKey || event.code !== "Comma" ||
          event.repeat || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      panel.current?.hidePopover();
      onPreferences();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [onPreferences]);

  function run(action: () => void) {
    panel.current?.hidePopover();
    action();
  }

  return (
    <>
      <button className="rail-account" popoverTarget={id} aria-label="Account menu" data-tip="Account menu">
        <span className="profile-avatar" style={profile.photo ? { backgroundImage: "url(" + profile.photo + ")" } : undefined}>{profile.photo ? null : displayName.slice(0, 2).toUpperCase()}</span>
        {expanded && <><span className="profile-name">{displayName}<small>Local workspace</small></span><Icon name="chevron" size={16} /></>}
      </button>
      <div id={id} popover="auto" ref={panel} className="account-menu" aria-label="Account" role="group">
        <div className="account-heading">{profile.email.trim() || displayName}</div>
        <button onClick={() => run(onPreferences)} data-motion="settings" aria-haspopup="dialog"
          aria-keyshortcuts="Control+Shift+, Meta+Shift+,">
          <Icon name="settings" />Settings<kbd>Ctrl+Shift+,</kbd>
        </button>
        <details name={id}>
          <summary><Icon name="globe" />Language</summary>
          <p>English (US) is the only available language.</p>
        </details>
        <details name={id}>
          <summary><Icon name="help" />Help<Icon name="chevron" size={16} /></summary>
          <p>Paste a YouTube link on Home, confirm your rights and select Generate clips. Check progress in Projects.</p>
          <button onClick={() => run(() => onNavigate("home"))}><Icon name="home" />Home</button>
          <button onClick={() => run(() => onNavigate("projects"))}><Icon name="library" />My projects</button>
        </details>
        <div className="account-section">
          <details name={id}>
            <summary><Icon name="upgrade" />Upgrade plan</summary>
            <p>Paid plans are unavailable in this local workspace.</p>
          </details>
          <details name={id}>
            <summary><Icon name="devices" />Get apps and extensions</summary>
            <p>Cliploom is currently available in your browser only.</p>
          </details>
        </div>
        <div className="account-section">
          <button disabled title="No signed-in account"><Icon name="logout" />Log out</button>
        </div>
      </div>
    </>
  );
}
