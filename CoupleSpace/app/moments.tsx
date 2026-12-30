"use client";
import { apiUrl } from "./shared";
import { useState, useEffect, useRef, ReactNode } from "react";
import {
  Heart,
  Sunrise,
  MoonStar,
  Mic,
  Square,
  Send,
  MailOpen,
  Clapperboard,
  ChevronRight,
  History,
  Route,
  RotateCcw,
} from "lucide-react";
import { State, Entry, fmt } from "./common";
import { AccountLabel, Invitations } from "./partner";
import { SignIn } from "./provider";
import { api } from "./shared";
export function Welcome({
  data,
  loaded,
  failure,
  load,
}: {
  data: State;
  loaded: boolean;
  failure: string;
  load: () => Promise<void>;
}) {
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  return (
    <div className="shell welcome">
      <section className="intro">
        <div className="introArt">
          <div>
            <img src="/favicon.svg" alt="" />
            CoupleSpace
          </div>
        </div>
        {!loaded ? (
          <div className="introCopy">
            {failure ? (
              <>
                {failure === "Please sign in to access your space." ? (
                  <SignIn />
                ) : (
                  <>
                    <p role="alert">{failure}</p>
                    <button className="primary" onClick={load}>
                      Try again
                    </button>
                    <a className="accountExit" href="/">
                      Open my space
                    </a>
                  </>
                )}
              </>
            ) : (
              <p role="status">Opening your space…</p>
            )}
          </div>
        ) : (
          <form
            className="introCopy"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget);
              const mine = String(f.get("mine")).trim(),
                other = String(f.get("other")).trim();
              if (!mine || !other) {
                warn("Please enter both names.");
                return;
              }
              wait(true);
              warn("");
              try {
                await api({
                  action: "profile",
                  first: data.me ? other : mine,
                  second: data.me ? mine : other,
                  since: String(f.get("since")),
                });
                await load();
              } catch (e) {
                warn(
                  e instanceof Error ? e.message : "Unable to save your names.",
                );
              } finally {
                wait(false);
              }
            }}
          >
            <AccountLabel data={data} />
            <Invitations data={data} load={load} />
            <h1>
              {data.inbox.length
                ? "Or create your own space"
                : "Let’s make this yours"}
            </h1>
            <p>What should we call the two of you?</p>
            <div className="fields">
              <label>
                Your name
                <input
                  name="mine"
                  placeholder="Your nickname"
                  autoComplete="off"
                  maxLength={24}
                  required
                />
              </label>
              <label>
                Partner’s name
                <input
                  name="other"
                  placeholder="Their nickname"
                  autoComplete="off"
                  maxLength={24}
                  required
                />
              </label>
            </div>
            <label>
              Together since <small>· Optional</small>
              <input name="since" type="date" min="1900-01-01" max={data.day} />
            </label>
            <small>
              Next, invite your partner by Gmail or try the space on your own.
            </small>
            {(error || failure) && (
              <p className="error" role="alert">
                {error || failure}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy ? "Saving…" : "Open our space"} <Heart />
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
export const cards = {
  morning: [
    "Good morning",
    Sunrise,
    "Waking up is sweeter with you in my life.",
  ],
  night: ["Good night", MoonStar, "Meet me in our dreams."],
  hug: ["A big hug", Heart, "I wish I could hold you right now."],
  voice: ["Voice postcard", Mic, "Something I wanted to tell you…"],
} as const;
export type Kind = keyof typeof cards;
const kinds = Object.keys(cards) as Kind[];
export function Moments({
  choose,
  watch,
  unread,
}: {
  choose: (k: Kind) => void;
  watch: () => void;
  unread: number;
}) {
  return (
    <section className="moments">
      <div className="panel loveMenu">
        <div className="line">
          <h2>Send a little love</h2>
          <button className="link" onClick={() => choose("hug")}>
            {unread ? unread + " new" : "Postcards"} <ChevronRight />
          </button>
        </div>
        <div className="loveOptions">
          {kinds.map((k, i) => {
            const Icon = cards[k][1];
            return (
              <button
                key={k}
                aria-label={cards[k][0]}
                onClick={() => choose(k)}
              >
                <span>
                  <Icon />
                </span>
                {["Morning", "Night", "Hug", "Voice"][i]}
              </button>
            );
          })}
        </div>
      </div>
      <button className="movieTicket" onClick={watch}>
        <Clapperboard />
        <span>
          <strong>Watch Together</strong>
          <small>One movie, two screens</small>
        </span>
        <ChevronRight />
      </button>
    </section>
  );
}
export function Memories({
  data,
  view,
}: {
  data: State;
  view: (e: Entry) => void;
}) {
  const list = data.items.filter(
    (e) =>
      (e.kind === "photo" || e.kind === "milestone") &&
      e.day < data.day &&
      e.day.slice(4) === data.day.slice(4),
  );
  if (!list.length) return null;
  return (
    <section className="panel rewind">
      <h2 className="headline">
        <History />
        On this day
      </h2>
      <div>
        {list.map((e) => {
          const years =
            Number(data.day.slice(0, 4)) - Number(e.day.slice(0, 4));
          return (
            <button key={e.id} onClick={() => view(e)}>
              {e.kind === "photo" ? (
                <img src={apiUrl("photo=" + e.id)} alt="" />
              ) : (
                <Route />
              )}
              <span>
                <small>
                  {years} {years === 1 ? "year" : "years"} ago
                </small>
                <b>{e.title}</b>
                {e.body && <em>{e.body}</em>}
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </section>
  );
}
function Bunny({ dark }: { dark: boolean }) {
  const coat = dark ? "#ce946b" : "#fff9ee";
  return (
    <g stroke="#6b4440" strokeWidth="2.2" strokeLinecap="round" fill={coat}>
      <ellipse cx="-12" cy="16" rx="26" ry="23" />
      <ellipse
        cx="-18"
        cy="-43"
        rx="8.5"
        ry="21"
        transform="rotate(-10 -18 -43)"
      />
      <ellipse cx="2" cy="-44" rx="8.5" ry="20" transform="rotate(6 2 -44)" />
      <path
        d="M-18 -38l-2 -14M2 -38l1 -14"
        stroke="#f29494"
        style={{ strokeWidth: 6 }}
      />
      <path d="M-37 -13Q-38 -37 -10 -37Q15 -39 19 -18Q27 8 -9 8Q-38 9 -37 -13Z" />
      <path d="M-20 -15q4 6 8 0 M3 -15q4 6 7 0 M-7 -9q3 4 6 0" fill="none" />
      <ellipse cx="-23" cy="-7" rx="6" ry="3.5" fill="#fa9b99" stroke="none" />
      <path d="M-17 11Q-9 20 6 14C21 10 21 24 9 27Q-6 34 -20 23" />
      <ellipse cx="-20" cy="36" rx="11" ry="5" />
    </g>
  );
}
function Art({ kind }: { kind: Kind }) {
  return (
    <svg className="loveArt" viewBox="0 0 220 125" aria-hidden="true">
      {kind === "hug" ? (
        <>
          <ellipse
            cx="110"
            cy="111"
            rx="62"
            ry="6"
            fill="#edb1ad"
            opacity=".5"
          />
          <g className="bunLeft">
            <g transform="translate(93 70)">
              <Bunny dark />
            </g>
          </g>
          <g className="bunRight">
            <g transform="translate(127 70) scale(-1 1)">
              <Bunny dark={false} />
            </g>
          </g>
        </>
      ) : kind === "voice" ? (
        <g fill="#9873bd">
          {Array.from({ length: 25 }, (_, i) => (
            <rect
              key={i}
              className="soundBar"
              x={12 + i * 8}
              y="41"
              width="5"
              height="55"
              rx="3"
              style={{ animationDelay: -i * 0.32 + "s" }}
            />
          ))}
        </g>
      ) : (
        <>
          <g className="shine">
            {kind === "morning" ? (
              <>
                <circle cx="110" cy="62" r="36" fill="#ffba48" />
                {Array.from({ length: 12 }, (_, i) => (
                  <path
                    key={i}
                    d="M110 13v6"
                    stroke="#ffad38"
                    style={{ strokeWidth: 5 }}
                    strokeLinecap="round"
                    transform={"rotate(" + i * 30 + " 110 62)"}
                  />
                ))}
              </>
            ) : (
              <path
                d="M119 22A40 40 0 1 0 152 78A46 46 0 0 1 119 22Z"
                fill="#ffdf94"
              />
            )}
            <path
              d={
                kind === "morning"
                  ? "M91 61q4 7 9 0M119 61q4 7 9 0M105 69q5 5 9 0"
                  : "M86 64q4 6 8 0M105 72q4 6 8 0M94 75q2 4 5 2"
              }
              stroke="#8c533b"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          <path
            className="littleCloud"
            fill="white"
            opacity=".88"
            d="M25 96Q10 95 16 84Q19 77 30 79C32 57 64 58 65 81Q85 77 85 89Q85 96 76 96Z M146 106Q134 102 142 94L152 92C154 75 180 71 184 90Q200 89 200 99Q199 106 190 106Z"
          />
        </>
      )}
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={
            "translate(" + [47, 171, 109][i] + " " + [42, 35, 24][i] + ")"
          }
        >
          <path
            className="floatHeart"
            style={{ animationDelay: -i * 0.45 + "s" }}
            d="M0 4C-21 -8 -4 -15 0 -7C5 -15 19 -6 0 4"
            fill={kind === "night" ? "#fff3c9" : "#ed6983"}
          />
        </g>
      ))}
    </svg>
  );
}
export function Postcard({
  kind,
  to,
  from,
  note,
  audio,
}: {
  kind: Kind;
  to: string;
  from: string;
  note: string;
  audio?: string;
}) {
  return (
    <article className={"loveScene " + kind} key={kind}>
      <Art kind={kind} />
      <h2>
        {cards[kind][0]}
        {kind === "voice" ? " for " : ", "}
        {to}
        {kind === "morning" ? "!" : ""}
      </h2>
      {note && <p>{note}</p>}
      {audio && <audio controls src={audio} preload="metadata" />}
      <strong>With love, {from}</strong>
    </article>
  );
}
export const squeeze = () => {
  try {
    return navigator.vibrate?.([110, 65, 210, 65, 110]) || false;
  } catch {
    return false;
  }
};
export type MediaProps = {
  data: State;
  names: string[];
  load: () => Promise<void>;
  remove: (e: Entry) => ReactNode;
  notice: (msg: string) => void;
};
export async function sendMedia(f: FormData) {
  const res = await fetch(apiUrl(), {
    method: "POST",
    body: f,
    headers: { "x-couplespace": "1" },
  });
  const result = (await res.json().catch(() => null)) as {
    error?: string;
    id: string;
  } | null;
  if (!res.ok || !result?.id)
    throw Error(
      result?.error || "Couldn’t upload. Check your connection and file size.",
    );
  return result.id;
}
function Recorder({
  recording,
  save,
  locked,
}: {
  recording: Blob | null;
  save: (blob: Blob | null) => void;
  locked: boolean;
}) {
  const [url, preview] = useState(""),
    [error, warn] = useState(""),
    [elapsed, tick] = useState(-1),
    [asking, request] = useState(false);
  const current = useRef<MediaRecorder | null>(null),
    timer = useRef<number>(0),
    alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearInterval(timer.current);
      current.current?.stream.getTracks().forEach((t) => t.stop());
      current.current = null;
    };
  }, []);
  useEffect(() => {
    if (!recording) {
      preview("");
      return;
    }
    const src = URL.createObjectURL(recording);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [recording]);
  async function start() {
    warn("");
    request(true);
    let stream: MediaStream | undefined;
    try {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      )
        throw Error("unsupported");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mimeType = [
        "audio/mp4",
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/webm",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      if (!mimeType) throw Error("unsupported");
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      current.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        warn("Recording interrupted. Please try again.");
        recorder.stream.getTracks().forEach((t) => t.stop());
      };
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current);
        if (!alive.current || current.current !== recorder) return;
        current.current = null;
        tick(-1);
        if (!chunks.length) {
          warn("No sound was recorded. Try again.");
          return;
        }
        save(new Blob(chunks, { type: mimeType.split(";")[0] }));
      };
      recorder.start();
      const began = Date.now();
      tick(0);
      timer.current = window.setInterval(() => {
        const t = Math.floor((Date.now() - began) / 1000);
        tick(Math.min(60, t));
        if (t >= 60 && recorder.state === "recording") recorder.stop();
      }, 200);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      warn(
        e instanceof Error && e.message === "unsupported"
          ? "Open this page directly in a browser that supports microphone recording."
          : "Allow microphone access in your browser and try again.",
      );
    } finally {
      request(false);
    }
  }
  return (
    <div className="recorder">
      {recording ? (
        <>
          <audio controls src={url || undefined} />
          <button disabled={locked} className="soft" onClick={() => save(null)}>
            <RotateCcw />
            Retake
          </button>
        </>
      ) : elapsed >= 0 ? (
        <button
          className="primary"
          onClick={() => {
            if (current.current?.state === "recording") current.current.stop();
          }}
        >
          <Square fill="currentColor" /> Stop · {elapsed}s / 60s
        </button>
      ) : (
        <button className="purple" disabled={asking} onClick={start}>
          <Mic />
          {asking ? "Waiting for microphone…" : "Record up to 60 seconds"}
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
export function Postcards({
  data,
  names,
  load,
  remove,
  notice,
  initial,
  open,
}: { initial: Kind; open: (e: Entry) => void } & MediaProps) {
  const [kind, pick] = useState<Kind>(initial),
    [note, write] = useState(""),
    [audio, record] = useState<Blob | null>(null),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const history = data.items.filter((e) => e.kind === "postcard");
  const sender = names[data.me],
    to = names[1 - data.me];
  async function send() {
    const f = new FormData();
    f.set("action", "postcard");
    f.set("title", kind);
    f.set("body", note.trim() || cards[kind][2]);
    if (kind === "voice" && audio)
      f.set("file", audio, "postcard." + audio.type.split("/")[1]);
    wait(true);
    warn("");
    try {
      await sendMedia(f);
      write("");
      if (kind === "voice") record(null);
      await load();
      notice(
        data.paired
          ? "Sent to " + to
          : "Saved to your space. Tap the card to replay it.",
      );
    } catch (e) {
      warn(e instanceof Error ? e.message : "Please try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="postGrid">
      <section className="panel compose">
        <div className="cardKinds">
          {kinds.map((k) => {
            const I = cards[k][1];
            return (
              <button
                disabled={busy}
                key={k}
                aria-pressed={k === kind}
                onClick={() => {
                  pick(k);
                  warn("");
                }}
              >
                <I />
                {k === "morning"
                  ? "Morning"
                  : k === "night"
                    ? "Night"
                    : k === "hug"
                      ? "Hug"
                      : "Voice"}
              </button>
            );
          })}
        </div>
        <Postcard
          kind={kind}
          from={sender}
          to={to}
          note={note.trim() || cards[kind][2]}
        />
        {kind === "voice" && (
          <Recorder recording={audio} save={record} locked={busy} />
        )}
        {kind === "hug" && (
          <button
            className="link tryHug"
            onClick={() => {
              if (!squeeze())
                notice("Vibration isn’t available on this device.");
            }}
          >
            Try the vibration on this device
          </button>
        )}
        <label>
          Personal message
          <textarea
            disabled={busy}
            rows={2}
            maxLength={360}
            value={note}
            placeholder={cards[kind][2]}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        {!data.paired && (
          <small>
            You’re testing solo. Cards saved here will be visible when your
            partner joins.
          </small>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button
          className="primary full"
          onClick={send}
          disabled={busy || (kind === "voice" && !audio)}
        >
          <Send />
          {busy ? "Saving…" : data.paired ? "Send to " + to : "Save postcard"}
        </button>
      </section>
      <section className="panel cardList">
        <h2>Our postcards</h2>
        {history.length === 0 ? (
          <p>
            Send your first postcard. You can open it here as often as you like.
          </p>
        ) : (
          history.map((e) => {
            const [label, I] = cards[e.title as Kind];
            return (
              <div className="line letterLine" key={e.id}>
                <button onClick={() => open(e)}>
                  <span className={"seal " + e.title}>
                    <I />
                  </span>
                  <span>
                    {label}
                    {!e.done && e.author !== data.me && <b>New</b>}
                    <small>
                      {names[e.author]} · {fmt(e.day, true)}
                    </small>
                  </span>
                  <MailOpen />
                </button>
                {remove(e)}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
