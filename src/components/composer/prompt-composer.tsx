import type { UploadTarget } from "./video-upload";
import { LocalVideoPreview } from "./local-video-preview";
import { videoGenerationEnabled } from "@/src/lib/features";
import { useRef, useState } from "react";
import { Button } from "@/src/components/ui/button";
import { SelectMenu } from "@/src/components/ui/select-menu";
import { useClipDefaults } from "@/src/lib/use-clip-defaults";
import { PromptInput } from "./prompt-input";
import { AttachmentPreview } from "./attachment-preview";
import { creationOptions, moodOptions, ratioOptions } from "@/src/lib/composer-options";
import type { BackendAspectRatio, BackendContentStyle } from "@/src/types/api";
import type { CreationMode, Project } from "@/src/types/project";

type Props = {
  mode: CreationMode;
  onModeChange: (mode: CreationMode) => void;
  onSave: (project: Project) => Promise<void> | void;
  variant?: "default" | "bottom";
  submitLabel?: string;
  initialPrompt?: string;
  uploadTarget?: UploadTarget;
};

export function PromptComposer({
  mode,
  onModeChange,
  onSave,
  variant = "default",
  submitLabel,
  initialPrompt = "",
  uploadTarget,
}: Props) {
  const [content, setContent] = useState(initialPrompt);
  const [prevInitialPrompt, setPrevInitialPrompt] = useState(initialPrompt);
  const [file, setFile] = useState<File | null>(null);
  const defaults = useClipDefaults();
  const [ratioOverride, setRatio] = useState<BackendAspectRatio>();
  const [moodOverride, setMood] = useState<BackendContentStyle>();
  const ratio = ratioOverride ?? defaults.ratio;
  const mood = moodOverride ?? defaults.mood;
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState(0);
  const highlights = mode === "highlights";

  if (initialPrompt !== prevInitialPrompt) {
    setPrevInitialPrompt(initialPrompt);
    if (initialPrompt) setContent(initialPrompt);
  }

  async function submit() {
    if (submittingRef.current || isSubmitting) return;

    const text = content.trim();
    const source = text.match(/https?:\/\/[^\s]+/i)?.[0];
    if (file) {
      setError(
        "Files are preview-only for now. Remove the attachment and paste a YouTube link to create a project.",
      );
      return;
    }
    if (highlights && !source) {
      setError(
        "Paste a YouTube link to start your project.",
      );
      return;
    }
    if (highlights && !rightsConfirmed) {
      setError(
        "Please confirm that you have permission to access and process this video.",
      );
      return;
    }
    if (!highlights && !text) {
      setError("Describe the video you want to create.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");

    const artworkChoices = ["mountains", "studio", "desert"] as const;
    const randomArt = artworkChoices[Math.floor(Math.random() * artworkChoices.length)];

    try {
      await onSave({
        id: crypto.randomUUID(),
        title: highlights ? "Untitled highlights" : text.slice(0, 65),
        kind: mode,
        status: "Draft",
        artwork: highlights ? "studio" : randomArt,
        duration: "Draft",
        detail: highlights ? `${mood} moments · ${ratio}` : `Prompt · ${ratio}`,
        source,
        rightsConfirmed: highlights ? rightsConfirmed : false,
        prompt: text,
        aspectRatio: ratio,
        contentStyle: mood,
        createdAt: "Just now",
      });

      if (variant === "bottom") {
        setContent("");
        setFile(null);
        setRightsConfirmed(false);
        if (fileInput.current) fileInput.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save project. Please try again.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const picker = (
    <input
      ref={fileInput}
      type="file"
      className="file-input"
      accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm"
      onChange={event => {
        const next = event.target.files?.[0];
        event.target.value = "";
        if (!next) return;
        if (!/^(video\/(mp4|quicktime|webm)|image\/(png|jpeg|webp))$/.test(next.type)) {
          setError("Choose an MP4, MOV, WebM, PNG, JPEG or WebP file.");
          return;
        }
        setSelection(value => value + 1);
        setFile(next);
        setError("");
      }}
    />
  );

  if (file?.type.startsWith("video/")) {
    return (
      <>
        {picker}
        <LocalVideoPreview
          key={selection}
          uploadTarget={uploadTarget}
          file={file}
          ratio={ratio}
          mood={mood}
          onRatio={setRatio}
          onMood={setMood}
          onChoose={() => fileInput.current?.click()}
          onRemove={() => { setFile(null); setError(""); }}
        />
        {error && <p className="composer-error" role="alert">{error}</p>}
      </>
    );
  }

  return (
    <div className={`composer-wrap ${variant === "bottom" ? "composer-bottom-dock" : ""}`}>
      <form className={`prompt-composer ${variant === "bottom" ? "is-bottom-composer" : ""}`} onSubmit={event => { event.preventDefault(); void submit(); }}>
        <div className="composer-input-row">
          <AttachmentPreview
            file={file}
            onChoose={() => fileInput.current?.click()}
            onRemove={() => { setFile(null); setError(""); }}
          />
          {picker}
          <PromptInput
            value={content}
            disabled={isSubmitting}
            invalid={!!error}
            describedBy={error ? "composer-error" : variant === "bottom" ? undefined : "composer-note"}
            placeholder={highlights ? "Drop a video link or upload a file" : "Describe your video…"}
            onChange={text => { setContent(text); setError(""); }}
          />
        </div>
        <div className="composer-toolbar">
          <div className="composer-options">
            {videoGenerationEnabled && (
              <SelectMenu label="Creation mode" value={mode} options={creationOptions} onChange={next => { onModeChange(next); setFile(null); setRightsConfirmed(false); setError(""); if (fileInput.current) fileInput.current.value = ""; }} />
            )}
            {highlights && <SelectMenu label="Highlight mood" value={mood} options={moodOptions} onChange={next => setMood(next as BackendContentStyle)} />}
            <SelectMenu label="Aspect ratio" value={ratio} options={ratioOptions} onChange={next => setRatio(next as BackendAspectRatio)} align="right" />
          </div>
          <Button type="submit" className="composer-submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : (submitLabel || (highlights ? "Generate clips" : variant === "bottom" ? "Generate video" : "Create draft"))}
          </Button>
        </div>
      </form>
      {highlights && (
        <label className="composer-note composer-confirmation">
          <input
            type="checkbox"
            checked={rightsConfirmed}
            disabled={isSubmitting}
            onChange={event => {
              setRightsConfirmed(event.target.checked);
              setError("");
            }}
          />
          <span>I confirm I have permission or rights to process this video URL.</span>
        </label>
      )}
      {error && <p id="composer-error" className="composer-error" role="alert">{error}</p>}
      {variant !== "bottom" && (
        <p id="composer-note" className="composer-note">{file ? "Local preview only. File processing is not available yet." : "Your source video will be available in Projects once processing finishes."}</p>
      )}
    </div>
  );
}


