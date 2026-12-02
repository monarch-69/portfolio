/* Ritesh Tiwari · portfolio scripts (no dependencies) */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================
     BOOT SCREEN: "connect to server, fetch portfolio, run checks"
     ========================================================= */
  window.__bootDone = new Promise((resolve) => {
    const boot = document.getElementById("boot");
    const log = document.getElementById("boot-log");
    const fill = document.getElementById("boot-fill");
    const pctEl = document.getElementById("boot-pct");
    if (!boot || !log) { document.documentElement.classList.remove("is-booting"); return resolve(); }

    // Speeds in milliseconds. Raise them to slow the intro down, lower them to speed it up.
    const PACE = {
      cmdTotal: 1000,  // the whole ssh command types out in about this long
      lineTotal: 450,  // each log line's text types out in about this long
      settle: 400,     // the [ .   ] dots keep spinning this long before [ OK ]
      linePause: 200,  // pause after a line turns [ OK ], before the next one
      fetchTotal: 1200,// the "fetching portfolio" bar fills in about this long
      hold: 1600,      // how long "OPERATIONAL" stays before the screen closes
    };

    const host = location.hostname || "monarch-69.github.io";
    const escB = (x) => x.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const plain = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; };

    // Use the browser's real network timings when it has them; otherwise plausible ones.
    const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
    const ms = (v, lo, hi) => (v > 0.5 ? Math.round(v) : Math.round(lo + Math.random() * (hi - lo))) + "ms";
    const dns = ms(nav.domainLookupEnd - nav.domainLookupStart, 8, 24);
    const tcp = ms(nav.connectEnd - nav.connectStart, 18, 48);
    const ttfb = ms(nav.responseStart - nav.requestStart, 30, 90);

    const OK = '<span class="ok">[  OK  ]</span> ';
    const CARET = '<span class="led">▌</span>';
    const CMD = (c) => `<span class="p">$</span> <span class="hi">${escB(c)}</span>`;
    const FINAL = `all systems checked. status: <span class="op">OPERATIONAL</span> <span class="led">●</span>`;

    const steps = [
      { cmd: `ssh visitor@${host}` },
      { m: `resolving ${host} <span class="dim">→</span> 185.199.108.153 <span class="dim">(${dns})</span>`, p: 12 },
      { m: `tcp handshake  SYN <span class="dim">→</span> SYN-ACK <span class="dim">→</span> ACK <span class="dim">(${tcp})</span>`, p: 24 },
      { m: `tls handshake complete, connection encrypted`, p: 34 },
      { m: `GET /portfolio <span class="dim">→</span> 200 OK <span class="dim">(ttfb ${ttfb})</span>`, p: 42 },
      { fetch: true },
      { m: `mounting /about /experience /projects /academics /contact`, p: 92 },
      { m: `system checks: cpu <span class="ok">✓</span>  mem <span class="ok">✓</span>  net <span class="ok">✓</span>  fonts <span class="ok">✓</span>`, p: 100 },
      { final: true },
    ];
    const BAR_W = 20;
    const FETCH_DONE = `${OK}fetching portfolio  <span class="ok">[${"█".repeat(BAR_W)}]</span> 100%`;

    const setPct = (p) => {
      fill.style.width = p + "%";
      pctEl.textContent = Math.round(p) + "%";
    };
    const sleep = (t) => new Promise((r) => setTimeout(r, t));
    const loaded = new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r, { once: true })));
    let skipped = false;
    let lines = [];
    const draw = (extra = "") => (log.innerHTML = lines.join("\n") + extra);

    function finish() {
      if (finish.done) return;
      finish.done = true;
      lines = steps.map((s) =>
        s.cmd ? CMD(s.cmd) : s.fetch ? FETCH_DONE : s.final ? "\n" + FINAL : OK + s.m);
      draw();
      setPct(100);
      const close = () => {
        boot.classList.add(reduceMotion ? "is-done-fast" : "is-done");
        document.documentElement.classList.remove("is-booting");
        setTimeout(() => { boot.remove(); resolve(); }, reduceMotion ? 260 : 620);
      };
      setTimeout(close, skipped ? 250 : 400);
    }

    const skip = () => { skipped = true; finish(); };
    window.addEventListener("keydown", skip, { once: true });
    boot.addEventListener("pointerdown", skip, { once: true });
    setTimeout(skip, 30000); // safety net: never trap the visitor

    // type `text` into the last line, one character at a time
    async function typeLine(prefix, text, totalMs) {
      const t0 = performance.now();
      for (;;) {
        if (finish.done) return false;
        const k = Math.min(text.length, Math.ceil(((performance.now() - t0) / totalMs) * text.length));
        lines[lines.length - 1] = prefix() + '<span class="hi">' + escB(text.slice(0, k)) + "</span>";
        draw(CARET);
        if (k >= text.length) return true;
        await sleep(16);
      }
    }

    // "[ .   ]" → "[ ..  ]" → "[ ... ]" while a step is in progress
    const SPIN = ["[ .    ]", "[ ..   ]", "[ ...  ]", "[ .... ]"];
    let spinStart = 0;
    const wait = () => `<span class="wait">${SPIN[Math.floor((performance.now() - spinStart) / 130) % SPIN.length]}</span> `;
    async function spin(ms, render) {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        if (finish.done) return false;
        lines[lines.length - 1] = render();
        draw();
        await sleep(40);
      }
      return true;
    }

    (async () => {
      if (reduceMotion) { await sleep(500); return finish(); }
      await sleep(350);
      for (const st of steps) {
        if (finish.done) return;

        if (st.cmd) {
          lines.push("");
          if (!(await typeLine(() => '<span class="p">$</span> ', st.cmd, PACE.cmdTotal))) return;
          lines[lines.length - 1] = CMD(st.cmd);
          draw("\n" + CARET);
          await sleep(PACE.linePause + 400);
          continue;
        }

        if (st.fetch) {
          // progress bar tied to the real page load (fonts, scripts, photo)
          let p = 0;
          spinStart = performance.now();
          const bar = () => {
            const n = Math.round((p / 100) * BAR_W);
            return `${wait()}fetching portfolio  <span class="ok">[${"█".repeat(n)}${"░".repeat(BAR_W - n)}]</span> ${p}%`;
          };
          lines.push(bar());
          let isLoaded = false;
          loaded.then(() => (isLoaded = true));
          while (p < 100 && !finish.done) {
            const cap = isLoaded ? 100 : 90;
            p = Math.min(cap, p + 2 + Math.round(Math.random() * 3));
            lines[lines.length - 1] = bar();
            draw();
            setPct(42 + p * 0.48);
            await sleep(PACE.fetchTotal / 28);
            if (p >= 90 && !isLoaded) await Promise.race([loaded, sleep(2500)]).then(() => (isLoaded = true));
          }
          if (finish.done) return;
          lines[lines.length - 1] = FETCH_DONE;
          draw("\n" + CARET);
          await sleep(PACE.linePause);
          continue;
        }

        if (st.final) {
          lines.push("");
          lines.push("");
          if (!(await typeLine(() => "", plain(FINAL).replace(" ●", ""), 800))) return;
          lines[lines.length - 1] = FINAL;
          draw();
          await sleep(PACE.hold);
          continue;
        }

        // a log line: spinning "[ .   ]" while its text types out and settles, then "[  OK  ]"
        spinStart = performance.now();
        lines.push(wait());
        if (!(await typeLine(wait, plain(st.m), PACE.lineTotal))) return;
        if (!(await spin(PACE.settle, () => wait() + '<span class="hi">' + escB(plain(st.m)) + "</span>"))) return;
        lines[lines.length - 1] = OK + st.m;
        draw("\n" + CARET);
        if (st.p) setPct(st.p);
        await sleep(PACE.linePause);
      }
      finish();
    })();
  });


  /* ---------- footer year ---------- */
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- mobile nav ---------- */
  const toggle = document.querySelector(".nav__toggle");
  const links = document.querySelector(".nav__links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- current section: sliding nav pill + "cd ~/section" in the prompt ---------- */
  const navLinks = [...document.querySelectorAll(".nav__links a")];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  const pill = document.querySelector(".nav__pill");
  const promptPath = document.querySelector(".prompt-path");
  const promptCmd = document.querySelector(".prompt-cmd");
  let currentId = "";        // "" means the hero, i.e. "~"
  let navLockUntil = 0;      // while a nav click is scrolling, ignore the sections it passes

  function movePill(id) {
    if (!pill) return;
    const link = navLinks.find((a) => a.getAttribute("href") === "#" + id);
    if (!link) { pill.classList.remove("is-on"); return; }
    pill.style.width = link.offsetWidth + "px";
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
    pill.classList.add("is-on");
  }

  // type "cd ~/section" after the prompt, then the prompt's path changes
  let promptRun = 0, promptTimer = null;
  function promptTo(id) {
    clearTimeout(promptTimer);
    const run = ++promptRun;
    const path = id ? "~/" + id : "~";
    const show = promptCmd && getComputedStyle(promptCmd).display !== "none" && !reduceMotion;
    const setPath = () => {
      promptPath.textContent = path;
      promptPath.classList.add("is-changing");
      requestAnimationFrame(() => requestAnimationFrame(() => promptPath.classList.remove("is-changing")));
    };
    if (!show) { if (promptCmd) promptCmd.textContent = ""; return setPath(); }
    const cmd = " cd " + path;
    let k = 0;
    (function step() {
      if (run !== promptRun) return;
      promptCmd.textContent = cmd.slice(0, ++k);
      if (k < cmd.length) { promptTimer = setTimeout(step, 38 + Math.random() * 30); return; }
      promptTimer = setTimeout(() => {          // "press enter": the directory changes
        if (run !== promptRun) return;
        promptCmd.textContent = "";
        setPath();
      }, 280);
    })();
  }

  function setCurrent(id, immediate) {
    if (id === currentId) return;
    currentId = id;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
    movePill(id);
    clearTimeout(promptTimer);
    if (immediate) promptTo(id);
    else promptTimer = setTimeout(() => promptTo(id), 160);   // fast scrolling doesn't spam the prompt
  }

  function detectSection() {
    if (performance.now() < navLockUntil) return;
    const navH = navEl ? navEl.offsetHeight : 0;
    const probe = navH + (window.innerHeight - navH) * 0.35;
    let id = "";
    for (const s of sections) if (s.getBoundingClientRect().top <= probe) id = s.id;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 && sections.length)
      id = sections[sections.length - 1].id;
    setCurrent(id);
  }
  window.addEventListener("resize", () => movePill(currentId));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => movePill(currentId));

  /* ---------- reveal on scroll ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const ro = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            obs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => ro.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- BibTeX toggle + copy ---------- */
  document.querySelectorAll(".bibtoggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const el = document.getElementById(btn.getAttribute("aria-controls"));
      if (!el) return;
      const open = el.hasAttribute("hidden");
      el.toggleAttribute("hidden", !open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  document.querySelectorAll(".bibcopy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const code = btn.parentElement.querySelector("code");
      try {
        await navigator.clipboard.writeText(code.textContent);
        btn.textContent = "copied";
      } catch {
        btn.textContent = "select + ⌘C";
      }
      setTimeout(() => (btn.textContent = "copy"), 1600);
    });
  });

  /* ---------- nav clicks: land exactly on one section ---------- */
  const navEl = document.querySelector(".nav");
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const y = id === "#top" ? 0 : target.getBoundingClientRect().top + window.scrollY;
      navLockUntil = performance.now() + 1800;
      setCurrent(id === "#top" ? "" : id.slice(1), true);
      window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: reduceMotion ? "auto" : "smooth" });
      history.replaceState(null, "", id === "#top" ? location.pathname : id);
    });
  });

  /* ---------- count-up numbers ---------- */
  const counters = document.querySelectorAll(".count");
  const runCount = (el) => {
    const to = +el.dataset.to;
    if (reduceMotion) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { runCount(en.target); obs.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  } else counters.forEach(runCount);

  /* ---------- projects: horizontal "now playing" stage ---------- */
  const stage = (() => {
    const sec = document.getElementById("projects");
    if (!sec) return null;
    const box = sec.querySelector(".stage");
    const pin = sec.querySelector(".stage__pin");
    const track = sec.querySelector(".track");
    const cards = [...track.querySelectorAll(".pcard")];
    const ghost = sec.querySelector(".stage__ghost");
    const nodes = [...sec.querySelectorAll(".rail__node")];
    const railFill = sec.querySelector(".rail__fill");
    const prevBtn = sec.querySelector(".pbtn--prev"), nextBtn = sec.querySelector(".pbtn--next");
    const pName = sec.querySelector(".player__name"), pFac = sec.querySelector(".player__fac");
    const pCrest = sec.querySelector(".player__crest");
    const pI = sec.querySelector(".player__i"), pN = sec.querySelector(".player__n");
    const factionBtns = [...sec.querySelectorAll(".faction")];
    const phone = window.matchMedia("(max-width: 760px)");
    const STEP_VH = 70;                     // how much page scroll moves the track by one card
    const css = getComputedStyle(document.documentElement);
    const FACTIONS = {
      legion:  { name: "Legion of the Kernel", word: "legion",  color: css.getPropertyValue("--amber").trim()  || "#e3b341" },
      heralds: { name: "Heralds of the Wire",  word: "heralds", color: css.getPropertyValue("--blue").trim()   || "#79c0ff" },
      dynasty: { name: "Dynasty of Agents",    word: "dynasty", color: css.getPropertyValue("--purple").trim() || "#d2a8ff" },
    };
    const pad2 = (n) => String(n).padStart(2, "0");
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    let visible = cards.slice();
    let active = -1, pos = 0;

    function layout() {
      visible = cards.filter((c) => !c.classList.contains("is-hidden"));
      nodes.forEach((n) => n.classList.toggle("is-hidden", cards[+n.dataset.i].classList.contains("is-hidden")));
      box.style.setProperty("--stage-h", phone.matches ? "auto" : `calc(100vh + ${(visible.length - 1) * STEP_VH}vh)`);
      pN.textContent = pad2(visible.length);
      active = -1;
      update();
      cur = target; render();
    }

    // 0..1 through the stage
    function progress() {
      if (phone.matches) {
        const max = track.scrollWidth - track.clientWidth;
        return max > 0 ? track.scrollLeft / max : 0;
      }
      const r = box.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
    }

    // The track glides toward the scroll position (eased each frame) instead of jumping with it,
    // and every card's size, brightness and turn follow its distance from the centre continuously.
    let target = 0, cur = 0, raf = 0;
    function update() {
      const n = visible.length;
      if (!n) return;
      target = progress() * (n - 1);
      if (reduceMotion || phone.matches) { cur = target; render(); return; }
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function loop() {
      raf = 0;
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      render();
      if (cur !== target) raf = requestAnimationFrame(loop);
    }

    function render() {
      const n = visible.length;
      if (!n) return;
      pos = cur;
      const step = visible[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0);
      if (!phone.matches) track.style.transform = `translate3d(${(-pos * step).toFixed(2)}px, 0, 0)`;
      const frac = n > 1 ? pos / (n - 1) : 1;
      track.style.setProperty("--p", frac.toFixed(4));
      railFill.parentElement.parentElement.style.setProperty("--p", frac.toFixed(4));
      setActive(Math.round(pos));

      visible.forEach((c, k) => {
        const d = clamp(k - pos, -2, 2);
        const a = Math.min(Math.abs(d), 1);
        const ease = a * a * (3 - 2 * a);                  // smoothstep: gentle near the centre
        c.style.setProperty("--s", (1 - 0.16 * ease).toFixed(4));
        c.style.setProperty("--b", (1 - 0.58 * ease).toFixed(4));
        c.style.setProperty("--sat", (1 - 0.65 * ease).toFixed(4));
        c.style.setProperty("--ry", reduceMotion || phone.matches ? "0deg" : `${(-d * 9).toFixed(2)}deg`);
        if (reduceMotion) return;
        // parallax inside the card: higher layers of the stack slide further, the text drifts the other way
        c.querySelectorAll(".lay").forEach((g) => {
          g.setAttribute("transform", `translate(${(-d * 90 * parseFloat(g.dataset.depth || 1)).toFixed(1)} ${(Math.abs(d) * 10 * parseFloat(g.dataset.depth || 1)).toFixed(1)})`);
        });
        const top = c.querySelector(".pcard__top"), bottom = c.querySelector(".pcard__bottom");
        if (top) top.style.translate = `${(d * 60).toFixed(1)}px 0`;
        if (bottom) bottom.style.translate = `${(d * 30).toFixed(1)}px 0`;
      });
      if (ghost && !reduceMotion) ghost.style.transform = `translateX(${((Math.round(pos) - pos) * 220).toFixed(1)}px)`;
    }

    function setActive(i) {
      i = clamp(i, 0, visible.length - 1);
      if (i === active) return;
      active = i;
      const card = visible[i];
      cards.forEach((c) => c.classList.toggle("is-active", c === card));
      const f = FACTIONS[card.dataset.faction];
      pin.style.setProperty("--tint", f.color);
      if (ghost && ghost.textContent !== f.word) {
        ghost.classList.add("is-swapping");
        setTimeout(() => { ghost.textContent = f.word; ghost.classList.remove("is-swapping"); }, 250);
      }
      pName.textContent = card.dataset.name;
      pFac.textContent = f.name;
      pCrest.innerHTML = card.querySelector(".pcard__crest").innerHTML;
      pI.textContent = pad2(i + 1);
      const ci = cards.indexOf(card);
      nodes.forEach((n) => {
        const k = visible.indexOf(cards[+n.dataset.i]);
        n.classList.toggle("is-current", +n.dataset.i === ci);
        n.classList.toggle("is-past", k > -1 && k < i);
      });
      prevBtn.disabled = i === 0;
      nextBtn.disabled = i === visible.length - 1;
    }

    // scroll the page (or the strip on phones) so card i is in the middle
    function goTo(i, smooth = true) {
      i = clamp(i, 0, visible.length - 1);
      const behavior = smooth && !reduceMotion ? "smooth" : "auto";
      if (phone.matches) {
        const c = visible[i];
        track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior });
        return;
      }
      const top = box.getBoundingClientRect().top + window.scrollY;
      const total = box.offsetHeight - window.innerHeight;
      const frac = visible.length > 1 ? i / (visible.length - 1) : 0;
      window.scrollTo({ top: Math.round(top + total * frac), behavior });
    }

    prevBtn.addEventListener("click", () => goTo(active - 1));
    nextBtn.addEventListener("click", () => goTo(active + 1));
    nodes.forEach((n) => n.addEventListener("click", () => goTo(visible.indexOf(cards[+n.dataset.i]))));
    cards.forEach((c) => c.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const k = visible.indexOf(c);
      if (k !== active) goTo(k);
    }));

    // arrow keys move between projects while the stage is on screen
    document.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (/input|textarea|select/i.test(document.activeElement.tagName)) return;
      const r = (phone.matches ? track : box).getBoundingClientRect();
      if (r.top > window.innerHeight * 0.5 || r.bottom < window.innerHeight * 0.5) return;
      e.preventDefault();
      goTo(active + (e.key === "ArrowRight" ? 1 : -1));
    });

    // factions: show only that faction's projects
    factionBtns.forEach((btn) => btn.addEventListener("click", () => {
      factionBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      const f = btn.dataset.filter;
      cards.forEach((c) => c.classList.toggle("is-hidden", !(f === "all" || c.dataset.tags.split(" ").includes(f))));
      layout();
      goTo(0, false);
      cur = target = 0; render();
    }));

    // when scrolling stops between two cards, settle on the nearest one
    let settleT = null;
    function settle() {
      clearTimeout(settleT);
      if (phone.matches || reduceMotion || performance.now() < navLockUntil) return;
      settleT = setTimeout(() => {
        if (performance.now() < navLockUntil) return;   // a nav jump is passing through: leave it alone
        const r = box.getBoundingClientRect();
        if (r.top > 0 || r.bottom < window.innerHeight) return;      // only while pinned
        if (Math.abs(target - Math.round(target)) > 0.03) goTo(Math.round(target));
      }, 220);
    }

    track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    phone.addEventListener ? phone.addEventListener("change", layout) : phone.addListener(layout);
    window.addEventListener("resize", () => { layout(); });
    layout();
    return { update, settle };
  })();

  /* ---------- scroll engine: parallax + experience git graph ---------- */
  const layers = [...document.querySelectorAll("[data-speed], .watermark")].map((el) => ({
    el,
    speed: parseFloat(el.dataset.speed || "-0.25"),
    ref: el.closest("section") || el.parentElement,
  }));
  const graph = document.querySelector(".graph");
  const gnodes = graph ? [...graph.querySelectorAll(".gnode, .graph__stat")] : [];
  const xpProgress = document.querySelector(".xp__progress");
  const pctEl = xpProgress && xpProgress.querySelector(".pct");
  const desktop = window.matchMedia("(min-width: 761px)");

  function onScroll() {
    const vh = window.innerHeight;
    detectSection();

    // parallax: each layer moves relative to its section's top edge
    if (!reduceMotion) {
      for (const L of layers) {
        if (!desktop.matches && L.el.dataset.speed && !L.el.classList.contains("watermark")) {
          L.el.style.transform = "";
          continue;
        }
        const r = L.ref.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;   // off-screen: skip
        L.el.style.transform = `translate3d(0, ${(-r.top * L.speed).toFixed(1)}px, 0)`;
      }
    }

    // git graph: the rail fills as you read, each commit lights up when reached
    if (graph) {
      const r = graph.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
      graph.style.setProperty("--p", p.toFixed(4));
      if (xpProgress) xpProgress.style.setProperty("--p", p.toFixed(4));
      if (pctEl) pctEl.textContent = Math.round(p * 100) + "%";
      const reach = p * r.height;
      for (const n of gnodes) n.classList.toggle("is-on", reduceMotion || n.offsetTop + 18 <= reach);
    }

    if (stage) { stage.update(); stage.settle(); }
    if (navEl) navEl.classList.toggle("is-scrolled", window.scrollY > 10);
  }

  let ticking = false;
  const requestTick = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { onScroll(); ticking = false; });
    }
  };
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  onScroll();

  /* ---------- hero: the album art appears after the intro, then tilts a little with the mouse ---------- */
  const heroEl = document.querySelector(".hero");
  if (heroEl) {
    Promise.resolve(window.__bootDone).then(() => requestAnimationFrame(() => heroEl.classList.add("is-in")));
    const art = heroEl.querySelector(".hero__art img");
    if (art && !reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      heroEl.addEventListener("mousemove", (e) => {
        const r = heroEl.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        art.style.translate = `${(x * -10).toFixed(1)}px ${(y * -8).toFixed(1)}px`;
      });
      heroEl.addEventListener("mouseleave", () => (art.style.translate = ""));
    }
  }
})();
