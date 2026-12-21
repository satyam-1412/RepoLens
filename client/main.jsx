import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanSearch,
  Github,
  ArrowRight,
  Download,
  Star,
  GitFork,
  CircleDot,
  Scale,
  Sparkles,
  FolderTree,
  Folder,
  FileCode2,
  Layers,
  Boxes,
  ChartPie,
  GitBranch,
  ArrowUpRight,
  Terminal,
  Workflow,
  Users,
  Lightbulb,
  ListChecks,
} from "lucide-react";
import "./style.css";
const example = {
  demo: true,
  name: "expressjs/express",
  stars: 68000,
  forks: 15800,
  issues: 204,
  license: "MIT",
  branch: "master",
  languages: { JavaScript: 962, HTML: 26, CSS: 12 },
  files: [
    "examples/",
    "lib/",
    "test/",
    "History.md",
    "index.js",
    "LICENSE",
    "package.json",
    "Readme.md",
  ],
  manifests: ["package.json"],
  dependencies: [
    "accepts",
    "body-parser",
    "cookie",
    "debug",
    "router",
    "send",
  ].map((n) => [n, "", "dependencies"]),
  ai: {
    summary:
      "Express is a lightweight web framework for Node.js. It helps developers build web servers and REST APIs by connecting HTTP routes to reusable middleware.",
    stack: "JavaScript, Node.js, npm",
    features:
      "Route requests by HTTP method and path, parse request bodies, serve static files and handle errors.",
    architecture:
      "The application dispatches requests through a stack of middleware and route handlers. Each handler can send a response or pass control to the next one.",
    installation: "npm install express",
    contributing:
      "Check the contribution guide and run the test suite before opening a pull request.",
    improvements:
      "Add a runnable example showing how to test a custom error handler.",
  },
};
const colors = [
  "#f6d860",
  "#ff805e",
  "#a487fc",
  "#57c3ff",
  "#53d7ab",
  "#9eabbc",
];
function Card({ icon: Icon, title, children, accent = false }) {
  return (
    <section className={accent ? "accent" : ""}>
      <h3>
        <Icon size={19} />
        {title}
      </h3>
      {children}
    </section>
  );
}
function Languages({ languages }) {
  const entries = Object.entries(languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((n, [, v]) => n + v, 0);
  if (!total) return <p>No language data</p>;
  const rows = entries.map(([name, v], i) => ({
    name,
    pct: (v * 100) / total,
    color: colors[i % colors.length],
  }));
  return (
    <>
      <div className="flex h-3 rounded-full overflow-hidden mb-5">
        {rows.map((r) => (
          <span
            key={r.name}
            style={{ width: r.pct + "%", background: r.color }}
          />
        ))}
      </div>
      <div className="scroll">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center gap-3 py-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ background: r.color }}
            />
            {r.name}
            <span className="ml-auto text-slate-400">{r.pct.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </>
  );
}
import Chat from "./Chat";
function Report({ data: d }) {
  const [owner, repo] = d.name.split("/");
  const ai = d.ai;
  const stack = ai?.stack?.split(",") || [
    ...Object.keys(d.languages).slice(0, 4),
    ...d.manifests.map((m) => (m === "package.json" ? "Node.js" : "Python")),
  ];
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mt-9 mb-5">
        <a
          className="flex items-center gap-2 text-xl sm:text-2xl tracking-tight hover:text-teal-300"
          href={"https://github.com/" + d.name}
          target="_blank"
          rel="noreferrer"
        >
          <Github />
          <span className="text-slate-400">{owner} /</span>
          <strong>{repo}</strong>
          <ArrowUpRight size={16} />
        </a>
        <span className="badge">
          {d.demo
            ? "Sample report"
            : d.reopened
              ? "From history"
              : d.saved
                ? "Saved"
                : "Analyzed"}
        </span>
        <button className="ml-auto outlineBtn" onClick={() => window.print()}>
          <Download size={16} />
          Save PDF
        </button>
      </div>
      {!d.demo && <Chat key={d.name} repo={d.name} />}
      {d.warnings?.length > 0 && (
        <p className="mb-4 text-amber-200">{d.warnings.join(" ")}</p>
      )}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-y-5 mb-5 px-0!">
        {[
          [Star, "Stars", d.stars],
          [GitFork, "Forks", d.forks],
          [CircleDot, "Open issues & PRs", d.issues],
          [Scale, "License", d.license || "Unknown"],
        ].map(([Icon, label, val]) => (
          <div
            key={label}
            className="px-5 md:px-8 border-slate-700/60 odd:md:border-l even:border-l first:border-none"
          >
            <div className="flex items-center gap-2 text-slate-400 text-xs sm:text-sm">
              <Icon size={16} />
              {label}
            </div>
            <b className="block text-2xl mt-1">{val.toLocaleString("en-US")}</b>
          </div>
        ))}
      </section>
      <div className="grid md:grid-cols-[1.55fr_1fr] gap-5 items-start">
        <div className="grid gap-5 min-w-0">
          <Card
            icon={Sparkles}
            title={ai ? "Project summary" : "GitHub description"}
            accent
          >
            <p>{ai?.summary || d.description || "No description provided."}</p>
            <h4>
              <Layers size={16} />
              Technology stack
            </h4>
            <div className="flex flex-wrap gap-2">
              {stack.length
                ? stack.map((s, i) => <code key={i}>{s.trim()}</code>)
                : "Unknown"}
            </div>
          </Card>
          {ai &&
            [
              ["features", "Key features", ListChecks],
              ["architecture", "Architecture", Workflow],
              ["installation", "Installation", Terminal],
              ["contributing", "Contributing", Users],
              ["improvements", "Suggested improvements", Lightbulb],
            ].map(([k, label, Icon]) => (
              <Card key={k} icon={Icon} title={label}>
                {k === "installation" ? <pre>{ai[k]}</pre> : <p>{ai[k]}</p>}
              </Card>
            ))}
        </div>
        <div className="grid gap-5 min-w-0">
          <Card icon={ChartPie} title="Languages">
            <Languages languages={d.languages} />
          </Card>
          <Card icon={FolderTree} title="Repository structure">
            <div className="flex items-center gap-2 text-slate-400 mb-3">
              <GitBranch size={15} />
              {d.branch} · Root directory
            </div>
            <div className="scroll">
              {d.files.map((f) => (
                <div
                  key={f}
                  className="flex items-center gap-3 py-1.5 font-mono text-sm"
                >
                  {f.endsWith("/") ? (
                    <Folder size={16} className="text-sky-400" />
                  ) : (
                    <FileCode2 size={16} className="text-slate-500" />
                  )}
                  {f}
                </div>
              ))}
              {!d.files.length && "No files available"}
            </div>
          </Card>
          <Card icon={Boxes} title="Dependencies">
            {d.manifests.join(", ") || "No supported root manifests found."}
            <div className="scroll mt-3">
              {d.dependencies.map(([n, v, g], i) => (
                <div className="py-2 border-t border-slate-700" key={i}>
                  {n} {v}
                  <small className="block text-slate-400">{g}</small>
                </div>
              ))}
              {d.manifests.length > 0 &&
                !d.dependencies.length &&
                "No dependencies parsed."}
            </div>
          </Card>
        </div>
      </div>
      <footer className="my-8 text-slate-400">
        {d.demo
          ? "Illustrative data. Run an analysis for live results."
          : ai
            ? "Gemini used repository excerpts and metadata. Verify commands and advice before use."
            : "Source: GitHub REST API"}
      </footer>
    </>
  );
}
import Account from "./Account";
function App() {
  const [urlValue, setUrlValue] = useState(
    "https://github.com/expressjs/express",
  );
  const [data, setData] = useState(example),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  async function submit(e) {
    e.preventDefault();
    const url = e.currentTarget.repo.value;
    setProgress("Submitting analysis…");
    setBusy(true);
    setError("");
    try {
      let response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "respond-async",
        },
        body: JSON.stringify({ url }),
      });
      if (response.status === 202) {
        const { jobId } = await response.json();
        const signal = AbortSignal.timeout(120000);
        let state = "waiting";
        while (response.status === 202) {
          setProgress(
            state === "active"
              ? "Analyzing repository…"
              : "Waiting for a worker…",
          );
          await new Promise((resolve) => setTimeout(resolve, 650));
          response = await fetch("/api/jobs/" + jobId, { signal });
          if (response.status === 202) state = (await response.json()).state;
        }
      }
      if (!response.headers.get("content-type")?.includes("application/json"))
        throw Error("Request failed. Check the URL and try again.");
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      setData(result);
    } catch (e) {
      setError(e.message + " Displayed report unchanged.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <nav className="flex items-center gap-2">
          <ScanSearch size={29} className="text-teal-300" />
          RepoLens
          <a
            href="/portfolio"
            className="ml-auto text-sm font-medium tracking-normal text-slate-300 hover:text-teal-300"
          >
            Portfolio review ↗
          </a>
        </nav>
      </header>
      <main>
        <Account
          busy={busy}
          onOpen={(row) => {
            setData({ ...row, reopened: true });
            setUrlValue("https://github.com/" + row.name);
            setError("");
          }}
          onReset={() => {
            setData(example);
            setError("");
            setUrlValue("https://github.com/expressjs/express");
          }}
        />
        <div className="hero">
          <h1>Repository analyzer</h1>
          <p>
            Explore the stack, structure and purpose of a public GitHub
            repository.
          </p>
          <form onSubmit={submit} className="flex flex-wrap gap-2 mt-6">
            <label className="flex items-center gap-3 flex-1 min-w-0">
              <Github size={20} />
              <input
                aria-label="GitHub repository URL"
                className="flex-1 min-w-0"
                name="repo"
                required
                maxLength={500}
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                disabled={busy}
              />
            </label>
            <button disabled={busy}>
              {busy ? "Analyzing…" : "Analyze"}
              <ArrowRight size={18} />
            </button>
          </form>
          <div role="status" className="text-amber-200">
            {busy ? progress : error}
          </div>
        </div>
        {data.analyzedAt && (
          <p className="mt-4 text-sm">
            {data.cached ? "Cached report" : "Analyzed"} ·{" "}
            {new Date(data.analyzedAt).toLocaleString()}
          </p>
        )}
        <Report data={data} />
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
