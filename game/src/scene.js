// Lantern Lane scene painter.
// Draws the same dusk café lane into any panel rectangle. The `diffs` set
// names the changes present in this panel (the right-hand picture); the
// left-hand picture is drawn with an empty set. Every difference in the
// catalogue below is a real, visible change to one painted element:
// something removed, recoloured, relit or moved — never a hidden pixel.

export const PANEL_W = 580;
export const PANEL_H = 620;

// Catalogue of every difference the lane can hide. x/y are panel-local
// centres used for click testing; r is the generous click radius.
export const DIFFS = {
  moon:     { x: 492, y: 74,  r: 46, label: "The moon lost a bite" },
  awning:   { x: 300, y: 322, r: 52, label: "The café awning changed colour" },
  lantern:  { x: 520, y: 332, r: 44, label: "A street lantern went out" },
  umbrella: { x: 250, y: 452, r: 50, label: "The parasol changed colour" },
  cat:      { x: 122, y: 532, r: 44, label: "The crate cat wandered off" },
  flowers:  { x: 172, y: 572, r: 42, label: "The planter blooms changed colour" },
  sign:     { x: 448, y: 302, r: 40, label: "The hanging sign swapped its emblem" },
  clock:    { x: 96,  y: 152, r: 42, label: "The tower clock tells another time" },
  window:   { x: 517, y: 211, r: 40, label: "A lit window went dark" },
  smoke:    { x: 56,  y: 74,  r: 42, label: "A chimney puff vanished" },
  bike:     { x: 514, y: 502, r: 42, label: "The bicycle basket lost its flowers" },
  pigeon:   { x: 316, y: 178, r: 40, label: "A roof pigeon flew away" },
  bulb:     { x: 302, y: 166, r: 38, label: "One string bulb burns pink" },
  cup:      { x: 272, y: 508, r: 36, label: "A coffee cup vanished" },
  flag:     { x: 300, y: 372, r: 38, label: "One bunting flag changed colour" },
  puddle:   { x: 322, y: 588, r: 46, label: "The puddle lost a lantern's reflection" },
  menu:     { x: 418, y: 538, r: 40, label: "The menu board lost its star" },
};

// Three evenings on the same lane: obvious changes first, then the
// hunt gets quieter and meaner.
export const LEVELS = [
  { name: "First Dusk", time: 150, hints: 3,
    diffs: ["moon", "awning", "lantern", "umbrella", "cat", "flowers", "sign"] },
  { name: "Lamplight", time: 180, hints: 3,
    diffs: ["clock", "window", "smoke", "bike", "pigeon", "awning", "lantern", "cat", "sign"] },
  { name: "Deep Night", time: 210, hints: 2,
    diffs: ["bulb", "cup", "flag", "puddle", "menu", "clock", "window", "bike", "pigeon", "smoke", "sign"] },
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const rnd = mulberry(20261215);
  return Array.from({ length: 90 }, () => ({
    x: rnd() * PANEL_W, y: rnd() * 240, r: 0.6 + rnd() * 1.5, tw: rnd() * 6.28,
  }));
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
}

// Evening palettes: level index deepens the sky.
const SKIES = [
  ["#2b3a67", "#7a4a72", "#e88a5a"],
  ["#1d2a52", "#5c3a66", "#d97a52"],
  ["#121c3e", "#3c2c58", "#b45a4e"],
];

