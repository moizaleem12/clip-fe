import { useState } from "react";
import { Icon } from "@/src/components/ui/icon";
import { SelectMenu } from "@/src/components/ui/select-menu";

const options = (items: string[]) => items.map(value => ({ value, label: value }));
export const initialRecipe = {
  language: "Auto", genre: "Auto", length: "Auto", prompt: "", clipping: true,
  captions: true, caption: "Bold", headline: "", style: "Classic", brand: "",
  zoom: false, enhance: false, fit: "cover" as "cover" | "contain",
};
export type Recipe = typeof initialRecipe;
type Props = { value: Recipe; change: (patch: Partial<Recipe>) => void };

export function SourceOptions({ value, change }: Props) {
  return <div className="source-options">
    <div>Speech language <SelectMenu label="Speech language" value={value.language}
      options={options(["Auto", "English", "Urdu", "Hindi", "Spanish", "Arabic"])}
      onChange={language => change({ language })} /></div>
    <div>Genre <SelectMenu label="Genre" value={value.genre}
      options={options(["Auto", "Podcast", "Interview", "Sports", "Gaming", "Education", "Entertainment"])}
      onChange={genre => change({ genre })} /></div>
  </div>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (active: boolean) => void }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked}
    className="recipe-switch" onClick={() => onChange(!checked)} />;
}

export function RecipeSettings({ value, change }: Props) {
  const [saved, setSaved] = useState<{name: string; recipe: Recipe}[]>([]);
  const [name, setName] = useState("Clip long video");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState("");
  const presets = [
    { name: "Clip long video", recipe: initialRecipe },
    { name: "Podcast", recipe: { ...initialRecipe, genre: "Podcast", length: "60s", caption: "Marker" } },
    { name: "Quick cuts", recipe: { ...initialRecipe, length: "30s", caption: "Pop", zoom: true } },
    ...saved,
  ];
  return <>
    <section className="preview-panel recipe-bar">
      <strong>Recipe</strong>
      <SelectMenu label="Recipe" value={name} options={presets.map(item => ({value:item.name, label:item.name, icon:"video"}))}
        onChange={next => { setName(next); change(presets.find(item => item.name === next)!.recipe); }} />
      <button type="button" onClick={() => setSaving(!saving)}>{saving ? "Cancel" : "Save as new"}</button>
      {saving && <form onSubmit={event => {
        event.preventDefault();
        const next = draft.trim();
        if (!next || presets.some(item => item.name === next)) return;
        setSaved([...saved, {name:next, recipe:value}]);
        setName(next); setSaving(false); setDraft("");
      }}>
        <input aria-label="Recipe name" placeholder="Recipe name for this session" maxLength={32} value={draft} onChange={e => setDraft(e.target.value)} />
        <button disabled={!draft.trim() || presets.some(item => item.name === draft.trim())}>Save</button>
      </form>}
    </section>
    <h2 className="recipe-label">Recipe settings</h2>
    <details className="preview-panel recipe-section">
      <summary><Icon name="layers" />Brand kit <small>{value.brand || "Not applied"}</small></summary>
      <input placeholder="Watermark text" aria-label="Watermark text" value={value.brand} maxLength={26} onChange={e => change({brand:e.target.value})} />
    </details>
    <section className="preview-panel recipe-section">
      <header><h2><Icon name="scissors" />Clipping</h2><Toggle label="Clipping" checked={value.clipping} onChange={clipping => change({ clipping })} /></header>
      {value.clipping && <>
        <div className="source-options"><div>Clip length <SelectMenu label="Clip length" options={options(["Auto","30s","45s","60s"])} value={value.length} onChange={length => change({length})} /></div></div>
        <label>Moments to include (optional)
          <input placeholder="Find the moments where the speaker talks about…" value={value.prompt} onChange={e => change({prompt:e.target.value})} />
        </label>
      </>}
    </section>
    <details className="preview-panel recipe-section" open>
      <summary>Editing</summary>
      <header><h2><Icon name="list" />Captions</h2><Toggle label="Captions" checked={value.captions} onChange={captions => change({captions})} /></header>
      {value.captions && <div className="style-list">{["Bold","Marker","Pop","Script"].map(caption =>
        <button type="button" key={caption} aria-pressed={value.caption === caption} onClick={() => change({caption})}>
          <span><b data-look={caption}>Get started</b></span>{caption}
        </button>)}</div>}
      <label>Headline<input placeholder="Add a headline" value={value.headline} maxLength={60} onChange={e => change({headline:e.target.value})} /></label>
      <div className="style-list">{["Classic","Editorial","Sunset","Statement"].map(style =>
        <button type="button" key={style} aria-pressed={value.style === style} onClick={() => change({style})}>
          <span><b data-look={style}>Your story</b></span>{style}
        </button>)}</div>
      <header>Zoom in<Toggle label="Zoom in" checked={value.zoom} onChange={zoom => change({zoom})} /></header>
      <header>Enhance color<Toggle label="Enhance color" checked={value.enhance} onChange={enhance => change({enhance})} /></header>
    </details>
  </>;
}
