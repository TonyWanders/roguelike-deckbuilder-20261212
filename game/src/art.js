// All art is drawn with canvas paths at runtime: no image files, no fonts
// beyond the system stack, nothing fetched from the network.

export const W = 1280, H = 800;
export const PAL = {
  ink: "#0d1b2a", deep: "#12283d", sea: "#175263", teal: "#1f7a72", foam: "#bfe3d8",
  parchment: "#f2e3c2", parchmentDim: "#d9c49a", amber: "#e8a13a", ember: "#d95d39",
  coral: "#e76f51", gold: "#f4c95d", blood: "#b23a48", violet: "#6d597a",
  cardAttack: "#8c3b2e", cardSkill: "#1f5f5b", cardPower: "#4a3a6b", curse: "#3a3a44",
};

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = "left", weight = 600, font = "Georgia, 'Times New Roman', serif") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function wrap(ctx, str, x, y, maxW, size, color, lineH = size * 1.25, align = "center") {
  ctx.font = `500 ${size}px Georgia, 'Times New Roman', serif`;
  const words = str.split(" ");
  const lines = []; let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, 500));
  return lines.length;
}

// Layered night-sea backdrop: gradient sky, moon, stars, distant spires,
// rolling wave bands and a chart-grid of faint latitude lines.
export function backdrop(ctx, t, variant = "sea") {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (variant === "boss") { sky.addColorStop(0, "#1a0f24"); sky.addColorStop(0.55, "#33182e"); sky.addColorStop(1, "#12283d"); }
  else { sky.addColorStop(0, "#0a1a2e"); sky.addColorStop(0.5, "#123a4d"); sky.addColorStop(1, "#175263"); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Stars (fixed pseudo-random field so frames are stable).
  ctx.fillStyle = "rgba(255,244,214,0.8)";
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % W, y = (i * 89.3) % 330, r = 0.8 + ((i * 7) % 3) * 0.5;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with halo.
  const mx = variant === "boss" ? 640 : 1085, my = variant === "boss" ? 118 : 105, mr = variant === "boss" ? 64 : 42;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
  halo.addColorStop(0, variant === "boss" ? "rgba(231,111,81,0.5)" : "rgba(242,227,194,0.45)");
  halo.addColorStop(1, "rgba(242,227,194,0)");
  ctx.fillStyle = halo; ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
  ctx.fillStyle = variant === "boss" ? "#e8b08a" : "#f2e3c2";
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(13,27,42,0.14)";
  for (const [dx, dy, r] of [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.45, 0.09]]) {
    ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2); ctx.fill();
  }

  // Distant drowned spires.
  ctx.fillStyle = "rgba(10,26,46,0.75)";
  for (const [x, hgt, wdt] of [[60, 210, 46], [150, 150, 34], [980, 180, 40], [1150, 250, 54], [860, 120, 30]]) {
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, 470); ctx.lineTo(x - wdt / 5, 470 - hgt);
    ctx.lineTo(x, 470 - hgt - 26); ctx.lineTo(x + wdt / 5, 470 - hgt);
    ctx.lineTo(x + wdt / 2, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(244,201,93,0.85)";
    ctx.fillRect(x - 3, 470 - hgt + 26, 6, 9);
    ctx.fillStyle = "rgba(10,26,46,0.75)";
  }

  // Latitude chart lines.
  ctx.strokeStyle = "rgba(191,227,216,0.07)"; ctx.lineWidth = 1;
  for (let y = 60; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let x = 40; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }

  // Wave bands.
  for (let band = 0; band < 4; band++) {
    const baseY = 500 + band * 78;
    ctx.fillStyle = ["rgba(23,82,99,0.55)", "rgba(18,64,82,0.65)", "rgba(14,48,66,0.8)", "rgba(10,34,50,0.92)"][band];
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.011 + t * (0.5 + band * 0.16) + band * 2.1) * 13);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(191,227,216,0.28)"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin(x * 0.011 + t * (0.5 + band * 0.16) + band * 2.1) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Moon glitter path.
  ctx.fillStyle = "rgba(244,201,93,0.16)";
  for (let i = 0; i < 26; i++) {
    const y = 500 + i * 11, wdt = 26 + i * 3.4;
    const x = mx + Math.sin(t * 1.4 + i * 1.7) * 14;
    ctx.fillRect(x - wdt / 2, y, wdt, 3);
  }
}

