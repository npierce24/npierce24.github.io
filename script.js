// ==========================================================
// Nick Pierce — portfolio interactions
// ==========================================================

/* ===== EDIT ME ===== */
const PHRASES = [
  "studying cybersecurity @ Penn State",
  "IT support @ Jamestown Area FCU",
  "TestOut Security Pro + Network Pro",
  "scanning, patching, documenting",
];
const EMAIL = "Pierce.nick24@gmail.com";

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ----- Email (set once here, used everywhere) ----- */
if ($("#email")) $("#email").textContent = EMAIL;
$("#mailLink").href = "mailto:" + EMAIL;

/* ----- Mobile menu ----- */
const navLinks = $("#navLinks");
$("#menuBtn").addEventListener("click", () => navLinks.classList.toggle("open"));
$$(".nav-links a").forEach((a) => a.addEventListener("click", () => navLinks.classList.remove("open")));

/* ----- Typing effect ----- */
(function typeLoop() {
  const el = $("#typed");
  if (reduceMotion) { el.textContent = PHRASES[0]; return; }
  let p = 0, i = 0, deleting = false;
  (function tick() {
    const word = PHRASES[p];
    el.textContent = word.slice(0, i);
    if (!deleting && i < word.length) { i++; setTimeout(tick, 50 + Math.random() * 40); }
    else if (!deleting) { deleting = true; setTimeout(tick, 1700); }
    else if (i > 0) { i--; setTimeout(tick, 25); }
    else { deleting = false; p = (p + 1) % PHRASES.length; setTimeout(tick, 350); }
  })();
})();

/* ----- Scroll reveal ----- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
$$(".reveal").forEach((el) => io.observe(el));

/* ----- Highlight the nav link for the section on screen ----- */
const navIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      $$(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
$$("main section[id]").forEach((s) => navIO.observe(s));

/* ----- Project filters ----- */
$("#filters").addEventListener("click", (e) => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  $$(".filter").forEach((b) => b.classList.toggle("active", b === btn));
  const f = btn.dataset.filter;
  $$("#projectGrid .card").forEach((card) => {
    card.classList.toggle("hidden", !(f === "all" || card.dataset.category.split(" ").includes(f)));
  });
});

/* ----- Card spotlight follows the mouse ----- */
$$(".card").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

/* ----- Portrait leans toward the mouse ----- */
const portrait = $("#portrait");
if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
  window.addEventListener("pointermove", (e) => {
    const x = e.clientX / innerWidth - 0.5;
    const y = e.clientY / innerHeight - 0.5;
    portrait.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
  }, { passive: true });
}

/* ----- Copy email + toast ----- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 1800);
}
$("#copyEmail").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(EMAIL); toast("⚡ Email copied"); }
  catch { toast("Couldn't copy. Select it manually."); }
});

/* ----- Back to top ----- */
const toTop = $("#toTop");
window.addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > 600), { passive: true });
toTop.addEventListener("click", () => scrollTo({ top: 0 }));

$("#year").textContent = new Date().getFullYear();

/* ==========================================================
   STORM SKY: a charged network that reacts to you, plus lightning
   - Points drift slowly and link up like a network
   - Your cursor is "charged": nearby points swirl toward it and
     crackling arcs jump from the cursor to the closest ones
   - Clicking (or tapping) the sky calls down lightning, which sends
     out a shockwave that scatters the points
   ========================================================== */
