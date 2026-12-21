import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
function reviewer(fetch) {
  const elements = {};
  const document = {
    getElementById(id) {
      return (elements[id] ??= { value: "", selectedIndex: 0, style: {} });
    },
  };
  vm.runInNewContext(readFileSync("app.js", "utf8"), {
    document,
    fetch,
    AbortSignal,
    AbortController,
  });
  document.getElementById("user").value = "https://github.com/mvanhorn";
  return {
    elements,
    submit: () => elements.search.onsubmit({ preventDefault() {} }),
  };
}
const page = (more) =>
  Response.json({
    login: "mvanhorn",
    repos: [{ name: "sample", stars: 1 }],
    more,
  });
test("portfolio renders before Gemini and survives AI timeout", async () => {
  const pending = Promise.withResolvers();
  const { elements, submit } = reviewer((url) =>
    url.endsWith("?summary") ? pending.promise : page(false),
  );
  const done = submit();
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(elements.list.innerHTML, /sample/);
  assert.match(elements.report.innerHTML, /Generating Gemini/);
  pending.reject(new DOMException("timeout", "TimeoutError"));
  await done;
  assert.match(elements.report.innerHTML, /GitHub results are ready/);
});
test("GitHub timeout preserves previously loaded page", async () => {
  const { elements, submit } = reviewer((url) => {
    if (url.endsWith("page=1")) return page(true);
    throw new DOMException("timeout", "TimeoutError");
  });
  await submit();
  assert.match(elements.list.innerHTML, /sample/);
  assert.match(elements.status.textContent, /timed out.*partial/);
});
import { app } from "./api.mjs";
test("both portfolio URLs serve the reviewer", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  for (const path of ["/portfolio", "/portfolio/"]) {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + path,
    );
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Portfolio overview/);
  }
});