export function panel(ctx, x, y, w, h, fill = "rgba(13,27,42,0.82)", stroke = "rgba(232,161,58,0.55)") {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.strokeStyle = "rgba(242,227,194,0.14)"; ctx.lineWidth = 1; ctx.stroke();
}

export function button(ctx, x, y, w, h, label, opts = {}) {
  const { fill = PAL.ember, color = "#fff7e8", size = 20, disabled = false, hover = false } = opts;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = disabled ? "rgba(90,100,112,0.6)" : fill; ctx.fill();
  if (hover && !disabled) { ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill(); }
  ctx.strokeStyle = "rgba(242,227,194,0.7)"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? "#c8cfd6" : color, "center", 700);
}

// Simple original glyphs, drawn from paths. kind names come from data.js art.
export function icon(ctx, kind, cx, cy, s, color = PAL.gold) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 24, s / 24);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const P = (pts, close = false, fill = false) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
    if (fill) ctx.fill(); else ctx.stroke();
  };
  const C = (x, y, r, fill = false) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); };
  switch (kind) {
    case "compass": C(0, 0, 10); P([[0, -8], [2.5, 0], [0, 8], [-2.5, 0]], true, true); P([[-8, 0], [0, -2.5], [8, 0], [0, 2.5]], true); break;
    case "shield": P([[0, -11], [9, -7], [9, 2], [0, 11], [-9, 2], [-9, -7]], true); P([[0, -6], [0, 6]]); break;
    case "ink": P([[0, -11], [7, 2], [5, 9], [-5, 9], [-7, 2]], true); C(0, 3, 2.6, true); break;
    case "lantern": P([[-5, -6], [5, -6], [7, 9], [-7, 9]], true); C(0, 1, 3.4, true); P([[-3, -6], [0, -11], [3, -6]]); break;
    case "rope": C(0, 0, 8); C(0, 0, 4.5); P([[6, 6], [11, 11]]); break;
    case "spear": P([[-8, 10], [6, -6]]); P([[6, -11], [11, -11], [6, -6]], true, true); break;
    case "wave": P([[-11, 2], [-6, -4], [0, 2], [6, -4], [11, 2]]); P([[-11, 8], [-6, 2], [0, 8], [6, 2], [11, 8]]); break;
    case "cannon": C(-4, 6, 4); P([[-6, 2], [8, -8], [11, -4], [-2, 5]], true); break;
    case "target": C(0, 0, 10); C(0, 0, 6); C(0, 0, 2.2, true); break;
    case "sail": P([[0, -11], [0, 10]]); P([[0, -10], [10, 6], [0, 6]], true); P([[0, -6], [-8, 6], [0, 6]], true); break;
    case "wind": P([[-11, -4], [4, -4], [8, -8]]); P([[-11, 2], [8, 2], [11, -2]]); P([[-11, 8], [2, 8]]); break;
    case "breath": C(0, 0, 4, true); C(0, 0, 8); C(0, 0, 11.5); break;
    case "tar": P([[-8, 10], [-8, -2], [8, -2], [8, 10]], true); P([[-3, -2], [-3, 4]]); P([[3, -2], [3, 6]]); break;
    case "pool": P([[-11, 4], [-6, -2], [0, 4], [6, -2], [11, 4]]); C(0, -7, 3.4, true); break;
    case "hand": P([[-6, 10], [-6, -4], [-2, -4], [-2, -9], [2, -9], [2, -4], [6, -6], [8, 2], [6, 10]], true); break;
    case "needle": P([[-9, 9], [8, -8]]); C(6, -6, 3); P([[8, -8], [11, -11]]); break;
    case "harpoon": P([[-9, 10], [7, -7]]); P([[7, -11], [11, -7], [4, -7]], true, true); P([[2, -2], [8, -2]]); break;
    case "shell": P([[-10, 8], [-8, -4], [0, -10], [8, -4], [10, 8]], true); P([[0, -10], [0, 8]]); P([[-8, -4], [-4, 8]]); P([[8, -4], [4, 8]]); break;
    case "eye": P([[-11, 0], [-4, -7], [4, -7], [11, 0], [4, 7], [-4, 7]], true); C(0, 0, 3.4, true); break;
    case "ember": P([[0, -12], [6, -2], [8, 5], [3, 11], [-3, 11], [-8, 5], [-5, -3]], true); P([[0, -3], [3, 3], [0, 8], [-3, 3]], true, true); break;
    case "anchor": C(0, -8, 3); P([[0, -5], [0, 9]]); P([[-7, -1], [7, -1]]); P([[-10, 3], [-7, 9], [0, 11], [7, 9], [10, 3]]); break;
    case "whale": P([[-11, 2], [-4, -6], [7, -5], [11, -10], [11, 1], [5, 7], [-6, 7]], true); C(5, -1, 1.6, true); break;
    case "meridian": C(0, 0, 10); P([[0, -10], [0, 10]]); P([[-10, 0], [10, 0]]); P([[-7, -7], [7, 7]]); break;
    case "ledger": P([[-8, -11], [8, -11], [8, 11], [-8, 11]], true); P([[-8, -5], [8, -5]]); P([[-4, 1], [4, 1]]); P([[-4, 6], [4, 6]]); break;
    case "map": P([[-11, -7], [-4, -10], [4, -7], [11, -10], [11, 7], [4, 10], [-4, 7], [-11, 10]], true); P([[-4, -10], [-4, 7]]); P([[4, -7], [4, 10]]); break;
    case "lighthouse": P([[-4, 11], [-2, -4], [2, -4], [4, 11]], true); P([[-3, -4], [3, -4], [2, -9], [-2, -9]], true); P([[4, -7], [11, -11]]); P([[-4, -7], [-11, -11]]); break;
    case "crown": P([[-10, 8], [-10, -4], [-4, 2], [0, -9], [4, 2], [10, -4], [10, 8]], true); break;
    case "drop": P([[0, -11], [6, 1], [4, 8], [-4, 8], [-6, 1]], true); break;
    case "quill": P([[9, -11], [2, 4], [-7, 10], [-9, 12]]); P([[9, -11], [-2, -2], [2, 4]], true); break;
    case "bottle": P([[-3, -11], [3, -11], [3, -5], [7, 0], [7, 10], [-7, 10], [-7, 0], [-3, -5]], true); P([[-7, 4], [7, 4]]); break;
    case "heart": P([[0, 10], [-10, 0], [-7, -8], [0, -3], [7, -8], [10, 0]], true); break;
    case "boot": P([[-5, -11], [3, -11], [3, 3], [10, 6], [10, 11], [-5, 11]], true); break;
    case "sword": P([[-8, 8], [6, -6]]); P([[3, -11], [11, -11], [11, -3], [6, -6]], true, true); P([[-10, 4], [-4, 10]]); break;
    case "skull": C(0, -2, 8); P([[-5, 4], [5, 4], [5, 10], [-5, 10]], true); C(-3.4, -2, 2, true); C(3.4, -2, 2, true); break;
    case "coin": C(0, 0, 9); C(0, 0, 5.5); break;
    case "gem": P([[0, -10], [8, -3], [0, 11], [-8, -3]], true); P([[-8, -3], [8, -3]]); P([[0, -10], [0, 11]]); break;
    case "bed": P([[-11, 6], [11, 6]]); P([[-11, 6], [-11, -2]]); P([[-11, 0], [-3, 0], [-3, 6]]); P([[2, 1], [11, 1], [11, 6]]); break;
    case "question": ctx.font = "700 26px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 1); break;
    case "shop": P([[-9, -4], [9, -4], [7, 11], [-7, 11]], true); P([[-9, -4], [-5, -11], [5, -11], [9, -4]]); break;
    case "sketch": P([[-8, 11], [6, -9]]); P([[6, -9], [10, -12], [11, -7], [8, -4]], true, true); P([[-11, 11], [-4, 11]]); break;
    default: C(0, 0, 8); C(0, 0, 3, true);
  }
  ctx.restore();
}

