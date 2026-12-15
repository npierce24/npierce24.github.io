// Portfolio interactions — linked from index.html

/* ===== EDIT ME: phrases for the typing effect ===== */
const PHRASES = [
  "I build fast, accessible web apps.",
  "I turn ideas into working products.",
  "I love clean code and good design.",
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ----- Theme toggle (remembers choice) ----- */
const root = document.documentElement;
const themeBtn = $("#themeToggle");
function setTheme(t) {
  root.dataset.theme = t;
  themeBtn.textContent = t === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem("theme", t); } catch (e) {}
}
let saved = null;
try { saved = localStorage.getItem("theme"); } catch (e) {}
setTheme(saved || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

/* ----- Mobile menu ----- */
const navLinks = $("#navLinks");
$("#menuBtn").addEventListener("click", () => navLinks.classList.toggle("open"));
$$(".nav-links a").forEach((a) => a.addEventListener("click", () => navLinks.classList.remove("open")));

/* ----- Typing effect ----- */
(function typeLoop() {
  const el = $("#typed");
  if (reduceMotion) { el.textContent = PHRASES[0]; return; }
  let p = 0, i = 0, deleting = false;
  function tick() {
    const word = PHRASES[p];
    el.textContent = word.slice(0, i);
    if (!deleting && i < word.length) { i++; setTimeout(tick, 55); }
    else if (!deleting) { deleting = true; setTimeout(tick, 1600); }
    else if (i > 0) { i--; setTimeout(tick, 28); }
    else { deleting = false; p = (p + 1) % PHRASES.length; setTimeout(tick, 300); }
  }
  tick();
})();

/* ----- Scroll reveal ----- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
$$(".reveal").forEach((el) => io.observe(el));

/* ----- Active nav link on scroll ----- */
const sections = $$("main section[id]");
const navIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      $$(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach((s) => navIO.observe(s));

/* ----- Project filters ----- */
$("#filters").addEventListener("click", (e) => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  $$(".filter").forEach((b) => b.classList.toggle("active", b === btn));
  const f = btn.dataset.filter;
  $$("#projectGrid .card").forEach((card) => {
    const show = f === "all" || card.dataset.category.split(" ").includes(f);
    card.classList.toggle("hidden", !show);
  });
});

/* ----- 3D tilt on project cards ----- */
if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
  $$(".card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener("mouseleave", () => (card.style.transform = ""));
  });
}

/* ----- Copy email ----- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1800);
}
$("#copyEmail").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#email").textContent); toast("Email copied!"); }
  catch { toast("Couldn't copy. Select it manually."); }
});

/* ----- Back to top ----- */
const toTop = $("#toTop");
window.addEventListener("scroll", () => toTop.classList.toggle("show", window.scrollY > 600), { passive: true });
toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

/* ----- Footer year ----- */
$("#year").textContent = new Date().getFullYear();

/* ----- Animated particle background ----- */
(function particles() {
  const c = $("#bg"), ctx = c.getContext("2d");
  let w, h, pts = [], mouse = { x: -9999, y: -9999 };
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    w = c.width = innerWidth * DPR;
    h = c.height = innerHeight * DPR;
    const count = Math.min(90, Math.floor((innerWidth * innerHeight) / 16000));
    pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3 * DPR, vy: (Math.random() - 0.5) * 0.3 * DPR,
    }));
  }
  addEventListener("resize", resize);
  addEventListener("mousemove", (e) => { mouse.x = e.clientX * DPR; mouse.y = e.clientY * DPR; });
  resize();

  function color(alpha) {
    return getComputedStyle(root).getPropertyValue("--accent").trim() + Math.round(alpha * 255).toString(16).padStart(2, "0");
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const link = 130 * DPR;
    for (const p of pts) {
      if (!reduceMotion) { p.x += p.vx; p.y += p.vy; }
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
      if (dm < 120 * DPR) { p.x += (p.x - mouse.x) * 0.02; p.y += (p.y - mouse.y) * 0.02; }
      ctx.fillStyle = color(0.8);
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * DPR, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) {
          ctx.strokeStyle = color(0.35 * (1 - d / link));
          ctx.lineWidth = DPR;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  }
  draw();
})();
