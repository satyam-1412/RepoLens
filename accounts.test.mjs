import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { app } from "./api.mjs";
import { db, saveReport } from "./accounts.mjs";
test(
  "registration, session, private history and login",
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const email = randomUUID() + "@example.test",
      other = "second-" + email,
      password = randomUUID();
    t.after(async () => {
      server.close();
      await db.user.deleteMany({ where: { email: { in: [email, other] } } });
      await db.$disconnect();
    });
    let cookie = "";
    async function call(path, body, status = 200) {
      const r = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/" + path,
        {
          headers: { cookie, "Content-Type": "application/json" },
          method: body ? "POST" : "GET",
          body: JSON.stringify(body),
        },
      );
      assert.equal(r.status, status);
      cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      return r.json();
    }
    await call("history", undefined, 401);
    const user = await call("auth/register", { email, password });
    assert.equal((await call("auth/me")).email, email);
    const snapshot = { name: "example/demo", warnings: [] };
    await saveReport(user, snapshot);
    assert.equal(snapshot.saved, true);
    const [row] = await call("history");
    await call("auth/logout", {});
    assert.equal(await call("auth/me"), null);
    await call("auth/register", { email: other, password });
    assert.deepEqual(await call("history"), []);
    await call("history/" + row.id, undefined, 404);
    await call("auth/login", { email, password: randomUUID() }, 401);
    await call("auth/login", { email, password });
    assert.equal((await call("history/" + row.id)).name, snapshot.name);
  },
);