// The mapmaker heroine: hooded cloak, lantern, rolled charts. x,y = feet.
export function drawHero(ctx, x, y, s, t, hurt = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 3); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 4, 52, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  const cloak = ctx.createLinearGradient(0, -190, 0, 0);
  cloak.addColorStop(0, hurt > 0.4 ? "#a34a3a" : "#1f7a72"); cloak.addColorStop(1, "#123a4d");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-52, -90, -26, -150);
  ctx.quadraticCurveTo(0, -196, 26, -150);
  ctx.quadraticCurveTo(52, -90, 46, 0);
  ctx.quadraticCurveTo(20, -12, 0, 0); ctx.quadraticCurveTo(-20, -12, -46, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(244,201,93,0.65)"; ctx.lineWidth = 3; ctx.stroke();
  // Hood and face
  ctx.fillStyle = "#175263";
  ctx.beginPath(); ctx.arc(0, -158, 34, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(30, -128, 0, -124);
  ctx.quadraticCurveTo(-30, -128, -34, -158); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.ellipse(0, -150, 19, 23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b1d16";
  ctx.beginPath(); ctx.ellipse(0, -166, 20, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-20, -168, 7, 34); ctx.fillRect(13, -168, 7, 34);
  ctx.fillStyle = "#12283d";
  ctx.beginPath(); ctx.arc(-7, -150, 2.4, 0, Math.PI * 2); ctx.arc(7, -150, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8c4a3a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -140, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Scarf and belt
  ctx.fillStyle = PAL.coral;
  ctx.beginPath(); ctx.ellipse(0, -122, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(14, -122, 12, 44 + Math.sin(t * 3) * 4);
  ctx.fillStyle = "#5a3a22"; ctx.fillRect(-30, -74, 60, 11);
  ctx.fillStyle = PAL.gold; ctx.fillRect(-8, -76, 16, 15);
  // Chart scrolls slung at her left hip
  ctx.save(); ctx.translate(-44, -58); ctx.rotate(0.34);
  ctx.fillStyle = PAL.parchment; rr(ctx, -7, -34, 14, 68, 7); ctx.fill();
  ctx.strokeStyle = PAL.parchmentDim; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -34, 7, 4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(-34, -50); ctx.rotate(0.55);
  ctx.fillStyle = "#e5d3a8"; rr(ctx, -6, -28, 12, 56, 6); ctx.fill();
  ctx.strokeStyle = PAL.parchmentDim; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  // Arm holding lantern (right, toward enemies)
  ctx.strokeStyle = "#175263"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(26, -112); ctx.quadraticCurveTo(58, -96, 66, -66); ctx.stroke();
  const glow = ctx.createRadialGradient(70, -48, 4, 70, -48, 74);
  glow.addColorStop(0, "rgba(244,201,93,0.75)"); glow.addColorStop(1, "rgba(244,201,93,0)");
  ctx.fillStyle = glow; ctx.fillRect(-6, -124, 152, 152);
  ctx.fillStyle = "#3a2a1a"; rr(ctx, 56, -68, 28, 40, 6); ctx.fill();
  ctx.fillStyle = PAL.gold; rr(ctx, 61, -62, 18, 28, 4); ctx.fill();
  ctx.fillStyle = "#fff3d6"; ctx.beginPath(); ctx.ellipse(70, -48, 5, 9 + Math.sin(t * 9) * 1.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(70, -70, 9, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Enemy figures by art kind. x,y = feet centre, s = scale, flash 0..1.
export function drawEnemy(ctx, kind, x, y, s, t, flash = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2 + x) * 3); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 4, 56, 13, 0, 0, Math.PI * 2); ctx.fill();
  const body = (color) => (flash > 0.4 ? "#f2e3c2" : color);
  const eye = (ex, ey, r = 3.4, color = "#ffd166") => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#12283d"; ctx.beginPath(); ctx.arc(ex, ey, r * 0.45, 0, Math.PI * 2); ctx.fill();
  };
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (kind === "gull") {
    ctx.fillStyle = body("#dfe7ea");
    ctx.beginPath(); ctx.ellipse(0, -52, 44, 30, -0.25, 0, Math.PI * 2); ctx.fill();
    const flap = Math.sin(t * 7) * 16;
    ctx.fillStyle = body("#b9c9d1");
    ctx.beginPath(); ctx.moveTo(-8, -66); ctx.quadraticCurveTo(-58, -104 - flap, -88, -70 - flap);
    ctx.quadraticCurveTo(-44, -52, -6, -48); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -68); ctx.quadraticCurveTo(52, -108 - flap, 76, -84 - flap);
    ctx.quadraticCurveTo(42, -54, 12, -50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body("#f4f7f8");
    ctx.beginPath(); ctx.arc(-34, -76, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.amber;
    ctx.beginPath(); ctx.moveTo(-50, -80); ctx.lineTo(-84, -70); ctx.lineTo(-50, -64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5a6b74"; ctx.beginPath(); ctx.moveTo(-50, -72); ctx.lineTo(-78, -70); ctx.lineTo(-50, -67); ctx.closePath(); ctx.fill();
    eye(-38, -80, 3.6, "#e76f51");
    ctx.strokeStyle = PAL.amber; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-10, 0); ctx.moveTo(10, -24); ctx.lineTo(14, 0); ctx.stroke();
  } else if (kind === "crab") {
    ctx.strokeStyle = body("#8c3b2e"); ctx.lineWidth = 9;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(side * 34, -34 + i * 10);
      ctx.quadraticCurveTo(side * 66, -44 + i * 16, side * 74, -6 + i * 4); ctx.stroke();
    }
    ctx.fillStyle = body("#b23a48");
    ctx.beginPath(); ctx.ellipse(0, -52, 52, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body("#8c3b2e");
    ctx.beginPath(); ctx.ellipse(0, -62, 40, 24, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(242,227,194,0.5)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -52, 30, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    for (const side of [-1, 1]) {
      const lift = Math.sin(t * 3 + side) * 7;
      ctx.strokeStyle = body("#8c3b2e"); ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(side * 40, -58); ctx.quadraticCurveTo(side * 72, -76, side * 76, -96 + lift); ctx.stroke();
      ctx.fillStyle = body("#d95d39");
      ctx.beginPath(); ctx.ellipse(side * 78, -104 + lift, 19, 24, side * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#12283d";
      ctx.beginPath(); ctx.moveTo(side * 78, -128 + lift); ctx.lineTo(side * 90, -106 + lift); ctx.lineTo(side * 70, -102 + lift); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = body("#8c3b2e"); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-13, -84); ctx.lineTo(-15, -104); ctx.moveTo(13, -84); ctx.lineTo(15, -104); ctx.stroke();
    eye(-15, -108, 5); eye(15, -108, 5);
  } else if (kind === "wraith" || kind === "siren") {
    const main = kind === "wraith" ? "#7fb3b0" : "#9ec7d8";
    const g = ctx.createLinearGradient(0, -180, 0, 0);
    g.addColorStop(0, body(main)); g.addColorStop(1, "rgba(23,82,99,0.15)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(-38 + i * 19 + 9, -16 - (i % 2) * 12, -38 + (i + 1) * 19, 0);
    ctx.quadraticCurveTo(48, -90, 26, -146);
    ctx.quadraticCurveTo(0, -186, -26, -146);
    ctx.quadraticCurveTo(-48, -90, -38, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = body("#eaf4f2");
    ctx.beginPath(); ctx.ellipse(0, -148, 21, 26, 0, 0, Math.PI * 2); ctx.fill();
    if (kind === "siren") {
      ctx.fillStyle = body("#3a7ca5");
      ctx.beginPath(); ctx.ellipse(0, -172, 24, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(-24, -174, 8, 52); ctx.fillRect(16, -174, 8, 52);
      ctx.fillStyle = PAL.gold;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 11, -186 + Math.abs(i) * 3, 4, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = "rgba(18,40,61,0.55)";
      ctx.beginPath(); ctx.ellipse(0, -160, 27, 20, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    }
    eye(-8, -150, 3.6, kind === "wraith" ? "#bfe3d8" : "#175263");
    eye(8, -150, 3.6, kind === "wraith" ? "#bfe3d8" : "#175263");
    ctx.strokeStyle = "#175263"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, -134, 5, kind === "siren" ? 7 : 4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = body(main); ctx.lineWidth = 13;
    const sway = Math.sin(t * 2.6) * 8;
    ctx.beginPath(); ctx.moveTo(-28, -104); ctx.quadraticCurveTo(-62, -84 + sway, -66, -52 + sway); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, -104); ctx.quadraticCurveTo(62, -84 - sway, 66, -52 - sway); ctx.stroke();
  } else if (kind === "eel") {
    ctx.strokeStyle = body("#c97b3f"); ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(-70, -8);
    ctx.bezierCurveTo(-30, -70 + Math.sin(t * 4) * 10, 26, -6, 18, -72);
    ctx.bezierCurveTo(14, -108, -16, -118, -34, -104);
    ctx.stroke();
    ctx.strokeStyle = body("#e8a13a"); ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-66, -12);
    ctx.bezierCurveTo(-28, -66 + Math.sin(t * 4) * 10, 22, -12, 16, -70); ctx.stroke();
    ctx.fillStyle = body("#c97b3f");
    ctx.beginPath(); ctx.ellipse(-40, -102, 24, 17, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 8, -94); ctx.lineTo(-54 + i * 8, -84); ctx.lineTo(-50 + i * 8, -94); ctx.closePath(); ctx.fill(); }
    eye(-46, -108, 4, "#ffd166");
    ctx.strokeStyle = "rgba(244,201,93,0.9)"; ctx.lineWidth = 2.4;
    for (const [sx, sy] of [[-10, -96], [24, -52], [-52, -44]]) {
      ctx.beginPath(); ctx.moveTo(sx, sy - 12); ctx.lineTo(sx - 6, sy); ctx.lineTo(sx + 2, sy); ctx.lineTo(sx - 4, sy + 12); ctx.stroke();
    }
  } else if (kind === "acolyte" || kind === "king") {
    const robe = kind === "king" ? "#4a3a6b" : "#175263";
    ctx.fillStyle = body(robe);
    ctx.beginPath();
    ctx.moveTo(-44, 0); ctx.quadraticCurveTo(-48, -96, -24, -148);
    ctx.quadraticCurveTo(0, -188, 24, -148);
    ctx.quadraticCurveTo(48, -96, 44, 0);
    ctx.quadraticCurveTo(0, -14, -44, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(244,201,93,0.6)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = body(kind === "king" ? "#b9c9c2" : "#d9c49a");
    ctx.beginPath(); ctx.ellipse(0, -150, 20, 25, 0, 0, Math.PI * 2); ctx.fill();
    if (kind === "king") {
      ctx.fillStyle = body("#8fa8a0");
      ctx.beginPath(); ctx.ellipse(0, -128, 17, 20, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.moveTo(-24, -168); ctx.lineTo(-24, -192); ctx.lineTo(-11, -178); ctx.lineTo(0, -198);
      ctx.lineTo(11, -178); ctx.lineTo(24, -192); ctx.lineTo(24, -168); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PAL.coral; ctx.beginPath(); ctx.arc(0, -176, 5, 0, Math.PI * 2); ctx.fill();
      eye(-8, -152, 3.4, "#bfe3d8"); eye(8, -152, 3.4, "#bfe3d8");
    } else {
      ctx.fillStyle = body("#0f3247");
      ctx.beginPath(); ctx.ellipse(0, -164, 27, 19, 0, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
      eye(-8, -150, 3.4, "#7fe0c3"); eye(8, -150, 3.4, "#7fe0c3");
      ctx.strokeStyle = "#7a5a35"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -136, 7, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    }
    // Staff with wave orb
    ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(44, -168); ctx.stroke();
    const orbGlow = ctx.createRadialGradient(43, -182, 3, 43, -182, 42);
    orbGlow.addColorStop(0, "rgba(127,224,195,0.8)"); orbGlow.addColorStop(1, "rgba(127,224,195,0)");
    ctx.fillStyle = orbGlow; ctx.fillRect(0, -226, 88, 88);
    ctx.fillStyle = "#7fe0c3"; ctx.beginPath(); ctx.arc(43, -182, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(43, -182, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = body(robe); ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(24, -112); ctx.quadraticCurveTo(46, -104, 48, -84); ctx.stroke();
  } else if (kind === "golem") {
    ctx.fillStyle = body("#5d6d7a");
    rr(ctx, -52, -96, 104, 96, 18); ctx.fill();
    ctx.fillStyle = body("#4a5a66"); rr(ctx, -52, -96, 104, 30, 18); ctx.fill();
    ctx.fillStyle = body("#6d7f8d"); rr(ctx, -30, -152, 60, 58, 14); ctx.fill();
    ctx.fillStyle = body("#54636f");
    rr(ctx, -88, -92, 34, 78, 15); ctx.fill(); rr(ctx, 54, -92, 34, 78, 15); ctx.fill();
    ctx.beginPath(); ctx.arc(-71, -8, 21, 0, Math.PI * 2); ctx.arc(71, -8, 21, 0, Math.PI * 2); ctx.fill();
    // Barnacles and cracks
    ctx.fillStyle = "#d9c49a";
    for (const [bx, by, br] of [[-38, -78, 7], [30, -58, 6], [-16, -34, 5], [42, -84, 5], [-44, -44, 5]]) {
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8a7a55"; ctx.beginPath(); ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d9c49a";
    }
    ctx.strokeStyle = "rgba(13,27,42,0.6)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-8, -96); ctx.lineTo(4, -70); ctx.lineTo(-4, -48); ctx.lineTo(8, -26); ctx.stroke();
    eye(-14, -128, 5, "#ffd166"); eye(14, -128, 5, "#ffd166");
    ctx.strokeStyle = "#2e3d47"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-16, -106); ctx.lineTo(16, -106); ctx.stroke();
    ctx.fillStyle = "#7fe0c3";
    ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(11, -64); ctx.lineTo(0, -44); ctx.lineTo(-11, -64); ctx.closePath(); ctx.fill();
  } else if (kind === "kraken") {
    ctx.strokeStyle = body("#6d597a"); ctx.lineWidth = 19;
    for (let i = 0; i < 5; i++) {
      const bx = -64 + i * 32, sway = Math.sin(t * 2.4 + i * 1.3) * 13;
      ctx.beginPath(); ctx.moveTo(bx, -34);
      ctx.bezierCurveTo(bx - 26, -6, bx + 30 + sway, -2, bx + 16 + sway, -44 - (i % 2) * 22);
      ctx.stroke();
      ctx.fillStyle = "#d9c49a";
      ctx.beginPath(); ctx.arc(bx + 16 + sway, -44 - (i % 2) * 22, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = body("#6d597a");
    }
    ctx.fillStyle = body("#7d6791");
    ctx.beginPath(); ctx.ellipse(0, -104, 58, 66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body("#6d597a");
    ctx.beginPath(); ctx.ellipse(0, -138, 44, 36, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(242,227,194,0.75)";
    for (const [sx, sy] of [[-34, -150], [22, -162], [40, -118], [-44, -108]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    }
    eye(-21, -112, 8, "#ffd166"); eye(21, -112, 8, "#ffd166");
    ctx.strokeStyle = "#3a2a4a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -76, 17, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.fillStyle = "#fff3d6";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-16 + i * 8, -66); ctx.lineTo(-12 + i * 8, -54); ctx.lineTo(-8 + i * 8, -66); ctx.closePath(); ctx.fill(); }
  } else if (kind === "eater") {
    // A vast head made of torn chart pages, ringed with teeth.
    ctx.strokeStyle = body("#4a3a6b"); ctx.lineWidth = 22;
    for (let i = 0; i < 4; i++) {
      const bx = -84 + i * 56, sway = Math.sin(t * 2 + i * 1.6) * 15;
      ctx.beginPath(); ctx.moveTo(bx, -30);
      ctx.bezierCurveTo(bx - 34, 0, bx + 40 + sway, 2, bx + 22 + sway, -58);
      ctx.stroke();
    }
    const page = ctx.createRadialGradient(-30, -190, 30, 0, -140, 150);
    page.addColorStop(0, body("#e5d3a8")); page.addColorStop(1, body("#b39a68"));
    ctx.fillStyle = page;
    ctx.beginPath(); ctx.ellipse(0, -142, 96, 104, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(90,58,34,0.55)"; ctx.lineWidth = 3; ctx.stroke();
    // Chart lines across the face
    ctx.strokeStyle = "rgba(23,82,99,0.4)"; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(-88, -142 + i * 26);
      ctx.quadraticCurveTo(0, -142 + i * 26 + 14, 88, -142 + i * 26); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(178,58,72,0.65)"; ctx.setLineDash([7, 6]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-80, -216); ctx.quadraticCurveTo(-10, -160, 62, -196); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PAL.blood; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(62, -206); ctx.lineTo(74, -186); ctx.moveTo(74, -206); ctx.lineTo(62, -186); ctx.stroke();
    // Eyes: compass roses
    for (const ex of [-40, 40]) {
      ctx.fillStyle = "#12283d"; ctx.beginPath(); ctx.arc(ex, -178, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.moveTo(ex, -196); ctx.lineTo(ex + 5, -178); ctx.lineTo(ex, -160); ctx.lineTo(ex - 5, -178);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ex - 17, -178); ctx.lineTo(ex, -173); ctx.lineTo(ex + 17, -178); ctx.lineTo(ex, -183);
      ctx.closePath(); ctx.fill();
    }
    // Maw
    const open = 26 + Math.sin(t * 1.8) * 7;
    ctx.fillStyle = "#2b1220";
    ctx.beginPath(); ctx.ellipse(0, -96, 62, open, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    for (let i = 0; i < 9; i++) {
      const tx = -54 + i * 13.5;
      ctx.beginPath(); ctx.moveTo(tx, -96 - open + 4); ctx.lineTo(tx + 6, -96 - open + 22); ctx.lineTo(tx + 12, -96 - open + 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx, -96 + open - 4); ctx.lineTo(tx + 6, -96 + open - 20); ctx.lineTo(tx + 12, -96 + open - 4); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PAL.coral;
    ctx.beginPath(); ctx.ellipse(0, -96 + open * 0.45, 30, open * 0.4, 0, 0, Math.PI); ctx.fill();
  }
  ctx.restore();
}
