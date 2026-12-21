import { existsSync, appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import Redis from "ioredis";
if (existsSync(".env")) process.loadEnvFile();
const init = process.argv.includes("--init");
if (!process.env.REDIS_URL && init) {
  const url =
    "redis://:" + randomBytes(32).toString("hex") + "@127.0.0.1:16379";
  appendFileSync(".env", "\nREDIS_URL=" + url + "\nREPOLENS_LOCAL_REDIS=1\n");
  process.env.REDIS_URL = url;
  process.env.REPOLENS_LOCAL_REDIS = "1";
}
if (process.env.REPOLENS_LOCAL_REDIS === "1") {
  const dir = join(
    process.env.LOCALAPPDATA,
    "RepoLens",
    "Redis-8.12.2-Windows-x64-msys2",
  );
  const url = new URL(process.env.REDIS_URL);
  const ping = async () => {
    const client = new Redis(url.href, {
      retryStrategy: () => null,
      connectTimeout: 800,
    });
    client.on("error", () => {});
    try {
      return (await client.ping()) === "PONG";
    } catch {
      return false;
    } finally {
      client.disconnect();
    }
  };
  if (!(await ping())) {
    if (!/^[a-f0-9]{64}$/.test(url.password) || url.hostname !== "127.0.0.1")
      throw Error("Check local Redis settings");
    writeFileSync(
      join(dir, "repolens.conf"),
      [
        "bind 127.0.0.1",
        "port " + url.port,
        "requirepass " + url.password,
        "maxmemory-policy noeviction",
        'save ""',
        "logfile repolens.log",
        "",
      ].join("\n"),
    );
    const child = spawn(join(dir, "redis-server.exe"), ["repolens.conf"], {
      cwd: dir,
      windowsHide: true,
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    for (let i = 0; i < 20; i++) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (await ping()) break;
    }
    if (!(await ping()))
      throw Error("Local Redis did not start. Check repolens.log.");
  }
  console.log("RepoLens Redis ready");
}
