import { join } from "node:path";
import { existsSync, appendFileSync, writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
if (existsSync(".env")) process.loadEnvFile();
const random = () => randomBytes(32).toString("hex");
const run = (cmd, args, input) =>
  execFileSync(
    join(process.env.ProgramFiles, "PostgreSQL", "18", "bin", cmd + ".exe"),
    args,
    { input, windowsHide: true, stdio: ["pipe", "inherit", "inherit"] },
  );
if (!process.env.DATABASE_URL && process.argv.includes("--init")) {
  const dir = join(process.env.LOCALAPPDATA, "RepoLens", "postgres");
  if (existsSync(dir)) throw Error("Local database directory already exists");
  const password = random();
  const temp = join(process.env.TEMP, random());
  writeFileSync(temp, password, { flag: "wx" });
  try {
    run("initdb", [
      "-D",
      dir,
      "-U",
      "repolens",
      "--auth=scram-sha-256",
      "--pwfile=" + temp,
      "-E",
      "UTF8",
      "--locale=C",
    ]);
  } finally {
    unlinkSync(temp);
  }
  appendFileSync(
    ".env",
    "\nDATABASE_URL=postgresql://repolens:" +
      password +
      "@127.0.0.1:55432/postgres\nREPOLENS_LOCAL_DB=1\n",
  );
  process.env.REPOLENS_LOCAL_DB = "1";
}
if (!process.env.JWT_SECRET && process.argv.includes("--init"))
  appendFileSync(".env", "\nJWT_SECRET=" + random() + "\n");
if (process.env.REPOLENS_LOCAL_DB === "1") {
  const dir = join(process.env.LOCALAPPDATA, "RepoLens", "postgres");
  try {
    run("pg_ctl", ["-D", dir, "status"]);
  } catch {
    run("pg_ctl", [
      "-D",
      dir,
      "-l",
      join(dir, "server.log"),
      "-o",
      "-p 55432 -h 127.0.0.1",
      "-w",
      "start",
    ]);
  }
}
