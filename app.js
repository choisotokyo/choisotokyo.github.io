(() => {
  const ROOT = new URL(".", document.currentScript.src).href;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.5.4-.5a4.9 4.9 0 0 1 7 7z"/></svg>';
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (app) document.documentElement.classList.add("app");
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem("choiso:" + k) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const write = (k, v) => {
    try { localStorage.setItem("choiso:" + k, JSON.stringify(v)); return true; }
    catch (e) { toast("この端末では保存できませんでした"); return false; }
  };
  const has = (k, u) => read(k).some((x) => x.u === u);
  const keyOf = (href) => { const p = decodeURI(new URL(href, location.href).href); const r = decodeURI(ROOT); return p.startsWith(r) ? p.slice(r.length).replace(/[?#].*$/, "").replace(/\.html$/, "") : ""; };
  const isPlace = (u) => /^(spa\/)?s\//.test(u);
  const pathOf = (u) => ROOT + u.split("/").map(encodeURIComponent).join("/") + ".html";

  function toggle(k, item) {
    const list = read(k), on = !list.some((x) => x.u === item.u);
    if (!write(k, on ? [item, ...list] : list.filter((x) => x.u !== item.u))) return !on;
    if (on && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    paint();
    return on;
  }
  function paint() {
    const want = new Set(read("want").map((x) => x.u)), done = new Set(read("done").map((x) => x.u));
    document.querySelectorAll("[data-want]").forEach((b) => {
      const on = want.has(b.dataset.want);
      b.setAttribute("aria-pressed", String(on));
      const t = $("span", b); if (t) t.textContent = on ? "保存しました" : "行きたい";
    });
    document.querySelectorAll("[data-done]").forEach((b) => b.setAttribute("aria-pressed", String(done.has(b.dataset.done))));
    const n = $("#wantn"); if (n) { n.textContent = want.size || ""; n.hidden = !want.size; }
  }
  const itemOf = (li) => {
    const a = $("a", li), img = $(".ph img", li);
    return { u: keyOf(a.href), n: $(".nm", li).textContent.trim(), k: ($(".kicker", li) || {}).textContent || "", f: img ? keyOf(img.currentSrc || img.src) : "" };
  };
  function dress(li) {
    const a = $("a", li); if (!a || $(".want", li) || !$(".nm", li)) return;
    const u = keyOf(a.href); if (!isPlace(u)) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "want"; b.dataset.want = u; b.innerHTML = HEART;
    b.setAttribute("aria-label", $(".nm", li).textContent.trim() + "を行きたい店に保存");
    b.setAttribute("aria-pressed", String(has("want", u)));
    li.append(b);
  }
  const dressAll = () => { document.querySelectorAll(".cards > .card").forEach(dress); phrase(); };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-want]");
    if (b) {
      const li = b.closest(".card"), item = li ? itemOf(li) : here();
      const on = toggle("want", item);
      if (!b.closest(".acts")) toast(on ? "「行きたい」に保存しました" : "「行きたい」から外しました");
      return;
    }
    const s = e.target.closest("[data-share]");
    if (s) share(document.title.split("｜")[0], location.href.split(/[?#]/)[0]);
  });
  function here() {
    const st = $("article.store"), img = $(".store .cover img");
    return st && { u: keyOf(location.href), n: $(".store h1").textContent.trim(), k: st.dataset.k || "", f: img ? keyOf(img.src) : "" };
  }
  async function share(title, url) {
    if (navigator.share) { try { await navigator.share({ title, url }); } catch (e) { /* 閉じただけ */ } return; }
    try { await navigator.clipboard.writeText(url); toast("リンクをコピーしました"); } catch (e) { prompt("このリンクを送ってください", url); }
  }

  let tt = 0;
  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200);
  }
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("ja", { granularity: "word" }) : null;
  const HIRA = /^[ぁ-んー]+$/, CLOSE = /^[、。，．・！？!?）)」』】〉》％%〜～:：]/, OPEN = /[（(「『【〈《]$/;
  function chunks(text) {
    const out = [];
    for (const { segment: w } of seg.segment(text)) {
      const p = out[out.length - 1];
      if (p === undefined || (!CLOSE.test(w) && !OPEN.test(p) && !HIRA.test(w) && (/[ぁ-ん、。）」』】・\s]$/.test(p) || /^[（「『【]/.test(w)))) out.push(w);
      else out[out.length - 1] = p + w;
    }
    return out;
  }
  function phrase() {
    if (!seg) return;
    document.querySelectorAll("h1, main h2, .card .nm, .card .hook, .issues .nm, .store .hook, .store .reason").forEach((el) => {
      if (el.dataset.ph) return;
      el.dataset.ph = "1";
      for (const n of [...el.childNodes]) {
        if (n.nodeType !== 3 || !/[ぁ-んァ-ヶ一-龠]/.test(n.data)) continue;
        const c = chunks(n.data); if (c.length < 2) continue;
        const f = document.createDocumentFragment();
        c.forEach((x, i) => { if (i) f.append(document.createElement("wbr")); f.append(x); });
        n.replaceWith(f);
      }
      el.classList.add("ph-ok");
    });
  }
  addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('.tabs a, header.site nav a'), m = a && a.getAttribute("href").match(/(^|\/)(index|map)\.html(\?.*)?$/);
    if (!m || /(^|\/)(spa|feature)\//.test(a.getAttribute("href")) || /\/spa\//.test(location.pathname)) return;
    const box = $("#q") || $("#mq"); if (!box || !!$("#q") === (m[2] === "index")) return;
    const v = (id) => { const x = $(id); return x && x.value ? x.value : ""; };
    const t = [box.value.trim(), v("#pArea"), v("#pGenre")].filter(Boolean).join(" ");
    a.href = a.getAttribute("href").replace(/\?.*$/, "") + (t ? "?q=" + encodeURIComponent(t) : "");
  }, true);
  const mapBox = $("#map");
  if (mapBox && !window.L) {
    mapBox.innerHTML = '<p class="mapng">地図を読み込めませんでした。<br><button type="button">もう一度読む</button></p>';
    $("button", mapBox).onclick = () => location.reload();
  }
  const back = $("#back");
  if (back) back.onclick = (e) => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); }
  };
  document.querySelectorAll(".tabs a[aria-current]").forEach((a) => a.addEventListener("click", (e) => {
    if (a.href === location.href.split("#")[0]) { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); }
  }));
  const h = here();
  if (h && isPlace(h.u)) write("seen", [h, ...read("seen").filter((x) => x.u !== h.u)].slice(0, 30));
  const box = $("#saved");
  if (box) savedPage();
  function savedPage() {
    let near = null;
    const picUrl = (f) => ROOT + f.split("/").map(encodeURIComponent).join("/").replace(/'/g, "%27") + (/\.\w+$/.test(f) ? "" : ".jpg");
    const row = (x, kind) => `<li class="srow" data-u="${esc(x.u)}"><a href="${esc(pathOf(x.u))}">`
      + (x.f ? `<img src="${esc(picUrl(x.f).replace(/(^|\/)img\/([^/]+)\.\w+$/, "$1t/$2.webp"))}" onerror="this.onerror=null;this.src='${esc(picUrl(x.f))}'" alt="" loading="lazy" width="88" height="88">` : '<span class="noph"></span>')
      + `<span class="t"><b>${esc(x.n)}</b><i>${esc(x.k)}${x.d !== undefined ? `　${esc(x.d < 1 ? Math.max(10, Math.round(x.d * 100) * 10) + "m" : x.d.toFixed(1) + "km")}` : ""}</i></span></a>`
      + (kind === "want" ? '<span class="sbtn"><button type="button" data-act="done">行った</button><button type="button" data-act="del" aria-label="外す">×</button></span>'
        : kind === "done" ? '<span class="sbtn"><button type="button" data-act="undo">戻す</button><button type="button" data-act="del" aria-label="消す">×</button></span>'
        : kind === "seen" ? `<span class="sbtn"><button type="button" class="want in" data-act="want" aria-label="行きたいに保存" aria-pressed="${has("want", x.u)}">${HEART}</button></span>` : "") + "</li>";
    const LABEL = { want: "行きたい", done: "行った", seen: "最近見た" };
    let tab = "want";
    function draw() {
      let list = read(tab);
      if (tab === "want" && near) list = list.map((x) => ({ ...x, d: near(x.u) })).sort((a, b) => (a.d ?? 9e9) - (b.d ?? 9e9));
      document.querySelectorAll("#stabs button").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.k === tab));
        b.innerHTML = LABEL[b.dataset.k] + `<span>${read(b.dataset.k).length}</span>`;
      });
      $("#sact").hidden = tab !== "want" || !list.length;
      $("#sclear").hidden = tab !== "seen" || !list.length;
      box.innerHTML = list.length ? `<ul class="slist">${list.map((x) => row(x, tab)).join("")}</ul>`
        : `<div class="empty">${HEART}<p>${tab === "want" ? "気になった店の ♡ を押すと、ここに集まります。" : tab === "done" ? "「行きたい」の店で「行った」を押すと、ここに移ります。" : "店のページを開くと、ここに残ります。"}</p>`
          + `<p class="links"><a href="index.html">店を探す</a><a href="map.html">地図で探す</a></p></div>`;
      paint();
    }
    $("#stabs").onclick = (e) => { const b = e.target.closest("button"); if (b) { tab = b.dataset.k; draw(); } };
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const u = b.closest(".srow").dataset.u, act = b.dataset.act;
      const { d, ...item } = read(tab).find((x) => x.u === u) || {};
      if (!item.u) return;
      if (act === "want") { toggle("want", item); draw(); return; }
      const before = { want: read("want"), done: read("done") };
      write(tab, read(tab).filter((x) => x.u !== u));
      const to = act === "done" ? "done" : act === "undo" ? "want" : "";
      if (to && !has(to, u)) write(to, [item, ...read(to)]);
      draw();
      toast(act === "done" ? "「行った」に移しました" : act === "undo" ? "「行きたい」に戻しました" : "外しました");
      const un = document.createElement("button"); un.type = "button"; un.textContent = "元に戻す";
      un.onclick = () => { write("want", before.want); write("done", before.done); draw(); $("#toast").classList.remove("on"); };
      $("#toast").append(un); clearTimeout(tt); tt = setTimeout(() => $("#toast").classList.remove("on"), 5000);
    });
    const need = (src, name) => new Promise((ok, ng) => {
      if (window[name]) return ok(window[name]);
      const s = document.createElement("script"); s.src = src; s.onload = () => ok(window[name]); s.onerror = ng; document.head.append(s);
    });
    const all = async () => {
      const [a, b] = await Promise.all([need(box.dataset.shops, "SHOPS"), need(box.dataset.spas, "SPAS")]);
      return new Map([...a.map((s) => ["s/" + s.i, s]), ...b.map((s) => ["spa/s/" + s.i, s])]);
    };
    $("#snear").onclick = () => {
      if (!navigator.geolocation) return toast("この端末では現在地が使えません");
      toast("現在地を調べています…");
      navigator.geolocation.getCurrentPosition(async (p) => {
        try {
          const m = await all(), c = p.coords, r = Math.PI / 180;
          near = (u) => { const s = m.get(u); if (!s || !s.lat) return undefined;
            return 6371 * Math.hypot((s.lat - c.latitude) * r, (s.lon - c.longitude) * r * Math.cos(c.latitude * r)); };
          draw(); toast("近い順に並べました");
        } catch (e) { toast("店の場所を読み込めませんでした"); }
      }, (e) => toast(e.code === 1 ? "現在地の使用が許可されていません" : "現在地が取れませんでした"), { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    };
    $("#sshare").onclick = () => share("行きたい店のリスト", ROOT + "saved.html#l=" + read("want").slice(0, 100).map((x) => encodeURIComponent(x.u)).join(","));
    $("#sclear").onclick = () => { write("seen", []); draw(); };
    draw();
    const got = location.hash.match(/^#l=(.+)/);
    if (got) all().then((m) => {
      const items = got[1].split(",").map((x) => { try { return decodeURIComponent(x); } catch (e) { return ""; } }).filter((u) => m.has(u)).map((u) => {
        const s = m.get(u), spa = u.startsWith("spa/");
        return { u, n: s.n, k: (spa ? s.k : s.b || s.g) + "　" + (s.t || s.r || ""), f: s.f ? (spa ? "spa/img/" + decodeURIComponent(s.f) : "img/" + s.f) : "" };
      });
      if (!items.length) return;
      const el = $("#got"); el.hidden = false;
      el.innerHTML = `<h2>届いたリスト<span class="n">${items.length}件</span></h2><ul class="slist">${items.map((x) => row(x, "")).join("")}</ul>`
        + '<p class="links"><button type="button" id="gall">ぜんぶ「行きたい」に入れる</button></p>';
      $("#gall").onclick = () => {
        const cur = read("want"), add = items.filter((x) => !cur.some((y) => y.u === x.u));
        write("want", [...add, ...cur]); el.hidden = true; history.replaceState(null, "", location.pathname);
        tab = "want"; draw(); toast(`${add.length}件を足しました`);
      };
    }).catch(() => toast("リストを読み込めませんでした"));
  }
  document.querySelectorAll(".notice[data-until]").forEach((n) => { n.hidden = Date.now() > Date.parse(n.dataset.until + "T23:59:59+09:00"); });
  const hr = $("[data-hr]");
  if (hr) {
    const tz = hr.dataset.tz, now = tz ? new Date(new Date().toLocaleString("en-US", { timeZone: tz })) : new Date(), d = now.getDay(), t = now.getHours() * 60 + now.getMinutes(), by = {};
    for (const x of hr.dataset.hr.split(" / ")) { const m = x.match(/^([日月火水木金土])\s+(.+)$/); if (m) by["日月火水木金土".indexOf(m[1])] = m[2]; }
    const spans = (k) => (by[k] || "").split(",").map((x) => x.match(/(\d+):(\d+)-(\d+):(\d+)/)).filter(Boolean).map((m) => { const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4]; return [a, b <= a ? b + 1440 : b]; });
    let cur = spans(d).find(([a, b]) => t >= a && t < b) || spans((d + 6) % 7).map(([a, b]) => [a - 1440, b - 1440]).find(([a, b]) => t >= a && t < b);
    const next = spans(d).find(([a]) => a > t), hm = (v) => `${Math.floor(v / 60) % 24}:${String(v % 60).padStart(2, "0")}`;
    let say = cur ? `いま営業時間内（${hm(cur[1])}まで）` : by[d] === "休" ? "今日は定休日" : next ? `今日は${hm(next[0])}から` : by[d] ? "今日の営業は終わりました" : "";
    const md = (now.getMonth() + 1) * 100 + now.getDate(); if (md >= 1229 || md <= 104) { say = "年末年始は時間が変わることがあります"; cur = null; }
    if (say && tz) say = `現地は${hm(t)}。${say}`;
    if (say) { const b = document.createElement("b"); b.className = "now" + (cur ? " on" : ""); b.textContent = say; hr.prepend(b); }
  }
  const ins = $("#install");
  if (ins && !app) {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    let ev = null;
    if (ios) ins.hidden = false;
    addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; ins.hidden = false; ins.classList.add("can"); });
    const b = $("button", ins);
    b.onclick = async () => { if (!ev) return; ev.prompt(); const r = await ev.userChoice; if (r.outcome === "accepted") ins.hidden = true; ev = null; };
  }
  const net = () => document.documentElement.classList.toggle("off", !navigator.onLine);
  addEventListener("online", () => { net(); toast("つながりました"); });
  addEventListener("offline", () => { net(); toast("電波がありません。一度見たページは開けます"); });
  net();
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register(ROOT + "sw.js").catch(() => {}));

  dressAll(); paint();
  const res = $("#results"); if (res) new MutationObserver(dressAll).observe(res, { childList: true });
  addEventListener("pageshow", (e) => { if (e.persisted) { paint(); if (box) location.reload(); } });
  addEventListener("storage", paint);
})();
