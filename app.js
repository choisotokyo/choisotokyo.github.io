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
(() => {
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.animate;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const EASE = "cubic-bezier(.2,.75,.2,1)";
  const t00 = performance.now(), veil = $("#curtain") && !still ? 1500 : 0, wait = () => Math.max(0, veil - (performance.now() - t00));

  const cur0 = $("#curtain"); if (cur0) cur0.addEventListener("animationend", (e) => { if (e.target === cur0) cur0.remove(); });
  const bar = $("header.site"), setBar = () => { if (bar) document.documentElement.style.setProperty("--bar", bar.offsetHeight + "px"); };
  setBar(); addEventListener("resize", setBar);
  const menu = $("#menu"), open = $("#mopen");
  if (menu && open && menu.showModal) {
    const slide = (back) => still ? null : $(".mpanel", menu).animate([{ transform: "translateX(100%)" }, { transform: "none" }], { duration: back ? 240 : 380, easing: EASE, direction: back ? "reverse" : "normal" });
    const close = () => { if (!menu.open) return; const a = slide(true); menu.classList.add("bye"); const end = () => { menu.classList.remove("bye"); menu.close(); }; if (a) { a.onfinish = end; a.oncancel = end; } else end(); };
    open.onclick = () => {
      menu.showModal(); open.setAttribute("aria-expanded", "true"); slide();
      if (!still) $$("li", menu).forEach((li, i) => li.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 90 + i * 35, easing: EASE, fill: "backwards" }));
    };
    menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest(".mx")) close(); });
    menu.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    menu.addEventListener("close", () => open.setAttribute("aria-expanded", "false"));
    addEventListener("pageshow", (e) => { if (e.persisted && menu.open) menu.close(); });
  }
  const pics = $$(".store .cover img, .store .gallery img");
  if (pics.length && window.HTMLDialogElement) {
    const box = document.createElement("dialog");
    box.id = "photo"; box.setAttribute("aria-label", "写真");
    box.innerHTML = '<img alt="" tabindex="-1" autofocus><button type="button" class="px" aria-label="閉じる">×</button>'
      + (pics.length > 1 ? '<button type="button" class="pa" data-d="-1" aria-label="前の写真">‹</button><button type="button" class="pa" data-d="1" aria-label="次の写真">›</button>' : "");
    document.body.append(box);
    const big = $("img", box); let at = 0;
    const show = (i) => { at = (i + pics.length) % pics.length; big.src = pics[at].currentSrc || pics[at].src; big.alt = pics[at].alt; };
    const fly = (back) => {
      if (still) return null;
      const a = pics[at].getBoundingClientRect(), b = big.getBoundingClientRect();
      if (!b.width || !a.width) return null;
      const s = a.width / b.width, x = a.left + a.width / 2 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2;
      return big.animate([{ transform: `translate(${x}px,${y}px) scale(${s})`, opacity: .3 }, { transform: "none", opacity: 1 }], { duration: back ? 240 : 420, easing: EASE, direction: back ? "reverse" : "normal" });
    };
    const close = () => { const a = fly(true); box.classList.add("bye"); const end = () => { box.classList.remove("bye"); box.close(); }; if (a) { a.onfinish = end; a.oncancel = end; } else end(); };
    pics.forEach((p, i) => {
      p.tabIndex = 0; p.setAttribute("role", "button"); p.setAttribute("aria-haspopup", "dialog");
      const go = () => { show(i); box.showModal(); (big.decode ? big.decode() : Promise.resolve()).catch(() => {}).then(() => fly()); };
      p.addEventListener("click", go);
      p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    box.addEventListener("click", (e) => { const d = e.target.closest(".pa"); if (d) show(at + +d.dataset.d); else close(); });
    box.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    box.addEventListener("keydown", (e) => { if (pics.length > 1 && /^Arrow(Left|Right)$/.test(e.key)) show(at + (e.key === "ArrowLeft" ? -1 : 1)); });
  }
  const qa = $$(".faq details");
  const fold = (d, on) => {
    const p = $(".fa", d), h0 = d.open ? p.offsetHeight : 0;
    if (on === d.open && !d.anim) return;
    d.classList.toggle("on", on);
    if (still) { d.open = on; return; }
    if (d.anim) d.anim.cancel();
    if (on) d.open = true;
    d.anim = p.animate([{ height: h0 + "px", opacity: on ? 0 : 1 }, { height: (on ? p.scrollHeight : 0) + "px", opacity: on ? 1 : 0 }], { duration: 280, easing: EASE });
    d.anim.onfinish = () => { d.anim = null; d.open = on; };
  };
  qa.forEach((d) => { d.removeAttribute("name"); $("summary", d).addEventListener("click", (e) => { e.preventDefault(); const on = !d.classList.contains("on"); qa.forEach((x) => fold(x, x === d && on)); }); });
  if (mouse) $$(".shelf").forEach((s) => {
    if (s.scrollWidth <= s.clientWidth + 4) return;
    const h = s.parentElement && $("h2", s.parentElement);
    if (h) {
      const w = document.createElement("span"); w.className = "sarr";
      w.innerHTML = '<button type="button" aria-label="前へ">‹</button><button type="button" aria-label="次へ">›</button>';
      const [a, b] = w.children, mark = () => { a.disabled = s.scrollLeft < 4; b.disabled = s.scrollLeft > s.scrollWidth - s.clientWidth - 4; };
      a.onclick = () => s.scrollBy({ left: -s.clientWidth * .8, behavior: still ? "auto" : "smooth" });
      b.onclick = () => s.scrollBy({ left: s.clientWidth * .8, behavior: still ? "auto" : "smooth" });
      s.addEventListener("scroll", mark, { passive: true }); mark(); h.append(w);
    }
    let x0 = null, l0 = 0, moved = false;
    s.addEventListener("dragstart", (e) => e.preventDefault());
    s.addEventListener("pointerdown", (e) => { if (e.button || e.pointerType !== "mouse") return; x0 = e.clientX; l0 = s.scrollLeft; moved = false; });
    addEventListener("pointermove", (e) => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 5) { moved = true; s.classList.add("drag"); } if (moved) s.scrollLeft = l0 - d; });
    addEventListener("pointerup", () => { x0 = null; s.classList.remove("drag"); });
    s.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  if (still) return;
  let cv, bits = [], run = 0;
  function confetti(x, y, n) {
    if (!cv) { cv = document.createElement("canvas"); cv.id = "confetti"; cv.setAttribute("aria-hidden", "true"); }
    document.body.append(cv);
    const W = cv.width = innerWidth, H = cv.height = innerHeight, c = cv.getContext("2d"), COL = ["#c2a15c", "#e6cf9a", "#f0ece5", "#b5563a", "#8a7340"];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 6 + Math.random() * 9;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .3, w: 5 + Math.random() * 5, h: 3 + Math.random() * 3, c: COL[i % COL.length], t: 0 });
    }
    cancelAnimationFrame(run); let last = performance.now();
    const step = (now) => {
      const k = Math.min(3, (now - last) / 16.7); last = now;
      c.clearRect(0, 0, W, H);
      bits = bits.filter((b) => b.y < H + 20 && b.t < 200);
      for (const b of bits) {
        b.t += k; b.vy += .24 * k; b.vx *= .985; b.vy = Math.min(b.vy, 5); b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
        c.save(); c.globalAlpha = Math.min(1, (200 - b.t) / 50); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, Math.cos(b.t * .12)); c.fillStyle = b.c; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
      }
      if (bits.length) run = requestAnimationFrame(step); else cv.remove();
    };
    run = requestAnimationFrame(step);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest('[data-want], [data-act="done"], [data-act="want"], #gall'); if (!b) return;
    const r = b.getBoundingClientRect(), save = b.matches("[data-want]"), before = b.getAttribute("aria-pressed");
    setTimeout(() => {
      if ((save || b.dataset.act === "want") && before === "true") return;
      if (save && b.getAttribute("aria-pressed") !== "true") return;
      confetti(r.left + r.width / 2, r.top + r.height / 2, save ? 46 : 110);
    });
  }, true);
  const seen = (els, play, margin) => {
    if (!window.IntersectionObserver || !els.length) return;
    const io = new IntersectionObserver((es) => { let i = 0; for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); play(e.target, i++); } }, { rootMargin: margin || "0px" });
    els.forEach((e) => io.observe(e));
  };
  const mapapp = document.body.classList.contains("mapapp");
  const mask = (el, i) => el.animate([{ clipPath: "inset(0 0 110% 0)", transform: "translateY(110%)" }, { clipPath: "inset(0 0 -10% 0)", transform: "translateY(0)" }], { duration: 850, delay: wait() + Math.min(i || 0, 3) * 90, easing: EASE, fill: "backwards" });
  if (!mapapp) seen($$("main h1:not(.sr), main h2").filter((h) => !h.closest("dialog, .ask")), mask);
  if (!mapapp) {
    const small = $$(".cards > li, .tiles > li, .issues > li, .tags:not(.card .tags) > li, .stats > li, .nums > li, .faq > details, .pn, .banner, .luckbox > button, .store > :is(.quick, .story, .links, .scenes, .ate), .store > section:not(.related)")
      .filter((el) => !el.closest("#results, .ask, #acards"));
    seen(small, (el, i) => el.animate([{ opacity: 0, transform: "translateY(26px)", filter: mouse ? "blur(6px)" : "none" }, { opacity: 1, transform: "none", filter: mouse ? "blur(0)" : "none" }],
      { duration: 700, delay: wait() + Math.min(i, 6) * 55, easing: EASE, fill: "backwards" }));
  }
  seen($$("[data-count], .nums b, .bars b"), (el) => {
    const org = el.textContent, to = +org.replace(/[^\d]/g, ""); if (!to) return;
    const t0 = performance.now() + wait(), D = 1300;
    const tick = (now) => { const p = Math.max(0, Math.min(1, (now - t0) / D)); if (p >= 1) { el.textContent = org; return; } el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))).toLocaleString("en-US"); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  seen($$(".bars i"), (el) => el.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 1100, easing: EASE }));
  const type = $("[data-type]");
  if (type) {
    const text = type.textContent; type.innerHTML = `<span class="sr">${text}</span>`;
    const step = 95, start = wait() + 350;
    [...text].forEach((c, i) => { const s = document.createElement("span"); s.textContent = c; s.setAttribute("aria-hidden", "true"); type.append(s); s.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, delay: start + i * step, fill: "backwards" }); });
    const cur = document.createElement("i"); cur.className = "cur"; cur.setAttribute("aria-hidden", "true"); type.append(cur);
    const kids = $$("span:not(.sr)", type), t0 = performance.now() + start;
    const tick = (now) => { const n = Math.max(0, Math.min(kids.length, Math.floor((now - t0) / step) + 1)); if (n) kids[n - 1].after(cur); else type.prepend(cur); if (n < kids.length) requestAnimationFrame(tick); else setTimeout(() => cur.remove(), 2600); };
    requestAnimationFrame(tick);
  }
  const deep = $$("[data-deep] img, .banner img, .listband .heroPhotos").map((el) => ({ el, box: el.closest("[data-deep], .banner, .listband") }));
  const stage = $(".heroStage .heroText");      // 地図の写真を動かすと、枠の下で切れて見えた。題字の方を遅らせる
  if (deep.length || stage) {
    deep.forEach((d) => d.el.classList.add("slowpic"));
    let q = false;
    const move = () => {
      q = false; const H = innerHeight;
      for (const { el, box } of deep) { const r = box.getBoundingClientRect(); if (r.bottom < -50 || r.top > H + 50) continue; const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - H / 2) / (H / 2 + r.height / 2))); el.style.translate = `0 ${(-p * 9).toFixed(2)}%`; }
      if (stage && scrollY < H * 1.5) stage.style.translate = `0 ${(Math.max(0, scrollY) * .16).toFixed(1)}px`;
    };
    const ask = () => { if (!q) { q = true; requestAnimationFrame(move); } };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); move();
  }
  if (mouse) {
    const SEL = ".luckbox button, .gomap > *, .acts > *, .sift, .menub, .more, .sarr button, .ask button#ab, .mbtns > *";
    let held = null;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      let hit = null;
      for (const b of $$(SEL)) {
        const r = b.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        const [ox, oy] = b === held ? b.pull : [0, 0], x = e.clientX - (r.left - ox + r.width / 2), y = e.clientY - (r.top - oy + r.height / 2);
        if (Math.abs(x) < r.width / 2 + 26 && Math.abs(y) < r.height / 2 + 26 && (!hit || Math.hypot(x, y) < hit.d)) hit = { b, x, y, d: Math.hypot(x, y) };
      }
      if (held && (!hit || hit.b !== held)) { held.style.translate = ""; held.classList.remove("pull"); held = null; }
      if (hit) { held = hit.b; const c = (v, m) => Math.max(-m, Math.min(m, v)); held.pull = [c(hit.x * .28, 14), c(hit.y * .34, 10)]; held.classList.add("pull"); held.style.translate = `${held.pull[0]}px ${held.pull[1]}px`; }
    }, { passive: true });
  }
})();
