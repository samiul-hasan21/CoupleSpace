import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
function run(...args) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const config = "dist/server/wrangler.json";
if (!existsSync(config)) run("scripts/run-framework.mjs", "build");

const args = [
  "--import",
  "./scripts/sites-env.mjs",
  "./node_modules/wrangler/bin/wrangler.js",
  "d1",
  "execute",
  "DB",
  "--local",
  "--config",
  config,
  "--persist-to",
  ".wrangler/state",
];
const migrations = [
  "0000_sour_the_spike.sql",
  "0001_slim_eternals.sql",
  "0002_silent_lady_ursula.sql",
  "0003_glamorous_captain_marvel.sql",
];
const inspect = spawnSync(
  process.execPath,
  [
    ...args,
    "--json",
    "--command",
    "SELECT name,sql FROM sqlite_master WHERE type='table'",
  ],
  { encoding: "utf8" },
);
if (inspect.status !== 0)
  throw Error(inspect.stderr || "Could not inspect the database.");
const rows = JSON.parse(inspect.stdout)[0].results;
const statements = migrations
  .flatMap((file) =>
    readFileSync("drizzle/" + file, "utf8").split("--> statement-breakpoint"),
  )
  .map((sql) => sql.trim())
  .filter(Boolean);
const pending = statements.filter((sql) => {
  const parts = sql.match(/^ALTER TABLE `(\w+)` ADD `(\w+)`/i);
  if (!parts) return true;
  const row = rows.find((r) => r.name === parts[1]);
  return (
    !row ||
    !new RegExp("(?:^|[^a-z_])" + parts[2] + "(?:[^a-z_]|$)", "i").test(row.sql)
  );
});
const sql = pending
  .join("\n")
  .replaceAll("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS ")
  .replaceAll("CREATE UNIQUE INDEX ", "CREATE UNIQUE INDEX IF NOT EXISTS ");
mkdirSync(".sites-runtime", { recursive: true });
const bootstrap = ".sites-runtime/local-init.sql";
writeFileSync(bootstrap, sql);
run(...args, "--file", bootstrap);
console.log(
  "Local database ready. Once the development server starts, open http://localhost:5173/",
);
