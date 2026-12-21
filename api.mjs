import { createJobs } from "./jobs.mjs";
import express from "express";
import { server as portfolio } from "./portfolio.mjs";
import { parseRepo, report } from "./repository.mjs";
import accounts, { saveReport, db } from "./accounts.mjs";
import { chat } from "./chat.mjs";
import { rateLimit } from "express-rate-limit";
let jobs;
export const app = express();
app.disable("x-powered-by");
if (process.env.RENDER === "true") app.set("trust proxy", 1);
const analysisLimit = rateLimit({
  windowMs: 60000,
  limit: 10,
  message: { error: "Too many requests. Try again in one minute." },
});
const portfolioLimit = rateLimit({
  windowMs: 60000,
  limit: 90,
  message: { error: "Too many portfolio requests. Retry in one minute." },
});
app.use((req, res, next) => {
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  );
  next();
});
app.get("/healthz", (req, res) => res.json({ status: "ok" }));
app.get("/readyz", async (req, res) => {
  res.set("Cache-Control", "no-store");
  let timer;
  try {
    const checks = [];
    if (process.env.DATABASE_URL)
      checks.push(db.user.findFirst({ select: { id: true } }));
    if (process.env.REDIS_URL) {
      if (!jobs) throw Error();
      checks.push(jobs.check());
    }
    await Promise.race([
      Promise.all(checks),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error()), 3000);
      }),
    ]);
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  } finally {
    clearTimeout(timer);
  }
});
app.use("/api", accounts);
app.use("/api/chat", chat);
app.post(
  "/api/analyze",
  analysisLimit,
  express.json({ limit: "4kb" }),
  async (req, res) => {
    const id = parseRepo(req.body?.url);
    if (!id)
      return res
        .status(400)
        .json({ error: "Enter a GitHub repository URL or owner/repo." });
    try {
      if (jobs) {
        const jobId = await jobs.submit(id, req.account?.id);
        if (req.get("Prefer") === "respond-async")
          return res.status(202).json({ jobId });
        for (let i = 0; i < 240; i++) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          const output = await jobs.read(jobId, req.account?.id);
          if (output.status === 200) return res.json(output.result);
          if (output.status !== 202) return failure(res, output);
        }
        return res.status(504).json({ error: "Analysis timed out." });
      }
      const result = await report(id);
      await saveReport(req.account, result);
      res.json(result);
    } catch (e) {
      failure(res, e);
    }
  },
);
function failure(res, e) {
  const status = [401, 403, 404, 429].includes(e.status) ? e.status : 502;
  res.status(status).json({
    error:
      {
        401: "Check GITHUB_TOKEN.",
        403: "GitHub denied access. Try another public repository or check the server token permissions.",
        404: "Repository not found or private. RepoLens can only analyze public repositories.",
        429:
          e.retryAt > Date.now()
            ? "GitHub rate limit reached. Retry after " +
              new Date(e.retryAt).toUTCString() +
              "."
            : "GitHub rate limit reached. Try again later.",
      }[status] || "Could not reach GitHub. Try again.",
  });
}
app.get("/api/jobs/:id", async (req, res) => {
  try {
    if (!jobs || !/^[a-f0-9-]{36}$/.test(req.params.id))
      return res.sendStatus(404);
    const output = await jobs.read(req.params.id, req.account?.id);
    if (output.status === 202)
      return res.status(202).json({ state: output.state });
    if (output.status === 200) return res.json(output.result);
    failure(res, output);
  } catch {
    res.status(503).json({ error: "Job service unavailable. Retry shortly." });
  }
});
app.use("/portfolio", (req, res) => portfolio.emit("request", req, res));
app.get("/api/:user", portfolioLimit);
app.get(["/app.js", "/api/:user"], (req, res) =>
  portfolio.emit("request", req, res),
);
app.use(express.static("dist"));
export async function start() {
  if (process.env.REDIS_URL) {
    jobs = createJobs(process.env.REDIS_URL);
    await jobs.ready();
  }
  const host = process.env.HOST || "127.0.0.1";
  const server = app.listen(Number(process.env.PORT || 3000), host, () =>
    console.log("RepoLens listening on " + host + ":" + server.address().port),
  );
  async function shutdown() {
    process.off("SIGINT", shutdown);
    process.off("SIGTERM", shutdown);
    const timer = setTimeout(() => process.exit(1), 95000).unref();
    await new Promise((resolve) => server.close(resolve));
    await jobs?.close();
    jobs = undefined;
    await db.$disconnect();
    clearTimeout(timer);
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  return { server, shutdown };
}
if (import.meta.main) await start();