const storm = (function () {
  const c = $("#storm");
  const ctx = c.getContext("2d");
  const flash = $("#flash");
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let w, h, stars = [], nodes = [], bolts = [], waves = [];
  let frameNo = 0;

  // ---- Tweak these to change the feel ----
  const LINK_DIST = 120;    // how close two points must be to link up
  const PULL_RADIUS = 230;  // how far the cursor's pull reaches
  const ARC_RADIUS = 150;   // how close a point must be for an arc to jump to it
  const MAX_ARCS = 3;       // arcs from the cursor at once

  const pointer = { x: -9999, y: -9999, active: false };
  const arcPaths = new Map(); // node -> its current jagged arc

  function makeNode() {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.08 + Math.random() * 0.25) * DPR;
    return {
      x: Math.random() * w, y: Math.random() * h,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      bx: Math.cos(angle) * speed, by: Math.sin(angle) * speed, // resting drift
      r: (1 + Math.random() * 1.6) * DPR,
      hue: Math.random() < 0.75 ? 195 + Math.random() * 20 : 262 + Math.random() * 28,
      glow: 0,
    };
  }

  function resize() {
    w = c.width = innerWidth * DPR;
    h = c.height = innerHeight * DPR;
    const area = innerWidth * innerHeight;
    stars = Array.from({ length: Math.floor(area / 9000) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.1 * DPR, a: Math.random(), s: 0.004 + Math.random() * 0.012,
    }));
    nodes = Array.from({ length: Math.min(120, Math.floor(area / 11500)) }, makeNode);
  }

  // ---- Pointer tracking (mouse and touch) ----
  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX * DPR; pointer.y = e.clientY * DPR;
    if (e.pointerType === "mouse") pointer.active = true;
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    pointer.x = e.clientX * DPR; pointer.y = e.clientY * DPR; pointer.active = true;
  }, { passive: true });
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") pointer.active = false; });
  document.documentElement.addEventListener("mouseleave", () => { pointer.active = false; });
  addEventListener("blur", () => { pointer.active = false; });

  // Jagged line between two points (midpoint displacement)
  function jag(x1, y1, x2, y2, disp, out) {
    if (disp < 3 * DPR) { out.push([x1, y1, x2, y2]); return out; }
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
    const my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp;
    jag(x1, y1, mx, my, disp / 2, out);
    jag(mx, my, x2, y2, disp / 2, out);
    return out;
  }

  function strike(tx, ty) {
    if (reduceMotion) return;
    tx = tx ?? Math.random() * innerWidth;
    ty = ty ?? innerHeight * (0.35 + Math.random() * 0.4);
    const x2 = tx * DPR, y2 = ty * DPR;
    const x1 = x2 + (Math.random() - 0.5) * 300 * DPR, y1 = -10;
    const main = jag(x1, y1, x2, y2, 180 * DPR, []);
    const branches = [];
    for (let i = 0; i < 3; i++) {
      const seg = main[Math.floor(Math.random() * main.length * 0.8)];
      const bx = seg[2], by = seg[3];
      branches.push(jag(bx, by, bx + (Math.random() - 0.5) * 260 * DPR, by + (60 + Math.random() * 160) * DPR, 70 * DPR, []));
    }
    bolts.push({ main, branches, life: 1 });
    waves.push({ x: x2, y: y2, r: 0, life: 1 });

    flash.style.setProperty("--fx", (tx / innerWidth) * 100 + "%");
    flash.style.setProperty("--fy", "0%");
    flash.classList.add("on");
    requestAnimationFrame(() => requestAnimationFrame(() => flash.classList.remove("on")));
  }

  function strokeSegs(segs, width, color) {
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segs) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function update() {
    const pull = PULL_RADIUS * DPR, core = 45 * DPR;
    for (const n of nodes) {
      // Cursor pull with a swirl, so points orbit instead of piling up
      if (pointer.active) {
        const dx = pointer.x - n.x, dy = pointer.y - n.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < pull) {
          const f = (1 - d / pull);
          const inward = d < core ? -0.25 : 0.05; // push out of the very center
          n.vx += (dx / d) * f * inward * DPR + (-dy / d) * f * 0.06 * DPR;
          n.vy += (dy / d) * f * inward * DPR + (dx / d) * f * 0.06 * DPR;
        }
      }
      // Shockwaves from lightning push points outward
      for (const wv of waves) {
        const dx = n.x - wv.x, dy = n.y - wv.y;
        const d = Math.hypot(dx, dy) || 1;
        if (Math.abs(d - wv.r) < 30 * DPR) {
          n.vx += (dx / d) * 2.2 * wv.life * DPR;
          n.vy += (dy / d) * 2.2 * wv.life * DPR;
          n.glow = Math.max(n.glow, wv.life);
        }
      }
      // Ease back toward the gentle resting drift
      n.vx += (n.bx - n.vx) * 0.02;
      n.vy += (n.by - n.vy) * 0.02;
      n.x += n.vx; n.y += n.vy;
      // Wrap around the edges
      if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
      n.glow *= 0.94;
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      waves[i].r += 11 * DPR;
      waves[i].life -= 0.025;
      if (waves[i].life <= 0) waves.splice(i, 1);
    }
  }

  function frame() {
    frameNo++;
    if (!reduceMotion) update();
    ctx.clearRect(0, 0, w, h);

    // Stars
    for (const s of stars) {
      if (!reduceMotion) { s.a += s.s; if (s.a > 1 || s.a < 0.1) s.s *= -1; }
      ctx.fillStyle = `rgba(191, 219, 254, ${s.a * 0.6})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // Network links
    const link = LINK_DIST * DPR;
    ctx.lineWidth = 1 * DPR;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        if (Math.abs(dx) > link || Math.abs(dy) > link) continue;
        const d = Math.hypot(dx, dy);
        if (d < link) {
          const boost = Math.max(a.glow, b.glow);
          ctx.strokeStyle = `rgba(96, 165, 250, ${(1 - d / link) * (0.22 + boost * 0.5)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }

    // Arcs from the cursor to the nearest points
    if (pointer.active && !reduceMotion) {
      const reach = ARC_RADIUS * DPR;
      const near = [];
      for (const n of nodes) {
        const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        if (d < reach) near.push([d, n]);
      }
      near.sort((p, q) => p[0] - q[0]);
      const chosen = near.slice(0, MAX_ARCS);
      for (const key of arcPaths.keys()) if (!chosen.some(([, n]) => n === key)) arcPaths.delete(key);
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 14 * DPR;
      for (const [d, n] of chosen) {
        // New crackle shape every few frames
        if (!arcPaths.has(n) || frameNo % 3 === 0) {
          arcPaths.set(n, jag(pointer.x, pointer.y, n.x, n.y, Math.max(12 * DPR, d * 0.35), []));
        }
        const alpha = (1 - d / reach) * (Math.random() < 0.15 ? 0.35 : 0.9);
        strokeSegs(arcPaths.get(n), 1.3 * DPR, `rgba(207, 238, 255, ${alpha})`);
        n.glow = Math.max(n.glow, 0.9);
      }
      ctx.shadowBlur = 0;
      // Small charged glow at the cursor
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 26 * DPR);
      g.addColorStop(0, "rgba(186, 230, 253, 0.35)");
      g.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 26 * DPR, 0, Math.PI * 2); ctx.fill();
    } else {
      arcPaths.clear();
    }

    // Points
    for (const n of nodes) {
      const r = n.r * (1 + n.glow * 1.2);
      ctx.fillStyle = `hsla(${n.hue}, 95%, ${70 + n.glow * 25}%, ${0.55 + n.glow * 0.45})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill();
      if (n.glow > 0.05) {
        ctx.fillStyle = `hsla(${n.hue}, 95%, 70%, ${n.glow * 0.25})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, r * 4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Shockwave rings
    for (const wv of waves) {
      ctx.strokeStyle = `rgba(125, 211, 252, ${wv.life * 0.35})`;
      ctx.lineWidth = 2 * DPR;
      ctx.beginPath(); ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2); ctx.stroke();
    }

    // Lightning
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      const flick = b.life > 0.6 ? (Math.random() < 0.3 ? 0.4 : 1) : 1;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 25 * DPR;
      strokeSegs(b.main, 2.6 * DPR, `rgba(224, 242, 254, ${b.life * flick})`);
      b.branches.forEach((br) => strokeSegs(br, 1.2 * DPR, `rgba(224, 242, 254, ${b.life * 0.7 * flick})`));
      ctx.shadowBlur = 0;
      b.life -= 0.035;
      if (b.life <= 0) bolts.splice(i, 1);
    }
    ctx.globalCompositeOperation = "source-over";

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  addEventListener("resize", () => { resize(); if (reduceMotion) frame(); });
  resize();
  frame();

  // An occasional strike on its own
  if (!reduceMotion) {
    (function ambient() {
      setTimeout(() => { if (!document.hidden) strike(); ambient(); }, 9000 + Math.random() * 9000);
    })();
  }

  return { strike };
})();

