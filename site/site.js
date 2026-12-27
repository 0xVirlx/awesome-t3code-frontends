// Reads data.json and renders the gallery. Third-party text is only ever set as text, never as HTML.
const $ = (s) => document.querySelector(s);
const KINDS = [["all", "Everything"], ["frontend", "Frontends"], ["component", "Components"], ["theme", "Themes"], ["spotted", "Spotted, no code"]];
const state = { kind: "all", q: "", tag: "", sort: "default", pics: false };
let items = [], shown = [], current = null;

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(Boolean));
  return n;
};
const safe = (u) => (/^https?:\/\//i.test(u) ? u : "#");
const out = (label, url) => el("a", { href: safe(url), target: "_blank", rel: "noopener", textContent: label });
const thumb = (shot) => shot.replace("assets/shots/", "assets/thumbs/").replace(/\.\w+$/, ".webp");

function normalise(data) {
  const projects = data.entries.map((e, i) => ({
    id: e.slug, i, kind: e.kind, title: e.title, author: e.author, desc: e.desc, shot: e.shot,
    tags: e.tags || [], source: e.catalog, tested: e.tested,
    links: e.links?.length ? e.links : [["Source", e.repo]],
  }));
  const spotted = data.spotted.map((s, i) => ({
    id: "spotted-" + s.handle, i: data.entries.length + i, kind: "spotted", title: s.title, author: "@" + s.handle,
    desc: s.caption, shot: s.shot, tags: [], source: "Spotted",
    links: [["Original post", s.url], ...(s.writeup ? [["Write-up", s.writeup]] : [])],
  }));
  return [...projects, ...spotted].map((x) => ({
    ...x, text: [x.title, x.author, x.desc, ...x.tags].join(" ").toLowerCase(),
  }));
}

const rank = { frontend: 0, component: 1, theme: 2, spotted: 3 };
const order = {
  default: (a, b) => (b.id === "better-t3") - (a.id === "better-t3") || rank[a.kind] - rank[b.kind] || !a.shot - !b.shot || a.i - b.i,
  new: (a, b) => b.i - a.i,
  az: (a, b) => a.title.localeCompare(b.title),
};
const matches = (x, kind) =>
  (kind === "all" || x.kind === kind) &&
  (!state.tag || x.tags.includes(state.tag)) &&
  (!state.pics || x.shot) &&
  state.q.toLowerCase().split(/\s+/).every((w) => x.text.includes(w));

function card(x) {
  const frame = el("div", { className: "frame" });
  if (x.shot) {
    const img = el("img", { src: thumb(x.shot), alt: "", loading: "lazy", decoding: "async" });
    img.onerror = () => { img.onerror = null; img.src = x.shot; };
    frame.append(img);
  } else frame.append(el("p", { textContent: x.title }));
  return el("li", { className: "card" }, el("a", { href: "#" + x.id },
    frame,
    el("h2", { textContent: x.title }),
    el("p", { className: "meta", textContent: `${x.author} / ${x.kind}` }),
    el("p", { className: "desc", textContent: x.desc })));
}

function render() {
  shown = items.filter((x) => matches(x, state.kind)).sort(order[state.sort]);
  $("#results").replaceChildren(...shown.map(card));
  $("#count").textContent = shown.length ? `${shown.length} shown` : "Nothing matches. Try fewer words or clear the tag.";
  $("#kinds").replaceChildren(...KINDS.map(([k, label]) => {
    const b = el("button", { type: "button" }, label, el("span", { textContent: items.filter((x) => matches(x, k)).length }));
    b.setAttribute("aria-pressed", String(state.kind === k));
    b.onclick = () => { state.kind = k; render(); $("#kinds [aria-pressed=true]").focus(); };
    return b;
  }));
}

function open() {
  const x = items.find((i) => i.id === decodeURIComponent(location.hash.slice(1)));
  const d = $("#detail");
  if (!x) { if (d.open) d.close(); return; }
  current = x;
  $("#d-body").replaceChildren(...[
    x.shot && el("img", { src: x.shot, alt: `Screenshot of ${x.title}` }),
    el("h2", { id: "d-title", textContent: x.title }),
    el("p", { className: "meta", textContent: [x.author, x.kind, x.source && "listed in " + x.source, x.tested && "tested on " + x.tested].filter(Boolean).join(" / ") }),
    el("p", { textContent: x.desc }),
    el("ul", { className: "links" }, ...x.links.map(([label, url]) => el("li", {}, out(label, url)))),
  ].filter(Boolean));
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}

function step(by) {
  const list = shown.includes(current) ? shown : items;
  location.replace("#" + list[(list.indexOf(current) + by + list.length) % list.length].id);
}

$("#q").oninput = (e) => { state.q = e.target.value; render(); };
$("#tag").onchange = (e) => { state.tag = e.target.value; render(); };
$("#sort").onchange = (e) => { state.sort = e.target.value; render(); };
$("#pics").onchange = (e) => { state.pics = e.target.checked; render(); };
$("#close").onclick = () => $("#detail").close();
$("#prev").onclick = () => step(-1);
$("#next").onclick = () => step(1);
$("#detail").onclose = () => history.replaceState(null, "", location.pathname + location.search);
$("#detail").onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
$("#theme").onclick = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
};
addEventListener("keydown", (e) => {
  if ($("#detail").open) {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  } else if (e.key === "/" && !/INPUT|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    $("#q").focus();
  }
});
addEventListener("hashchange", open);

fetch("data.json")
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((data) => {
    items = normalise(data);
    $("#total").textContent = data.entries.length;
    const counts = {};
    items.forEach((x) => x.tags.forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    $("#tag").append(el("option", { value: "", textContent: "All tags" }),
      ...Object.keys(counts).filter((t) => counts[t] > 3).sort().map((t) => el("option", { value: t, textContent: `${t} (${counts[t]})` })));
    render();
    open();
  })
  .catch(() => {
    $("#count").replaceChildren("The list did not load. ", out("Read it on GitHub", "https://github.com/0xVirlx/awesome-t3code-frontends#readme"));
  });
