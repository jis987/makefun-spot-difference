// Lantern Lane — Spot the Difference.
// Two pictures of the same café lane at dusk; the right-hand one hides
// changes. Click either picture to mark a difference. Three evenings,
// 7 / 9 / 11 differences, a ticking clock, combo scoring and a small
// purse of hints. Wrong guesses cost eight seconds.
import { DIFFS, LEVELS, PANEL_W, PANEL_H, drawScene } from "./scene.js";
import {
  ensureAudio, toggleMute, isMuted, sfxFind, sfxWrong, sfxHint,
  sfxTick, sfxLevelClear, sfxWin, sfxLose, sfxClick,
} from "./audio.js";

const W = 1280, H = 800;
const PANEL_Y = 104;
const LEFT_X = 24, RIGHT_X = 676;
const WRONG_PENALTY = 8;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const game = {
  state: "title",           // title | play | pause | clear | win | over
  level: 0,
  found: new Set(),
  timeLeft: LEVELS[0].time,
  score: 0,
  combo: 0,
  comboTimer: 0,
  hints: LEVELS[0].hints,
  wrongs: 0,
  findsTotal: 0,
  message: "",
  messageUntil: 0,
  hintId: null,
  hintUntil: 0,
  wrongMark: null,          // {x, y, until} in canvas coords
  shakeUntil: 0,
  particles: [],
  rings: [],                // expanding rings on finds {x, y, born}
  lastTickSecond: -1,
  startedAt: 0,
};

function levelDiffs() { return LEVELS[game.level].diffs; }
function remaining() { return levelDiffs().length - game.found.size; }

function startLevel(i) {
  game.level = i;
  game.found = new Set();
  game.timeLeft = LEVELS[i].time;
  game.hints = LEVELS[i].hints;
  game.combo = 0;
  game.comboTimer = 0;
  game.hintId = null;
  game.wrongMark = null;
  game.particles = [];
  game.rings = [];
  game.lastTickSecond = -1;
  game.state = "play";
  say(`Evening ${i + 1} — ${LEVELS[i].name}. Find ${LEVELS[i].diffs.length} differences!`);
}

function startGame() {
  game.score = 0;
  game.wrongs = 0;
  game.findsTotal = 0;
  game.startedAt = performance.now();
  startLevel(0);
}

function say(text, seconds = 3.2) {
  game.message = text;
  game.messageUntil = performance.now() / 1000 + seconds;
}

function burst(x, y) {
  const cols = ["#ffd98f", "#f28ab0", "#4ea88f", "#fdf6e8", "#f2b04e"];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * 6.283;
    const v = 40 + Math.random() * 150;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      born: performance.now() / 1000, life: 0.7 + Math.random() * 0.5,
      col: cols[i % cols.length], r: 2 + Math.random() * 3,
    });
  }
}

function markFound(id, panelX) {
  game.found.add(id);
  game.findsTotal++;
  game.combo = game.comboTimer > 0 ? game.combo + 1 : 1;
  game.comboTimer = 6;
  const gained = 100 * game.combo;
  game.score += gained;
  const d = DIFFS[id];
  burst(panelX + d.x, PANEL_Y + d.y);
  burst((panelX === LEFT_X ? RIGHT_X : LEFT_X) + d.x, PANEL_Y + d.y);
  game.rings.push({ x: LEFT_X + d.x, y: PANEL_Y + d.y, born: performance.now() / 1000 });
  game.rings.push({ x: RIGHT_X + d.x, y: PANEL_Y + d.y, born: performance.now() / 1000 });
  if (game.hintId === id) game.hintId = null;
  sfxFind(game.combo);
  if (remaining() === 0) {
    const bonus = Math.ceil(game.timeLeft) * 5;
    game.score += bonus;
    if (game.level === LEVELS.length - 1) {
      game.state = "win";
      sfxWin();
    } else {
      game.state = "clear";
      sfxLevelClear();
      say(`Evening complete! Time bonus +${bonus}.`, 5);
    }
  } else {
    say(`${DIFFS[id].label}. +${gained}${game.combo > 1 ? `  (combo ×${game.combo})` : ""} — ${remaining()} to go.`);
  }
}

