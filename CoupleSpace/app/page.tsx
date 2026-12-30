"use client";
import { apiUrl, pinRoom } from "./shared";
import { useState, useEffect, useRef, FormEvent, ReactNode } from "react";
import {
  House,
  Clapperboard,
  Mails,
  Images,
  Route,
  Mail,
  CalendarHeart,
  ListChecks,
  Hourglass,
  Settings,
  Heart,
  Plus,
  LockKeyhole,
  Bell,
  ChevronDown,
  Menu,
  X,
  Paintbrush,
  Music2,
  AlarmClock,
  PawPrint,
  HandHeart,
  Palette,
  Disc3,
  Send,
  Clock,
  Shapes,
  Pencil,
  HeartPulse,
  MessageCircleHeart,
  CalendarDays,
  Check,
  Trash2,
  Download,
  ImagePlus,
  ChevronRight,
  Sparkles,
  PenLine,
  History,
  ChevronLeft,
} from "lucide-react";
import { Avatar, Bubbles, Doodle, Face, moods } from "./art";
import {
  Entry,
  State,
  now,
  days,
  shift,
  next,
  fmt,
  calendar,
  compress,
  promptFor,
} from "./common";
import { Canvas, Touch } from "./live";
import {
  Welcome,
  Postcards,
  Postcard,
  Moments,
  Memories,
  squeeze,
  Kind,
} from "./moments";
import { Watch } from "./watch";
import { api } from "./shared";
import { Partner, PartnerBar, AccountLabel } from "./partner";
import { Pet } from "./pet";
import { dhaka, initialPet, musicSite } from "./shared";
const extra: Record<string, [string, typeof House, string, string]> = {
  board: ["Shared canvas", Paintbrush, "", "Canvas"],
  song: ["Our playlist", Music2, "Add song", "Playlist"],
  schedule: ["Messages", AlarmClock, "Schedule message", "Messages"],
  pet: ["Our pet", PawPrint, "", "Our pet"],
  touch: ["Love Touch", HandHeart, "", "Love Touch"],
  postcards: ["Postcards", Mails, "", "Postcards"],
  watch: ["Watch Together", Clapperboard, "", "Watch"],
};
const pages: Record<string, [string, typeof House, string]> = {
  home: ["Home", House, ""],
  milestone: ["Timeline", Route, "Add milestone"],
  photo: ["Photo albums", Images, "Add photos"],
  plan: ["Bucket list", ListChecks, "Add plan"],
  letter: ["Love letters", Mail, "Write a letter"],
  capsule: ["Time capsules", Hourglass, "Seal a capsule"],
  reminder: ["Reminders", CalendarHeart, "Add reminder"],
  question: ["Daily questions", MessageCircleHeart, "Answer today"],
};
const img = (e: Entry) => apiUrl("photo=" + e.id);
const defaults: State = {
  me: 0,
  first: "",
  second: "",
  since: "",
  items: [],
  accountEmail: "",
  inbox: [],
  paired: false,
  day: now(),
};
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="dialogBody">
        <div className="line">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export default function App() {
  const [data, set] = useState<State>(defaults),
    [postKind, compose] = useState<Kind>("morning"),
    [page, show] = useState("home"),
    [modal, pop] = useState(""),
    [menu, open] = useState(false),
    [busy, working] = useState(false),
    [toast, tell] = useState(""),
    [error, warn] = useState(""),
    [failure, problem] = useState(""),
    [active, select] = useState<Entry | null>(null),
    [album, filter] = useState(""),
    [theme, paint] = useState("Rose"),
    [widget, pin] = useState("Memories"),
    [loaded, ready] = useState(false);
  const version = useRef(0),
    ttl = useRef<any>(null);
  const { day, me, items, since } = data;
  const names = [data.first, data.second];
  const start = since,
    prompt = promptFor(day);
  const entries = (kind: string) => items.filter((i) => i.kind === kind);
  const photos = entries("photo");
  const albums = Array.from(new Set(photos.map((i) => i.title)));
  const own = (kind: string, who = me) =>
    entries(kind).find((i) => i.day === day && i.author === who);
  const mood = own("mood"),
    other = own("mood", 1 - me),
    answer = own("question");
  const anniversary = {
    id: "anniversary",
    title: "Our anniversary",
    kind: "reminder",
    day: since,
    author: 0,
    done: 0,
    body: "Yearly",
    created: 0,
    size: 0,
  };
  const reminders = [...(since ? [anniversary] : []), ...entries("reminder")]
    .map((e) => ({
      ...e,
      when: e.body === "Yearly" ? next(e.day, day) : e.day,
    }))
    .sort((a, b) => a.when.localeCompare(b.when));
  const upcoming = reminders.filter((i) => i.when >= day),
    past = reminders.filter((i) => i.when < day);
  const plans = entries("plan"),
    sealed = entries("capsule"),
    letters = entries("letter");
  const [pageName, Icon, action] = extra[page] || pages[page];
  const minute = data.minute || dhaka();
  const scheduled = items.filter(
    (e) => e.kind === "message" || e.kind === "testmsg",
  );
  const received = (e: Entry) => e.author !== me || e.kind === "testmsg";
  const inbox = scheduled
    .filter((e) => e.day <= minute && received(e))
    .sort((a, b) => b.day.localeCompare(a.day));
  const unread = inbox.filter((e) => !e.done);
  const outbox = scheduled
    .filter((e) => e.day > minute)
    .sort((a, b) => a.day.localeCompare(b.day));
  const sent = scheduled
    .filter((e) => !received(e) && e.day <= minute)
    .sort((a, b) => b.day.localeCompare(a.day));
  const songs = entries("song");
  const newCards = entries("postcard").filter(
    (e) => !e.done && e.author !== me,
  );
  const lastMail = useRef<string[] | null>(null);
  const notice = (msg: string) => {
    clearTimeout(ttl.current);
    tell(msg);
    ttl.current = setTimeout(() => tell(""), 2800);
  };
  useEffect(() => {
    if (!loaded) return;
    const ids = unread.concat(newCards).map((i) => i.id);
    if (lastMail.current && ids.some((id) => !lastMail.current!.includes(id)))
      notice(
        newCards.length
          ? "A new postcard arrived"
          : "A scheduled message arrived",
      );
    lastMail.current = ids;
  }, [items, loaded]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      timer = setTimeout(
        () => {
          if (!document.hidden) load();
          tick();
        },
        60000 - (Date.now() % 60000) + 300,
      );
    }
    tick();
    return () => clearTimeout(timer);
  }, []);
  async function load() {
    const ticket = ++version.current;
    try {
      const r = await fetch(apiUrl(), { cache: "no-store" });
      if (ticket !== version.current) return;
      if (!r.ok) {
        if (r.status === 401 || r.status === 403) {
          set(defaults);
          pop("");
          select(null);
          ready(false);
        }
        problem(((await r.json()) as any).error || "Could not sync.");
        return;
      }
      const state = (await r.json()) as State;
      if (ticket === version.current) {
        pinRoom(state.room);
        set(state);
        ready(true);
        problem("");
      }
    } catch {
      problem("Unable to sync right now. Check your connection.");
    }
  }
  useEffect(() => {
    paint(localStorage.getItem("cs-theme") || "Rose");
    pin(localStorage.getItem("cs-widget") || "Memories");
    load();
    const tick = () => {
      if (!document.hidden) load();
    };
    let timer = setInterval(tick, 6500);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  function go(k: string) {
    if (extra[k]) load();
    show(k);
    open(false);
    pop("");
    filter("");
    window.scrollTo(0, 0);
  }
  function dialog(k: string, item: Entry | null = null) {
    select(item);
    warn("");
    pop(k);
    open(false);
  }
  function close() {
    if (!busy) pop("");
  }
  async function send(form: FormData) {
    const result = await fetch(apiUrl(), {
      method: "POST",
      headers: { "x-couplespace": "1" },
      body: form,
    });
    if (!result.ok)
      throw Error(
        ((await result.json()) as any).error || "Could not save your entry.",
      );
  }
  async function save(form: FormData, msg: string) {
    if (busy) return;
    working(true);
    warn("");
    let uploaded = 0;
    try {
      if (form.get("kind") === "photo") {
        const files = form.getAll("file") as File[];
        for (const f of files) {
          form.set("file", await compress(f), "memory.jpg");
          await send(form);
          uploaded++;
        }
        if (album) filter(String(form.get("title")).trim());
      } else await send(form);
      await load();
      pop("");
      notice(msg);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not save. Try again.";
      if (uploaded) {
        await load();
        pop("");
        notice(uploaded + " saved. " + message);
      } else if (modal) warn(message);
      else notice(message);
    } finally {
      working(false);
    }
  }
  function write(obj: Record<string, string>, msg: string) {
    const f = new FormData();
    Object.entries(obj).forEach(([k, v]) => f.set(k, v));
    save(f, msg);
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (modal === "settings") form.set("action", "profile");
    else if (modal === "song" || modal === "schedule")
      form.set("action", modal);
    else {
      form.set("kind", modal);
      if (!form.has("day")) form.set("day", day);
      if (modal === "question") form.set("title", prompt);
    }
    save(
      form,
      modal === "song"
        ? "Song added"
        : modal === "schedule"
          ? "Message scheduled"
          : modal === "settings"
            ? "Space updated"
            : modal === "capsule"
              ? "Time capsule sealed"
              : modal === "letter"
                ? "Letter saved to your space"
                : "Saved",
    );
  }
  const add = (k: string) => dialog(k);
  const remove = (e: Entry) =>
    e.author === me && e.id !== "anniversary" ? (
      <button
        className="icon delete"
        aria-label={"Delete " + e.title}
        onClick={() => dialog("delete", e)}
      >
        <Trash2 />
      </button>
    ) : null;
  const count = (d: string) => {
    const n = days(day, d);
    return n < 0
      ? "Passed"
      : n === 0
        ? "Today"
        : n === 1
          ? "Tomorrow"
          : "In " + n + " days";
  };
  const empty = (title: string, note: string, k = page) => (
    <div className="empty panel">
      <Heart />
      <h2>{title}</h2>
      <p>{note}</p>
      <button className="primary" onClick={() => add(k)}>
        <Plus />
        {k === "settings" ? "Set up space" : pages[k][2]}
      </button>
    </div>
  );
  const questionCard = (
    <article className="panel daily">
      <div className="headline">
        <MessageCircleHeart />
        <h2>Daily question</h2>
      </div>
      <Bubbles />
      <p>{prompt}</p>
      <button className="purple" onClick={() => add("question")}>
        <PenLine />
        {answer ? "View answers" : "Answer now"}
      </button>
    </article>
  );
  const photoGrid = (list: Entry[], group = false) => (
    <div className="gallery">
      {list.map((e) => (
        <button
          key={e.id}
          onClick={() => (group ? filter(e.title) : dialog("view", e))}
        >
          <img src={img(e)} alt={e.body || e.title} />
          {group && (
            <div>
              <b>{e.title}</b>
              <small>
                {photos.filter((p) => p.title === e.title).length} photos
              </small>
            </div>
          )}
        </button>
      ))}
    </div>
  );
  const reminderRow = (e: Entry & { when: string }) => (
    <article className="panel row" key={e.id}>
      <div className="datebox">
        {fmt(e.when, true).slice(0, 3)}
        <b>{Number(e.when.slice(-2))}</b>
      </div>
      <div className="grow">
        <h3>{e.title}</h3>
        <small>
          {count(e.when)} · {fmt(e.when, true)} · {e.body}
        </small>
      </div>
      {e.when >= day && (
        <button
          className="icon"
          title="Save to calendar"
          aria-label="Save to calendar"
          onClick={() => calendar(e, day)}
        >
          <Download />
        </button>
      )}
      {e.id === "anniversary" ? (
        <button
          className="icon"
          aria-label="Change date"
          onClick={() => add("settings")}
        >
          <Pencil />
        </button>
      ) : (
        remove(e)
      )}
    </article>
  );
  const planRow = (e: Entry) => (
    <article className="panel row" key={e.id}>
      <button
        className={"check " + (e.done ? "checked" : "")}
        disabled={busy}
        aria-label={e.done ? "Mark incomplete" : "Mark as done"}
        onClick={() =>
          write(
            { action: "toggle", id: e.id },
            e.done ? "Moved back to plans" : "Checked off together!",
          )
        }
      >
        {!!e.done && <Check />}
      </button>
      <div className="grow">
        <h3 className={e.done ? "strike" : ""}>{e.title}</h3>
        <small>
          {fmt(e.day)} · {names[e.author]}
        </small>
        {e.body && <p>{e.body}</p>}
      </div>
      {remove(e)}
    </article>
  );
  const history = (k: string) =>
    Array.from(new Set(entries(k).map((e) => e.day)))
      .sort()
      .reverse()
      .map((d) => (
        <div className="panel record" key={d}>
          <small>{fmt(d)}</small>
          {k === "question" && (
            <h3>{entries(k).find((e) => e.day === d)?.title}</h3>
          )}
          {entries(k)
            .filter((e) => e.day === d)
            .map((e) => (
              <div className="row" key={e.id}>
                <Avatar n={e.author} />
                <div className="grow">
                  <b>{names[e.author]}</b>
                  <p>{k === "question" ? e.body : e.title}</p>
                </div>
                {k === "mood" && <Face n={moods.indexOf(e.title)} />}
                {remove(e)}
              </div>
            ))}
        </div>
      ));
  const albumsPreview = (
    <section className="recent">
      <div className="line">
        <div className="headline">
          <Images />
          <h2>Recent memories</h2>
        </div>
        <button className="link" onClick={() => go("photo")}>
          View all <ChevronRight />
        </button>
      </div>
      {photos.length ? (
        photoGrid(photos.slice(0, 4))
      ) : (
        <button className="upload" onClick={() => add("photo")}>
          <ImagePlus />
          Add your first photo
        </button>
      )}
    </section>
  );
  const shortcuts = (
    <section className="shortcuts" aria-label="Together">
      {Object.entries(extra)
        .slice(0, 5)
        .map(([k, [title, I, , label]]) => (
          <button
            key={k}
            aria-label={title}
            className={page === k ? "active" : ""}
            onClick={() => go(k)}
          >
            <span>
              <I />
              {k === "schedule" && unread.length > 0 && <i />}
            </span>
            {label}
          </button>
        ))}
    </section>
  );
  const stamp = (t: string) =>
    new Date(t + ":00+06:00").toLocaleString("en-US", {
      timeZone: "Asia/Dhaka",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  const message = (e: Entry) => (
    <article key={e.id} className="panel row message">
      {e.day > minute ? <Clock /> : <Mail />}
      <div className="grow">
        <small>
          {e.kind === "testmsg"
            ? "Only me"
            : e.author !== me
              ? "From " + names[e.author]
              : "To " + names[1 - me]}{" "}
          · {stamp(e.day)}
          {e.day <= minute && received(e) && !e.done ? " · New" : ""}
        </small>
        <p>{e.body}</p>
      </div>
      {remove(e)}
    </article>
  );
  const playlist = (
    <section className="collection">
      <div className="cover">
        <div className="vinyl">
          <Disc3 />
        </div>
        <div>
          <h2>Soundtrack of us</h2>
          <p>
            {songs.length
              ? songs.length +
                (songs.length === 1 ? " song" : " songs") +
                " · " +
                names.join(" & ")
              : "Save a song and the memory that goes with it."}
          </p>
          <button className="soft" onClick={() => add("song")}>
            <Plus />
            Add song
          </button>
        </div>
      </div>
      {songs.map((e) => {
        const { artist, link, note } = JSON.parse(e.body);
        const site = musicSite(link);
        return (
          <article className="row panel track" key={e.id}>
            <div className="disc">
              <Music2 />
            </div>
            <div className="grow">
              <h3>{e.title}</h3>
              <small>
                {artist ? artist + " · " : ""}Added by {names[e.author]}
              </small>
              {note && <p>{note}</p>}
            </div>
            {site && (
              <a
                href={link}
                target="_blank"
                rel="noreferrer noopener"
                className="soft"
              >
                Open {site}
              </a>
            )}
            {remove(e)}
          </article>
        );
      })}
    </section>
  );
  const messages = (
    <section className="collection">
      <div className="cover mailcover">
        <div className="vinyl">
          <Send />
        </div>
        <div>
          <h2>A note for later</h2>
          <p>
            Messages arrive here at the chosen time, even if the app is closed.
            All times are in Dhaka.
          </p>
          <button className="soft" onClick={() => add("schedule")}>
            <AlarmClock />
            Schedule message
          </button>
        </div>
      </div>
      <div className="line">
        <h2>Inbox</h2>
        {unread.length > 0 && (
          <button
            className="link"
            disabled={busy}
            onClick={() => write({ action: "read" }, "Marked as read")}
          >
            Mark all as read
          </button>
        )}
      </div>
      {inbox.length ? (
        inbox.map(message)
      ) : (
        <p>Try a message to yourself to see how delivery works.</p>
      )}
      {!!outbox.length && (
        <>
          <h2>Scheduled</h2>
          {outbox.map(message)}
        </>
      )}
      {!!sent.length && (
        <>
          <h2>Sent</h2>
          {sent.map(message)}
        </>
      )}
    </section>
  );
  if (!loaded || !data.first || !data.second)
    return (
      <Welcome loaded={loaded} data={data} failure={failure} load={load} />
    );
  function openPostcard(e: Entry) {
    if (e.title === "hug") squeeze();
    dialog("postcard", e);
    if (e.author !== me && !e.done)
      api({ action: "openCard", id: e.id })
        .then(load)
        .catch(() => notice("Couldn’t mark as read"));
  }
  const mediaProps = { names, data, load, remove, notice };
  const home = (
    <>
      <section className="hero">
        <div className="heroText">
          <div className="together">
            <Heart fill="currentColor" />
            {since
              ? days(start, day).toLocaleString("en-US") + " days together"
              : "Our private space"}
          </div>
          <h1 className={names.join("").length > 16 ? "long" : ""}>
            {names[0]} <span>&amp;</span> {names[1]}
            <Doodle />
          </h1>
          {since && (
            <div className="since">
              <CalendarDays />
              Since {fmt(start)}
            </div>
          )}
        </div>
        <button
          className="edit"
          onClick={() => add("settings")}
          aria-label="Personalize space"
        >
          <Pencil />
          {!since && "Add date"}
        </button>
      </section>
      <PartnerBar data={data} open={() => dialog("partner")} />
      {shortcuts}
      {newCards.length > 0 && (
        <button
          className="soft newPost"
          onClick={() => openPostcard(newCards[0])}
        >
          <Mails />
          Open a postcard from {names[1 - me]}
          <ChevronRight />
        </button>
      )}
      <Memories data={data} view={(e) => dialog("view", e)} />
      <Moments
        unread={newCards.length}
        choose={(k) => {
          compose(k);
          go("postcards");
        }}
        watch={() => go("watch")}
      />
      <section className="widgets">
        <article className="panel mood">
          <div className="line">
            <div className="headline">
              <HeartPulse />
              <h2>Today’s mood</h2>
            </div>
            <button
              className="icon"
              aria-label="Mood history"
              title="Mood history"
              onClick={() => add("mood")}
            >
              <History />
            </button>
          </div>
          <p>
            {mood
              ? "You’re feeling " +
                mood.title.toLowerCase() +
                (other
                  ? " · " +
                    names[1 - me] +
                    " feels " +
                    other.title.toLowerCase()
                  : "")
              : other
                ? names[1 - me] +
                  " feels " +
                  other.title.toLowerCase() +
                  ". How about you?"
                : "How are you feeling today?"}
          </p>
          <div className="moods">
            {moods.map((m, n) => (
              <button
                aria-pressed={mood?.title === m}
                disabled={busy}
                key={m}
                onClick={() =>
                  write({ kind: "mood", title: m, day }, "Mood updated")
                }
              >
                <Face n={n} />
                {m}
              </button>
            ))}
          </div>
        </article>
        {questionCard}
      </section>
      {widget === "Countdown" && (
        <section className="bonus">
          <h2>Coming up</h2>
          {upcoming[0]
            ? reminderRow(upcoming[0])
            : empty(
                "Save a special date",
                "Add your next celebration.",
                "reminder",
              )}
        </section>
      )}
      {widget === "Plans" && (
        <section className="bonus">
          <h2>Next up</h2>
          {plans.some((e) => !e.done)
            ? plans
                .filter((e) => !e.done)
                .slice(0, 3)
                .map(planRow)
            : empty("Plan a date", "Add your next adventure.", "plan")}
        </section>
      )}
      {albumsPreview}
    </>
  );
  const journey = items
    .filter((e) => ["photo", "milestone"].includes(e.kind))
    .concat(
      since
        ? [
            {
              ...anniversary,
              title: "Our story began",
              body: "",
              kind: "milestone",
            },
          ]
        : [],
    )
    .sort((a, b) => b.day.localeCompare(a.day));
  const pane = extra[page] ? (
    <>
      {page !== "postcards" && page !== "watch" && shortcuts}
      {page === "postcards" ? (
        <Postcards {...mediaProps} initial={postKind} open={openPostcard} />
      ) : page === "watch" ? (
        <Watch {...mediaProps} />
      ) : page === "pet" ? (
        <Pet
          pet={data.pet || initialPet}
          names={names}
          stars={data.stars || 0}
          load={load}
        />
      ) : page === "touch" ? (
        <Touch paired={data.paired} partner={names[1 - me]} />
      ) : page === "board" ? (
        <Canvas me={me} />
      ) : page === "song" ? (
        playlist
      ) : (
        messages
      )}
    </>
  ) : page === "home" ? (
    home
  ) : page === "photo" ? (
    <>
      {album && (
        <button className="back" onClick={() => filter("")}>
          <ChevronLeft />
          All albums
        </button>
      )}
      {photos.length
        ? album
          ? photoGrid(photos.filter((e) => e.title === album))
          : photoGrid(
              albums.map((a) => photos.find((e) => e.title === a)!),
              true,
            )
        : empty(
            "Your first album",
            "Pick a few photos and give your album a name.",
          )}
    </>
  ) : page === "milestone" ? (
    journey.length ? (
      <div className="timeline">
        {journey.map((e) => (
          <div className="panel row" key={e.id}>
            {e.kind === "photo" && (
              <button className="thumb" onClick={() => dialog("view", e)}>
                <img src={img(e)} alt={e.title} />
              </button>
            )}
            <div className="grow">
              <small>{fmt(e.day)}</small>
              <h2>{e.title}</h2>
              <p>{e.body}</p>
            </div>
            {remove(e)}
          </div>
        ))}
      </div>
    ) : (
      empty(
        "Every story starts somewhere",
        "Record the day you met or a date you still talk about.",
      )
    )
  ) : page === "plan" ? (
    plans.length ? (
      <>
        <p>
          {plans.filter((e) => e.done).length} of {plans.length} completed
          together
        </p>
        {plans
          .slice()
          .sort((a, b) => a.done - b.done)
          .map(planRow)}
      </>
    ) : (
      empty(
        "Dream a little",
        "Plan your next weekend, dream trip or shared goal.",
      )
    )
  ) : page === "question" ? (
    <div className="questions">
      {questionCard}
      <h2>Our answers</h2>
      {history("question")}
      {!entries("question").length && <p>Your answers will appear here.</p>}
    </div>
  ) : page === "reminder" ? (
    reminders.length ? (
      <>
        <p>Download a date to add a one-day reminder to your calendar.</p>
        {upcoming.map(reminderRow)}
        {!!past.length && <h2>Past dates</h2>}
        {past.map(reminderRow)}
      </>
    ) : (
      empty(
        "Never miss a special day",
        "Set a one-time reminder or an annual anniversary.",
      )
    )
  ) : page === "letter" || page === "capsule" ? (
    (page === "letter" ? letters : sealed).length ? (
      <div className="letters">
        {entries(page).map((e) => {
          const locked = page === "capsule" && e.day > day;
          return (
            <article key={e.id} className="panel note">
              <div className="line">
                {locked ? <LockKeyhole /> : <Icon />}
                {remove(e)}
              </div>
              <h2>{e.title}</h2>
              <p>
                From {names[e.author]} · {locked ? "Opens " : ""}
                {fmt(e.day, true)}
              </p>
              <button
                className="soft"
                disabled={locked}
                onClick={() => dialog("view", e)}
              >
                {locked
                  ? count(e.day)
                  : page === "letter"
                    ? "Read letter"
                    : "Open capsule"}
              </button>
            </article>
          );
        })}
      </div>
    ) : page === "letter" ? (
      empty(
        "A letter just for them",
        "Leave a few words for your partner to read here.",
      )
    ) : (
      empty(
        "A surprise for your future selves",
        "Write a message and choose when you can both open it.",
      )
    )
  ) : null;

  const formFields =
    modal === "song" ? (
      <>
        <label>
          Song title
          <input
            name="title"
            placeholder="Our favorite song"
            required
            maxLength={120}
          />
        </label>
        <label>
          Artist (optional)
          <input name="artist" maxLength={100} />
        </label>
        <label>
          Song link
          <input
            name="link"
            type="url"
            placeholder="https://…"
            required
            maxLength={1800}
          />
        </label>
        <small>
          Use a share link from Spotify, YouTube, Apple Music, SoundCloud,
          Amazon Music, Deezer or TIDAL. Playback opens in that service.
        </small>
        <label>
          Why this song? (optional)
          <textarea
            rows={3}
            name="note"
            placeholder="It takes me back to…"
            maxLength={500}
          />
        </label>
      </>
    ) : modal === "schedule" ? (
      <>
        <label>
          Send to
          <select name="target" defaultValue={data.paired ? "partner" : "self"}>
            <option value="partner">{names[1 - me]}</option>
            <option value="self">Only me · test</option>
          </select>
          <ChevronDown />
        </label>
        {!data.paired && (
          <small>
            Your partner will need to connect before they can read messages.
            Test messages stay private to you.
          </small>
        )}
        <label>
          Delivery time in Dhaka
          <input
            type="datetime-local"
            name="when"
            min={dhaka(Date.now() + 60000)}
            defaultValue={dhaka(Date.now() + 120000)}
            required
          />
        </label>
        <label>
          Message
          <textarea
            name="body"
            rows={4}
            placeholder="A little reminder that…"
            maxLength={4000}
            required
          />
        </label>
        <small>
          Delivered to the in-app inbox. You can cancel by deleting it before
          the chosen time.
        </small>
      </>
    ) : modal === "settings" ? (
      <>
        <p>Choose your names and the date your story began.</p>
        <div className="fields">
          <label>
            {me ? "Partner’s name" : "Your name"}
            <input
              name="first"
              maxLength={24}
              defaultValue={data.first || ""}
              placeholder="First name"
              required
            />
          </label>
          <label>
            {me ? "Your name" : "Partner’s name"}
            <input
              name="second"
              maxLength={24}
              defaultValue={data.second || ""}
              placeholder="First name"
              required
            />
          </label>
        </div>
        <label>
          Together since
          <input
            type="date"
            name="since"
            min="1900-01-01"
            max={day}
            defaultValue={since || ""}
          />
        </label>
        <small>Add a date for a yearly anniversary reminder.</small>
        <button
          type="button"
          className="soft full"
          onClick={() => dialog("partner")}
        >
          <Mails />
          {data.linked ? "Manage linked accounts" : "Partner invitations"}
        </button>
        <AccountLabel data={data} />
      </>
    ) : modal === "question" ? (
      <>
        <h3>{prompt}</h3>
        {own("question", 1 - me) && (
          <div className="reply">
            <b>{names[1 - me]}</b>
            <p>{own("question", 1 - me)?.body}</p>
          </div>
        )}
        <label>
          Your answer
          <textarea
            rows={4}
            name="body"
            placeholder="Share a thought…"
            defaultValue={answer?.body || ""}
            required
            maxLength={10000}
          />
        </label>
        <small>Your partner can see your answer once saved.</small>
      </>
    ) : modal === "photo" ? (
      <>
        <label>
          Choose photos
          <input name="file" type="file" accept="image/*" multiple required />
        </label>
        <label>
          Album name
          <input
            name="title"
            list="albums"
            autoComplete="off"
            placeholder="Create or choose an album"
            defaultValue={album}
            required
            maxLength={140}
          />
          <datalist id="albums">
            {albums.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>
        {!!albums.length && (
          <div className="chips">
            {albums.map((a) => (
              <button
                key={a}
                type="button"
                onClick={(e) => {
                  (
                    e.currentTarget.form!.elements.namedItem(
                      "title",
                    ) as HTMLInputElement
                  ).value = a;
                }}
              >
                {a}
              </button>
            ))}
          </div>
        )}
        <label>
          Date
          <input name="day" type="date" defaultValue={day} max={day} required />
        </label>
        <label>
          Caption (optional)
          <input name="body" maxLength={250} />
        </label>
        <small>
          Photos are resized to a maximum of 1,920 pixels on the long side.
        </small>
      </>
    ) : (
      <>
        <label>
          {modal === "plan"
            ? "What do you want to do?"
            : modal === "reminder"
              ? "Occasion"
              : "Title"}
          <input
            name="title"
            placeholder={
              (
                {
                  letter: "To my favorite person",
                  capsule: "To us, a year from now",
                  plan: "Watch the sunrise together",
                  milestone: "Our first date",
                  reminder: "First date anniversary",
                } as any
              )[modal]
            }
            required
            maxLength={140}
          />
        </label>
        {modal !== "letter" && (
          <label>
            {modal === "capsule"
              ? "Open on"
              : modal === "plan"
                ? "Target date (optional)"
                : "Date"}
            <input
              name="day"
              type="date"
              min={modal === "capsule" ? shift(day, 1) : "1900-01-01"}
              max={modal === "milestone" ? day : undefined}
              defaultValue={
                modal === "capsule"
                  ? shift(day, 30)
                  : modal === "plan"
                    ? ""
                    : day
              }
              required={modal !== "plan"}
            />
          </label>
        )}
        {modal === "reminder" ? (
          <label>
            Repeat
            <select name="body">
              <option>Yearly</option>
              <option>Once</option>
            </select>
            <ChevronDown />
          </label>
        ) : (
          <label>
            {["letter", "capsule"].includes(modal)
              ? "Message"
              : "Notes (optional)"}
            <textarea
              className={modal === "letter" ? "hand" : ""}
              name="body"
              rows={modal === "letter" ? 7 : 4}
              maxLength={10000}
              required={["letter", "capsule"].includes(modal)}
              placeholder={
                modal === "letter"
                  ? "Dear " + names[1 - me] + "…"
                  : "Write here…"
              }
            />
          </label>
        )}
        {modal === "capsule" && (
          <small>
            Neither of you can read this in the app until midnight in Dhaka on
            the date you choose.
          </small>
        )}
        {modal === "letter" && (
          <small>
            Your partner can read this in Love letters when connected.
          </small>
        )}
      </>
    );
  const titles: Record<string, string> = {
    partner: "Partner & account",
    settings: "Space settings",
    plus: "Personalize",
    together: "Together",
    schedule: "Schedule message",
    song: "Add song",
    add: "Add something",
    view: active?.title || "",
    delete: "Remove this entry?",
    mood: "Mood history",
    bell: "Notifications",
    postcard: "A little love",
    question: "Daily question",
  };
  const sidebar = (
    <>
      <button className="brand" onClick={() => go("home")}>
        <img src="/favicon.svg" alt="" />
        CoupleSpace
      </button>
      <nav>
        {Object.entries(pages).map(([k, [title, I]]) => (
          <div key={k}>
            <button
              className={page === k ? "selected" : ""}
              aria-current={page === k ? "page" : undefined}
              key={k}
              onClick={() => go(k)}
            >
              <I />
              {title}
            </button>
            {k === "home" && (
              <button
                className={extra[page] ? "selected" : ""}
                onClick={() => add("together")}
              >
                <Shapes />
                Together
              </button>
            )}
          </div>
        ))}
      </nav>
      <div className="bottom">
        <button className="premium" onClick={() => add("plus")}>
          <div>
            <Palette />
            Personalize
          </div>
          <span>Themes &amp; home widgets</span>
          <Sparkles className="stars" />
        </button>
        <button onClick={() => add("settings")}>
          <Settings />
          Settings
        </button>
      </div>
    </>
  );
  const alert =
    data.inbox.length > 0 ||
    newCards.length > 0 ||
    unread.length > 0 ||
    upcoming.some((e) => days(day, e.when) <= 7) ||
    sealed.some((e) => e.day === day);
  return (
    <div className="shell" data-theme={theme}>
      {menu && (
        <button
          className="overlay"
          aria-label="Close menu"
          onClick={() => open(false)}
        />
      )}
      <aside className={menu ? "visible" : ""}>{sidebar}</aside>
      <main>
        <div className="wrap">
          <header>
            <button
              className="icon burger"
              onClick={() => open(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>
            <h1>
              {page === "home"
                ? "Our space"
                : page === "photo" && album
                  ? album
                  : pageName}
            </h1>
            {page === "home" && (
              <div className="private">
                <LockKeyhole />
                Private
              </div>
            )}
            <div className="controls">
              <button
                className="primary create"
                aria-label={action || "Add new"}
                onClick={() => add(action ? page : "add")}
              >
                <Plus />
                <span>{action || "Add new"}</span>
              </button>
              <button
                className="icon bell"
                onClick={() => add("bell")}
                aria-label="Notifications"
              >
                <Bell />
                {alert && <i />}
              </button>
              <button
                className="people"
                onClick={() => add("settings")}
                aria-label="Space settings"
              >
                <Avatar n={0} />
                <Avatar n={1} />
              </button>
            </div>
          </header>
          {failure && (
            <div className="error">
              {failure} <button onClick={load}>Retry</button>
            </div>
          )}
          {pane}
        </div>
      </main>
      {modal && (
        <Dialog
          key={modal}
          title={titles[modal] || pages[modal]?.[2]}
          close={close}
        >
          {modal === "partner" ? (
            <Partner data={data} load={load} />
          ) : modal === "together" ? (
            <div className="options">
              {Object.entries(extra).map(([k, [title, I]]) => (
                <button key={k} onClick={() => go(k)}>
                  <I />
                  {title}
                  <ChevronRight />
                </button>
              ))}
            </div>
          ) : modal === "add" ? (
            <div className="options">
              {Object.keys(pages)
                .slice(1, -1)
                .concat(["song", "schedule"])
                .map((k) => {
                  const [, I, title] = extra[k] || pages[k];
                  return (
                    <button key={k} onClick={() => add(k)}>
                      <I />
                      {title}
                      <ChevronRight />
                    </button>
                  );
                })}
            </div>
          ) : modal === "plus" ? (
            <>
              <p>Choose a theme and a home widget for this device.</p>
              <h3>Theme</h3>
              <div className="chips">
                {["Rose", "Lilac", "Forest"].map((t) => (
                  <button
                    className={theme === t ? "selected" : ""}
                    onClick={() => {
                      localStorage.setItem("cs-theme", t);
                      paint(t);
                    }}
                    key={t}
                  >
                    <i className={t} />
                    {t}
                  </button>
                ))}
              </div>
              <h3>Home widget</h3>
              <div className="chips">
                {["Memories", "Countdown", "Plans"].map((t) => (
                  <button
                    key={t}
                    className={widget === t ? "selected" : ""}
                    onClick={() => {
                      localStorage.setItem("cs-widget", t);
                      pin(t);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <h3>Shared media storage</h3>
              <progress
                value={items.reduce((n, e) => n + e.size, 0)}
                max={262144000}
              />
              <small>
                {(items.reduce((n, e) => n + e.size, 0) / 1048576).toFixed(1)}{" "}
                of 250 MB used.
              </small>
              <button className="primary full" onClick={() => go("home")}>
                Done
              </button>
            </>
          ) : modal === "mood" ? (
            <>
              {!entries("mood").length && (
                <p>Choose how you feel on Home to start your mood history.</p>
              )}
              {history("mood")}
            </>
          ) : modal === "bell" ? (
            <>
              {data.inbox.length > 0 && (
                <button
                  className="row panel wide"
                  onClick={() => dialog("partner")}
                >
                  <Mails />
                  Partner invitations ({data.inbox.length})
                </button>
              )}
              {unread.length > 0 && (
                <button
                  className="row panel wide"
                  onClick={() => go("schedule")}
                >
                  <Mail />
                  {unread.length} new{" "}
                  {unread.length === 1 ? "message" : "messages"}
                </button>
              )}
              {newCards.map((e) => (
                <button
                  key={e.id}
                  className="row panel wide"
                  onClick={() => openPostcard(e)}
                >
                  <Mails />
                  Postcard from {names[e.author]}
                </button>
              ))}
              {!data.inbox.length &&
                !newCards.length &&
                !unread.length &&
                !upcoming.length &&
                !sealed.length && (
                  <p>
                    No upcoming reminders. Add a date or set your anniversary in
                    Settings.
                  </p>
                )}
              {upcoming.map(reminderRow)}
              {sealed.map((e) => (
                <button
                  key={e.id}
                  className="row panel wide"
                  onClick={() => go("capsule")}
                >
                  <Hourglass />
                  {e.title} · {e.day <= day ? "Ready to open" : count(e.day)}
                </button>
              ))}
              <button className="primary full" onClick={() => go("reminder")}>
                Manage reminders
              </button>
            </>
          ) : modal === "postcard" && active ? (
            <>
              <Postcard
                kind={active.title as Kind}
                to={names[1 - active.author]}
                from={names[active.author]}
                note={active.body}
                audio={
                  active.title === "voice"
                    ? apiUrl("media=" + active.id)
                    : undefined
                }
              />
              <div className="line">
                <small>{fmt(active.day)}</small>
                {active.title === "hug" && (
                  <button
                    className="soft"
                    onClick={() => {
                      if (!squeeze())
                        notice("Vibration isn’t available on this device.");
                    }}
                  >
                    <Heart />
                    Feel it again
                  </button>
                )}
                {remove(active)}
              </div>
            </>
          ) : modal === "view" && active ? (
            <>
              {active.kind === "photo" ? (
                <img className="view" src={img(active)} alt={active.title} />
              ) : (
                <div className="paper">
                  <Heart />
                  <p>{active.body}</p>
                </div>
              )}
              {active.kind === "photo" && <p>{active.body}</p>}
              <div className="line">
                <small>
                  {names[active.author]} · {fmt(active.day)}
                </small>
                {remove(active)}
              </div>
            </>
          ) : modal === "delete" && active ? (
            <>
              <p>
                “{active.title}” will be removed from your space. This can’t be
                undone.
              </p>
              <div className="actions">
                <button onClick={close}>Cancel</button>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    write({ action: "delete", id: active.id }, "Removed")
                  }
                >
                  Remove
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={submit}>
              {formFields}
              <button disabled={busy || !loaded} className="primary full">
                {busy
                  ? "Saving…"
                  : modal === "letter"
                    ? "Send letter"
                    : modal === "settings"
                      ? "Save changes"
                      : modal === "question"
                        ? "Save answer"
                        : (extra[modal] || pages[modal])?.[2]}
              </button>
            </form>
          )}
          {(error || failure) && (
            <p className="error" role="alert">
              {error || failure}
            </p>
          )}
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
