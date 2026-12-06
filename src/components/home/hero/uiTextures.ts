import * as THREE from "three";
import type { UiPalette } from "./palette";

/**
 * The hero's screens are drawn as real 2D UI on canvases (using the page's
 * own font), then used as textures. The app is a fictional, unbranded
 * operations app for a service business: bookings, approvals, reminders.
 * It is labelled "Illustrative interface" in the DOM and names no client.
 */

let fontFamily = "system-ui, sans-serif";

export function resolveUiFont() {
  if (typeof document === "undefined") return;
  const el = document.querySelector(".cz-home") ?? document.documentElement;
  const value = getComputedStyle(el).getPropertyValue("--font-sans").trim();
  if (value) fontFamily = `${value}, system-ui, sans-serif`;
}

function font(weight: number, size: number) {
  return `${weight} ${size}px ${fontFamily}`;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRR(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRR(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, stroke: string, lw = 2) {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, weight: number, size: number, color: string, align: CanvasTextAlign = "left") {
  ctx.font = font(weight, size);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}

function chip(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, fg: string, bg: string, size = 22, alignRight = false) {
  ctx.font = font(600, size);
  const w = ctx.measureText(label).width + size * 1.3;
  const h = size * 1.7;
  const left = alignRight ? x - w : x;
  fillRR(ctx, left, y, w, h, h / 2, bg);
  // status dot
  ctx.beginPath();
  ctx.arc(left + size * 0.62, y + h / 2, size * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = fg;
  ctx.fill();
  text(ctx, label, left + size * 0.95, y + h / 2 + size * 0.36, 600, size, fg);
  return w;
}

function check(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string, lw: number) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.5, cy);
  ctx.lineTo(cx - s * 0.12, cy + s * 0.38);
  ctx.lineTo(cx + s * 0.55, cy - s * 0.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

/** The fictional app's mark: a calendar tile, not any real product's icon. */
function appMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ui: UiPalette) {
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, "#14fbc3");
  g.addColorStop(0.55, "#24fafb");
  g.addColorStop(1, "#4abafc");
  fillRR(ctx, x, y, s, s, s * 0.26, g as unknown as string);
  fillRR(ctx, x + s * 0.22, y + s * 0.26, s * 0.56, s * 0.5, s * 0.08, "rgba(6,20,17,0.88)");
  fillRR(ctx, x + s * 0.22, y + s * 0.26, s * 0.56, s * 0.12, s * 0.06, "rgba(6,20,17,1)");
  check(ctx, x + s * 0.5, y + s * 0.53, s * 0.26, ui.signal === "#3cf0c0" ? "#3cf0c0" : "#5ff5cf", s * 0.06);
}

function makeTexture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/* ------------------------------------------------------------------ */
/* Phone screen                                                        */
/* ------------------------------------------------------------------ */

const BOOKINGS = [
  { time: "09:00", title: "Site visit", meta: "45 min · Team A", status: "done" },
  { time: "10:30", title: "Consultation", meta: "30 min · New client", status: "pending" },
  { time: "12:15", title: "Follow-up call", meta: "15 min · Returning", status: "booked" },
  { time: "14:00", title: "Installation", meta: "2 h · Team B", status: "booked" },
  { time: "16:30", title: "Quote review", meta: "20 min · New client", status: "booked" },
] as const;

export interface PhoneScreen {
  texture: THREE.CanvasTexture;
  /** 0 = request awaiting approval, 1 = approved, with confirmation toast. */
  draw: (state: number) => void;
}

export function createPhoneScreen(ui: UiPalette): PhoneScreen {
  const W = 640;
  const H = 1386;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  const texture = makeTexture(c);

  const draw = (state: number) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ui.bg;
    ctx.fillRect(0, 0, W, H);

    // subtle top light
    const glow = ctx.createRadialGradient(W * 0.2, -80, 10, W * 0.2, -80, 700);
    glow.addColorStop(0, ui.signalSoft);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 600);

    // status bar
    text(ctx, "9:41", 64, 66, 600, 28, ui.text);
    for (let i = 0; i < 4; i++) fillRR(ctx, W - 160 + i * 12, 58 - i * 6, 8, 10 + i * 6, 2, ui.text);
    strokeRR(ctx, W - 98, 42, 44, 24, 7, ui.text, 2.5);
    fillRR(ctx, W - 94, 46, 30, 16, 4, ui.text);
    // dynamic island
    fillRR(ctx, W / 2 - 92, 30, 184, 52, 26, "#000");

    // header
    text(ctx, "Tuesday 8 December", 48, 160, 500, 26, ui.muted);
    text(ctx, "Today", 48, 222, 700, 62, ui.text);
    // avatar stack placeholder (initials)
    ctx.beginPath();
    ctx.arc(W - 82, 196, 34, 0, Math.PI * 2);
    ctx.fillStyle = ui.cardAlt;
    ctx.fill();
    text(ctx, "OP", W - 82, 206, 700, 24, ui.muted, "center");

    // segmented control
    fillRR(ctx, 48, 262, W - 96, 64, 32, ui.card);
    fillRR(ctx, 54, 268, (W - 108) / 3, 52, 26, ui.cardAlt);
    const seg = ["Bookings", "Requests", "Team"];
    seg.forEach((s, i) => {
      const cx = 54 + ((W - 108) / 3) * (i + 0.5);
      text(ctx, s, cx, 303, i === 0 ? 650 : 500, 24, i === 0 ? ui.text : ui.muted, "center");
    });

    // summary tiles
    const tiles = [
      { k: state > 0.5 ? "6" : "5", l: "Booked" },
      { k: state > 0.5 ? "1" : "2", l: "To approve" },
      { k: "3", l: "Reminders" },
    ];
    const tw = (W - 96 - 32) / 3;
    tiles.forEach((t, i) => {
      const x = 48 + i * (tw + 16);
      fillRR(ctx, x, 352, tw, 128, 22, ui.card);
      text(ctx, t.k, x + 22, 424, 700, 50, i === 1 && state <= 0.5 ? ui.amber : ui.text);
      text(ctx, t.l, x + 22, 460, 500, 22, ui.muted);
    });

    // list
    text(ctx, "Schedule", 48, 540, 650, 28, ui.text);
    text(ctx, "See all", W - 48, 540, 600, 24, ui.signal, "right");

    let y = 566;
    BOOKINGS.forEach((b) => {
      const isPending = b.status === "pending";
      const approved = isPending && state > 0.5;
      const h = isPending ? 176 : 126;
      const bg = isPending ? (approved ? ui.signalSoft : ui.amberSoft) : ui.card;
      fillRR(ctx, 48, y, W - 96, h, 24, bg);
      if (isPending) strokeRR(ctx, 48, y, W - 96, h, 24, approved ? ui.signal : ui.amber, 2);
      text(ctx, b.time, 76, y + 54, 650, 26, ui.text);
      text(ctx, b.title, 186, y + 54, 650, 28, ui.text);
      text(ctx, b.meta, 186, y + 92, 500, 22, ui.muted);
      if (b.status === "done") chip(ctx, "Completed", W - 72, y + 28, ui.muted, ui.cardAlt, 20, true);
      else if (b.status === "booked") chip(ctx, "Booked", W - 72, y + 28, ui.signal, ui.signalSoft, 20, true);
      else chip(ctx, approved ? "Confirmed" : "Needs approval", W - 72, y + 28, approved ? ui.signal : ui.amber, ui.bg, 20, true);
      if (isPending) {
        if (approved) {
          text(ctx, "Confirmation and reminder sent", 186, y + 140, 500, 22, ui.signal);
        } else {
          fillRR(ctx, 186, y + 112, 150, 46, 23, ui.text);
          text(ctx, "Approve", 261, y + 143, 650, 22, ui.bg, "center");
          strokeRR(ctx, 350, y + 112, 150, 46, 23, ui.line, 2);
          text(ctx, "Reschedule", 425, y + 143, 600, 22, ui.muted, "center");
        }
      }
      y += h + 16;
    });

    // tab bar
    fillRR(ctx, 0, H - 150, W, 150, 0, ui.chrome);
    ctx.fillStyle = ui.line;
    ctx.fillRect(0, H - 150, W, 2);
    const tabs = ["Today", "Calendar", "Clients", "Reports"];
    tabs.forEach((t, i) => {
      const cx = (W / tabs.length) * (i + 0.5);
      fillRR(ctx, cx - 18, H - 124, 36, 30, 8, i === 0 ? ui.signal : ui.line);
      text(ctx, t, cx, H - 66, i === 0 ? 650 : 500, 20, i === 0 ? ui.text : ui.muted, "center");
    });
    fillRR(ctx, W / 2 - 100, H - 26, 200, 8, 4, ui.text);

    texture.needsUpdate = true;
  };

  draw(0);
  return { texture, draw };
}