function wrongGuess(x, y) {
  game.wrongs++;
  game.combo = 0;
  game.comboTimer = 0;
  game.timeLeft = Math.max(0, game.timeLeft - WRONG_PENALTY);
  game.wrongMark = { x, y, until: performance.now() / 1000 + 0.8 };
  game.shakeUntil = performance.now() / 1000 + 0.35;
  sfxWrong();
  say(`Nothing changed there — minus ${WRONG_PENALTY} seconds.`);
  if (game.timeLeft <= 0) timeUp();
}

function timeUp() {
  game.state = "over";
  sfxLose();
}

function useHint() {
  if (game.state !== "play") return;
  const left = levelDiffs().filter((id) => !game.found.has(id));
  if (!left.length) return;
  if (game.hints <= 0) { say("No hints left this evening."); return; }
  game.hints--;
  game.score = Math.max(0, game.score - 50);
  game.hintId = left[Math.floor(Math.random() * left.length)];
  game.hintUntil = performance.now() / 1000 + 2.4;
  sfxHint();
  say("The lanterns lean toward something… (−50)");
}

// --- input ------------------------------------------------------------------
const buttons = [
  { id: "hint", x: 1012, y: 18, w: 118, h: 40, label: () => `Hint · ${game.hints}` },
  { id: "pause", x: 1142, y: 18, w: 52, h: 40, label: () => (game.state === "pause" ? "▶" : "❚❚") },
  { id: "mute", x: 1204, y: 18, w: 52, h: 40, label: () => (isMuted() ? "✕♪" : "♪") },
];

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener("pointerdown", (evt) => {
  ensureAudio();
  const { x, y } = canvasPos(evt);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id === "hint") useHint();
      else if (b.id === "pause") togglePause();
      else { toggleMute(); sfxClick(); }
      return;
    }
  }
  if (game.state === "title" || game.state === "win" || game.state === "over") {
    startGame(); sfxClick(); return;
  }
  if (game.state === "clear") { startLevel(game.level + 1); sfxClick(); return; }
  if (game.state !== "play") return;

  for (const panelX of [LEFT_X, RIGHT_X]) {
    const lx = x - panelX, ly = y - PANEL_Y;
    if (lx < 0 || lx > PANEL_W || ly < 0 || ly > PANEL_H) continue;
    // nearest unfound difference within its radius wins the click
    let best = null, bestDist = Infinity;
    for (const id of levelDiffs()) {
      if (game.found.has(id)) continue;
      const d = DIFFS[id];
      const dist = Math.hypot(lx - d.x, ly - d.y);
      if (dist <= d.r && dist < bestDist) { best = id; bestDist = dist; }
    }
    if (best) markFound(best, panelX);
    else wrongGuess(x, y);
    return;
  }
});

function togglePause() {
  if (game.state === "play") game.state = "pause";
  else if (game.state === "pause") game.state = "play";
}

window.addEventListener("keydown", (evt) => {
  ensureAudio();
  const k = evt.key.toLowerCase();
  if (k === "p" || k === "escape") togglePause();
  else if (k === "m") toggleMute();
  else if (k === "h") useHint();
  else if (k === "r") startGame();
  else if (k === "enter" || k === " ") {
    if (game.state === "title" || game.state === "win" || game.state === "over") startGame();
    else if (game.state === "clear") startLevel(game.level + 1);
    else if (game.state === "pause") togglePause();
    evt.preventDefault();
  }
});

