import { dhaka, hats, musicSite } from "../shared";
import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../chatgpt-auth";
import { z } from "zod";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (value: any, status = 200) =>
  Response.json(value, { status, headers });
const fail = (error: string, status = 400) => json({ error }, status);
const db = () => env.DB!;
const sql = (q: string, ...args: any[]) =>
  db()
    .prepare(q)
    .bind(...args);
type Space = {
  owner: string;
  partner: string | null;
  email: string | null;
  first: string;
  second: string;
  since: string;
};
const getSpace = () => sql("SELECT * FROM space WHERE id=1").first<Space>();
const today = () => new Date(Date.now() + 21600000).toISOString().slice(0, 10);
async function session() {
  const user = await getChatGPTUser();
  if (!user) return fail("Please sign in to access your space.", 401);
  const uid = user.userId,
    email = user.email.trim().toLowerCase();
  let row = await getSpace();
  if (!row) {
    await sql("INSERT OR IGNORE INTO space(id,owner) VALUES(1,?)", uid).run();
    row = (await getSpace())!;
  }
  if (uid === row.owner) return { me: 0, row, email };
  if (!row.partner && row.email === email) {
    await sql(
      "UPDATE space SET partner=? WHERE id=1 AND partner IS NULL AND email=?",
      uid,
      email,
    ).run();
    row = (await getSpace())!;
  }
  if (row.partner !== uid)
    return fail(
      "This space is private. Ask the owner to link your sign-in email.",
      403,
    );
  return { me: 1, row, email };
}
const reward = (who: number, activity: string) => {
  const d = today();
  return sql(
    "INSERT OR IGNORE INTO treats(id,who,day) VALUES(?,?,?)",
    [d, who, activity].join(":"),
    who,
    d,
  ).run();
};
async function stars() {
  const total = await sql(
    "SELECT count(*) + 2 * (SELECT count(*) FROM (SELECT day FROM treats GROUP BY day HAVING count(DISTINCT who)=2)) AS n FROM treats",
  ).first<{ n: number }>();
  return total?.n || 0;
}
async function otherTouch(me: number) {
  const other = await sql(
    "SELECT updated FROM touches WHERE who=? AND active=1",
    1 - me,
  ).first<{ updated: number }>();
  return !!other && other.updated > Date.now() - 2100;
}
export async function GET(req: Request) {
  const auth = await session();
  if (auth instanceof Response) return auth;
  const { me, row } = auth;
  const params = new URL(req.url).searchParams;
  if (params.has("canvas")) {
    const cursor = Number(params.get("canvas"));
    if (!Number.isSafeInteger(cursor) || cursor < 0)
      return fail("Invalid cursor.");
    const { results } = await sql(
      "SELECT seq,uid,author,CASE WHEN seq>? THEN ink ELSE NULL END AS ink FROM drawings ORDER BY seq",
      cursor,
    ).all();
    return json(results);
  }
  if (params.has("touch")) return json({ other: await otherTouch(me) });
  if (params.has("watch")) {
    const clip = await sql(
      "SELECT body,done,created FROM entries WHERE kind='video' AND id=?",
      params.get("watch"),
    ).first();
    return clip
      ? json({ clip, now: Date.now() })
      : fail("This video has been removed.", 404);
  }
  if (params.has("media")) {
    const id = params.get("media")!;
    const record = await sql(
      "SELECT size FROM entries WHERE id=? AND (kind='video' OR (kind='postcard' AND title='voice'))",
      id,
    ).first<{ size: number }>();
    if (!record) return fail("Recording unavailable.", 404);
    const range = req.headers.get("range");
    const size = record.size;
    let start = 0,
      end = size - 1;
    if (range) {
      const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
      const invalid = () =>
        new Response(null, {
          status: 416,
          headers: { ...headers, "Content-Range": "bytes */" + size },
        });
      if (!parts || (!parts[1] && !parts[2])) return invalid();
      if (!parts[1]) start = Math.max(0, size - Number(parts[2]));
      else {
        start = Number(parts[1]);
        if (parts[2]) end = Math.min(end, Number(parts[2]));
      }
      if (start > end) return invalid();
    }
    const media = await env.BUCKET!.get(id, {
      range: { offset: start, length: end - start + 1 },
    });
    if (!media) return fail("Recording unavailable.", 404);
    return new Response(media.body, {
      status: range ? 206 : 200,
      headers: {
        ...headers,
        "Content-Type":
          media.httpMetadata?.contentType || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1),
        ...(range
          ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
          : {}),
      },
    });
  }
  const key = params.get("photo");
  if (key) {
    if (
      !(await sql(
        "SELECT id FROM entries WHERE id=? AND kind='photo'",
        key,
      ).first())
    )
      return fail("Missing photo", 404);
    const photo = await env.BUCKET!.get(key);
    return photo
      ? new Response(photo.body, {
          headers: { ...headers, "Content-Type": "image/jpeg" },
        })
      : fail("Missing photo", 404);
  }
  const minute = dhaka();
  const day = minute.slice(0, 10);
  const { results } = await sql(
    "SELECT id,kind,author,day,title,CASE WHEN kind='capsule' AND day>? THEN '' ELSE body END AS body,done,size,created FROM entries WHERE kind NOT IN ('message','testmsg') OR author=? OR (kind='message' AND day<=?) ORDER BY created DESC",
    day,
    me,
    minute,
  ).all();
  return json({
    me,
    day,
    items: results,
    minute,
    stars: await stars(),
    pet: await sql("SELECT * FROM pet WHERE id=1").first(),
    first: row.first,
    second: row.second,
    since: row.since,
    email: me ? "" : row.email,
    paired: !!row.partner,
  });
}
const date = z
  .string()
  .date()
  .refine((v) => v >= "1900-01-01" && v < "9999-01-01");
