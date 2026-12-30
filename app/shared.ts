export const dhaka = (ms = Date.now()) =>
  new Date(ms + 6 * 3600000).toISOString().slice(0, 16);
export const hats: Record<string, number> = {
  None: 0,
  Bow: 0,
  Daisy: 2,
  Beret: 5,
  Crown: 9,
};
export const musicSite = (url: string) => {
  try {
    const u = new URL(url);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      u.pathname === "/"
    )
      return "";
    for (const [name, hosts] of Object.entries({
      Spotify: ["open.spotify.com", "spotify.link", "spoti.fi"],
      YouTube: [
        "music.youtube.com",
        "youtu.be",
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
      ],
      "Apple Music": ["music.apple.com"],
      SoundCloud: ["soundcloud.com", "on.soundcloud.com", "www.soundcloud.com"],
      "Amazon Music": ["music.amazon.com"],
      Deezer: ["deezer.com", "www.deezer.com"],
      TIDAL: ["tidal.com", "listen.tidal.com"],
    }))
      if (hosts.includes(u.hostname)) return name;
  } catch {}
  return "";
};
export type PetState = {
  name: string;
  species: string;
  fur: string;
  hat: string;
  room: string;
  decor: string;
  fed: number;
  played: number;
  player: number | null;
  feeder: number | null;
};
export const initialPet: PetState = {
  name: "Mochi",
  species: "Bunny",
  fur: "Cream",
  hat: "None",
  room: "Peach",
  decor: "Plants",
  fed: 0,
  played: 0,
  player: null,
  feeder: null,
};
export type Stroke = {
  uid: string;
  author: number;
  seq: number;
  ink: { color: string; width: number; points: number[][] };
};
// Keep each tab bound to its selected space, including media and background sync.
let pinned: number | undefined;
export function pinRoom(room?: number) {
  pinned = room;
}
export function apiUrl(query = "") {
  const params = new URLSearchParams(query);
  const selected =
    pinned ??
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("room")
      : null);
  if (selected) params.set("room", String(selected));
  return "/api" + (params.size ? "?" + params.toString() : "");
}
export async function api(args: Record<string, string>, keepalive = false) {
  const body = new FormData();
  for (const [k, v] of Object.entries(args)) body.set(k, v);
  const r = await fetch(apiUrl(), {
    method: "POST",
    headers: { "x-couplespace": "1" },
    body,
    keepalive,
  });
  const result = (await r.json()) as any;
  if (!r.ok) throw Error(result.error || "Try again in a moment.");
  return result;
}