export function drawScene(ctx, ox, oy, level, diffs, t) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  const has = (id) => diffs.has(id);
  const sky = SKIES[Math.min(level, 2)];

  // --- sky, stars, moon -------------------------------------------------
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, sky[0]); g.addColorStop(0.62, sky[1]); g.addColorStop(1, sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.6 + s.tw) + level * 0.14;
    ctx.fillStyle = "#ffeecf";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  glow(ctx, 492, 74, 74, "rgba(255,230,170,0.35)");
  ctx.fillStyle = "#f7e3ae";
  ctx.beginPath(); ctx.arc(492, 74, 29, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(214,178,110,0.55)";
  for (const [cx, cy, cr] of [[482, 64, 6], [502, 84, 4.5], [490, 90, 3.4]]) {
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.29); ctx.fill();
  }
  if (has("moon")) { // a bite taken out of it
    ctx.fillStyle = sky[0];
    ctx.beginPath(); ctx.arc(512, 62, 25, 0, 6.29); ctx.fill();
  }

  // --- distant rooftops ---------------------------------------------------
  ctx.fillStyle = "rgba(24,26,52,0.75)";
  ctx.beginPath();
  ctx.moveTo(0, 300);
  for (const [x, y] of [[60, 262], [120, 288], [185, 250], [260, 282], [340, 246], [420, 280], [500, 254], [580, 286]]) {
    ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 18);
  }
  ctx.lineTo(580, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();

  // --- chimney + smoke (left tower) ---------------------------------------
  ctx.fillStyle = "#4a3350"; ctx.fillRect(60, 96, 22, 44);
  ctx.fillStyle = "#5d4066"; ctx.fillRect(56, 90, 30, 10);
  ctx.fillStyle = "rgba(235,225,235,0.5)";
  const puffs = [[71, 80, 9], [62, 62, 12], [50, 42, 15]];
  puffs.forEach(([px, py, pr], i) => {
    if (has("smoke") && i === 1) return; // the middle puff is gone
    const wob = Math.sin(t * 0.9 + i * 1.7) * 2.5;
    ctx.beginPath(); ctx.arc(px + wob, py, pr, 0, 6.29); ctx.fill();
  });

  // --- buildings ------------------------------------------------------------
  building(ctx, 26, 138, 142, 344, "#5a3d5e", "#43304e");
  building(ctx, 186, 196, 228, 286, "#7a4a52", "#5e3844");
  building(ctx, 428, 150, 132, 332, "#4e4470", "#3a3358");
  // roofs
  roof(ctx, 18, 138, 158, 30, "#33263f");
  roof(ctx, 178, 196, 244, 28, "#472b38");
  roof(ctx, 420, 150, 148, 28, "#2c2747");

  // windows: a fixed pattern so both panels agree window for window
  const win = (x, y, lit, curtain) => {
    ctx.fillStyle = "#2c2138"; ctx.fillRect(x - 2, y - 2, 26, 34);
    ctx.fillStyle = lit ? "#ffc46b" : "#241d36";
    ctx.fillRect(x, y, 22, 30);
    if (lit && curtain) {
      ctx.fillStyle = "rgba(146,64,72,0.85)";
      ctx.fillRect(x, y, 7, 30); ctx.fillRect(x + 15, y, 7, 30);
    }
    ctx.strokeStyle = "rgba(44,33,56,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 11, y); ctx.lineTo(x + 11, y + 30);
    ctx.moveTo(x, y + 15); ctx.lineTo(x + 22, y + 15); ctx.stroke();
    if (lit) glow(ctx, x + 11, y + 15, 30, "rgba(255,190,100,0.20)");
  };
  // left tower
  win(46, 196, true, true); win(112, 196, false); win(46, 262, true);
  win(112, 262, true, true); win(46, 328, false); win(112, 328, true);
  win(46, 394, true, true); win(112, 394, false);
  // right house — the top-right window is the difference
  win(446, 196, true);
  win(446, 262, false); win(506, 262, true);
  win(446, 328, true, true); win(506, 328, false);
  if (has("window")) win(506, 196, false); else win(506, 196, true, true);
  // café upper floor
  win(212, 222, true, true); win(262, 222, true); win(338, 222, false); win(380, 222, true, true);

  // --- clock tower face -----------------------------------------------------
  ctx.fillStyle = "#f2dfba";
  ctx.beginPath(); ctx.arc(96, 152, 27, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#33263f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(96, 152, 27, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "#33263f";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    ctx.beginPath(); ctx.arc(96 + Math.sin(a) * 21, 152 - Math.cos(a) * 21, 1.8, 0, 6.29); ctx.fill();
  }
  const minute = has("clock") ? 35 : 5; // 7:05 becomes 7:35
  hand(ctx, 96, 152, (7.1 / 12) * 6.283, 13, 4);
  hand(ctx, 96, 152, (minute / 60) * 6.283, 19, 3);

  // --- pigeons on the café roof ---------------------------------------------
  pigeon(ctx, 288, 188, 1);
  if (!has("pigeon")) pigeon(ctx, 316, 184, -1);
  pigeon(ctx, 344, 190, 1);

  // --- café front: sign, awning, windows, door --------------------------------
  ctx.fillStyle = "#3c2a3e"; rr(ctx, 206, 262, 188, 34, 6); ctx.fill();
  ctx.strokeStyle = "#e8b36a"; ctx.lineWidth = 2; rr(ctx, 206, 262, 188, 34, 6); ctx.stroke();
  ctx.fillStyle = "#ffd98f";
  ctx.font = "700 21px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("LANTERN LANE", 300, 280);

  // awning: striped, scalloped edge
  const stripeA = has("awning") ? "#b8452f" : "#2e7d74";
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? "#f3e2c2" : stripeA;
    const x = 196 + i * 21;
    ctx.beginPath();
    ctx.moveTo(x, 306); ctx.lineTo(x + 21, 306); ctx.lineTo(x + 25, 340); ctx.lineTo(x - 4, 340);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 10.5, 340, 10.5, 0, 3.15); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(192, 340, 216, 7);

  // café glass front with silhouettes inside
  const glass = ctx.createLinearGradient(0, 348, 0, 482);
  glass.addColorStop(0, "#ffca7a"); glass.addColorStop(1, "#e08a4e");
  ctx.fillStyle = glass; ctx.fillRect(204, 348, 150, 134);
  ctx.fillStyle = "rgba(90,44,40,0.75)";
  ctx.beginPath(); ctx.arc(248, 424, 13, 0, 6.29); ctx.fill();      // patron head
  ctx.fillRect(232, 434, 32, 48);
  ctx.beginPath(); ctx.arc(312, 418, 12, 0, 6.29); ctx.fill();
  ctx.fillRect(297, 428, 30, 54);
  ctx.fillRect(258, 452, 44, 6);                                     // their table
  ctx.strokeStyle = "#3c2a3e"; ctx.lineWidth = 5;
  ctx.strokeRect(204, 348, 150, 134);
  ctx.beginPath(); ctx.moveTo(279, 348); ctx.lineTo(279, 482); ctx.stroke();

  // door with round window
  ctx.fillStyle = "#2e5f58"; rr(ctx, 364, 362, 44, 120, 5); ctx.fill();
  ctx.fillStyle = "#ffd98f"; ctx.beginPath(); ctx.arc(386, 396, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e8b36a"; ctx.beginPath(); ctx.arc(398, 428, 3.5, 0, 6.29); ctx.fill();

  // hanging sign: lantern emblem, or a star when changed
  ctx.strokeStyle = "#241d36"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(428, 272); ctx.lineTo(448, 272); ctx.lineTo(448, 284); ctx.stroke();
  ctx.fillStyle = "#33263f"; ctx.beginPath(); ctx.arc(448, 302, 19, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#e8b36a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(448, 302, 19, 0, 6.29); ctx.stroke();
  if (has("sign")) star(ctx, 448, 302, 10, "#ffd98f");
  else lanternIcon(ctx, 448, 302, 1);

  // bunting under the awning
  ctx.strokeStyle = "rgba(30,24,48,0.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(198, 356);
  ctx.quadraticCurveTo(300, 388, 402, 356); ctx.stroke();
  const flagCols = ["#e86a5a", "#f2b04e", "#4ea88f", "#e88ab0", "#6a8fd8"];
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = (1 - u) * (1 - u) * 198 + 2 * (1 - u) * u * 300 + u * u * 402;
    const y = (1 - u) * (1 - u) * 356 + 2 * (1 - u) * u * 388 + u * u * 356;
    let col = flagCols[i % flagCols.length];
    if (has("flag") && i === 4) col = "#6a8fd8"; // middle flag: teal -> blue
    if (i === 4 && !has("flag")) col = "#4ea88f";
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 17);
    ctx.closePath(); ctx.fill();
  }

  // --- string lights across the lane -----------------------------------------
  stringLights(ctx, -10, 118, 300, 196, 590, 104, t, has("bulb"));

  // --- street -------------------------------------------------------------------
  const street = ctx.createLinearGradient(0, 470, 0, 620);
  street.addColorStop(0, "#4a3a56"); street.addColorStop(1, "#2e2438");
  ctx.fillStyle = street; ctx.fillRect(0, 470, PANEL_W, 150);
  ctx.strokeStyle = "rgba(255,220,180,0.10)"; ctx.lineWidth = 2;
  const rnd = mulberry(77);
  for (let row = 0; row < 5; row++) {
    const y = 492 + row * 28;
    for (let i = 0; i < 9; i++) {
      const x = i * 68 + (row % 2) * 34 + rnd() * 8;
      ctx.beginPath(); ctx.ellipse(x, y, 30, 10, 0, 0, 6.29); ctx.stroke();
    }
  }
  // warm pools of lamplight on the cobbles
  glow(ctx, 70, 540, 90, "rgba(255,190,100,0.16)");
  if (!has("lantern")) glow(ctx, 520, 540, 90, "rgba(255,190,100,0.16)");
  glow(ctx, 300, 520, 130, "rgba(255,170,90,0.13)");

  // puddle with reflections
  ctx.fillStyle = "rgba(70,90,140,0.55)";
  ctx.beginPath(); ctx.ellipse(322, 590, 74, 17, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(255,205,130,0.75)";
  streak(ctx, 286, 584, 34); streak(ctx, 352, 592, 26);
  if (!has("puddle")) streak(ctx, 322, 580, 44); // lantern reflection

  // --- lantern poles --------------------------------------------------------------
  lanternPole(ctx, 70, true, t);
  lanternPole(ctx, 520, !has("lantern"), t);

  // --- café tables ------------------------------------------------------------------
  tableSet(ctx, 250, 516, has("umbrella") ? "#2e8f86" : "#e86a5a", 1);
  tableSet(ctx, 382, 544, "#f2b04e", 0.78);
  if (!has("cup")) { // a little white cup on the near table
    ctx.fillStyle = "#fdf6e8"; rr(ctx, 264, 500, 15, 11, 2); ctx.fill();
    ctx.strokeStyle = "#fdf6e8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(281, 505, 4, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(270, 496); ctx.quadraticCurveTo(266, 488, 271, 482); ctx.stroke();
  }

  // --- crate + cat ---------------------------------------------------------------------
  ctx.fillStyle = "#8a5a3a"; ctx.fillRect(94, 548, 56, 44);
  ctx.strokeStyle = "#6e452a"; ctx.lineWidth = 3; ctx.strokeRect(94, 548, 56, 44);
  ctx.beginPath(); ctx.moveTo(94, 570); ctx.lineTo(150, 570); ctx.stroke();
  if (!has("cat")) cat(ctx, 122, 548, t);

  // --- planter ---------------------------------------------------------------------------
  ctx.fillStyle = "#5e3844"; rr(ctx, 138, 584, 68, 30, 4); ctx.fill();
  ctx.fillStyle = "#3f7a4e";
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(148 + i * 9, 584, 9, 0, 6.29); ctx.fill();
  }
  const bloom = has("flowers") ? "#b07fe8" : "#f28ab0";
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = bloom;
    const x = 148 + i * 9, y = 576 - (i % 2) * 5;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * 6.283;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = "#ffd98f";
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.29); ctx.fill();
  }

  // --- menu board ----------------------------------------------------------------------------
  ctx.fillStyle = "#3c2a3e";
  ctx.beginPath();
  ctx.moveTo(402, 592); ctx.lineTo(412, 512); ctx.lineTo(438, 512); ctx.lineTo(446, 592);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(253,246,232,0.85)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(415, 548 + i * 13); ctx.lineTo(436 - i * 4, 548 + i * 13); ctx.stroke();
  }
  if (!has("menu")) star(ctx, 425, 530, 8, "#ffd98f");

  // --- bicycle ----------------------------------------------------------------------------------
  bicycle(ctx, 486, 560, !has("bike"));

  ctx.restore();
}

