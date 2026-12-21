import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { start } from "./api.mjs";
import { existsSync } from "node:fs";
test(
  "deployment serves dashboard, portfolio and readiness checks",
  { timeout: 20000, skip: !existsSync("dist/index.html") },
  async (t) => {
    process.env.PORT = "0";
    process.env.HOST = "127.0.0.1";
    const { server, shutdown } = await start();
    t.after(shutdown);
    if (!server.listening) await once(server, "listening");
    const url = "http://127.0.0.1:" + server.address().port;
    for (const path of ["/healthz", "/readyz", "/portfolio", "/app.js"]) {
      const response = await fetch(url + path);
      assert.equal(response.status, 200, path);
      await response.text();
    }
    const page = await (await fetch(url)).text();
    const assets = [...page.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)];
    assert.ok(assets.length >= 2);
    for (const [, file] of assets)
      assert.equal((await fetch(url + file)).status, 200);
    const invalid = await fetch(url + "/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(invalid.status, 400);
  },
);
