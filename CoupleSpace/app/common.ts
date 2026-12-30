export type Entry = {
  kind: string;
  author: number;
  title: string;
  id: string;
  body: string;
  created: number;
  size: number;
  day: string;
  done: number;
};
export type State = {
  minute?: string;
  stars?: number;
  pet?: import("./shared").PetState | null;
  me: number;
  items: Entry[];
  first: string;
  second: string;
  since: string;
  room?: number;
  otherRoom?: number;
  linked?: boolean;
  accountEmail: string;
  partnerEmail?: string | null;
  outgoing?: { email: string; code: string; expires: number } | null;
  inbox: { name: string; email: string; code: string; expires: number }[];
  paired: boolean;
  day: string;
};
export const now = () =>
  new Date(Date.now() + 21600000).toISOString().slice(0, 10);
export const days = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const fmt = (day: string, short = false) =>
  day
    ? new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
        month: short ? "short" : "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Someday";
export function next(date: string, today: string) {
  let y = +today.slice(0, 4);
  function inYear() {
    let d = y + date.slice(4);
    return new Date(d).toISOString().startsWith(d) ? d : y + "-02-28";
  }
  if (date >= today) return date;
  if (inYear() < today) y++;
  return inYear();
}
export function calendar(e: Entry, today: string) {
  const start = (e.body === "Yearly" ? next(e.day, today) : e.day).replaceAll(
    "-",
    "",
  );
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CoupleSpace//Dates//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "@couplespace",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
      "Z",
    "DTSTART;VALUE=DATE:" + start,
    "SUMMARY:" + e.title.replace(/[\r\n]/g, " ").replace(/([\\;,])/g, "\\$1"),
    ...(e.body === "Yearly" ? ["RRULE:FREQ=YEARLY"] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:CoupleSpace reminder",
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "CoupleSpace.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function compress(file: File) {
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1920 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * scale;
    c.height = img.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.88),
    );
  } catch {
    throw Error("Choose a photo your browser can open, like a JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
const prompts = [
  "What’s a little thing I do that makes you feel loved?",
  "Which of our memories would you put in a snow globe?",
  "What’s something you’re excited for us to try?",
  "When did you last feel really understood by me?",
  "What would our perfect slow Sunday look like?",
  "Which song reminds you of our first few days?",
  "If we could relive one date, which would you pick?",
  "What do you hope we’re still doing in ten years?",
  "How can I make your next busy day a little easier?",
  "What’s a tiny tradition you’d love us to start?",
  "What did you first notice about me?",
  "What would you put in a care package for me?",
  "Where would you take me for a surprise weekend?",
  "Which ordinary moment made you smile this week?",
  "What’s something you’d love to teach me?",
  "Which meal should we learn to make together?",
  "What’s one thing we’ve got better at as a team?",
  "What’s your favorite photo of us, and why?",
  "When do you feel most at home with me?",
  "What’s the funniest thing we’ve done together?",
  "What should our future home feel like?",
  "Which childhood memory would you like to share?",
  "What’s a dream I can help you work toward?",
  "What’s one thing you wish we made more time for?",
  "Which place will always remind you of us?",
  "What’s something small you want us to celebrate?",
  "What’s your favorite way to spend a rainy evening?",
  "What’s a compliment from me you still remember?",
  "How would you describe us in three words?",
  "What’s a moment when you felt proud of us?",
  "Which adventure should we save up for next?",
];
export const promptFor = (d: string) =>
  prompts[
    ((days("2026-12-29", d) % prompts.length) + prompts.length) % prompts.length
  ];
