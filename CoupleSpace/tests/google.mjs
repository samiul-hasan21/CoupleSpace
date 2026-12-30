import { DatabaseSync } from "node:sqlite";
import { generateKeyPair, SignJWT } from "jose";
import { transformSync } from "esbuild";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync(".sites-runtime", { recursive: true });
const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync("drizzle/0003_glamorous_captain_marvel.sql", "utf8"));
const clientId = "123456-test.apps.googleusercontent.com";
globalThis.env = {
  GOOGLE_CLIENT_ID: clientId,
  DB: {
    prepare: (q) => ({
      bind: (...args) => {
        const s = db.prepare(q);
        return {
          first: () => s.get(...args) ?? null,
          run: () => ({ meta: s.run(...args) }),
        };
      },
    }),
  },
};
const { publicKey, privateKey } = await generateKeyPair("RS256");
globalThis.testKey = publicKey;
const source = fs
  .readFileSync("app/identity.ts", "utf8")
  .replace(
    'import { env } from "cloudflare:workers";',
    "const env=globalThis.env",
  )
  .replace(
    'import { googleWebClientId } from "../google.config";',
    'const googleWebClientId=""',
  )
  .replace("import.meta.env.DEV", "true")
  .replace(
    /const keys = createRemoteJWKSet\([\s\S]*?\n\);/,
    "const keys=globalThis.testKey",
  );
fs.writeFileSync(
  ".sites-runtime/auth.mjs",
  transformSync(source, { loader: "ts", format: "esm" }).code,
);
const { getIdentity, loginOptions, authenticate } =
  await import("../.sites-runtime/auth.mjs");
const origin = "https://couplespace.example";
const req = (cookie = "", body = null, host = origin, from = host) =>
  new Request(host + "/auth", {
    headers: { cookie, origin: from, "x-couplespace": "1" },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
const cookie = (r) => r.headers.get("set-cookie").split(";")[0];
const options = await loginOptions(req()),
  { nonce } = await options.json(),
  challenge = cookie(options);
const token = (props = {}) =>
  new SignJWT({
    email: "User@gmail.com",
    email_verified: true,
    nonce,
    aud: clientId,
    iss: "https://accounts.google.com",
    sub: "123",
    ...props,
  })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(privateKey);
for (const opts of [
  { email_verified: false },
  { nonce: "invalid" },
  { aud: "wrong" },
  { iss: "bad" },
  { email: "user@third-party.example" },
]) {
  const res = await authenticate(
    req(challenge, { credential: await token(opts) }),
  );
  assert.ok(res.status >= 400);
}
const valid = await token();
assert.equal(
  (
    await authenticate(
      req(challenge, { credential: valid }, origin, "https://example.org"),
    )
  ).status,
  403,
);
const result = await authenticate(req(challenge, { credential: valid }));
assert.equal(result.status, 200);
assert.equal(
  (await authenticate(req(challenge, { credential: valid }))).status,
  401,
);
const session = cookie(result);
assert.deepEqual(
  { ...(await getIdentity(req(session))) },
  { userId: "google:123", email: "user@gmail.com" },
);
await authenticate(req(session, { action: "logout" }));
assert.equal(await getIdentity(req(session)), null);
env.GOOGLE_CLIENT_ID = "";
assert.equal((await authenticate(req("", { action: "first" }))).status, 401);
const demo = await authenticate(
  req("", { action: "first" }, "http://localhost:5173"),
);
assert.equal(demo.status, 200);
assert.equal(
  (await getIdentity(req(cookie(demo), null, "http://localhost:5173"))).email,
  "first@example.test",
);
console.log(
  "PASS offline signed token, issuer, verified email, audience, nonce replay, origin, logout and demo guard",
);
