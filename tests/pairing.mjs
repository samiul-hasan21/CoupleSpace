import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { transformSync } from "esbuild";
import assert from "node:assert/strict";
fs.mkdirSync(".sites-runtime", { recursive: true });
const db = new DatabaseSync(":memory:");
for (const file of fs
  .readdirSync("drizzle")
  .filter((n) => n.endsWith(".sql"))
  .sort()) {
  if (file.startsWith("0002"))
    db.exec(
      "INSERT INTO space(id,owner,first,second,email) VALUES(1,'a','A','B','b@gmail.com'); INSERT INTO entries(id,author,kind,day,title,body,created) VALUES('old',0,'milestone','2024-09-01','Then','Private',1);",
    );
  db.exec(fs.readFileSync("drizzle/" + file, "utf8"));
}
for (const name of ["shared", "api/route"]) {
  const source = fs
    .readFileSync("app/" + name + ".ts", "utf8")
    .replace('"../shared"', '"./shared.mjs"')
    .replace(
      'import { env } from "cloudflare:workers";',
      "const env=globalThis.env;",
    )
    .replace(
      'import { getChatGPTUser } from "../chatgpt-auth";',
      "const getChatGPTUser=()=>globalThis.user;",
    )
    .replace(
      'import { getIdentity } from "../identity";',
      "const getIdentity=()=>globalThis.user;",
    );
  fs.writeFileSync(
    ".sites-runtime/" + name.split("/").pop() + ".mjs",
    transformSync(source, { loader: "ts", format: "esm" }).code,
  );
}
const objects = new Map();
globalThis.env = {
  DB: {
    prepare: (q) => ({
      bind: (...args) => {
        const s = db.prepare(q);
        return {
          first: () => s.get(...args) ?? null,
          all: () => ({ results: s.all(...args) }),
          run: () => ({ meta: s.run(...args) }),
        };
      },
    }),
  },
  BUCKET: {
    put: async (id, b, meta) =>
      objects.set(id, { data: await new Response(b).bytes(), ...meta }),
    get: (id, { range } = {}) => {
      const o = objects.get(id);
      return (
        o && {
          ...o,
          body: range
            ? o.data.slice(range.offset, range.offset + range.length)
            : o.data,
        }
      );
    },
    delete: (id) => objects.delete(id),
  },
};
const { GET, POST } = await import("../.sites-runtime/route.mjs");
const url = "https://local.example/api?";
const actAs = (id) =>
  (globalThis.user = id ? { userId: id, email: id + "@gmail.com" } : null);
const get = (q = "") => GET(new Request(url + q));
const post = (action, args = {}, query = "") => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ action, ...args })) f.set(k, v);
  return POST(
    new Request(url + query, {
      method: "POST",
      headers: { "x-couplespace": "1" },
      body: f,
    }),
  );
};
const ok = async (p) => {
  const r = await p;
  const j = await r.json();
  assert.equal(r.status, 200, JSON.stringify(j));
  return j;
};
const profile = (id) =>
  ok(post("profile", { first: id, second: "Partner", since: "" }));
const invite = async (id) => {
  await ok(post("invite", { email: id + "@gmail.com" }));
  return (await ok(get())).outgoing.code;
};
const add = async () => {
  const d = (await ok(get())).day;
  await ok(post("create", { title: "Happy", kind: "mood", day: d }));
  await ok(post("pet", { field: "name", value: globalThis.user.userId }));
  await ok(post("pet", { field: "play" }));
  await ok(post("touch", { phase: "start", token: crypto.randomUUID() }));
  await ok(
    post("stroke", {
      uid: crypto.randomUUID(),
      ink: JSON.stringify({ color: "#123456", width: 2, points: [[1, 2]] }),
    }),
  );
  await ok(
    post("create", {
      kind: "photo",
      day: d,
      title: "one",
      file: new File([new Uint8Array([255, 216, 255])], "one.jpg", {
        type: "image/jpeg",
      }),
    }),
  );
  await ok(post("postcard", { title: "hug" }));
  const clip = await ok(
    post("video", {
      title: "movie",
      file: new File([new Uint8Array([26, 69, 223, 163, 1, 2, 3])], "a.webm", {
        type: "video/webm",
      }),
    }),
  );
  await ok(post("playback", { id: clip.id, position: "5", playing: "1" }));
  await ok(
    post("schedule", {
      target: "partner",
      when: "2037-01-01T00:00",
      body: "Hi",
    }),
  );
  return clip.id;
};
actAs(null);
assert.equal((await get()).status, 401);
actAs("a");
assert.equal((await ok(get())).items.length, 1);
assert.equal((await post("invite", { email: "A@gmail.com" })).status, 400);
const movie = await add(),
  code = await invite("B"),
  a = await ok(get());
actAs("b");
let b = await ok(get());
assert.equal(b.inbox.length, 1);
assert.equal(b.items.length, 0);
assert.equal(b.pet, null);
assert.equal(b.stars, 0);
assert.equal((await ok(get("canvas=0"))).length, 0);
assert.equal((await get("room=1")).status, 403);
assert.equal((await get("watch=" + movie)).status, 404);
assert.equal((await get("media=" + movie)).status, 404);
assert.equal(
  (await post("playback", { id: movie, position: "5", playing: "0" })).status,
  404,
);
await profile("Bee");
await add();
actAs("c");
assert.equal((await post("acceptInvite", { code })).status, 409);
assert.equal((await ok(get())).inbox.length, 0);
actAs("b");
await ok(post("acceptInvite", { code }));
assert.equal((await post("acceptInvite", { code })).status, 409);
let shared = await ok(get());
assert.equal(shared.me, 1);
assert.equal(shared.paired, true);
assert.equal(shared.room, 1);
assert.equal(shared.otherRoom, b.room);
assert.equal(shared.pet.name, "a");
assert.equal((await ok(get("room=" + b.room))).pet.name, "b");
assert.equal((await ok(get("watch=" + movie))).clip.body, "5");
assert.equal((await get("media=" + movie)).status, 200);
assert.equal((await post("delete", { id: movie })).status, 403);
assert.equal((await ok(get("canvas=0"))).length, 1);
actAs("a");
assert.equal((await get("room=" + b.room)).status, 403);
assert.equal((await ok(get())).paired, true);
actAs("c");
await profile("C");
let code2 = await invite("d");
await ok(post("cancelInvite", { code: code2 }));
actAs("d");
assert.equal((await post("acceptInvite", { code: code2 })).status, 409);
actAs("e");
await profile("E");
const code3 = await invite("d");
actAs("d");
await ok(post("declineInvite", { code: code3 }));
assert.equal((await post("acceptInvite", { code: code3 })).status, 409);
actAs("f");
await profile("F");
const code4 = await invite("d");
db.exec("UPDATE space SET expires=1 WHERE owner='f'");
actAs("d");
assert.equal((await post("acceptInvite", { code: code4 })).status, 409);
actAs("g");
await profile("G");
const code5 = await invite("d");
actAs("h");
await profile("H");
const code6 = await invite("d");
actAs("d");
const res = await Promise.all([
  post("acceptInvite", { code: code5 }),
  post("acceptInvite", { code: code6 }),
]);
assert.deepEqual(res.map((r) => r.status).sort(), [200, 409]);
console.log(
  "PASS: existing data, signup, exact recipient, wrong user, cancellation, decline, expiry, racing invites, personal and shared rooms, protected videos, pets, touch, canvas and photos",
);
