import { body as bodyFont, display as displayFont } from "@/lib/fonts";
/**
 * Layout + drawing for the glass hero.
 *
 * One function computes every text/button position in "block" pixels (origin at
 * the block's top-left, y down). The same list is painted onto the canvas that is
 * printed on the shards and rendered as a transparent DOM layer on top, so the
 * two always line up.
 */

// The generated family names from `next/font` (see lib/fonts.ts). The hero prints its text into a
// canvas, and `ctx.font` takes a family string — a CSS variable means nothing to it — so these
// have to be the real names rather than `var(--display)`.
export const DISPLAY = displayFont.style.fontFamily;
export const BODY = bodyFont.style.fontFamily;

// Canvas and WebGL need resolved colours, including when the theme changes.
export function heroPalette() {
  const style = getComputedStyle(document.documentElement);
  const read = (key: string) => style.getPropertyValue("--" + key).trim();
  return {
    bg: read("bg"), glass: read("surface"), exposure: Number(read("hero-exposure")), ink: read("ink"), muted: read("muted"),
    lime: read("lime"), purple: read("purple"), onLime: read("on-lime"), onPurple: read("on-purple"),
    link: read("link"),
  };
}

export interface Item {
  id: string;
  kind: "text" | "pill" | "link" | "mark" | "dot";
  group: "eyebrow" | "h1" | "sub" | "cta" | "foot" | "nav";
  text: string;
  /** Left edge (or right edge when align is "right"), block px. */
  x: number;
  /** Vertical centre of the line box, block px. */
  cy: number;
  w: number;
  h: number;
  size: number;
  weight: number;
  family: string;
  /** Letter spacing in em. */
  tracking: number;
  fill: string;
  hoverFill?: string;
  labelColor?: string;
  align: "left" | "right";
  href?: string;
  /**
   * Height of the link's tap area in px, centred on the text.
   *
   * These boxes are exactly as tall as their own glyphs — around 13px — because the canvas prints
   * the same words at the same size and the two have to line up. A finger needs about 44px, so the
   * hit area is grown instead of the box, by a `::after` that takes no space and moves nothing.
   * It is set here rather than in CSS because only the layout knows how much room there is: when
   * the links drop to a second row the two rows are only ~33px apart, and a flat 44px band would
   * have the row below stealing taps from the account link above it.
   */
  hit?: number;
}

export interface Layout {
  W: number;
  H: number;
  portrait: boolean;
  /** Block top-left on screen, px. */
  bx: number;
  by: number;
  bw: number;
  bh: number;
  navH: number;
  /** Panel top inside the block, px. */
  panelY: number;
  pw: number;
  ph: number;
  S: number;
  items: Item[];
  palette: ReturnType<typeof heroPalette>;
  facets: { color: string; points: number[][] }[];
}

export interface Content {
  navLinks: { label: string; href: string }[];
  account: { label: string; href: string };
}

let measureCtx: CanvasRenderingContext2D | null = null;
function ctx2d() {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  return measureCtx!;
}

