import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createJobs } from "./jobs.mjs";
import { setTimeout as delay } from "node:timers/promises";
import "./portfolio.mjs";
test(
  "worker isolates history, caches public results and retries failed lookups",
  { skip: !process.env.REDIS_URL, timeout: 15000 },
  async (t) => {
    let calls = 0;
    const jobs = createJobs(
      process.env.REDIS_URL,
      async (repo) => {
        calls++;
        if (repo === "missing/repo")
          throw Object.assign(Error(), { status: 404 });
        return { name: repo, ai: { summary: "sample" }, warnings: [] };
      },
      async (user, result) => {
        result.saved = user.id;
      },
      "test-" + randomUUID(),
    );
    t.after(() => jobs.close());
    await jobs.ready();
    async function run(repo, user) {
      const id = await jobs.submit(repo, user);
      assert.equal((await jobs.read(id, "stranger")).status, 404);
      while (true) {
        const output = await jobs.read(id, user);
        if (output.status !== 202) return output;
        await delay(30);
      }
    }
    const first = await run("A/B", "owner");
    assert.equal(first.result.saved, "owner");
    assert.equal(first.result.cached, false);
    const guest = await run("a/b");
    assert.equal(guest.result.cached, true);
    assert.equal(guest.result.saved, undefined);
    assert.equal(calls, 1);
    assert.equal((await run("missing/repo")).status, 404);
    assert.equal((await run("missing/repo")).status, 404);
    assert.equal(calls, 3);
  },
);
