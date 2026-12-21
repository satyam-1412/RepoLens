import test from "node:test";
import assert from "node:assert/strict";
import { parseRepo, report } from "./repository.mjs";
test("validate repository URLs", () => {
  assert.equal(
    parseRepo("https://github.com/expressjs/express.git/"),
    "expressjs/express",
  );
  assert.equal(parseRepo("a/b"), "a/b");
  for (const bad of [
    "https://example.org/a/b",
    "a/..",
    "a/b/tree/main",
    "a",
    null,
  ])
    assert.equal(parseRepo(bad), null);
});
test("private metadata stops analysis", async () => {
  await assert.rejects(
    report("a/b", async () => ({ private: true })),
    { status: 404 },
  );
});
test("decode repository context and retain results on Gemini failure", async () => {
  const file = (s) => ({ content: Buffer.from(s).toString("base64") });
  const fixtures = {
    "a/b": { private: false, full_name: "a/b" },
    "a/b/contents": [{ name: "package.json" }, { name: "requirements.txt" }],
    "a/b/readme": file("hello"),
    "a/b/contents/package.json": file('{"dependencies":{"express":"5"}}'),
    "a/b/contents/requirements.txt": file("requests==2"),
    "a/b/languages": { Python: 30 },
  };
  let context;
  const result = await report(
    "a/b",
    async (path) => fixtures[path],
    async (input) => {
      context = input;
      throw Error();
    },
  );
  assert.equal(context.readme, "hello");
  assert.equal(result.dependencies.length, 2);
  assert.equal(result.languages.Python, 30);
  assert.match(result.warnings[0], /Gemini/);
});
import { githubError } from "./repository.mjs";
test("GitHub access denials stay separate from primary and secondary rate limits", async () => {
  const denied = await githubError(
    Response.json({ message: "Forbidden" }, { status: 403 }),
  );
  assert.equal(denied.status, 403);
  const reset = Math.ceil(Date.now() / 1000) + 300;
  const primary = await githubError(
    new Response(null, {
      status: 403,
      headers: {
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": String(reset),
      },
    }),
  );
  assert.equal(primary.status, 429);
  assert.equal(primary.retryAt, reset * 1000);
  const secondary = await githubError(
    Response.json(
      { message: "secondary rate limit" },
      { status: 403, headers: { "retry-after": "60" } },
    ),
  );
  assert.equal(secondary.status, 429);
  assert.ok(secondary.retryAt > Date.now());
});
