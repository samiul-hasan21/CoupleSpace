"use client";
import { apiUrl } from "./shared";
import { useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Play,
  Pause,
  Maximize,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api } from "./shared";
import { Entry, fmt } from "./common";
import { MediaProps, sendMedia } from "./moments";
type Frame = {
  clip: { created: number; done: number; body: string };
  now: number;
};
function clock(value: number) {
  const t = Math.max(0, Math.floor(value));
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
}
function Player({ clip }: { clip: Entry }) {
  const video = useRef<HTMLVideoElement>(null),
    pending = useRef(0),
    active = useRef(false);
  const [duration, length] = useState(0),
    [position, move] = useState(0),
    [playing, play] = useState(false),
    [blocked, block] = useState(false),
    [error, warn] = useState(""),
    [muted, mute] = useState(false),
    [broken, fail] = useState(false);
  function start(el: HTMLVideoElement) {
    el.play()
      .then(() => block(false))
      .catch((e) => {
        if (e.name !== "AbortError") block(true);
      });
  }
  function apply(data: Frame, travel: number) {
    const v = video.current;
    if (drag.current || !v || !Number.isFinite(v.duration) || pending.current)
      return;
    const { created, body, done } = data.clip;
    const target = Math.min(
      v.duration,
      Number(body) +
        (done ? Math.max(0, data.now - created + travel / 2) / 1000 : 0),
    );
    const run = !!done && target < v.duration;
    active.current = run;
    if (Math.abs(target - v.currentTime) > (run && !v.paused ? 0.75 : 0.12))
      v.currentTime = target;
    if (run && v.paused && !blocked) start(v);
    if (!run) {
      v.pause();
      block(false);
    }
    play(run);
    warn("");
  }
  useEffect(() => {
    if (!duration || broken) return;
    let stopped = false,
      timer = 0;
    const controller = new AbortController();
    async function sync() {
      if (!document.hidden && !pending.current) {
        const t = performance.now(),
          seq = serial.current;
        try {
          const res = await fetch(apiUrl("watch=" + clip.id), {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!res.ok)
            throw Error(
              res.status === 404
                ? "This video was removed."
                : "Sync interrupted. Reconnecting…",
            );
          const state = (await res.json()) as Frame;
          if (!stopped && seq === serial.current)
            apply(state, performance.now() - t);
        } catch (e) {
          if (!stopped)
            warn(
              e instanceof Error
                ? e.message
                : "Sync interrupted. Reconnecting…",
            );
        }
      }
      if (!stopped) timer = window.setTimeout(sync, 1200);
    }
    sync();
    return () => {
      stopped = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [duration, clip.id, blocked, broken]);
  const queued = useRef<{ run: boolean; time: number } | null>(null),
    serial = useRef(0),
    drag = useRef(false),
    seek = useRef<number | null>(null);
  async function change(run: boolean, time: number) {
    const el = video.current;
    if (!el || !duration) return;
    if (pending.current) {
      queued.current = { run, time };
      play(run);
      return;
    }
    const t = performance.now();
    ++serial.current;
    pending.current++;
    active.current = run;
    block(false);
    play(run);
    warn("");
    if (Math.abs(time - el.currentTime) > 0.05) el.currentTime = time;
    if (run && el.paused) start(el);
    if (!run) el.pause();
    try {
      const frame = await api({
        action: "playback",
        id: clip.id,
        playing: run ? "1" : "0",
        position: String(time),
      });
      pending.current--;
      if (!queued.current) apply(frame, performance.now() - t);
    } catch {
      pending.current--;
      warn("Couldn’t update playback. Reconnecting…");
    } finally {
      const next = queued.current;
      queued.current = null;
      if (next) void change(next.run, next.time);
    }
  }
  function toggle() {
    const el = video.current!;
    if (blocked && playing) {
      start(el);
      return;
    }
    change(
      !playing,
      el.ended || el.currentTime >= duration ? 0 : el.currentTime,
    );
  }
  return (
    <div className="player">
      <div className="cinema">
        <video
          key={clip.id}
          ref={video}
          playsInline
          muted={muted}
          preload="auto"
          src={apiUrl("media=" + clip.id)}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration))
              length(e.currentTarget.duration);
            else fail(true);
          }}
          onTimeUpdate={(e) => {
            if (!drag.current) move(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            if (active.current) change(false, video.current!.duration);
          }}
          onError={() => fail(true)}
        />
        {!playing && !broken && duration > 0 && (
          <button
            className="startMovie"
            aria-label="Start playback"
            onClick={toggle}
          >
            <Play fill="currentColor" />
          </button>
        )}
        {blocked && playing && (
          <button className="primary startMovie join" onClick={toggle}>
            <Play />
            Tap to join
          </button>
        )}
        {broken && (
          <p>Can’t play this file here. Try an MP4 encoded with H.264.</p>
        )}
      </div>
      <div className="transport">
        <button
          aria-label={playing ? "Pause for both" : "Play for both"}
          disabled={!duration || broken}
          onClick={() =>
            change(
              !playing,
              position >= duration ? 0 : video.current!.currentTime,
            )
          }
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <small>{clock(position)}</small>
        <input
          aria-label="Seek for both"
          type="range"
          disabled={!duration || broken}
          value={position}
          max={duration}
          step=".1"
          onChange={(e) => {
            const pos = Number(e.target.value);
            move(pos);
            video.current!.currentTime = pos;
            seek.current = pos;
            if (!drag.current) change(playing, pos);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = true;
            seek.current = null;
          }}
          onPointerUp={() => {
            drag.current = false;
            if (seek.current !== null) change(playing, seek.current);
          }}
          onPointerCancel={() => {
            drag.current = false;
          }}
        />
        <small>{clock(duration)}</small>
        <button
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => mute(!muted)}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          aria-label="Full screen"
          onClick={async () => {
            const el = video.current!;
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else if (document.fullscreenEnabled)
                await el.parentElement!.parentElement!.requestFullscreen();
              else (el as any).webkitEnterFullscreen();
            } catch {
              warn("Full screen is unavailable on this device.");
            }
          }}
        >
          <Maximize />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Watch({ data, names, load, notice, remove }: MediaProps) {
  const clips = data.items.filter((e) => e.kind === "video");
  const [id, choose] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const selected = clips.find((e) => e.id === id) || clips[0];
  useEffect(() => {
    if (selected && id !== selected.id) choose(selected.id);
  }, [selected?.id]);
  return (
    <section className="screening">
      <div className="panel">
        {selected ? (
          <>
            <Player key={selected.id} clip={selected} />
            <h2>{selected.title}</h2>
          </>
        ) : (
          <div className="emptyMovie">
            <Clapperboard />
            <h2>Movie night for two</h2>
            <p>Upload a clip to start your first screening.</p>
          </div>
        )}
        <p>
          Open the same clip on both devices. Either of you can play, pause or
          seek for both. Volume stays on your device.
        </p>
        {!data.paired && (
          <small>
            Testing solo? Open this space in two browser windows to try syncing.
          </small>
        )}
      </div>
      <section className="panel clips">
        <h2>Our videos</h2>
        {clips.map((c) => (
          <div className="line letterLine" key={c.id}>
            <button
              aria-pressed={c.id === selected?.id}
              onClick={() => choose(c.id)}
            >
              <Play />
              <span>
                {c.title}
                <small>
                  {names[c.author]} · {fmt(c.day, true)}
                </small>
              </span>
            </button>
            {remove(c)}
          </div>
        ))}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form),
              file = f.get("file") as File;
            if (!file?.size || file.size > 50 * 1048576) {
              warn("Select a video up to 50 MB.");
              return;
            }
            f.set("action", "video");
            f.set(
              "title",
              String(f.get("title")).trim() || file.name.slice(0, 100),
            );
            wait(true);
            warn("");
            try {
              const result = await sendMedia(f);
              form.reset();
              choose(result);
              await load();
              notice("Video added");
            } catch (e) {
              warn(e instanceof Error ? e.message : "Please try again.");
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Video title
            <input
              name="title"
              placeholder="Optional"
              maxLength={100}
              disabled={busy}
            />
          </label>
          <label>
            Choose a clip
            <input
              name="file"
              type="file"
              accept="video/mp4,video/webm"
              required
              disabled={busy}
            />
          </label>
          <small>
            MP4 or WebM · Up to 50 MB per clip. Share only videos you have
            permission to upload.
          </small>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy} className="primary full">
            <Upload />
            {busy ? "Uploading…" : "Upload video"}
          </button>
        </form>
      </section>
    </section>
  );
}
