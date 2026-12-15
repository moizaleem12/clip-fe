import { useState } from "react";
import { Dialog } from "@/src/components/ui/dialog";
import { Icon } from "@/src/components/ui/icon";
import { useProfile } from "@/src/lib/use-profile";
import { ratioOptions } from "@/src/lib/composer-options";
import { moods } from "@/src/lib/projects";
import { useClipDefaults } from "@/src/lib/use-clip-defaults";
import { useTheme } from "./use-theme";

const sections = [
  ["Account", "person", "profile photo full name email nickname language"],
  ["Billing", "crown", "subscription credits usage plan"],
  ["Appearance", "sun", "theme light dark"],
  ["Clip defaults", "scissors", "aspect ratio style highlights mood"],
  ["Notifications", "bell", "ready alerts"],
  ["Privacy", "shield", "sidebar recent projects browser storage"],
] as const;

async function resizePhoto(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose a PNG, JPEG or WebP file up to 10 MB.");
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const size = Math.min(image.width, image.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error();
    context.drawImage(image, (image.width-size)/2, (image.height-size)/2, size, size, 0, 0, 160, 160);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    image.close();
  }
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const [selected, select] = useState("Account");
  const [query, search] = useState("");
  const [error, setError] = useState("");
  const { profile, displayName, update, temporary } = useProfile();
  const { dark, toggleTheme } = useTheme();
  const { ratio, mood, save } = useClipDefaults();
  const matches = sections.filter(([name,, keywords]) =>
    (name.toLowerCase() + " " + keywords).includes(query.toLowerCase().trim()));
  const active = matches.find(([name]) => name === selected)?.[0] ?? matches[0]?.[0];

  return (
    <Dialog title="Settings" onClose={onClose}>
      <div className="settings-layout">
        <aside>
          <label className="settings-search">
            <Icon name="search" size={18} />
            <input type="search" placeholder="Search" aria-label="Search settings"
              value={query} onChange={e => search(e.target.value)} />
          </label>
          <nav aria-label="Settings sections">
            {matches.map(([name, icon]) => (
              <button key={name} aria-current={active === name ? "page" : undefined}
                onClick={() => select(name)}>
                <Icon name={icon} size={19} />{name}
              </button>
            ))}
          </nav>
        </aside>
        <section className="settings-panel" key={active} aria-label={active}>
          <h3>{active === "Account" ? "Profile" : active || "No matching settings"}</h3>
          {active === "Account" && <>
            <div className="setting-row">
              <div>Profile photo<p>PNG, JPEG or WebP, up to 10 MB.</p>
                {profile.photo && <button className="text-button" onClick={() => update({photo: ""})}>Remove photo</button>}
              </div>
              <label className="photo-picker" style={{ backgroundImage: profile.photo ? "url(" + profile.photo + ")" : undefined }}>
                {!profile.photo && displayName.slice(0, 2).toUpperCase()}
                <input type="file" aria-label="Upload profile photo" accept="image/png,image/jpeg,image/webp"
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setError("");
                    try { update({ photo: await resizePhoto(file) }); }
                    catch { setError("Choose a valid PNG, JPEG or WebP image up to 10 MB."); }
                  }} />
              </label>
            </div>
            {error && <p role="alert">{error}</p>}
            <label className="setting-row">Full name
              <input type="text" value={profile.name} maxLength={64} onChange={e => update({name: e.target.value})} />
            </label>
            <label className="setting-row">Email
              <input type="email" placeholder="Optional" autoComplete="off" value={profile.email}
                maxLength={254} onChange={e => update({ email: e.target.value })} />
            </label>
            <label className="setting-row">Display name
              <input type="text" placeholder="Cliploom" maxLength={32} value={profile.nickname} onChange={e => update({nickname: e.target.value})} />
            </label>
            <div className="setting-row">Language<span>English (US)</span></div>
            <p>{temporary ? "Storage unavailable. Changes last for this session." : "Your profile is saved only in this browser."}</p>
          </>}
          {active === "Billing" && <>
            <div className="setting-row">Subscription<span>Local workspace</span></div>
            <div className="setting-row">Credit usage<span>Not tracked</span></div>
            <p>Billing is unavailable in this workspace.</p>
          </>}
          {active === "Appearance" && <div className="workspace-settings">
            <fieldset><legend>Theme</legend>
              {(["Light", "Dark"] as const).map(label => {
                const chosen = dark === (label === "Dark");
                return <button key={label} aria-pressed={chosen} onClick={() => !chosen && toggleTheme()}>
                  <Icon name={label === "Light" ? "sun" : "moon"} size={17} />{label}
                </button>;
              })}
            </fieldset>
          </div>}
          {active === "Clip defaults" && <div className="workspace-settings">
            <fieldset><legend>Default aspect ratio</legend>
              {ratioOptions.map(({value}) => <button key={value} aria-pressed={ratio === value} onClick={() => save(value, mood)}>
                <span className="ratio-shape" style={{aspectRatio: value.replace(":", "/")}} />{value}
              </button>)}
            </fieldset>
            <fieldset><legend>Default highlight style</legend>
              {moods.map(value => <button key={value} aria-pressed={mood === value} onClick={() => save(ratio, value)}>{value}</button>)}
            </fieldset>
            <p>You can override these defaults for each project.</p>
          </div>}
          {active === "Notifications" && <label className="setting-row">Show an alert when a source video is ready
            <input type="checkbox" role="switch" checked={profile.notify} onChange={e => update({notify:e.target.checked})} />
          </label>}
          {active === "Privacy" && <label className="setting-row">Show recent projects in the sidebar
            <input type="checkbox" role="switch" checked={profile.recent} onChange={e => update({recent:e.target.checked})} />
          </label>}
        </section>
      </div>
    </Dialog>
  );
}
