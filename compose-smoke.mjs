import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import "./compose-setup.mjs";
const run = (...args) =>
  execFileSync("docker", ["compose", ...args], { stdio: "inherit" });
run("config", "--quiet");
run("up", "--build", "--wait", "--wait-timeout", "180");
const base = "http://127.0.0.1:" + (process.env.REPOLENS_HTTP_PORT || 3002);
for (const path of ["/readyz", "/healthz", "/", "/portfolio", "/api/auth/me"]) {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(6000),
  });
  assert.equal(response.status, 200, path);
  console.log(path, response.status);
}
console.log("Compose services ready at " + base);
