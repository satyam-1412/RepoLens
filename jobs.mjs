import { Queue, Worker } from "bullmq";
import Redis from "ioredis";
import { randomUUID } from "node:crypto";
import { report } from "./repository.mjs";
import { saveReport } from "./accounts.mjs";

export function createJobs(
  url,
  analyze = report,
  save = saveReport,
  name = "repolens-v1",
) {
  const connection = new Redis(url, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
  });
  const background = connection.duplicate({ maxRetriesPerRequest: null });
  const queue = new Queue(name, { connection });
  const running = new Map();
  async function load(repo) {
    const key = name + ":cache:" + repo;
    const text = await background.get(key);
    if (text) return { result: JSON.parse(text), cached: true };
    const result = await analyze(repo);
    result.analyzedAt = new Date().toISOString();
    if (result.ai && !result.warnings.length)
      await background.set(key, JSON.stringify(result), "EX", 600);
    return { result, cached: false };
  }
  const worker = new Worker(
    name,
    async (job) => {
      const { repo, userId } = job.data;
      if (!running.has(repo))
        running.set(
          repo,
          load(repo).finally(() => running.delete(repo)),
        );
      let output;
      try {
        output = await running.get(repo);
      } catch (e) {
        return {
          retryAt: e.retryAt,
          status: [401, 403, 404, 429].includes(e.status) ? e.status : 502,
        };
      }
      const result = structuredClone(output.result);
      if (userId) await save({ id: userId }, result);
      return { status: 200, result: { ...result, cached: output.cached } };
    },
    { connection: background, concurrency: 3 },
  );
  for (const emitter of [queue, worker, connection, background])
    emitter.on("error", () => console.warn("RepoLens Redis connection error"));
  return {
    async submit(repo, userId = null) {
      if (connection.status !== "ready" || background.status !== "ready")
        throw Error("Redis unavailable");
      const job = await queue.add(
        "analysis",
        { repo: repo.toLowerCase(), userId },
        {
          jobId: randomUUID(),
          removeOnComplete: { age: 600, count: 200 },
          removeOnFail: 50,
        },
      );
      return job.id;
    },
    async read(id, userId = null) {
      const job = await queue.getJob(id);
      if (!job || job.data.userId !== userId) return { status: 404 };
      const state = await job.getState();
      if (state === "completed")
        return (
          job.returnvalue ??
          (await queue.getJob(id))?.returnvalue ?? { status: 404 }
        );
      if (state === "failed") return { status: 502 };
      return { status: 202, state };
    },
    async check() {
      if (
        !worker.isRunning() ||
        background.status !== "ready" ||
        (await connection.ping()) !== "PONG"
      )
        throw Error("Worker unavailable");
    },
    async ready() {
      await Promise.all([queue.waitUntilReady(), worker.waitUntilReady()]);
    },
    async close() {
      await worker.close();
      await queue.close();
      connection.disconnect();
      background.disconnect();
    },
  };
}