/* ------------------------------------------------------------------ */
/* Cards that leave the screen                                          */
/* ------------------------------------------------------------------ */

export function createNotificationCard(ui: UiPalette) {
  const W = 880;
  const H = 236;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  fillRR(ctx, 0, 0, W, H, 56, ui.card);
  strokeRR(ctx, 1, 1, W - 2, H - 2, 56, ui.line, 2);
  appMark(ctx, 36, 50, 136, ui);
  text(ctx, "Booking confirmed", 204, 102, 700, 44, ui.text);
  text(ctx, "Consultation, Thursday 10:30. Reminder scheduled.", 204, 156, 500, 30, ui.muted);
  text(ctx, "now", W - 44, 92, 500, 28, ui.muted, "right");
  return makeTexture(c);
}

export function createBookingCard(ui: UiPalette) {
  const W = 640;
  const H = 520;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  fillRR(ctx, 0, 0, W, H, 48, ui.card);
  strokeRR(ctx, 1, 1, W - 2, H - 2, 48, ui.line, 2);
  text(ctx, "December", 44, 82, 650, 34, ui.text);
  text(ctx, "Week 50", W - 44, 82, 500, 26, ui.muted, "right");
  const days = ["M", "T", "W", "T", "F"];
  const dates = ["7", "8", "9", "10", "11"];
  const cw = (W - 88) / 5;
  days.forEach((d, i) => {
    const x = 44 + i * cw;
    const active = i === 3;
    if (active) fillRR(ctx, x + 6, 108, cw - 12, 116, 26, ui.signal);
    text(ctx, d, x + cw / 2, 150, 600, 24, active ? ui.bg : ui.muted, "center");
    text(ctx, dates[i] ?? "", x + cw / 2, 200, 700, 38, active ? ui.bg : ui.text, "center");
  });
  fillRR(ctx, 44, 260, W - 88, 200, 28, ui.cardAlt);
  fillRR(ctx, 44, 260, 10, 200, 5, ui.signal);
  text(ctx, "10:30 to 11:00", 82, 318, 650, 30, ui.text);
  text(ctx, "Consultation", 82, 362, 500, 28, ui.muted);
  chip(ctx, "Confirmed", 82, 392, ui.signal, ui.signalSoft, 24);
  return makeTexture(c);
}

