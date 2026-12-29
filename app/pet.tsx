"use client";
import { useState, useEffect, useRef } from "react";
import {
  Pencil,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Moon,
  Orbit,
  Sun,
  Star,
  LockKeyhole,
  Carrot,
  Fish,
  Volleyball,
  Check,
} from "lucide-react";
import { api, hats, PetState } from "./shared";
import { Scenery } from "./pet-room";
import { startRoom, Command } from "./roam";
const coats: Record<string, string> = {
  Cream: "#fff9e9",
  Honey: "#ffcf92",
  Ash: "#c4c3ce",
  Cocoa: "#cf977b",
};
function Playground({
  pet: p,
  inspect,
  change,
  busy,
  expanded,
}: {
  pet: PetState;
  inspect: boolean;
  change: (field: string) => Promise<void>;
  busy: boolean;
  expanded: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null),
    engine = useRef<ReturnType<typeof startRoom> | null>(null);
  const [status, say] = useState("Exploring the room"),
    [tall, setTall] = useState(false),
    [quiet, pause] = useState(false);
  const cat = p.species === "Kitten",
    fur = coats[p.fur];
  const recent = useRef(Math.max(p.played, p.fed));
  const sent = useRef("");
  const updateMode = useRef({ inspect, quiet });
  updateMode.current = { inspect, quiet };
  useEffect(() => {
    const media = window.matchMedia(
      "(max-width: 680px) and (orientation:portrait)",
    );
    const resize = () => setTall(media.matches);
    resize();
    media.addEventListener("change", resize);
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => pause(pref.matches);
    check();
    pref.addEventListener("change", check);
    return () => {
      media.removeEventListener("change", resize);
      pref.removeEventListener("change", check);
    };
  }, []);
  useEffect(() => {
    const sim = startRoom(ref.current!, tall, cat, say);
    engine.current = sim;
    sim.pause(updateMode.current.quiet);
    sim.inspect(updateMode.current.inspect);
    return () => sim.destroy();
  }, [cat, tall]);
  useEffect(() => engine.current?.inspect(inspect), [inspect]);
  useEffect(() => engine.current?.pause(quiet), [quiet]);
  useEffect(() => {
    const t = Math.max(p.played, p.fed);
    if (t <= recent.current) return;
    recent.current = t;
    const next = t === p.played ? "play" : "feed";
    if (sent.current !== next) engine.current?.command(next);
    sent.current = "";
  }, [p.fed, p.played]);
  function action(move: Command) {
    engine.current?.command(move);
    if ((move === "feed" || move === "play") && !busy) {
      sent.current = move;
      change(move).finally(() => {
        window.setTimeout(() => {
          if (sent.current === move) sent.current = "";
        }, 3000);
      });
    }
  }
  return (
    <div className="playground">
      <div className="stage">
        <svg
          ref={ref}
          className="room"
          viewBox={tall ? "0 -168 1000 933" : "0 0 1000 621"}
          aria-label={
            p.name + "’s playroom. Tap to move, or choose an activity below."
          }
          role="img"
          onClick={(e) => {
            const svg = e.currentTarget,
              matrix = svg.getScreenCTM();
            if (!matrix) return;
            const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              matrix.inverse(),
            );
            const cmd = engine.current?.point(point.x, point.y);
            if (cmd && cmd !== "go") action(cmd);
          }}
        >
          <Scenery room={p.room} decor={p.decor} tall={tall} />
          <g data-motion="mark" style={{ display: "none" }}>
            <ellipse
              rx="36"
              ry="13"
              fill="none"
              stroke="white"
              strokeWidth="5"
            />
            <use href="#lovepip" y="-13" fill="#fff" />
          </g>
          <ellipse
            data-motion="shade"
            rx="133"
            ry="23"
            fill="#995136"
            opacity=".24"
          />
          <ellipse
            data-motion="ballShade"
            rx="31"
            ry="8"
            fill="#ba6e49"
            opacity=".29"
          />
          <g
            data-motion="body"
            transform="translate(500 504) scale(.52) translate(-340 -405)"
          >
            <g
              className="buddy"
              fill={fur}
              stroke="#794639"
              strokeWidth="4.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <g data-motion="tail">
                {cat ? (
                  <path d="M393 378Q465 393 476 337T504 335Q506 418 394 402Z" />
                ) : (
                  <circle cx="413" cy="362" r="32" />
                )}
              </g>
              <ellipse cx="340" cy="336" rx="85" ry="67" />
              <ellipse
                cx="340"
                cy="353"
                rx="51"
                ry="44"
                fill="#fff6e8"
                stroke="none"
              />
              {[0, 1].map((i) => (
                <g key={i} transform={i ? "translate(680 0) scale(-1 1)" : ""}>
                  <g data-motion={i ? "rear" : "front"}>
                    <ellipse cx="278" cy="385" rx="36" ry="26" />
                    <ellipse
                      cx="282"
                      cy="390"
                      rx="15"
                      ry="11"
                      fill="#ffaead"
                      stroke="none"
                    />
                    <path d="M280 309C286 365 337 356 315 313" />
                  </g>
                </g>
              ))}
              <g data-motion="head">
                <g className="pethead">
                  {[0, 1].map((i) => (
                    <g
                      key={i}
                      transform={i ? "translate(680 0) scale(-1 1)" : ""}
                    >
                      {cat ? (
                        <>
                          <path d="M223 208L217 117Q218 99 235 104L311 148" />
                          <path
                            fill="#ffa7ab"
                            stroke="none"
                            d="M237 178L234 124 288 152Z"
                          />
                        </>
                      ) : (
                        <>
                          <path d="M257 172C161 0 300 -14 318 158" />
                          <path
                            d="M269 166C205 34 287 27 300 161"
                            fill="#ffb6b4"
                            stroke="none"
                          />
                        </>
                      )}
                    </g>
                  ))}
                  <path d="M339 127C433 127 474 185 470 244C469 302 420 322 340 322C262 322 209 302 210 244C210 184 245 127 339 127Z" />
                  <g data-motion="face">
                    {cat && (
                      <path
                        d="M211 243L180 237M212 257L181 262M469 244L500 236M469 257L499 263"
                        fill="none"
                        strokeWidth="3.5"
                      />
                    )}
                    {[0, 1].map((i) => (
                      <g
                        key={i}
                        transform={i ? "translate(680 0) scale(-1 1)" : ""}
                      >
                        <ellipse
                          cx="250"
                          cy="263"
                          rx="21"
                          ry="12"
                          stroke="none"
                          fill="#ffada8"
                        />
                        <path
                          className="smiling"
                          d="M264 241Q275 221 289 239"
                          fill="none"
                          strokeWidth="7"
                        />
                        <path
                          className="asleep"
                          d="M264 238Q277 250 289 238"
                          strokeWidth="6"
                          fill="none"
                        />
                        <g stroke="none" className="blink">
                          <ellipse
                            cx="276"
                            cy="237"
                            rx="12"
                            ry="16"
                            fill="#522f28"
                          />
                          <circle cx="272" cy="231" r="4" fill="white" />
                        </g>
                      </g>
                    ))}
                    <path
                      d="M315 261Q327 276 340 257Q353 276 365 261"
                      fill="none"
                    />
                    <path
                      d="M331 248Q340 244 349 248Q340 264 331 248"
                      fill="#935845"
                    />
                  </g>
                  {p.hat === "Bow" && (
                    <g transform="translate(419 158) rotate(21)" fill="#e95570">
                      <path d="M0 0Q-50 -50 -48 -8Q-56 24 -44 24Q-28 26 0 4Q54 48 47 9Q54 -48 0 0" />
                      <circle r="13" fill="#ff889a" />
                    </g>
                  )}
                  {p.hat === "Beret" && (
                    <g
                      transform="translate(318 133) rotate(-11)"
                      fill="#d85461"
                    >
                      <path d="M-84 15Q-108 -29 -7 -37L-9 -52H7L9 -37Q107 -32 89 12Z" />
                      <rect x="-80" y="5" width="166" height="17" rx="8" />
                    </g>
                  )}
                  {p.hat === "Crown" && (
                    <path
                      fill="#ffd55f"
                      d="M298 142L280 79 321 100 340 57 362 100 402 79 387 142Z"
                    />
                  )}
                  {p.hat === "Daisy" && (
                    <g
                      transform="translate(418 165)"
                      fill="white"
                      strokeWidth="2.5"
                    >
                      {[0, 60, 120, 180, 240, 300].map((a) => (
                        <ellipse
                          key={a}
                          rx="12"
                          ry="18"
                          cy="-20"
                          transform={"rotate(" + a + ")"}
                        />
                      ))}
                      <circle r="15" fill="#ffcf4c" />
                    </g>
                  )}
                </g>
              </g>
              <g transform="translate(340 304)" className="snack">
                {cat ? (
                  <>
                    <ellipse rx="34" ry="18" fill="#8bbcc4" />
                    <path d="M25 0L54 -21V21Z" fill="#8bbcc4" />
                    <circle cx="-17" r="2" fill="#633d32" />
                  </>
                ) : (
                  <>
                    <path
                      d="M-30 11Q-58 -20 -31 -21L42 0Q45 8 -30 11Z"
                      fill="#ff9546"
                    />
                    <path
                      d="M-40 -3L-66 -22 -60 -6 -72 4 -42 6Z"
                      fill="#74ac5c"
                    />
                  </>
                )}
              </g>
            </g>
            <use
              href="#lovepip"
              x="504"
              y="164"
              fill="#ef526f"
              className="petlove"
            />
            <g
              className="sleepy"
              fill="#8753a3"
              stroke="white"
              strokeWidth="6"
              paintOrder="stroke"
              fontWeight="800"
            >
              <text x="475" y="187" fontSize="53">
                z
              </text>
              <text x="517" y="136" fontSize="65">
                Z
              </text>
            </g>
          </g>
          <g data-motion="ball" transform="translate(739 490)" strokeWidth="0">
            <circle r="29" fill="#e95976" />
            <path
              d="M-22 -18Q7 -21 22 18M-22 18Q-13 -15 22 -18"
              fill="none"
              stroke="#fff5dd"
              strokeWidth="6"
            />
            <ellipse
              cx="-11"
              cy="-16"
              rx="9"
              ry="5"
              fill="white"
              opacity=".46"
            />
          </g>
        </svg>
        <button
          className="roamtoggle"
          title={quiet ? "Resume roaming" : "Pause roaming"}
          aria-label={quiet ? "Resume roaming" : "Pause roaming"}
          onClick={() => pause(!quiet)}
        >
          {quiet ? <Play /> : <Pause />}
        </button>
      </div>
      <div className="petactions">
        <button
          disabled={busy}
          className="primary"
          onClick={() => action("feed")}
        >
          {cat ? <Fish /> : <Carrot />}Feed
        </button>
        <button
          disabled={busy}
          className="purple"
          onClick={() => action("play")}
        >
          <Volleyball />
          Play
        </button>
        <button className="springbutton" onClick={() => action("jump")}>
          <Orbit />
          Jump
        </button>
        <button
          className="sleepbutton"
          onClick={() => action(status === "A cozy nap" ? "come" : "nap")}
        >
          {status === "A cozy nap" ? (
            <>
              <Sun />
              Wake
            </>
          ) : (
            <>
              <Moon />
              Nap
            </>
          )}
        </button>
      </div>
      <div className="playtip">
        <span aria-live="polite">{status}</span>
        <span>
          Tap the floor to move, the window to perch, or {p.name} for a tickle.
        </span>
      </div>
      {expanded && (
        <button className="soft recall" onClick={() => action("come")}>
          Come here
        </button>
      )}
    </div>
  );
}
export function Pet({
  pet: p,
  stars,
  names,
  load,
}: {
  pet: PetState;
  stars: number;
  names: string[];
  load: () => Promise<void>;
}) {
  const [tab, show] = useState("Care"),
    [busy, work] = useState(false),
    [edit, rename] = useState(false),
    [expanded, expand] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);
  async function change(field: string, value = "") {
    work(true);
    warn("");
    try {
      await api({ action: "pet", field, value });
      await load();
      rename(false);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      work(false);
    }
  }
  function choices(label: string, field: keyof PetState, options: string[]) {
    return (
      <div className="petrow">
        <h3>{label}</h3>
        <div className="chips">
          {options.map((value) => {
            const need = field === "hat" ? hats[value] : 0,
              locked = need > stars;
            return (
              <button
                key={value}
                disabled={busy || locked}
                className={p[field] === value ? "selected" : ""}
                onClick={() => change(field, value)}
              >
                {locked ? (
                  <>
                    <LockKeyhole />
                    {need} ★
                  </>
                ) : p[field] === value ? (
                  <Check />
                ) : null}
                {value}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  function since(t: number) {
    const m = Math.max(0, Math.floor((Date.now() - t) / 60000));
    return m < 1
      ? "just now"
      : m < 60
        ? m + "m ago"
        : m < 1440
          ? Math.floor(m / 60) + "h ago"
          : Math.floor(m / 1440) + "d ago";
  }
  return (
    <section className={"panel petpage" + (expanded ? " enlarged" : "")}>
      <div className="playarea">
        <div className="line">
          {edit ? (
            <form
              className="rename"
              onSubmit={(e) => {
                e.preventDefault();
                change(
                  "name",
                  String(new FormData(e.currentTarget).get("name")),
                );
              }}
            >
              <input
                name="name"
                aria-label="Pet name"
                defaultValue={p.name}
                maxLength={24}
                required
              />
              <button disabled={busy}>Save</button>
              <button type="button" onClick={() => rename(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <button onClick={() => rename(true)} title="Rename pet">
              <h2>{p.name}</h2>
              <Pencil />
            </button>
          )}
          <div className="pettools">
            <div className="score">
              <Star fill="#ffd357" />
              {stars} {stars === 1 ? "star" : "stars"}
            </div>
            <button
              className="icon"
              title={expanded ? "Exit large room" : "Enlarge room"}
              aria-label={expanded ? "Exit large room" : "Enlarge room"}
              onClick={() => expand(!expanded)}
            >
              {expanded ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <Playground
          pet={p}
          busy={busy}
          inspect={tab === "Style" && !expanded}
          expanded={expanded}
          change={change}
        />
        {error && <p className="error">{error}</p>}
      </div>
      <div className="petlayout">
        <div>
          <div className="petnav">
            {["Care", "Style", "Room"].map((k) => (
              <button
                key={k}
                className={tab === k ? "selected" : ""}
                onClick={() => show(k)}
              >
                {k}
              </button>
            ))}
          </div>

          {tab === "Care" ? (
            <>
              <div className="caregrid">
                <div>
                  <h3>Our little routine</h3>
                  <p>
                    {p.fed
                      ? names[p.feeder!] +
                        " fed " +
                        p.name +
                        " " +
                        since(p.fed) +
                        "."
                      : p.name + " is ready for a snack."}
                  </p>
                  <p>
                    {p.played
                      ? names[p.player!] +
                        " played with " +
                        p.name +
                        " " +
                        since(p.played) +
                        "."
                      : "Try a game of catch."}
                  </p>
                </div>
                <div className="rewards">
                  <h3>
                    {stars >= 9
                      ? "All accessories unlocked!"
                      : "Earn accessories"}
                  </h3>
                  <p>
                    Earn one star per person for each different daily activity,
                    like feeding, playing, drawing or adding a song. Earn two
                    extra when you both take part on the same day.
                  </p>
                  <progress max={9} value={stars} />
                  <small>Daisy at 2 · Beret at 5 · Crown at 9</small>
                </div>
              </div>
            </>
          ) : tab === "Style" ? (
            <>
              {choices("Pet", "species", ["Bunny", "Kitten"])}
              {choices("Fur", "fur", Object.keys(coats))}
              {choices("Accessory", "hat", Object.keys(hats))}
            </>
          ) : (
            <>
              {choices("Wallpaper", "room", ["Peach", "Mint", "Lilac"])}
              {choices("Decorations", "decor", ["Plants", "Lanterns", "Stars"])}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