// --- drawing ------------------------------------------------------------------
function panelFrame(x, label) {
  // Stroke only — the scene is already painted underneath.
  ctx.strokeStyle = "rgba(232,179,106,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 14); ctx.stroke();
  ctx.fillStyle = "rgba(23,18,43,0.78)";
  ctx.beginPath(); ctx.roundRect(x + 12, PANEL_Y + 12, 118, 30, 8); ctx.fill();
  ctx.fillStyle = "#ffd98f";
  ctx.font = "700 16px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + 71, PANEL_Y + 28);
}

function drawMarkers(now) {
  for (const id of game.found) {
    const d = DIFFS[id];
    for (const panelX of [LEFT_X, RIGHT_X]) {
      const x = panelX + d.x, y = PANEL_Y + d.y;
      ctx.strokeStyle = "#7ee8a2"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = "rgba(23,18,43,0.65)"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(x, y, 34.5, 0, 6.29); ctx.stroke();
      ctx.fillStyle = "#7ee8a2";
      ctx.beginPath(); ctx.arc(x + 24, y - 24, 11, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "#17351f"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + 18.5, y - 24); ctx.lineTo(x + 22.5, y - 20); ctx.lineTo(x + 29.5, y - 28.5);
      ctx.stroke();
    }
  }
  if (game.hintId && now < game.hintUntil && !game.found.has(game.hintId)) {
    const d = DIFFS[game.hintId];
    const pulse = 34 + Math.sin(now * 9) * 9;
    for (const panelX of [LEFT_X, RIGHT_X]) {
      ctx.strokeStyle = "#ffd98f"; ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.arc(panelX + d.x, PANEL_Y + d.y, pulse, 0, 6.29); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // expanding rings + particles
  game.rings = game.rings.filter((r) => now - r.born < 0.55);
  for (const r of game.rings) {
    const u = (now - r.born) / 0.55;
    ctx.strokeStyle = `rgba(126,232,162,${1 - u})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(r.x, r.y, 30 + u * 42, 0, 6.29); ctx.stroke();
  }
  game.particles = game.particles.filter((p) => now - p.born < p.life);
  for (const p of game.particles) {
    const age = now - p.born;
    ctx.globalAlpha = 1 - age / p.life;
    ctx.fillStyle = p.col;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age, p.y + p.vy * age + 190 * age * age, p.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (game.wrongMark && now < game.wrongMark.until) {
    const { x, y } = game.wrongMark;
    ctx.strokeStyle = "#ff6a5e"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y + 14);
    ctx.moveTo(x + 14, y - 14); ctx.lineTo(x - 14, y + 14);
    ctx.stroke();
  }
}

function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function drawHud(now) {
  ctx.fillStyle = "#ffd98f";
  ctx.font = "700 30px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("Lantern Lane", 24, 28);
  ctx.fillStyle = "#cbb8e8";
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(`spot the difference · evening ${game.level + 1} of 3 — ${LEVELS[game.level].name}`, 26, 54);

  // the counter the whole game hangs on
  ctx.textAlign = "center";
  ctx.fillStyle = "#fdf6e8";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText(`${game.found.size} / ${levelDiffs().length} found`, 640, 32);
  ctx.fillStyle = remaining() ? "#ffb36b" : "#7ee8a2";
  ctx.font = "700 19px Georgia, serif";
  ctx.fillText(remaining() ? `${remaining()} still hiding` : "all found!", 640, 64);

  // score + combo
  ctx.textAlign = "right";
  ctx.fillStyle = "#fdf6e8";
  ctx.font = "700 26px Georgia, serif";
  ctx.fillText(`${game.score}`, 986, 30);
  ctx.fillStyle = "#cbb8e8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText(game.combo > 1 && game.comboTimer > 0 ? `score · combo ×${game.combo}` : "score", 986, 58);

  for (const b of buttons) {
    ctx.fillStyle = "rgba(53,40,88,0.9)";
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = "rgba(232,179,106,0.6)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10); ctx.stroke();
    ctx.fillStyle = "#ffd98f";
    ctx.font = "700 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label(), b.x + b.w / 2, b.y + b.h / 2 + 1);
  }

  // timer bar
  const frac = Math.max(0, game.timeLeft / LEVELS[game.level].time);
  ctx.fillStyle = "rgba(53,40,88,0.9)";
  ctx.beginPath(); ctx.roundRect(24, 84, 1232, 10, 5); ctx.fill();
  ctx.fillStyle = game.timeLeft <= 15 ? "#ff6a5e" : game.timeLeft <= 40 ? "#f2b04e" : "#4ea88f";
  if (frac > 0) {
    ctx.beginPath(); ctx.roundRect(24, 84, 1232 * frac, 10, 5); ctx.fill();
  }
  ctx.fillStyle = game.timeLeft <= 15 && Math.sin(now * 8) > 0 ? "#ff6a5e" : "#fdf6e8";
  ctx.font = "700 17px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(`⏱ ${fmtTime(game.timeLeft)}`, 24, 74);
  ctx.textAlign = "right";
  ctx.fillStyle = "#cbb8e8";
  ctx.font = "italic 15px Georgia, serif";
  ctx.fillText("click either picture · H hint · P pause · M mute · R restart", 1256, 74);

  // centre pips between the panels
  const total = levelDiffs().length;
  for (let i = 0; i < total; i++) {
    const y = PANEL_Y + 60 + i * 46;
    ctx.fillStyle = i < game.found.size ? "#7ee8a2" : "rgba(203,184,232,0.35)";
    ctx.beginPath(); ctx.arc(640, y, 11, 0, 6.29); ctx.fill();
    if (i < game.found.size) {
      ctx.strokeStyle = "#17351f"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(634.5, y); ctx.lineTo(638.5, y + 4); ctx.lineTo(646, y - 4.5);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#cbb8e8";
  ctx.font = "italic 14px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("vs", 640, PANEL_Y + 30);

  // message strip
  if (game.message && now < game.messageUntil) {
    ctx.fillStyle = "rgba(23,18,43,0.88)";
    ctx.beginPath(); ctx.roundRect(240, 742, 800, 42, 12); ctx.fill();
    ctx.strokeStyle = "rgba(232,179,106,0.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(240, 742, 800, 42, 12); ctx.stroke();
    ctx.fillStyle = "#fdf6e8";
    ctx.font = "18px Georgia, serif";
    ctx.fillText(game.message, 640, 764);
  }
}

function overlayCard(title, lines, prompt) {
  ctx.fillStyle = "rgba(16,12,34,0.62)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(30,22,56,0.96)";
  ctx.beginPath(); ctx.roundRect(340, 150, 600, 500, 22); ctx.fill();
  ctx.strokeStyle = "#e8b36a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(340, 150, 600, 500, 22); ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd98f";
  ctx.font = "700 52px Georgia, serif";
  ctx.fillText(title, 640, 218);
  ctx.fillStyle = "#fdf6e8";
  ctx.font = "20px Georgia, serif";
  lines.forEach((line, i) => ctx.fillText(line, 640, 282 + i * 33));
  ctx.fillStyle = "#7ee8a2";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText(prompt, 640, 612);
}

function grade() {
  if (game.wrongs === 0) return "S — Lantern Keeper";
  if (game.wrongs <= 3) return "A — Sharp Eyes";
  if (game.wrongs <= 7) return "B — Lane Regular";
  return "C — Dusk Dreamer";
}

function draw(now) {
  const t = SHOT ? 2.4 : now;
  ctx.save();
  if (now < game.shakeUntil) {
    ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
  }
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1b1533"); bg.addColorStop(1, "#2c1f47");
  ctx.fillStyle = bg; ctx.fillRect(-12, -12, W + 24, H + 24);

  const diffSet = new Set(levelDiffs());
  drawScene(ctx, LEFT_X, PANEL_Y, game.level, new Set(), t);
  drawScene(ctx, RIGHT_X, PANEL_Y, game.level, diffSet, t);
  panelFrame(LEFT_X, "①  ORIGINAL");
  panelFrame(RIGHT_X, "②  CHANGED");
  drawMarkers(now);
  drawHud(now);

  if (game.state === "title") {
    overlayCard("Lantern Lane", [
      "Two pictures of the same café lane at dusk.",
      "The right-hand one is hiding changes — find them all.",
      "",
      "Evening 1 · First Dusk — 7 differences",
      "Evening 2 · Lamplight — 9 differences",
      "Evening 3 · Deep Night — 11 differences",
      "",
      "Click either picture to mark a find. Wrong guesses",
      "cost 8 seconds. Quick finds build a combo multiplier.",
    ], "Click or press Enter to begin");
  } else if (game.state === "pause") {
    overlayCard("Paused", ["The lane holds its breath…"], "Press P or click ❚❚ to resume");
  } else if (game.state === "clear") {
    overlayCard(`${LEVELS[game.level].name} — complete!`, [
      `All ${levelDiffs().length} differences found.`,
      `Score so far: ${game.score}`,
      "",
      `Next: ${LEVELS[game.level + 1].name} — ${LEVELS[game.level + 1].diffs.length} differences,`,
      "and the lane gets darker…",
    ], "Click or press Enter for the next evening");
  } else if (game.state === "win") {
    overlayCard("The Lane Is Yours!", [
      "Every difference across all three evenings, found.",
      "",
      `Final score: ${game.score}`,
      `Wrong guesses: ${game.wrongs}`,
      `Keeper's grade: ${grade()}`,
    ], "Click or press Enter to play again");
  } else if (game.state === "over") {
    overlayCard("Night Fell…", [
      `The clock ran out on ${LEVELS[game.level].name}.`,
      `${game.found.size} of ${levelDiffs().length} differences found.`,
      "",
      `Score: ${game.score}`,
      "The unfound changes keep their secrets — this time.",
    ], "Click or press Enter to try again");
  }
  ctx.restore();
}