/* ------------------------------------------------------------------ */
/* Connected system (revealed on scroll)                               */
/* ------------------------------------------------------------------ */

export function createBrowserPanel(ui: UiPalette) {
  const W = 1280;
  const H = 800;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  fillRR(ctx, 0, 0, W, H, 28, ui.bg);
  // chrome
  fillRR(ctx, 0, 0, W, 64, 28, ui.chrome);
  ctx.fillStyle = ui.chrome;
  ctx.fillRect(0, 36, W, 28);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(36 + i * 28, 32, 9, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  fillRR(ctx, W / 2 - 240, 16, 480, 32, 16, ui.card);
  text(ctx, "Operations · Overview", W / 2, 39, 500, 18, ui.muted, "center");
  // sidebar
  ctx.fillStyle = ui.chrome;
  ctx.fillRect(0, 64, 220, H - 64);
  appMark(ctx, 28, 92, 44, ui);
  text(ctx, "Operations", 84, 122, 650, 20, ui.text);
  ["Overview", "Bookings", "Approvals", "Clients", "Staff", "Automations", "Settings"].forEach((s, i) => {
    if (i === 0) fillRR(ctx, 16, 158 + i * 50, 188, 40, 10, ui.cardAlt);
    text(ctx, s, 40, 184 + i * 50, i === 0 ? 650 : 500, 18, i === 0 ? ui.text : ui.muted);
  });
  // header
  text(ctx, "This week", 260, 124, 700, 34, ui.text);
  chip(ctx, "Live", W - 40, 96, ui.signal, ui.signalSoft, 18, true);
  // tiles
  const tiles: [string, string][] = [
    ["Bookings", "Mon to Fri"],
    ["Approvals", "Awaiting review"],
    ["Reminders", "Sent automatically"],
  ];
  const tw = (W - 260 - 40 - 32) / 3;
  tiles.forEach(([a, b], i) => {
    const x = 260 + i * (tw + 16);
    fillRR(ctx, x, 152, tw, 116, 16, ui.card);
    text(ctx, a, x + 20, 190, 650, 20, ui.text);
    text(ctx, b, x + 20, 218, 500, 16, ui.muted);
    // small sparkline
    ctx.beginPath();
    for (let k = 0; k < 12; k++) {
      const px = x + 20 + k * ((tw - 40) / 11);
      const py = 252 - Math.abs(Math.sin(k * 0.9 + i * 1.7)) * 16 - k * 0.6;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = i === 1 ? ui.amber : ui.signal;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  // chart
  fillRR(ctx, 260, 288, W - 300, 300, 16, ui.card);
  text(ctx, "Bookings by day", 284, 326, 650, 20, ui.text);
  const bars = [0.42, 0.58, 0.5, 0.76, 0.64, 0.3, 0.22];
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const bw = (W - 300 - 80) / bars.length;
  bars.forEach((v, i) => {
    const x = 300 + i * bw;
    const h = v * 200;
    const g = ctx.createLinearGradient(0, 560 - h, 0, 560);
    g.addColorStop(0, i === 3 ? ui.signal : ui.cyan);
    g.addColorStop(1, ui.cardAlt);
    fillRR(ctx, x + bw * 0.2, 556 - h, bw * 0.6, h, 8, g as unknown as string);
    text(ctx, labels[i] ?? "", x + bw / 2, 580, 500, 15, ui.muted, "center");
  });
  // table
  fillRR(ctx, 260, 608, W - 300, 160, 16, ui.card);
  ([["Consultation", "Thu 10:30", "Confirmed"], ["Installation", "Thu 14:00", "Booked"], ["Quote review", "Fri 09:15", "Needs approval"]] as [string, string, string][]).forEach(([a, b, s], i) => {
    const y = 648 + i * 42;
    text(ctx, a, 284, y, 600, 18, ui.text);
    text(ctx, b, 560, y, 500, 18, ui.muted);
    chip(ctx, s, W - 64, y - 22, s === "Needs approval" ? ui.amber : ui.signal, s === "Needs approval" ? ui.amberSoft : ui.signalSoft, 15, true);
  });
  return makeTexture(c);
}

export function createModuleLabel(ui: UiPalette, title: string, sub: string) {
  const W = 560;
  const H = 160;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  fillRR(ctx, 0, 0, W, H, 28, ui.card);
  strokeRR(ctx, 1, 1, W - 2, H - 2, 28, ui.line, 2);
  ctx.beginPath();
  ctx.arc(56, H / 2, 14, 0, Math.PI * 2);
  ctx.fillStyle = ui.signal;
  ctx.fill();
  text(ctx, title, 96, 72, 700, 36, ui.text);
  text(ctx, sub, 96, 114, 500, 24, ui.muted);
  return makeTexture(c);
}

/** Soft radial glow for the back of the portal tunnel. */
export function createGlowTexture(inner: string, outer: string) {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(S / 2, S * 0.42, 4, S / 2, S / 2, S * 0.62);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fine plaster grain used as a bump map on the wall (procedural, no download). */
export function createGrainTexture() {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < S * S; i++) {
    const v = 118 + rnd() * 20 + (rnd() > 0.985 ? 40 : 0);
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}
