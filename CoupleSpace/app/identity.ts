import { env } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { googleWebClientId } from "../google.config";

const client = () =>
  (
    (env as unknown as { GOOGLE_CLIENT_ID?: string }).GOOGLE_CLIENT_ID ||
    googleWebClientId
  ).trim();
const local = (req: Request) =>
  import.meta.env.DEV &&
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(req.url).hostname);
const db = (q: string, ...values: (number | string)[]) =>
  env.DB!.prepare(q).bind(...values);
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const secure = (req: Request) => new URL(req.url).protocol === "https:";
const name = (req: Request, type: string) =>
  (secure(req) ? "__Host-" : "") + "cs_" + type;
const cookie = (req: Request, type: string, value: string, age: number) =>
  name(req, type) +
  "=" +
  value +
  "; Path=/; Max-Age=" +
  age +
  "; HttpOnly; SameSite=Lax" +
  (secure(req) ? "; Secure" : "");
const read = (req: Request, type: string) =>
  (req.headers.get("cookie") || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(name(req, type) + "="))
    ?.split("=")[1] || "";
const random = () => crypto.randomUUID() + crypto.randomUUID();
export async function digest(value: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
function reply(body: object, status = 200, setCookie?: string) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(setCookie ? { "Set-Cookie": setCookie } : {}),
    },
  });
}
export async function getIdentity(req: Request) {
  const key = read(req, "session");
  if (!key || (!secure(req) && !local(req))) return null;
  const user = await db(
    "SELECT uid AS userId,email FROM login_sessions WHERE key=? AND expires>? AND uid<>''",
    await digest(key),
    Date.now(),
  ).first<{ userId: string; email: string }>();
  if (!user) return null;
  if (user.userId.startsWith("demo:") && (!local(req) || client())) return null;
  if (!user.userId.startsWith("demo:") && !client()) return null;
  return user;
}
export async function loginOptions(req: Request) {
  if (!local(req) && !secure(req))
    return reply({ error: "Open the app over HTTPS." }, 403);
  const clientId = client();
  if (!clientId) return reply({ demo: local(req), clientId: "" });
  if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId))
    return reply(
      { error: "Check the Web client ID in google.config.ts." },
      503,
    );
  const challenge = random(),
    nonce = await digest(challenge);
  await db("DELETE FROM login_sessions WHERE expires<=?", Date.now()).run();
  await db(
    "INSERT INTO login_sessions(key,uid,email,expires) VALUES(?,'','',?)",
    "login:" + nonce,
    Date.now() + 600000,
  ).run();
  return reply(
    { clientId, nonce },
    200,
    cookie(req, "challenge", challenge, 600),
  );
}
export async function authenticate(req: Request) {
  if (
    req.headers.get("x-couplespace") !== "1" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    (!secure(req) && !local(req))
  )
    return reply({ error: "Sign-in unavailable here." }, 403);
  const data = (await req.json().catch(() => null)) as {
    action?: string;
    credential?: string;
  } | null;
  const old = read(req, "session");
  if (data?.action === "logout") {
    if (old)
      await db(
        "DELETE FROM login_sessions WHERE key=?",
        await digest(old),
      ).run();
    return reply({ ok: true }, 200, cookie(req, "session", "", 0));
  }
  const clientId = client();
  let uid: string, email: string;
  if (
    !clientId &&
    local(req) &&
    (data?.action === "first" || data?.action === "second")
  ) {
    uid = "demo:" + data.action;
    email = data.action + "@example.test";
  } else {
    const secret = read(req, "challenge");
    if (
      !clientId ||
      !secret ||
      !data?.credential ||
      typeof data.credential !== "string" ||
      data.credential.length > 10000
    )
      return reply({ error: "Reload and sign in again." }, 401);
    const nonce = await digest(secret);
    try {
      const { payload } = await jwtVerify(data.credential, keys, {
        issuer: ["https://accounts.google.com", "accounts.google.com"],
        audience: clientId,
        algorithms: ["RS256"],
        requiredClaims: ["sub", "exp", "iat", "email", "nonce"],
        maxTokenAge: "10m",
        clockTolerance: 10,
      });
      if (
        !payload.sub ||
        payload.nonce !== nonce ||
        payload.email_verified !== true ||
        typeof payload.email !== "string" ||
        (payload.azp && payload.azp !== clientId)
      )
        throw Error();
      email = payload.email.toLowerCase().trim();
      if (
        !email.endsWith("@gmail.com") &&
        !(typeof payload.hd === "string" && payload.hd)
      )
        return reply(
          { error: "Use a verified Gmail or Google Workspace account." },
          403,
        );
      uid = "google:" + payload.sub;
    } catch {
      return reply(
        {
          error:
            "Google sign-in could not be verified. Please reload and retry.",
        },
        401,
      );
    }
    const result = await db(
      "DELETE FROM login_sessions WHERE key=? AND uid='' AND expires>?",
      "login:" + nonce,
      Date.now(),
    ).run();
    if (!result.meta.changes)
      return reply({ error: "Sign-in expired. Please reload." }, 401);
  }
  if (old)
    await db("DELETE FROM login_sessions WHERE key=?", await digest(old)).run();
  const token = random(),
    seconds = 7 * 86400;
  await db(
    "INSERT INTO login_sessions(key,uid,email,expires) VALUES(?,?,?,?)",
    await digest(token),
    uid,
    email,
    Date.now() + seconds * 1000,
  ).run();
  return reply({ ok: true }, 200, cookie(req, "session", token, seconds));
}
