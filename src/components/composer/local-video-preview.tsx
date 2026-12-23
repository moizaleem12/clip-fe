import { useEffect, useRef, useState } from "react";
import { VideoUpload, type UploadTarget } from "./video-upload";
import { Icon } from "@/src/components/ui/icon";
import { SelectMenu } from "@/src/components/ui/select-menu";
import { moodOptions } from "@/src/lib/composer-options";
import type { BackendAspectRatio, BackendContentStyle } from "@/src/types/api";
import { VideoRange, timestamp } from "./video-range";

import { RecipeSettings, SourceOptions, initialRecipe, type Recipe } from "./recipe-settings";
import { PreviewLayout, type PreviewRatio } from "./preview-layout";
import { LocalSubtitles, type Cue } from "./local-subtitles";

type Props = {
  file: File;
  uploadTarget?: UploadTarget;
  ratio: BackendAspectRatio;
  mood: BackendContentStyle;
  onRatio: (value: BackendAspectRatio) => void;
  onMood: (value: BackendContentStyle) => void;
  onChoose: () => void;
  onRemove: () => void;
};

export function LocalVideoPreview({ file, uploadTarget, ratio, mood, onRatio, onMood, onChoose, onRemove }: Props) {
  const [recipe, setRecipe] = useState(initialRecipe);
  const change = (patch: Partial<Recipe>) => setRecipe(previous => ({...previous, ...patch}));
  const [portrait, setPortrait] = useState(false);
  const previewRatio: PreviewRatio = portrait ? "4:5" : ratio;
  const [cues, setCues] = useState<Cue[]>([]);
  const [time, setTime] = useState(0);
  const caption = cues.length ? cues.find(item => time >= item.start && time < item.end)?.text : "Caption preview";
  const video = useRef<HTMLVideoElement>(null);
  const [media, setMedia] = useState<{ source: string; duration: number; height: number }>();
  const [failed, setFailed] = useState(false);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);

  useEffect(() => {
    const player = video.current!;
    const source = URL.createObjectURL(file);
    let probe: HTMLVideoElement | undefined;

    function releaseProbe() {
      if (!probe) return;
      probe.onloadedmetadata = probe.ondurationchange = probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
      probe = undefined;
    }

    function readMetadata() {
      if (!player.videoHeight) {
        setFailed(true);
        return;
      }
      const publish = (duration: number) => {
        if (!Number.isFinite(duration) || duration <= 0) return;
        setMedia({ source, duration, height: player.videoHeight });
        setEnd(duration);
        releaseProbe();
      };
      if (Number.isFinite(player.duration)) {
        publish(player.duration);
        return;
      }

      // Some WebM files omit duration. Seek only on a detached element
      // so Play on the visible video cannot race the metadata lookup.
      probe = document.createElement("video");
      const reader = probe;
      reader.muted = true;
      reader.onloadedmetadata = () => {
        if (!Number.isFinite(reader.duration)) reader.currentTime = 1e10;
        else publish(reader.duration);
      };
      reader.ondurationchange = () => publish(reader.duration);
      reader.onerror = releaseProbe;
      reader.src = source;
    }

    player.addEventListener("loadedmetadata", readMetadata, { once: true });
    player.src = source;
    return () => {
      player.removeEventListener("loadedmetadata", readMetadata);
      releaseProbe();
      player.pause();
      player.removeAttribute("src");
      player.load();
      URL.revokeObjectURL(source);
    };
  }, [file]);

  function adjust(from: number, to: number, position: number) {
    const player = video.current!;
    player.pause();
    player.currentTime = position;
    setStart(from);
    setEnd(to);
  }

  return (
    <div className="local-video-preview">
      <div className="editor-title">
        <button type="button" aria-label="Back to home" onClick={onRemove}><Icon name="chevron" size={26} /></button>
        <h1 title={file.name}>{file.name}</h1>
        <span>Local preview</span>

      </div>
      <div className="preview-setup">
        <section className="preview-panel">
          <div className="preview-source">
            <span>{media ? media.height + "p" : "Video"}</span>
            <strong title={file.name}>{file.name}</strong>
            <button type="button" onClick={onChoose}><Icon name="replace" size={16} />Replace</button>

            <button type="button" aria-label="Remove" title="Remove" onClick={onRemove}><Icon name="close" size={18} /></button>
          </div>
          {media && <VideoRange {...media} start={start} end={end} onChange={adjust} />}
          {failed && <p role="alert">This browser cannot play the video. Try an MP4 or WebM file.</p>}
          <div className="source-options">
            <SourceOptions value={recipe} change={change} />
            <LocalSubtitles onChange={items => { setCues(items); if (items.length) change({ captions:true }); }} />
          </div>
          <small>Only use videos you have permission to process.</small>
        </section>
        <RecipeSettings value={recipe} change={change} />
        <section className="preview-panel preview-setting">
          Highlight style
          <SelectMenu label="Highlight style" value={mood} options={moodOptions} onChange={onMood} align="right" />
        </section>
      </div>
      <section className="preview-panel preview-output">
        <header>
          <h2>Preview</h2>
          <PreviewLayout ratio={previewRatio} fit={recipe.fit} onFit={fit => change({fit})}
            onRatio={next => { setPortrait(next === "4:5"); if (next !== "4:5") onRatio(next); }} />
        </header>
        <div className="preview-stage">
          <div className="editor-frame" data-ratio={previewRatio} style={{aspectRatio:previewRatio.replace(":", "/")}}>
          <video ref={video} data-ratio={previewRatio} controls playsInline preload="metadata" hidden={failed}
            aria-label="Local video preview"
            style={{ objectFit: recipe.fit, filter: recipe.enhance ? "contrast(1.1) saturate(1.3)" : undefined, objectViewBox: recipe.zoom ? "inset(10%)" : undefined } as React.CSSProperties}
            onError={event => { if (event.currentTarget.error) setFailed(true); }}
            onPlay={event => {
              const player = event.currentTarget;
              if (player.currentTime < start || (end && player.currentTime >= end)) player.currentTime = start;
            }}
            onTimeUpdate={event => {
              const player = event.currentTarget;
              if (cues.length) setTime(player.currentTime);
              if (!end || player.seeking) return;
              if (player.currentTime < start - 0.001) player.currentTime = start;
              if (player.currentTime > end + 0.001) {
                player.pause();
                player.currentTime = end;
              }
            }}
          />
          {!failed && <>
            {recipe.brand && <small className="frame-brand">{recipe.brand}</small>}
            {recipe.headline && <b className="frame-headline" data-look={recipe.style}>{recipe.headline}</b>}
            {recipe.captions && caption && <b className="frame-caption" data-look={recipe.caption}>{caption}</b>}
          </>}
          </div>
        </div>
        <details className="preview-summary">
          <summary><span>{timestamp(end-start)}</span> View summary <Icon name="chevron" size={18} /></summary>
          <div>{recipe.language} · {recipe.genre} · {mood} · {recipe.clipping ? recipe.length : "Full range"} · {previewRatio}</div>
          {recipe.clipping && recipe.prompt && <div>{recipe.prompt}</div>}
        </details>
        <VideoUpload file={file} ready={Boolean(media) && !failed} target={uploadTarget} />

      </section>
    </div>
  );
}