// --- main loop ------------------------------------------------------------------
let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (game.state === "play" && !SHOT) {
    game.timeLeft -= dt;
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) game.combo = 0;
    }
    const sec = Math.ceil(game.timeLeft);
    if (sec <= 10 && sec > 0 && sec !== game.lastTickSecond) {
      game.lastTickSecond = sec;
      sfxTick();
    }
    if (game.timeLeft <= 0) { game.timeLeft = 0; timeUp(); }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// --- screenshot scenes (real renders, staged states) ------------------------------
if (SHOT === "play") {
  startGame();
  game.found = new Set(["moon", "awning", "cat"]);
  game.findsTotal = 3;
  game.score = 600; game.combo = 3; game.comboTimer = 5;
  game.timeLeft = 104;
  say("The crate cat wandered off. +300 (combo ×3) — 4 to go.", 999);
} else if (SHOT === "night") {
  startGame();
  game.level = 2;
  game.found = new Set(["bulb", "clock", "menu", "sign"]);
  game.findsTotal = 18;
  game.score = 3400; game.combo = 2; game.comboTimer = 5;
  game.timeLeft = 96; game.hints = 1;
  say("One string bulb burns pink. +200 (combo ×2) — 7 to go.", 999);
} else if (SHOT === "win") {
  startGame();
  game.level = 2;
  game.found = new Set(LEVELS[2].diffs);
  game.score = 4850; game.wrongs = 2; game.timeLeft = 63; game.messageUntil = 0;
  game.state = "win";
} else if (SHOT === "title") {
  game.state = "title";
}

// Debug/testing hook: lets the maker's playtest click real coordinates.
window.__spot = {
  game,
  diffs: () => levelDiffs().map((id) => ({ id, ...DIFFS[id], found: game.found.has(id) })),
  panels: { leftX: LEFT_X, rightX: RIGHT_X, y: PANEL_Y, w: PANEL_W, h: PANEL_H },
  size: { w: W, h: H },
};

requestAnimationFrame(frame);
