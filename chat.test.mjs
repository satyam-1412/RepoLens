import test from "node:test";
import assert from "node:assert/strict";
import { retrieve } from "./chat.mjs";
test("private repositories stop before reading files", async () => {
  let calls = 0;
  await assert.rejects(
    retrieve("a/b", "entry point", async () => {
      calls++;
      return { private: true };
    }),
    { status: 404 },
  );
  assert.equal(calls, 1);
});
test("retrieval ranks matching lines and pins escaped source links", async () => {
  const data = {
    "a/b": { private: false, default_branch: "main" },
    "a/b/commits/main": { sha: "abc" },
    "a/b/git/trees/abc?recursive=1": {
      tree: ["src/my app.js", ".env.js", "vendor/demo.js"].map((path, i) => ({
        path,
        type: "blob",
        size: 600,
        sha: String(i),
      })),
    },
    "a/b/git/blobs/0": {
      content: Buffer.from("a\n".repeat(50) + "router.use(handler)").toString(
        "base64",
      ),
    },
  };
  const [best] = await retrieve(
    "a/b",
    "router handler",
    async (path) => data[path],
  );
  assert.match(best.excerpt, /router/);
  assert.equal(
    best.url,
    "https://github.com/a/b/blob/abc/src/my%20app.js#L33-L51",
  );
});
import { generate } from "./chat.mjs";
test("chat recovers from transient Gemini outage", async () => {
  let calls = 0;
  const result = await generate(
    "question",
    "",
    [],
    async () =>
      ++calls < 3
        ? new Response(null, { status: 503 })
        : Response.json({
            candidates: [{ content: { parts: [{ text: "Answer" }] } }],
          }),
    async () => {},
  );
  assert.equal(result, "Answer");
  assert.equal(calls, 3);
});
test("chat limits retries and distinguishes quota from outage", async () => {
  for (const status of [429, 503]) {
    let calls = 0;
    await assert.rejects(
      generate(
        "question",
        "",
        [],
        async () => {
          calls++;
          return new Response(null, { status });
        },
        async () => {},
      ),
      { publicStatus: status },
    );
    assert.equal(calls, status === 429 ? 1 : 3);
  }
});