const name = z.string().trim().min(1).max(24);
const profile = z.object({
  first: name,
  second: name,
  since: date.or(z.literal("")),
  email: z.union([z.string().email().max(254), z.literal("")]),
});
const entry = z.object({
  kind: z.enum([
    "photo",
    "milestone",
    "plan",
    "letter",
    "capsule",
    "reminder",
    "question",
    "mood",
  ]),
  day: date.or(z.literal("")),
  title: z.string().trim().min(1).max(140),
  body: z.string().trim().max(10000).default(""),
});
export async function POST(req: Request) {
  if (
    req.headers.get("x-couplespace") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Request denied", 403);
  const auth = await session();
  if (auth instanceof Response) return auth;
  const { me, email } = auth;
  const form = await req.formData();
  const raw = Object.fromEntries(form);
  const day = today();
  if (raw.action === "openCard") {
    await sql(
      "UPDATE entries SET done=1 WHERE id=? AND kind='postcard' AND author<>?",
      String(raw.id),
      me,
    ).run();
    return json({ ok: true });
  }
  if (raw.action === "playback") {
    const v = z
      .object({
        id: z.string().uuid(),
        playing: z.enum(["0", "1"]),
        position: z
          .string()
          .min(1)
          .pipe(z.coerce.number().finite().min(0).max(86400)),
      })
      .safeParse(raw);
    if (!v.success) return fail("Check the playback position.");
    const { id, position, playing } = v.data;
    const clip = {
      created: Date.now(),
      done: Number(playing),
      body: String(position),
    };
    const update = await sql(
      "UPDATE entries SET created=?,done=?,body=? WHERE id=? AND kind='video'",
      clip.created,
      clip.done,
      clip.body,
      id,
    ).run();
    if (!update.meta.changes) return fail("This video has been removed.", 404);
    return json({ clip, now: Date.now() });
  }
  if (raw.action === "postcard" || raw.action === "video") {
    const video = raw.action === "video";
    const title = (
      video
        ? z.string().trim().min(1).max(100)
        : z.enum(["morning", "night", "hug", "voice"])
    ).safeParse(raw.title);
    const note = z.string().trim().max(360).default("").safeParse(raw.body);
    if (!title.success || !note.success)
      return fail("Check the title and message.");
    const id = crypto.randomUUID();
    let size = 0;
    if (video || title.data === "voice") {
      const file = raw.file;
      if (
        !(file instanceof File) ||
        !file.size ||
        file.size > (video ? 50 : 5) * 1048576
      )
        return fail(
          video ? "Choose a video up to 50 MB." : "Record a shorter message.",
        );
      const type = file.type.split(";")[0].toLowerCase();
      if (
        !(
          video
            ? ["video/mp4", "video/webm"]
            : ["audio/mp4", "audio/webm", "audio/ogg"]
        ).includes(type)
      )
        return fail("Unsupported media format.");
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const sig = String.fromCharCode(...bytes);
      if (
        type.endsWith("mp4")
          ? sig.slice(4, 8) !== "ftyp"
          : type.endsWith("ogg")
            ? !sig.startsWith("OggS")
            : !sig.startsWith("\x1a\x45\xdf\xa3")
      )
        return fail("Invalid recording.");
      size = file.size;
      await env.BUCKET!.put(id, file, {
        httpMetadata: { contentType: type },
      });
    }
    try {
      const result = await sql(
        "INSERT INTO entries(id,kind,day,author,title,body,created,size) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT coalesce(sum(size),0) FROM entries)+?<=262144000",
        id,
        raw.action,
        day,
        me,
        title.data,
        video ? "0" : note.data,
        Date.now(),
        size,
        size,
      ).run();
      if (!result.meta.changes) {
        if (size) await env.BUCKET!.delete(id);
        return fail("The 250 MB space is full. Remove some media first.");
      }
    } catch (e) {
      if (size) await env.BUCKET!.delete(id);
      throw e;
    }
    await reward(me, String(raw.action));
    return json({ id });
  }
  if (raw.action === "touch") {
    const v = z
      .object({
        token: z.string().uuid(),
        phase: z.enum(["start", "pulse", "end"]),
      })
      .safeParse(raw);
    if (!v.success) return fail("Invalid touch.");
    const { token, phase } = v.data;
    if (phase === "start")
      await sql(
        "INSERT INTO touches(who,token,updated,active) VALUES(?,?,?,1) ON CONFLICT(who) DO UPDATE SET token=excluded.token,updated=excluded.updated,active=1",
        me,
        token,
        Date.now(),
      ).run();
    else
      await sql(
        "UPDATE touches SET updated=?,active=? WHERE who=? AND token=? AND active=1",
        Date.now(),
        phase === "end" ? 0 : 1,
        me,
        token,
      ).run();
    return json({ other: await otherTouch(me) });
  }
  if (raw.action === "stroke") {
    const uid = z.string().uuid().safeParse(raw.uid);
    const ink = z.object({
      color: z.string().regex(/^#[0-9a-f]{6}$/i),
      width: z.number().min(1).max(60),
      points: z
        .array(
          z.tuple([z.number().min(0).max(960), z.number().min(0).max(720)]),
        )
        .min(1)
        .max(1500),
    });
    let value;
    try {
      value = ink.parse(JSON.parse(String(raw.ink)));
    } catch {
      return fail("Invalid drawing.");
    }
    if (!uid.success) return fail("Invalid drawing ID.");
    const added = await sql(
      "INSERT OR IGNORE INTO drawings(uid,author,ink) SELECT ?,?,? WHERE (SELECT count(*) FROM drawings WHERE author=?)<450",
      uid.data,
      me,
      JSON.stringify(value),
      me,
    ).run();
    if (
      !added.meta.changes &&
      !(await sql(
        "SELECT seq FROM drawings WHERE author=? AND uid=?",
        me,
        uid.data,
      ).first())
    )
      return fail(
        "Canvas is full. Download your drawing, then clear your strokes.",
      );
    if (raw.first === "1") await reward(me, "canvas");
    return json({ ok: true });
  }
  if (raw.action === "undo" || raw.action === "clear") {
    if (raw.action === "undo")
      await sql(
        "DELETE FROM drawings WHERE author=? AND uid=?",
        me,
        String(raw.uid),
      ).run();
    else await sql("DELETE FROM drawings WHERE author=?", me).run();
    return json({ ok: true });
  }
  if (raw.action === "pet") {
    const options = {
      species: z.enum(["Bunny", "Kitten"]),
      name,
      hat: z.enum(["None", "Bow", "Daisy", "Beret", "Crown"]),
      fur: z.enum(["Cream", "Honey", "Ash", "Cocoa"]),
      room: z.enum(["Peach", "Lilac", "Mint"]),
      decor: z.enum(["Plants", "Lanterns", "Stars"]),
    };
    const field = String(raw.field);
    if (field === "feed" || field === "play") {
      const [time, actor] =
        field === "feed" ? ["fed", "feeder"] : ["played", "player"];
      await sql(
        "INSERT INTO pet(id," +
          time +
          "," +
          actor +
          ") VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET " +
          time +
          "=excluded." +
          time +
          "," +
          actor +
          "=excluded." +
          actor,
        Date.now(),
        me,
      ).run();
      await reward(me, field);
    } else {
      if (!Object.hasOwn(options, field)) return fail("Unknown style.");
      const v = options[field as keyof typeof options].safeParse(raw.value);
      if (!v.success) return fail("Choose a pet style or name.");
      if (field === "hat" && hats[v.data] > (await stars()))
        return fail("Earn more stars to wear this.");
      await sql(
        "INSERT INTO pet(id," +
          field +
          ") VALUES(1,?) ON CONFLICT(id) DO UPDATE SET " +
          field +
          "=excluded." +
          field,
        v.data,
      ).run();
    }
    return json({ ok: true });
  }
  if (raw.action === "song") {
    const v = z
      .object({
        title: z.string().trim().min(1).max(120),
        artist: z.string().trim().max(100),
        note: z.string().trim().max(500),
        link: z
          .string()
          .trim()
          .max(1800)
          .refine((u) => !!musicSite(u)),
      })
      .safeParse(raw);
    if (!v.success)
      return fail(
        "Add a title and a secure song link from one of the listed music services.",
      );
    const { title, ...body } = v.data;
    await sql(
      "INSERT INTO entries(id,kind,author,day,title,body,created) VALUES(?,'song',?,?,?,?,?)",
      crypto.randomUUID(),
      me,
      day,
      title,
      JSON.stringify(body),
      Date.now(),
    ).run();
    await reward(me, "song");
    return json({ ok: true });
  }
  if (raw.action === "schedule") {
    const v = z
      .object({
        body: z.string().trim().min(1).max(4000),
        when: z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/),
        target: z.enum(["self", "partner"]),
      })
      .safeParse(raw);
    if (
      !v.success ||
      !date.safeParse(v.data.when.slice(0, 10)).success ||
      v.data.when <= dhaka()
    )
      return fail("Choose a future time in Dhaka and write a message.");
    const { when, body, target } = v.data;
    await sql(
      "INSERT INTO entries(id,kind,author,day,title,body,created) VALUES(?,?,?,?,?,?,?)",
      crypto.randomUUID(),
      target === "self" ? "testmsg" : "message",
      me,
      when,
      "Scheduled message",
      body,
      Date.now(),
    ).run();
    return json({ ok: true });
  }
  if (raw.action === "read") {
    await sql(
      "UPDATE entries SET done=1 WHERE day<=? AND ((kind='message' AND author<>?) OR (kind='testmsg' AND author=?))",
      dhaka(),
      me,
      me,
    ).run();
    return json({ ok: true });
  }
  if (raw.action === "profile") {
    const p = profile.safeParse(raw);
    if (!p.success || p.data.since > day)
      return fail("Check the names, date and email.");
    const { first, second, since } = p.data;
    const partner = p.data.email.toLowerCase();
    if (!me && partner === email) return fail("Use your partner’s email.");
    if (me)
      await sql(
        "UPDATE space SET first=?,second=?,since=? WHERE id=1",
        first,
        second,
        since,
      ).run();
    else
      await sql(
        "UPDATE space SET first=?,second=?,since=?,email=CASE WHEN partner IS NULL THEN ? ELSE email END WHERE id=1",
        first,
        second,
        since,
        partner || null,
      ).run();
    return json({ ok: true });
  }
  if (raw.action === "delete" || raw.action === "toggle") {
    const item = await sql(
      "SELECT kind,author FROM entries WHERE id=?",
      String(raw.id),
    ).first<{ kind: string; author: number }>();
    if (!item) return fail("Entry no longer available.", 404);
    if (raw.action === "toggle") {
      if (item.kind !== "plan") return fail("Choose a plan.");
      await sql("UPDATE entries SET done=1-done WHERE id=?", raw.id).run();
      await reward(me, "check");
    } else {
      if (item.author !== me)
        return fail("Only the author can remove this.", 403);
      await sql("DELETE FROM entries WHERE id=?", raw.id).run();
      if (["photo", "postcard", "video"].includes(item.kind))
        await env.BUCKET!.delete(String(raw.id));
    }
    return json({ ok: true });
  }
  const result = entry.safeParse(raw);
  if (!result.success) return fail("Check the fields and try again.");
  const { kind, day: d, title, body } = result.data;
  const daily = kind === "mood" || kind === "question";
  if (
    (!d && kind !== "plan") ||
    (daily && d !== day) ||
    (kind === "capsule" && d <= day) ||
    (["photo", "milestone"].includes(kind) && d > day)
  )
    return fail("Check the date. Days change at midnight in Dhaka.");
  if (["question", "capsule", "letter"].includes(kind) && !body)
    return fail("Add a message first.");
  if (
    kind === "mood" &&
    !["Happy", "Loved", "Calm", "Tired", "Sad"].includes(title)
  )
    return fail("Choose a mood.");
  const id = daily ? [kind, me, d].join("-") : crypto.randomUUID();
  let size = 0;
  if (kind === "photo") {
    const file = raw.file;
    if (
      !(file instanceof File) ||
      file.size > 4 * 1024 * 1024 ||
      file.type !== "image/jpeg"
    )
      return fail("Please select a smaller photo.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255)
      return fail("Invalid photo.");
    size = file.size;
    await env.BUCKET!.put(id, bytes);
  }
  try {
    const saved = await sql(
      "INSERT INTO entries(id,kind,day,author,title,body,created,size) SELECT ?,?,?,?,?,?,?,? WHERE ?=0 OR (SELECT coalesce(sum(size),0) FROM entries)+?<=262144000 ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,created=excluded.created",
      id,
      kind,
      d,
      me,
      title,
      body,
      Date.now(),
      size,
      size,
      size,
    ).run();
    if (!saved.meta.changes && size) {
      await env.BUCKET!.delete(id);
      return fail("Your 250 MB space is full. Remove some media first.");
    }
  } catch (error) {
    if (size) await env.BUCKET!.delete(id);
    throw error;
  }
  await reward(me, kind);
  return json({ ok: true });
}
