const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let data = {
  demo: true,
  name: "Anika Rao",
  login: "anika-demo",
  bio: "Computer science student · Web apps and data tools",
  summary:
    "campus-map and study-room focus on student collaboration. metro-pulse uses Python to explore transit delays.\n\nInterview question — How would study-room handle two people booking the same slot?",
  repos: [
    [
      "campus-map",
      "TypeScript",
      32,
      "Accessible campus navigation with step-free route filters.",
    ],
    [
      "metro-pulse",
      "Python",
      21,
      "Explores transit delays using historical arrival data.",
    ],
    [
      "study-room",
      "TypeScript",
      12,
      "Shared study space booking with live availability.",
    ],
    ["pixel-kit", "CSS", 8, "Responsive components for student websites."],
    [
      "lecture-index",
      "Python",
      5,
      "Searchable lecture notes with topic tagging.",
    ],
    ["event-board", "TypeScript", 3, "A calendar for student clubs."],
    ["starter", "JavaScript", 0, "Community starter template.", true],
  ].map(([name, language, stars, description, fork], i) => ({
    name,
    language,
    stars,
    description,
    fork,
    date: "2026-11-" + (28 - i * 3),
  })),
};
const palette = [
  "#6053dd",
  "#13aa98",
  "#ffac48",
  "#6499ef",
  "#d067ab",
  "#8994aa",
];
let colors = {};
function link(repo, label) {
  return data.demo
    ? esc(label)
    : '<a target="_blank" rel="noopener noreferrer" href="https://github.com/' +
        encodeURIComponent(data.login) +
        "/" +
        encodeURIComponent(repo) +
        '">' +
        esc(label) +
        " ↗</a>";
}
function render() {
  const { name, login, bio, repos, demo, summary, count, notice } = data;
  const own = repos.filter((r) => !r.fork);
  const groups = Object.entries(
    Object.groupBy(own, (r) => r.language || "Unknown"),
  ).sort((a, b) => b[1].length - a[1].length);
  colors = Object.fromEntries(
    groups.map(([k], i) => [k, palette[Math.min(i, 5)]]),
  );
  let pos = 0;
  const slices = groups.map(
    ([k, v]) =>
      colors[k] +
      " " +
      pos +
      "% " +
      (pos += (100 * v.length) / own.length) +
      "%",
  );
  const stat = (n, title) =>
    `<div class="stat"><b>${n}</b><small>${title}</small></div>`;
  const refs = own.slice(0, 60).filter((r) => summary?.includes(r.name));
  $("report").innerHTML =
    `<section class="row">${demo ? '<div class="avatar">AR</div>' : '<img class="avatar" alt="" src="https://github.com/' + encodeURIComponent(login) + '.png?size=128">'}
 <div style="flex:1;min-width:190px"><h2>${esc(name || login)} ${demo ? "<mark>Sample profile</mark>" : ""}</h2>${link("", "@" + login)}<p>${esc(bio)}</p></div>
 <div class="row">${
   stat(repos.length, "Public repos") +
   stat(own.length, "Non-forks") +
   stat(
     own.reduce((n, r) => n + r.stars, 0),
     "Non-fork stars",
   )
 }</div></section>
 <div class="grid"><section class="ai" style="margin:0"><h3>✦ &nbsp; Gemini overview</h3><p>${esc(summary || notice)}</p>
 <small>${demo ? "Illustrative summary" : count ? "Based on metadata from " + count + " of " + own.length + " non-forks, newest pushes first." : ""}</small>
 ${demo ? "" : "<div>" + refs.map((r) => link(r.name, r.name)).join(" · ") + "</div>"}</section>
 <section style="margin:0"><h3>Primary languages</h3><small>By number of non-fork repositories</small>
 <div class="row" style="margin-top:16px;gap:24px"><div class="ring" style="background:conic-gradient(${slices.join(",") || "#eee,#eee"})"><b>${own.length}<small>repos</small></b></div><div class="legend">${groups.map(([k, v]) => `<div><b style="float:right">${v.length}</b><i style="background:${colors[k]}"></i>${esc(k)}</div>`).join("")}</div></div></section></div>`;

  list();
}
function list() {
  const q = $("filter").value.trim().toLowerCase();
  const rows = data.repos.filter((r) =>
    [r.name, r.language, r.description].join(" ").toLowerCase().includes(q),
  );
  rows.sort(
    [
      (a, b) => String(b.date || "").localeCompare(a.date || ""),
      (a, b) => b.stars - a.stars,
      (a, b) => a.name.localeCompare(b.name),
    ][$("sort").selectedIndex],
  );
  $("total").textContent = rows.length + " / " + data.repos.length;
  $("list").innerHTML =
    rows
      .map(
        (r) =>
          `<article><h3>${link(r.name, r.name)} ${r.fork ? "<mark>Fork</mark>" : ""} ${r.archived ? "<mark>Archived</mark>" : ""}</h3><p>${esc(r.description || "No description provided.")}</p><small><span><i style="background:${colors[r.language] || "#8994aa"}"></i>${esc(r.language || "Unknown")}</span><span>★ ${r.stars}</span><span class="end">${r.date ? "Pushed " + new Date(r.date).toLocaleDateString("en-GB", { dateStyle: "medium" }) : ""}</span></small></article>`,
      )
      .join("") || "No repositories to show.";
}
$("filter").oninput = list;
$("sort").onchange = list;
$("print").onclick = () => window.print();
let current;
async function request(user, mode, controller, timeout) {
  const signal = AbortSignal.any([
    controller.signal,
    AbortSignal.timeout(timeout),
  ]);
  const response = await fetch("/api/" + user + "?" + mode, { signal });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Restart RepoLens with npm start and reload this page.");
  const result = await response.json();
  if (!response.ok || result.error)
    throw Error(result.error || "Request failed.");
  return result;
}
function setReviewStatus(message, error = false) {
  $("status").style.color = error ? "#993928" : "#5041bf";
  $("status").textContent = message;
}
$("search").onsubmit = async (e) => {
  e.preventDefault();
  const user = $("user")
    .value.trim()
    .match(
      /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/|@)?([a-z0-9-]{1,39})\/?$/i,
    )?.[1];
  if (!user) return setReviewStatus("Enter a GitHub username or profile URL.", true);
  current?.abort();
  const controller = (current = new AbortController());
  setReviewStatus("Loading repositories for @" + user + "…");
  let page = 1;
  try {
    while (true) {
      const result = await request(user, "page=" + page, controller, 20000);
      if (controller.signal.aborted) return;
      if (page === 1) {
        data = result;
        $("filter").value = "";
      } else data.repos.push(...result.repos);
      data.notice = result.more
        ? "Waiting for all repositories…"
        : "Generating Gemini overview…";
      render();
      if (!result.more) break;
      page++;
      setReviewStatus(
        "Loaded " +
          data.repos.length +
          " repositories. Fetching page " +
          page +
          "…",
      );
    }
  } catch (err) {
    if (controller.signal.aborted) return;
    if (page > 1) {
      data.notice = "Partial results. Retry to load the full portfolio.";
      render();
    }
    setReviewStatus(
      (err.name === "TimeoutError"
        ? "GitHub timed out. Please retry."
        : err.message) +
        (page === 1
          ? " Previous report unchanged."
          : " Showing partial results."),
      true,
    );
    return;
  }
  setReviewStatus("");
  try {
    const ai = await request(user, "summary", controller, 35000);
    if (controller.signal.aborted) return;
    data.summary = ai.summary;
    data.count = ai.count;
    data.notice = ai.notice;
  } catch {
    if (controller.signal.aborted) return;
    data.notice = "Gemini overview unavailable. GitHub results are ready.";
  }
  render();
};
render();