function building(ctx, x, y, w, h, face, shade) {
  ctx.fillStyle = face; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = shade; ctx.fillRect(x + w - 16, y, 16, h);
  ctx.fillStyle = "rgba(255,220,180,0.07)"; ctx.fillRect(x, y, 8, h);
}

function roof(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w, y);
  ctx.closePath(); ctx.fill();
}

function hand(ctx, x, y, angle, len, w) {
  ctx.strokeStyle = "#33263f"; ctx.lineWidth = w; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len); ctx.stroke();
}

function pigeon(ctx, x, y, dir) {
  ctx.fillStyle = "#8d93b8";
  ctx.beginPath(); ctx.ellipse(x, y, 11, 7.5, -0.25 * dir, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 10 * dir, y - 6, 4.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#5c628c";
  ctx.beginPath();
  ctx.moveTo(x - 9 * dir, y - 2); ctx.lineTo(x - 19 * dir, y + 3); ctx.lineTo(x - 8 * dir, y + 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2c2747";
  ctx.beginPath(); ctx.arc(x + 11.5 * dir, y - 7, 1.3, 0, 6.29); ctx.fill();
}

function star(ctx, x, y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function lanternIcon(ctx, x, y, s) {
  ctx.fillStyle = "#ffd98f";
  rr(ctx, x - 6 * s, y - 9 * s, 12 * s, 18 * s, 4 * s); ctx.fill();
  ctx.fillStyle = "#33263f";
  ctx.fillRect(x - 6 * s, y - 12 * s, 12 * s, 3.5 * s);
  ctx.fillRect(x - 6 * s, y + 8.5 * s, 12 * s, 3.5 * s);
  ctx.fillStyle = "#e86a5a";
  ctx.beginPath(); ctx.arc(x, y, 3.2 * s, 0, 6.29); ctx.fill();
}

function stringLights(ctx, x0, y0, cx, cy, x1, y1, t, pinkBulb) {
  ctx.strokeStyle = "rgba(20,16,40,0.85)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
  const cols = ["#ffd98f", "#ffb36b", "#ffeecf", "#f2b04e"];
  for (let i = 0; i < 15; i++) {
    const u = (i + 0.5) / 15;
    const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1;
    const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
    const sway = Math.sin(t * 1.3 + i) * 1.6;
    ctx.strokeStyle = "rgba(20,16,40,0.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sway, y + 9); ctx.stroke();
    let col = cols[i % cols.length];
    if (pinkBulb && i === 7) col = "#ff7fb0"; // the odd one out, dead centre
    glow(ctx, x + sway, y + 15, 17, "rgba(255,200,110,0.35)");
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x + sway, y + 15, 5, 0, 6.29); ctx.fill();
  }
}

function lanternPole(ctx, x, lit, t) {
  ctx.strokeStyle = "#241d36"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, 592); ctx.lineTo(x, 356); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 14, 592); ctx.lineTo(x + 14, 592); ctx.stroke();
  if (lit) glow(ctx, x, 332, 58 + Math.sin(t * 7 + x) * 3, "rgba(255,195,105,0.5)");
  ctx.fillStyle = lit ? "#ffd98f" : "#4a4258";
  rr(ctx, x - 13, 312, 26, 40, 7); ctx.fill();
  ctx.fillStyle = "#241d36";
  ctx.beginPath();
  ctx.moveTo(x - 17, 314); ctx.lineTo(x, 298); ctx.lineTo(x + 17, 314);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 15, 350, 30, 6);
  if (lit) {
    ctx.fillStyle = "#e86a5a";
    ctx.beginPath(); ctx.ellipse(x, 334, 5, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath(); ctx.ellipse(x, 337, 2.4, 4.6, 0, 0, 6.29); ctx.fill();
  }
}

