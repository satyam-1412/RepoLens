import React, { useState } from "react";
import { MessagesSquare, ArrowUpRight } from "lucide-react";
export default function Chat({ repo }) {
  const [items, setItems] = useState([]),
    [value, setValue] = useState(""),
    [busy, setBusy] = useState(false),
    [links, setLinks] = useState([]),
    [error, setError] = useState("");
  async function ask(e) {
    e.preventDefault();
    const question = value.trim();
    if (!question || busy) return;
    setBusy(true);
    setError("");
    setLinks([]);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo,
          question,
          previous: items.at(-1)?.question,
        }),
        signal: AbortSignal.timeout(110000),
      });
      const result = await response.json();
      if (!response.ok) {
        setLinks(result.sources || []);
        throw Error(result.error);
      }
      setItems((old) => [...old, { question, ...result }]);
      setValue("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="mb-5 print:hidden">
      <summary className="flex gap-3 items-center cursor-pointer p-4 rounded-xl border border-teal-800 bg-teal-950/40 text-teal-200">
        <MessagesSquare size={20} />
        Ask about {repo}
        <span className="ml-auto text-xs">Q&A ▾</span>
      </summary>
      <section className="mt-2">
        <p className="text-sm">
          Searches selected files on the current default branch. Gemini receives
          your question, the previous question and public excerpts. Verify
          answers against the linked lines.
        </p>
        {items.map((item, i) => (
          <div className="mt-5 border-t border-slate-700 pt-4" key={i}>
            <strong>{item.question}</strong>
            <p className="my-3">{item.answer}</p>
            <Sources sources={item.sources} />
          </div>
        ))}
        <form onSubmit={ask} className="flex flex-wrap gap-2 mt-4">
          <label className="flex flex-1 min-w-0">
            <input
              className="w-full min-w-0"
              aria-label="Question about repository"
              placeholder="Where does the application start?"
              required
              maxLength={500}
              disabled={busy}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setLinks([]);
                setError("");
              }}
            />
          </label>
          <button disabled={busy || !value.trim()}>
            {links.length ? "Retry" : "Ask"} <ArrowUpRight size={16} />
          </button>
        </form>
        <div role="status" className="mt-2 text-sm text-amber-200">
          {busy ? "Reading public files and preparing an answer…" : error}
        </div>
        {links.length > 0 && (
          <div className="mt-3">
            <p>Relevant GitHub lines</p>
            <Sources sources={links} />
          </div>
        )}
      </section>
    </details>
  );
}

function Sources({ sources }) {
  return (
    <div className="flex flex-wrap gap-3">
      {sources.map((s) => (
        <a
          key={s.number}
          className="text-teal-300 hover:underline text-xs"
          href={s.url}
          target="_blank"
          rel="noreferrer"
        >
          [{s.number}] {s.path} L{s.start}–{s.end} ↗
        </a>
      ))}
    </div>
  );
}
