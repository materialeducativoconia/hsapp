import { SITE } from "./share";

// Imágenes para redes. Se dibujan en el dispositivo: nada se sube a ningún servidor.
const W = 1080, H = 1350, PAD = 72;
type Group = { label: string; lines: { text: string; color: string }[] };

function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return { brand: v("--brand"), wash: v("--wash"), ink: v("--ink"), muted: v("--muted"), leaf: v("--leaf"), font: getComputedStyle(document.body).fontFamily };
}
type Colors = ReturnType<typeof palette>;

function clip(c: CanvasRenderingContext2D, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  const chars = [...text];
  while (chars.length && c.measureText(chars.join("") + "…").width > max) chars.pop();
  return chars.join("").trimEnd() + "…";
}
function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}

async function card(title: string, subtitle: string, body: (c: CanvasRenderingContext2D, k: Colors, top: number, bottom: number) => void | Promise<void>) {
  const k = palette();
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 32px ${k.font}`, "áñ")));
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = k.wash; c.fillRect(0, 0, W, H);
  c.textBaseline = "alphabetic";
  c.fillStyle = k.brand; c.font = `700 68px ${k.font}`; c.fillText(clip(c, title, W - PAD * 2), PAD, 140);
  c.fillStyle = k.muted; c.font = `400 34px ${k.font}`; c.fillText(clip(c, subtitle, W - PAD * 2), PAD, 196);
  await body(c, k, 240, H - 130);
  c.save(); c.translate(PAD - 8, H - 98); c.scale(1.05, 1.05);
  c.strokeStyle = k.brand; c.lineWidth = 5; c.lineCap = "round"; c.stroke(new Path2D("M32 52V30"));
  c.fillStyle = k.brand; c.fill(new Path2D("M32 36C32 24 23 17 12 17c0 12 8 19 20 19Z"));
  c.globalAlpha = 0.55; c.fill(new Path2D("M32 30c0-9 7-16 19-17 0 11-7 17-19 17Z")); c.restore();
  c.fillStyle = k.brand; c.font = `700 36px ${k.font}`; c.fillText("Homeseed", PAD + 60, H - 52);
  c.font = `600 30px ${k.font}`; c.textAlign = "right"; c.fillText(SITE, W - PAD, H - 52);
  return new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("imagen"))), "image/png"));
}

export function planCard(title: string, subtitle: string, groups: Group[]) {
  return card(title, subtitle, (c, k, top, bottom) => {
    const gap = 28, inner = 32, min = 32, room = bottom - top - inner * 2 - gap * (groups.length - 1);
    // lo más que cabe por grupo; el resto se resume como "y 3 más"
    const rows = (cap: number) => groups.reduce((a, g) => a + Math.min(g.lines.length, cap), 0);
    let cap = Math.max(...groups.map((g) => g.lines.length));
    while (cap > 1 && rows(cap) * min > room) cap--;
    const lh = Math.min(62, room / rows(cap)), size = Math.min(30, Math.round(lh * 0.78));
    box(c, PAD - 24, top, W - (PAD - 24) * 2, rows(cap) * lh + gap * (groups.length - 1) + inner * 2, 36, "#fff");
    let y = top + inner;
    groups.forEach((g, i) => {
      if (i) { c.fillStyle = "rgba(23,33,28,.1)"; c.fillRect(PAD + 16, y - gap / 2, W - PAD * 2 - 32, 2); }
      const base = lh / 2 + size * 0.36;
      c.fillStyle = k.brand; c.font = `700 ${size + 2}px ${k.font}`; c.fillText(g.label, PAD + 16, y + base);
      const over = g.lines.length > cap;
      const shown = over ? g.lines.slice(0, cap - 1) : g.lines;
      for (const l of shown) {
        c.fillStyle = l.color; c.beginPath(); c.arc(PAD + 214, y + lh / 2, 8, 0, 7); c.fill();
        c.fillStyle = k.ink; c.font = `600 ${size}px ${k.font}`; c.fillText(clip(c, l.text, W - PAD * 2 - 260), PAD + 240, y + base);
        y += lh;
      }
      if (over) {
        const n = g.lines.length - shown.length;
        c.fillStyle = k.muted; c.font = `400 ${size}px ${k.font}`; c.fillText(shown.length ? `y ${n} más` : `${n} lecciones`, PAD + 240, y + base); y += lh;
      }
      y += gap;
    });
  });
}

/** Convierte una planta ya dibujada en pantalla en imagen, con sus estilos incluidos. */
async function plantImage(svg: SVGSVGElement, leaf: string) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", "400"); copy.setAttribute("height", "540");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = `.soil{fill:rgba(23,33,28,.1)}.stem{fill:none;stroke:${leaf};stroke-width:3.6;stroke-linecap:round;stroke-dasharray:1 1.2}.leaf{fill:${leaf}}`;
  copy.prepend(style);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  return img;
}

export function gardenCard(title: string, subtitle: string, plants: { svg: SVGSVGElement; name: string; note: string }[], stats: [string, string][]) {
  return card(title, subtitle, async (c, k, top, bottom) => {
    const x0 = PAD - 24, w = W - x0 * 2, statH = 170, h = bottom - top - statH - 24;
    box(c, x0, top, w, h, 36, "#fff");
    const n = plants.length, cols = n <= 3 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4, lines = Math.ceil(n / cols);
    const cw = w / cols, ch = (h - 40) / lines, size = Math.min(cw * 0.8, (ch - 100) / 1.35);
    const images = await Promise.all(plants.map((p) => plantImage(p.svg, k.leaf)));
    c.textAlign = "center";
    plants.forEach((p, i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      const cx = x0 + (w - inRow * cw) / 2 + (i % cols) * cw + cw / 2;
      const y = top + 20 + row * ch + (ch - size * 1.35 - 90) / 2;
      c.drawImage(images[i], cx - size / 2, y, size, size * 1.35);
      c.fillStyle = k.ink; c.font = `600 30px ${k.font}`; c.fillText(clip(c, p.name, cw - 24), cx, y + size * 1.35 + 40);
      c.fillStyle = k.muted; c.font = `400 26px ${k.font}`; c.fillText(p.note, cx, y + size * 1.35 + 76);
    });
    const sw = w / stats.length, sy = top + h + 24;
    box(c, x0, sy, w, statH, 36, k.brand);
    stats.forEach(([label, value], i) => {
      const cx = x0 + sw * i + sw / 2;
      c.fillStyle = "#fff"; c.font = `700 52px ${k.font}`; c.fillText(clip(c, value, sw - 20), cx, sy + 86);
      c.font = `400 28px ${k.font}`; c.fillText(label, cx, sy + 128);
    });
    c.textAlign = "left";
  });
}
