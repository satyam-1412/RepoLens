import React, { useEffect, useState } from "react";
async function api(path, body) {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
export default function Account({ busy, onOpen, onReset }) {
  const [user, setUser] = useState(null),
    [mode, setMode] = useState(""),
    [rows, setRows] = useState([]),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  async function run(fn) {
    setError("");
    setPending(true);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  useEffect(() => {
    run(async () => setUser(await api("auth/me")));
  }, []);
  function toggle(next) {
    setError("");
    setMode(mode === next ? "" : next);
  }
  const disabled = busy || pending;
  return (
    <div className="account">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {user ? (
          <>
            <small>{user.email}</small>
            <button
              disabled={disabled}
              onClick={() =>
                run(async () => {
                  if (mode !== "history") setRows(await api("history"));
                  toggle("history");
                })
              }
            >
              History
            </button>
            <button
              disabled={disabled}
              className="outlineBtn"
              onClick={() =>
                run(async () => {
                  await api("auth/logout", {});
                  setUser(null);
                  setRows([]);
                  setMode("");
                  onReset();
                })
              }
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <small className="mr-auto max-sm:w-full text-slate-400">
              Sign in to save repository reports.
            </small>
            <button
              disabled={disabled}
              className="outlineBtn"
              onClick={() => toggle("login")}
            >
              {mode === "login" ? "Cancel" : "Sign in"}
            </button>
            <button disabled={disabled} onClick={() => toggle("register")}>
              Register
            </button>
          </>
        )}
      </div>
      {mode === "history" && (
        <section className="mt-4">
          <h3>Saved reports</h3>
          <div className="scroll">
            {rows.length
              ? rows.map((row) => (
                  <button
                    key={row.id}
                    disabled={disabled}
                    className="outlineBtn mb-2 w-full flex-wrap justify-between"
                    onClick={() =>
                      run(async () => {
                        onOpen(await api("history/" + row.id));
                        setMode("");
                      })
                    }
                  >
                    {row.name}
                    <small>{new Date(row.createdAt).toLocaleString()}</small>
                  </button>
                ))
              : "Your next repository analysis will appear here."}
          </div>
        </section>
      )}
      {!user && mode && (
        <form
          className="account-form"
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              setUser(await api("auth/" + mode, body));
              setMode("");
            });
          }}
        >
          <label>
            Email
            <input
              placeholder="you@example.com"
              type="email"
              name="email"
              required
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              placeholder="12+ characters"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              name="password"
              required
              minLength={12}
              maxLength={256}
            />
          </label>
          <button disabled={disabled}>
            {mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-amber-200">
          {error}
        </p>
      )}
    </div>
  );
}