/* ----- Click the sky (anywhere that isn't a link, button or card) ----- */
document.addEventListener("click", (e) => {
  if (e.target.closest("a, button, .card, input, code, .skill-group, .contact-box, header")) return;
  storm.strike(e.clientX, e.clientY);
});

/* ----- ⚡ button ----- */
$("#strikeBtn").addEventListener("click", () => {
  storm.strike();
  if (reduceMotion) toast("Lightning is off because reduce motion is on");
});

/* ----- Easter egg: type "storm" ----- */
let typedKeys = "";
document.addEventListener("keydown", (e) => {
  if (e.key.length !== 1) return;
  typedKeys = (typedKeys + e.key.toLowerCase()).slice(-5);
  if (typedKeys === "storm") {
    toast("⛈️ Storm mode");
    [0, 250, 600, 900, 1300].forEach((t) => setTimeout(() => storm.strike(), t));
  }
});

/* ----- Tab icon flickers whenever lightning strikes ----- */
(function () {
  const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  const flashEl = $("#flash");
  if (!icon || reduceMotion) return;
  const normal = icon.getAttribute("href");
  const lit = "favicon-flash.svg";
  let busy = false;
  new MutationObserver(() => {
    if (busy || !flashEl.classList.contains("on")) return;
    busy = true;
    // flash, off, flash, off: a quick double flicker like real lightning
    [[0, lit], [90, normal], [170, lit], [330, normal]].forEach(([t, href], i, all) => {
      setTimeout(() => { icon.setAttribute("href", href); if (i === all.length - 1) busy = false; }, t);
    });
  }).observe(flashEl, { attributes: true, attributeFilter: ["class"] });
})();
