"use client";
import { apiUrl } from "./shared";
import { useEffect, useState, useRef, PointerEvent as PE } from "react";
import {
  Check,
  Download,
  Eraser,
  Heart,
  Trash2,
  Undo2,
  RefreshCw,
  HandHeart,
} from "lucide-react";
import { api, Stroke } from "./shared";
const inks = [
  "#453547",
  "#e65c76",
  "#ff9957",
  "#edbf48",
  "#429a82",
  "#598de0",
  "#9f69d5",
];
function paint(c: HTMLCanvasElement, all: Stroke[]) {
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const {
    ink: { width, points, color },
  } of all) {
    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.moveTo(points[0][0], points[0][1]);
    if (points.length === 1) ctx.lineTo(points[0][0] + 0.01, points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.stroke();
  }
}
export function Canvas({ me }: { me: number }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    mine = useRef<Stroke | null>(null),
    pid = useRef(-1),
    known = useRef<Stroke[]>([]),
    queue = useRef<Stroke[]>([]),
    cursor = useRef(0),
    loading = useRef(false),
    sending = useRef(false),
    ticket = useRef(0),
    rewarded = useRef(false);
  const [color, pick] = useState(inks[0]),
    [width, size] = useState(7),
    [pending, count] = useState(0),
    [has, canUndo] = useState(false),
    [issue, error] = useState(""),
    [offline, delay] = useState(false),
    [confirm, ask] = useState(false),
    [busy, working] = useState(false),
    [started, start] = useState(false);
  function draw() {
    if (!canvas.current) return;
    const all = [
      ...known.current,
      ...queue.current.filter(
        (q) => !known.current.some((s) => s.uid === q.uid),
      ),
    ];
    if (mine.current) all.push(mine.current);
    paint(canvas.current, all);
  }
  async function sync() {
    if (loading.current || document.hidden) return;
    const key = ticket.current;
    loading.current = true;
    try {
      const r = await fetch(apiUrl("canvas=" + cursor.current), {
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      const rows = (await r.json()) as {
        seq: number;
        author: number;
        uid: string;
        ink: string | null;
      }[];
      if (key !== ticket.current) return;
      const cache = new Map(known.current.map((s) => [s.uid, s]));
      const next = rows.map((row) =>
        row.ink ? { ...row, ink: JSON.parse(row.ink) } : cache.get(row.uid)!,
      );
      const changes =
        next.length !== known.current.length ||
        next.at(-1)?.seq !== known.current.at(-1)?.seq;
      known.current = next;
      cursor.current = next.at(-1)?.seq || 0;
      delay(false);
      start(true);
      canUndo(next.some((s) => s.author === me));
      if (changes) draw();
    } catch {
      delay(true);
    } finally {
      loading.current = false;
    }
  }
  useEffect(() => {
    sync();
    const timer = setInterval(sync, 1350);
    function warn(e: BeforeUnloadEvent) {
      if (queue.current.length) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [me]);
  async function flush() {
    if (sending.current) return;
    sending.current = true;
    error("");
    try {
      while (queue.current.length) {
        const s = queue.current[0];
        await api({
          action: "stroke",
          uid: s.uid,
          ink: JSON.stringify(s.ink),
          first: rewarded.current ? "0" : "1",
        });
        rewarded.current = true;
        ticket.current++;
        if (!known.current.some((v) => v.uid === s.uid)) known.current.push(s);
        queue.current.shift();
        count(queue.current.length);
        canUndo(true);
      }
      await sync();
    } catch (e) {
      error((e as Error).message || "Drawing could not sync.");
    } finally {
      sending.current = false;
    }
  }
  function move(e: PE<HTMLCanvasElement>) {
    if (!mine.current || e.pointerId !== pid.current) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = Math.max(
        0,
        Math.min(960, Math.round(((e.clientX - b.left) * 960) / b.width)),
      ),
      y = Math.max(
        0,
        Math.min(720, Math.round(((e.clientY - b.top) * 720) / b.height)),
      );
    const p = mine.current.ink.points;
    if (
      p.length &&
      Math.hypot(x - p[p.length - 1][0], y - p[p.length - 1][1]) < 1.5
    )
      return;
    if (p.length === 1500) {
      const prev = mine.current;
      finish(e);
      mine.current = {
        ...prev,
        uid: crypto.randomUUID(),
        ink: { ...prev.ink, points: [p[p.length - 1], [x, y]] },
      };
      draw();
      return;
    }
    p.push([x, y]);
    draw();
  }
  function begin(e: PE<HTMLCanvasElement>) {
    if (busy || mine.current || e.button !== 0 || !started) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pid.current = e.pointerId;
    mine.current = {
      author: me,
      uid: crypto.randomUUID(),
      seq: 0,
      ink: {
        color,
        width: color === "#ffffff" ? Math.max(24, width) : width,
        points: [],
      },
    };
    move(e);
  }
  function finish(e: PE<HTMLCanvasElement>) {
    if (!mine.current || e.pointerId !== pid.current) return;
    queue.current.push(mine.current);
    mine.current = null;
    count(queue.current.length);
    flush();
  }
  async function undo(clear = false) {
    const last = known.current.filter((s) => s.author === me).at(-1);
    if (!last || busy || pending) return;
    working(true);
    ask(false);
    try {
      await api({ action: clear ? "clear" : "undo", uid: last.uid });
      ticket.current++;
      known.current = known.current.filter((s) =>
        clear ? s.author !== me : s.uid !== last.uid,
      );
      draw();
      canUndo(known.current.some((s) => s.author === me));
      await sync();
    } catch {
      delay(true);
    } finally {
      working(false);
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = canvas.current!.toDataURL("image/png");
    a.download = "Our-drawing.png";
    a.click();
  }
  return (
    <section className="panel board">
      <div className="line">
        <h2>Shared canvas</h2>
        <small aria-live="polite">
          {offline
            ? "Reconnecting…"
            : !started
              ? "Connecting…"
              : pending
                ? pending + " unsaved"
                : "Synced"}
        </small>
      </div>
      <p>
        Draw together. Each stroke appears for both of you when you lift your
        finger.
      </p>
      <div className="paint-tools">
        <div className="palette">
          {inks.map((c, i) => (
            <button
              key={c}
              aria-label={
                ["Ink", "Rose", "Orange", "Yellow", "Green", "Blue", "Purple"][
                  i
                ]
              }
              aria-pressed={c === color}
              style={{ background: c }}
              onClick={() => pick(c)}
            >
              {c === color && <Check />}
            </button>
          ))}
          <button
            className={color === "#ffffff" ? "selected" : ""}
            title="Eraser"
            onClick={() => pick("#ffffff")}
          >
            <Eraser />
          </button>
        </div>
        <label>
          Size{" "}
          <input
            aria-label="Brush size"
            type="range"
            min="2"
            max="42"
            value={width}
            onChange={(e) => size(+e.target.value)}
          />
          {width}
        </label>
        <div>
          <button
            title="Undo my last stroke"
            disabled={!has || busy || !!pending}
            onClick={() => undo()}
          >
            <Undo2 />
          </button>
          <button
            title="Clear my strokes"
            disabled={!has || busy || !!pending}
            onClick={() => ask(true)}
          >
            <Trash2 />
          </button>
          <button title="Download PNG" onClick={download}>
            <Download />
          </button>
        </div>
      </div>
      {confirm && (
        <div className="actions">
          Clear your strokes? <button onClick={() => ask(false)}>Cancel</button>
          <button className="soft" onClick={() => undo(true)}>
            Clear mine
          </button>
        </div>
      )}
      {issue && (
        <p className="error">
          {issue}{" "}
          <button onClick={flush}>
            <RefreshCw />
            Retry
          </button>{" "}
          <button
            onClick={() => {
              queue.current = [];
              count(0);
              error("");
              draw();
            }}
          >
            Discard unsaved
          </button>
        </p>
      )}
      <div className="paperframe">
        <canvas
          width="960"
          height="720"
          ref={canvas}
          aria-label="Shared drawing surface"
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={finish}
          onLostPointerCapture={finish}
          onPointerCancel={finish}
        />
      </div>
    </section>
  );
}

export function Touch({
  paired,
  partner,
}: {
  paired: boolean;
  partner: string;
}) {
  const [local, mode] = useState(!paired),
    [held, hold] = useState([false, false]),
    [away, other] = useState(false),
    [bad, problem] = useState(false);
  const ids = useRef([-1, -1]),
    token = useRef(""),
    pairedNow = useRef(false),
    refresh = useRef(0);
  const both = held[0] && (local ? held[1] : away);
  function releaseRemote() {
    const t = token.current;
    token.current = "";
    refresh.current++;
    if (t)
      api({ action: "touch", phase: "end", token: t }, true).catch(() => {});
  }
  function stop() {
    ids.current = [-1, -1];
    hold([false, false]);
    other(false);
    releaseRemote();
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", hidden);
      releaseRemote();
    };
  }, []);
  useEffect(() => {
    if (local || !paired) return;
    let alive = true,
      timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (!alive) return;
      if (!document.hidden) {
        const t = token.current,
          version = refresh.current;
        try {
          const result = t
            ? await api({ action: "touch", token: t, phase: "pulse" })
            : await fetch(apiUrl("touch=1"), { cache: "no-store" }).then(
                (r) => {
                  if (!r.ok) throw Error();
                  return r.json();
                },
              );
          if (alive && version === refresh.current) {
            other(result.other);
            problem(false);
          }
        } catch {
          if (alive) {
            other(false);
            problem(true);
          }
        }
      }
      if (alive) timer = setTimeout(check, held[0] ? 430 : 1450);
    }
    check();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [local, paired, held[0]]);
  useEffect(() => {
    if (both && !pairedNow.current) navigator.vibrate?.([100, 70, 170]);
    if (!both && pairedNow.current) navigator.vibrate?.(0);
    pairedNow.current = both;
  }, [both]);
  function down(n: number, id: number) {
    if (ids.current[n] !== -1) return;
    ids.current[n] = id;
    if (!local) {
      other(false);
      const t = crypto.randomUUID();
      token.current = t;
      refresh.current++;
      api({ action: "touch", phase: "start", token: t })
        .then((v) => {
          if (t === token.current) {
            other(v.other);
            problem(false);
          } else
            api({ action: "touch", phase: "end", token: t }).catch(() => {});
        })
        .catch(() => {
          if (token.current === t) {
            problem(true);
            stop();
          }
        });
    }
    hold(ids.current.map((v) => v !== -1));
  }
  function up(n: number, id: number) {
    if (ids.current[n] !== id) return;
    ids.current[n] = -1;
    hold(ids.current.map((v) => v !== -1));
    if (!local) {
      other(false);
      releaseRemote();
    }
  }
  return (
    <section className="panel love">
      <h2>Love Touch</h2>
      <div className="chips">
        <button
          className={!local ? "selected" : ""}
          onClick={() => {
            stop();
            mode(false);
          }}
        >
          Two phones
        </button>
        <button
          className={local ? "selected" : ""}
          onClick={() => {
            stop();
            mode(true);
          }}
        >
          One screen
        </button>
      </div>
      {!local && !paired ? (
        <p>
          Connect your partner in Settings for two phones. You can try both
          hearts on one screen now.
        </p>
      ) : (
        <>
          <p>
            {local
              ? "Hold both pads with two fingers, or hold A and L on a keyboard."
              : "Open Love Touch on both phones and hold the pad together."}
          </p>
          <div className={"touchscene " + (both ? "joined" : "")}>
            <div className="halos" />
            <Heart className={"heart1 " + (held[0] ? "on" : "")} />
            <Heart
              className={"heart2 " + ((local ? held[1] : away) ? "on" : "")}
            />
            {both &&
              Array.from({ length: 9 }, (_, i) => (
                <span
                  key={i}
                  style={{ transform: "rotate(" + i * 40 + "deg)" }}
                >
                  <Heart />
                </span>
              ))}
          </div>
          <h3 aria-live="polite">
            {both
              ? "Hearts connected!"
              : !local && bad
                ? "Connection lost. Try holding again."
                : local
                  ? held.some(Boolean)
                    ? "One more heart…"
                    : "Ready for two fingers"
                  : held[0]
                    ? "Waiting for " + partner + "…"
                    : away
                      ? partner + " is here. Hold to join!"
                      : "Ready when you are"}
          </h3>
          <div className="pads">
            {(local ? [0, 1] : [0]).map((n) => (
              <button
                key={n}
                aria-pressed={held[n]}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  down(n, e.pointerId);
                }}
                onPointerUp={(e) => up(n, e.pointerId)}
                onPointerCancel={(e) => up(n, e.pointerId)}
                onLostPointerCapture={(e) => up(n, e.pointerId)}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    down(n, -2);
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") up(n, -2);
                }}
                onBlur={() => up(n, -2)}
              >
                <HandHeart />
                {local ? (n ? "Hold L" : "Hold A") : "Hold here"}
              </button>
            ))}
          </div>
          <small>Vibration depends on your phone and browser.</small>
        </>
      )}
      {local && <Keys down={down} up={up} />}
    </section>
  );
}
function Keys({
  down,
  up,
}: {
  down: (n: number, id: number) => void;
  up: (n: number, id: number) => void;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.repeat ||
        document.querySelector("dialog[open]")
      )
        return;
      const n = ["KeyA", "KeyL"].indexOf(e.code);
      if (n >= 0) (e.type === "keydown" ? down : up)(n, -3);
    };
    window.addEventListener("keydown", handler);
    window.addEventListener("keyup", handler);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("keyup", handler);
    };
  }, [down, up]);
  return null;
}
