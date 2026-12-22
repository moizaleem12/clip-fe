import { useEffect, useRef, useState, type RefObject } from "react";
import { Icon } from "@/src/components/ui/icon";
import "./playback-controls.css";

function toggleMute(player: HTMLVideoElement) {
  const silent = player.muted || !player.volume;
  if (!player.volume) player.volume = 0.5;
  player.muted = !silent;
}

function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return (hours ? hours + ":" + pad(minutes) : pad(minutes)) + ":" + pad(whole % 60);
}

export function PlaybackControls({ video }: { video: RefObject<HTMLVideoElement | null> }) {
  const seek = useRef<HTMLInputElement>(null);
  const volume = useRef<HTMLInputElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLOutputElement>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const player = video.current;
    const slider = seek.current;
    const level = volume.current;
    const output = time.current;
    if (!player || !slider || !level || !output) return;
    const abort = new AbortController();
    const options = { signal: abort.signal };
    const root = player.parentElement!;
    let dragging = false;
    let timer: ReturnType<typeof setTimeout>;
    function reveal() {
      clearTimeout(timer);
      root.dataset.idle = "false";
      timer = setTimeout(() => { root.dataset.idle = "true"; }, 2500);
    }
    const updateTime = () => {
      const length = Number.isFinite(player.duration) ? player.duration : 0;
      slider.disabled = !length;
      slider.max = String(length);
      if (!dragging) slider.value = String(player.currentTime);
      const position = Number(slider.value);
      output.value = clock(position) + " / " + clock(length);
      slider.style.setProperty("--fill", (length ? position / length * 100 : 0) + "%");
      slider.setAttribute("aria-valuetext", output.value);

    };
    const updateVolume = () => {
      const value = player.muted ? 0 : player.volume;
      level.value = String(Math.round(value * 100));
      level.style.setProperty("--volume", level.value + "%");
      if (percent.current) percent.current.textContent = level.value;
      level.setAttribute("aria-valuetext", level.value + "%");

      setMuted(!value);
    };
    const toggle = () => {
      if (player.paused) void player.play().catch(() => setPaused(true));
      else player.pause();
    };
    const sync = () => { setPaused(player.paused); reveal(); };
    player.addEventListener("click", toggle, options);
    player.addEventListener("play", sync, options);
    player.addEventListener("pause", sync, options);
    player.addEventListener("volumechange", updateVolume, options);
    player.addEventListener("timeupdate", updateTime, options);
    player.addEventListener("durationchange", updateTime, options);
    root.addEventListener("pointermove", reveal, options);
    root.addEventListener("focusin", reveal, options);
    document.addEventListener("fullscreenchange", () => {
      setFullscreen(document.fullscreenElement === root);
      reveal();
    }, options);
    // Let the browser move the thumb freely. Decode only the final position.
    slider.addEventListener("pointerdown", event => {
      slider.setPointerCapture(event.pointerId);
      dragging = true;
    }, options);
    slider.addEventListener("input", () => {
      if (!dragging) player.currentTime = Number(slider.value);
      updateTime();
    }, options);
    slider.addEventListener("lostpointercapture", () => {
      dragging = false;
      player.currentTime = Number(slider.value);
    }, options);
    level.addEventListener("input", () => {
      player.volume = Number(level.value) / 100;
      player.muted = player.volume === 0;
      updateVolume();
    }, options);
    sync();
    updateTime();
    updateVolume();
    return () => { clearTimeout(timer); abort.abort(); };
  }, [video]);

  return (
    <div className="playback-controls" data-playing={!paused} role="group" aria-label="Playback controls">
      <div className="playback-row">
        <button aria-label={paused ? "Play" : "Pause"} onClick={() => video.current?.click()}>
          <Icon name={paused ? "play" : "pause"} size={21} />
        </button>
        <div className="volume-group">
          <button aria-label={muted ? "Unmute" : "Mute"} onClick={() => toggleMute(video.current!)}>
            <Icon name={muted ? "volumeOff" : "volumeOn"} size={21} />
          </button>
          <div className="volume-popup">
            <span ref={percent} aria-hidden="true" />
            <input ref={volume} type="range" aria-label="Volume" min="0" max="100" defaultValue="100" />
          </div>
        </div>
        <output ref={time} aria-live="off" />
        {document.pictureInPictureEnabled && (
          <button aria-label="Picture in picture" onClick={async () => {
            try {
              if (document.pictureInPictureElement) await document.exitPictureInPicture();
              else await video.current?.requestPictureInPicture();
            } catch {
              // Browser policy can deny picture-in-picture during playback.
            }
          }}>
            <Icon name="pip" size={21} />
          </button>
        )}
        <button aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={() => {
          const root = video.current?.parentElement;
          if (document.fullscreenElement) void document.exitFullscreen();
          else void root?.requestFullscreen();
        }}>
          <Icon name="fullscreen" size={21} />
        </button>
      </div>
      <input ref={seek} type="range" aria-label="Seek" min="0" step="0.1" defaultValue="0" />
    </div>
  );
}