export const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`;

function setSpacing(c: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

export function measure(text: string, weight: number, size: number, family: string, tracking = 0) {
  const c = ctx2d();
  c.font = font(weight, size, family);
  setSpacing(c, tracking * size);
  const w = c.measureText(text).width;
  setSpacing(c, 0);
  return w;
}

/**
 * How far a line box's baseline sits below its vertical centre, for a line box of
 * `line-height: 1` — the same figure `drawText` puts the text on, so anything lined up with this
 * lands on the baseline in both the canvas and the DOM layer.
 */
export function baselineDrop(weight: number, size: number, family: string) {
  const c = ctx2d();
  c.font = font(weight, size, family);
  const m = c.measureText("n");
  const a = m.fontBoundingBoxAscent ?? size * 0.8;
  const d = m.fontBoundingBoxDescent ?? size * 0.2;
  return (a - d) / 2;
}

function wrap(text: string, maxW: number, weight: number, size: number, family: string) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, weight, size, family) > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export const COPY = {
  eyebrow: "THE CREATOR ECONOMY OF INDIA",
  h1: ["Create it", "today."],
  sub: [
    "Verified videographers, editors and influencers across India.",
    "Same-day services, fixed prices, paid safely through Srijan.",
  ],
  cta: { label: "Join as creator", href: "/join" },
  cta2: { label: "Join as brand", href: "/login" },
  footL: "© Srijan · Made in India",
};

export function computeLayout(W: number, H: number, content: Content, palette: Layout["palette"]): Layout {
  const { ink, muted, lime, purple, onLime, onPurple, link } = palette;
  const phone = W < 640;
  const portrait = H > W;
  const mx = phone ? 16 : W * 0.055;
  const my = phone ? 16 : H * 0.085;
  const bw = W - 2 * mx;
  const bh = H - 2 * my;
  const S = bw / 1730;
  // Text scale: the reference scale on desktop, a readable floor on small screens.
  const T = portrait ? Math.max(S, bw / 620) : Math.max(S, 0.6);
  const px = (n: number, min: number) => Math.max(n * T, min);

  // Nav links sit centred between brand and account; when that row is too tight
  // (phones) they drop to a second row of the nav slab instead of disappearing.
  const navPad = px(40, 18);
  const markSize = px(24, 18);
  const brandX = navPad + markSize + px(12, 8);
  const brandSize = px(26, 20);
  const brandW = measure("srijan", 800, brandSize, DISPLAY, -0.03);
  // The full stop after the wordmark, same as the header logo on every other page.
  const dotSize = Math.max(brandSize * 0.27, 5);
  const dotGap = Math.max(brandSize * 0.18, 4);
  const brandEnd = brandX + brandW + dotGap + dotSize;
  const accountSize = px(15, 13);
  const accountW = measure(content.account.label, 700, accountSize, BODY);
  const linkSize = px(15, 13);
  const linkPad = phone ? 10 : px(16, 12);
  const linkWs = content.navLinks.map((l) => measure(l.label, 600, linkSize, BODY) + 2 * linkPad);
  const linkGap = (n: number) => linkWs.reduce((a, b) => a + b, 0) + n * (linkWs.length - 1);
  const inlineGap = px(16, 10);
  const inlineX = Math.max(brandEnd + px(64, 24), bw / 2 - linkGap(inlineGap) / 2);
  const inline = inlineX + linkGap(inlineGap) < bw - navPad - accountW - px(32, 16);
  // Keep For brands and Join as creator together when the four pills need two rows.
  const split = linkGap(inlineGap) > bw - 16;
  const navH = split ? 142 : Math.max(bh * 0.108, 56) + (inline ? 0 : linkSize * 2.4);
  const navCy = split ? 25 : inline ? navH / 2 : navH * 0.34;
  // 44px where there is room for it. On a second row the gap between the two rows is the limit:
  // bands that met would hand a tap to whichever link is painted last, not the one under the
  // finger. See `Item.hit`.
  const navHit = inline || split ? 44 : Math.min(44, Math.floor(navH * (0.72 - 0.34)) - 2);
  const panelY = navH + 14;
  const pw = bw;
  const ph = bh - panelY;

  const items: Item[] = [];
  const text = (it: Omit<Item, "w" | "h" | "align"> & { align?: Item["align"] }): Item => {
    const w = measure(it.text, it.weight, it.size, it.family, it.tracking);
    const item: Item = { align: "left", ...it, w, h: it.size };
    items.push(item);
    return item;
  };

  // ── Nav slab ────────────────────────────────────────────
  items.push({
    id: "mark", kind: "mark", group: "nav", text: "", x: navPad, cy: navCy, w: markSize, h: markSize,
    size: markSize, weight: 800, family: DISPLAY, tracking: 0, fill: purple, align: "left", href: "/", hit: navHit,
  });
  text({
    id: "brand", kind: "link", group: "nav", text: "srijan", x: brandX, cy: navCy,
    size: brandSize, weight: 800, family: DISPLAY, tracking: -0.03, fill: ink, href: "/", hit: navHit,
  });
  // Sits on the wordmark's baseline, like the full stop it is: the dot's bottom edge and the foot
  // of the "n" are the same line.
  items.push({
    id: "brand-dot", kind: "dot", group: "nav", text: "", x: brandX + brandW + dotGap,
    cy: navCy + baselineDrop(800, brandSize, DISPLAY) - dotSize / 2,
    w: dotSize, h: dotSize, size: dotSize, weight: 400, family: DISPLAY, tracking: 0, fill: ink, align: "left",
  });
  text({
    id: "account", kind: "link", group: "nav", text: content.account.label, x: bw - navPad, cy: navCy,
    size: accountSize, weight: 700, family: BODY, tracking: 0, fill: ink, hoverFill: link,
    href: content.account.href, align: "right", hit: navHit,
  });
  {
    const columnW = Math.min((bw - 24 - inlineGap) / 2, 160);
    let x = inline ? inlineX : (bw - linkGap(inlineGap)) / 2;
    content.navLinks.forEach((l, i) => {
      const isLime = l.href === "/book" || l.href === "/join";
      const cy = split ? navCy + (1 + Math.floor(i / 2)) * navHit : inline ? navCy : navH * 0.72;
      if (split) x = bw / 2 + (i % 2 ? inlineGap / 2 : -columnW - inlineGap / 2);
      items.push({
        id: `nav-${i}`, kind: "pill", group: "nav", text: l.label, x, cy, size: linkSize, weight: 600, family: BODY,
        w: split ? columnW : linkWs[i], h: split ? 36 : Math.min(navHit, px(38, 30)), align: "left",
        tracking: 0, fill: isLime ? lime : purple, labelColor: isLime ? onLime : onPurple,
        href: l.href, hit: navHit,
      });
      x += linkWs[i] + inlineGap;
    });
  }

  // ── Panel ───────────────────────────────────────────────
  const pad = phone ? 24 : px(76, 22);
  const maxW = pw - 2 * pad;
  let y = panelY + ph * (portrait ? 0.07 : 0.135);
  const firstContent = items.length;

  // Largest size ≤ `size` at which `line` fits in maxW (canvas text widths scale linearly with size).
  const fit = (line: string, size: number, weight: number, family: string, tracking: number) =>
    Math.min(size, (size * maxW) / measure(line, weight, size, family, tracking));

  const eyebrowSize = fit(COPY.eyebrow, px(11, 10), 600, BODY, 0.2);
  text({
    id: "eyebrow", kind: "text", group: "eyebrow", text: COPY.eyebrow, x: pad, cy: y, size: eyebrowSize,
    weight: 600, family: BODY, tracking: 0.2, fill: muted,
  });

  const hs = Math.min(
    portrait ? Math.min(pw * 0.15, ph * 0.1) : Math.min(pw * 0.078, ph * 0.2),
    // 4% slack for the leftward nudge below and glyph overhang.
    ...COPY.h1.map((line) => ((100 * maxW) / measure(line, 800, 100, DISPLAY, -0.035)) * 0.96),
  );
  y += eyebrowSize / 2 + px(26, 14) + hs / 2;
  COPY.h1.forEach((line, i) => {
    text({
      id: `h1-${i}`, kind: "text", group: "h1", text: line, x: pad - hs * 0.04, cy: y, size: hs, weight: 800,
      family: DISPLAY, tracking: -0.035, fill: ink,
    });
    y += hs * 0.97;
  });

  const subSize = px(17, 14);
  const subLh = subSize * 1.55;
  y += -hs * 0.97 + hs / 2 + px(34, 18) + subLh / 2;
  const subLines = COPY.sub.flatMap((l) => wrap(l, maxW, 400, subSize, BODY));
  subLines.forEach((line, i) => {
    text({
      id: `sub-${i}`, kind: "text", group: "sub", text: line, x: pad, cy: y, size: subSize, weight: 400,
      family: BODY, tracking: 0, fill: muted,
    });
    y += subLh;
  });

  const btnH = px(46, 40);
  const btnSize = px(15, 14);
  y += -subLh + subLh / 2 + px(36, 22) + btnH / 2;
  const pillW = measure(COPY.cta.label, 700, btnSize, BODY) + (phone ? 32 : px(48, 36));
  items.push({
    id: "cta", kind: "pill", group: "cta", text: COPY.cta.label, x: pad, cy: y, w: pillW, h: btnH, size: btnSize,
    weight: 700, family: BODY, tracking: 0.01, fill: lime, labelColor: onLime, align: "left",
    href: COPY.cta.href,
  });
  // The second button sits beside the first, or under it when the row would overflow.
  const ctaGap = phone ? 12 : px(16, 12);
  const pill2W = measure(COPY.cta2.label, 700, btnSize, BODY) + (phone ? 32 : px(48, 36));
  const beside = pillW + ctaGap + pill2W <= maxW;
  items.push({
    id: "cta2", kind: "pill", group: "cta", text: COPY.cta2.label, x: beside ? pad + pillW + ctaGap : pad,
    cy: beside ? y : y + btnH + ctaGap, w: pill2W, h: btnH, size: btnSize,
    weight: 700, family: BODY, tracking: 0.01, fill: purple, labelColor: onPurple, align: "left",
    href: COPY.cta2.href,
  });

  // Count the buttons towards the two 10% accents. Share the remaining
  // colour equally along the free edge, keeping it clear of the copy.
  const buttonArea = items.reduce((sum, it) => sum + (it.kind === "pill" ? it.w * it.h : 0), 0);
  const area = Math.max(0, W * H * 0.2 - buttonArea);
  const copy = items.slice(firstContent);
  const top = Math.min(...copy.map((it) => it.cy - it.h / 2));
  const bottom = Math.max(...copy.map((it) => it.cy + it.h / 2));
  const right = Math.max(...copy.map((it) => it.x + it.w));
  const width = Math.max(0, Math.min(area / ph, pw - right - pad));
  const height = Math.max(0, Math.min(area / pw, bh - bottom - 56));
  const side = width * ph >= height * pw;
  const facets = side ? [
    { color: lime, points: [[pw - width, panelY], [pw, panelY], [pw, bh]] },
    { color: purple, points: [[pw - width, panelY], [pw, bh], [pw - width, bh]] },
  ] : [
    { color: purple, points: [[0, bh - height], [pw, bh - height], [pw, bh]] },
    { color: lime, points: [[0, bh - height], [pw, bh], [0, bh]] },
  ];

  const footSize = px(11, 10);
  const footCy = bh - (side ? 0 : height) - px(38, 22);
  if (portrait) {
    const dy = (panelY + footCy - top - bottom) / 2;
    if (dy > 0) copy.forEach((it) => (it.cy += dy));
  }
  text({
    id: "foot-l", kind: "text", group: "foot", text: COPY.footL, x: phone ? 56 : pad, cy: footCy, size: footSize, weight: 500,
    family: BODY, tracking: 0.02, fill: muted,
  });

  return { palette, facets, W, H, portrait, bx: mx, by: my, bw, bh, navH, panelY, pw, ph, S, items };
}

// ── Canvas painting ───────────────────────────────────────

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawText(c: CanvasRenderingContext2D, it: Item, fill: string, x: number) {
  c.font = font(it.weight, it.size, it.family);
  setSpacing(c, it.tracking * it.size);
  const m = c.measureText(it.text);
  const a = m.fontBoundingBoxAscent ?? it.size * 0.8;
  const d = m.fontBoundingBoxDescent ?? it.size * 0.2;
  // Same baseline the DOM puts a line-height:1 line box on.
  const base = it.cy + (a - d) / 2;
  c.fillStyle = fill;
  c.fillText(it.text, x, base);
  setSpacing(c, 0);
  return base;
}

/** Paints the whole block (nav + panel) into `canvas` at `scale` px per block px. */
export function drawPage(canvas: HTMLCanvasElement, L: Layout, hover: string | null, scale: number) {
  const w = Math.round(L.bw * scale);
  const h = Math.round(L.bh * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.textBaseline = "alphabetic";

  for (const { color, points } of L.facets) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.fill();
  }

  for (const it of L.items) {
    const on = hover === it.id;
    const x = it.align === "right" ? it.x - it.w : it.x;
    if (it.kind === "mark") {
      c.fillStyle = it.fill;
      roundRect(c, x, it.cy - it.h / 2, it.w, it.h, it.w * 0.28);
      c.fill();
      continue;
    }
    if (it.kind === "dot") {
      c.fillStyle = it.fill;
      c.beginPath();
      c.arc(x + it.w / 2, it.cy, it.w / 2, 0, Math.PI * 2);
      c.fill();
      continue;
    }
    if (it.kind === "pill") {
      c.fillStyle = it.fill;
      c.filter = on ? "brightness(0.93)" : "none";
      roundRect(c, x, it.cy - it.h / 2, it.w, it.h, it.h / 2);
      c.fill();
      c.filter = "none";
      const label: Item = { ...it, w: measure(it.text, it.weight, it.size, it.family, it.tracking) };
      drawText(c, label, it.labelColor!, x + (it.w - label.w) / 2);
      continue;
    }
    const fill = on && it.hoverFill ? it.hoverFill : it.fill;
    drawText(c, it, fill, x);
  }
}