function tableSet(ctx, x, y, parasol, s) {
  // parasol
  ctx.strokeStyle = "#3c2a3e"; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 66 * s); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#f3e2c2" : parasol;
    const a0 = Math.PI + (i / 6) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.beginPath(); ctx.moveTo(x, y - 66 * s);
    ctx.arc(x, y - 62 * s, 56 * s, a0, a1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#e8b36a";
  ctx.beginPath(); ctx.arc(x, y - 70 * s, 4 * s, 0, 6.29); ctx.fill();
  // table + chairs
  ctx.fillStyle = "#fdf6e8";
  ctx.beginPath(); ctx.ellipse(x, y, 34 * s, 9 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8a5a3a"; ctx.fillRect(x - 3 * s, y, 6 * s, 34 * s);
  ctx.fillStyle = "#2e5f58";
  rr(ctx, x - 52 * s, y + 6 * s, 16 * s, 30 * s, 3); ctx.fill();
  rr(ctx, x + 36 * s, y + 6 * s, 16 * s, 30 * s, 3); ctx.fill();
}

function cat(ctx, x, y, t) {
  const flick = Math.sin(t * 2.2) * 0.16;
  ctx.fillStyle = "#241d36";
  ctx.beginPath(); ctx.ellipse(x, y - 16, 17, 19, 0, 0, 6.29); ctx.fill();   // body
  ctx.beginPath(); ctx.arc(x + 3, y - 42, 12, 0, 6.29); ctx.fill();          // head
  for (const dx of [-7, 8]) {                                                // ears
    ctx.beginPath();
    ctx.moveTo(x + 3 + dx - 5, y - 50); ctx.lineTo(x + 3 + dx, y - 62); ctx.lineTo(x + 3 + dx + 5, y - 50);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#241d36"; ctx.lineWidth = 6; ctx.lineCap = "round";    // tail
  ctx.beginPath(); ctx.moveTo(x - 14, y - 4);
  ctx.quadraticCurveTo(x - 34, y - 2, x - 30 + Math.sin(flick) * 22, y - 30);
  ctx.stroke();
  ctx.fillStyle = "#ffd98f";                                                 // eyes
  ctx.beginPath(); ctx.arc(x - 1, y - 43, 1.9, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 8, y - 43, 1.9, 0, 6.29); ctx.fill();
}

function streak(ctx, x, y, w) {
  ctx.beginPath(); ctx.ellipse(x, y, w / 2, 2.6, 0, 0, 6.29); ctx.fill();
}

function bicycle(ctx, x, y, flowers) {
  ctx.strokeStyle = "#1e1830"; ctx.lineWidth = 4;
  for (const wx of [x - 30, x + 30]) {
    ctx.beginPath(); ctx.arc(wx, y, 21, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 3.1416;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 20, y - Math.sin(a) * 20);
      ctx.lineTo(wx + Math.cos(a) * 20, y + Math.sin(a) * 20);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
  }
  ctx.strokeStyle = "#b8452f"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 30, y); ctx.lineTo(x - 6, y - 34); ctx.lineTo(x + 24, y - 36);
  ctx.lineTo(x + 30, y); ctx.moveTo(x - 6, y - 34); ctx.lineTo(x + 2, y);
  ctx.lineTo(x + 24, y - 36); ctx.moveTo(x - 6, y - 34); ctx.lineTo(x - 12, y - 44);
  ctx.moveTo(x + 24, y - 36); ctx.lineTo(x + 28, y - 48);
  ctx.stroke();
  ctx.strokeStyle = "#1e1830"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 20, y - 46); ctx.lineTo(x - 4, y - 46); ctx.stroke(); // saddle
  // front basket
  ctx.fillStyle = "#a9743f";
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 52); ctx.lineTo(x + 44, y - 52); ctx.lineTo(x + 40, y - 32); ctx.lineTo(x + 20, y - 32);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 2; ctx.stroke();
  if (flowers) {
    const cols = ["#f28ab0", "#ffd98f", "#e86a5a", "#b07fe8", "#fdf6e8"];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x + 20 + i * 5.5, y - 56 - (i % 2) * 4, 4.4, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = "#3f7a4e";
    ctx.beginPath(); ctx.ellipse(x + 30, y - 52, 13, 4.5, 0, 0, 6.29); ctx.fill();
  }
}
