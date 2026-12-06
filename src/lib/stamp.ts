import type { Profile, StampDesign, StampShape } from "../types";

export interface SizePreset {
  label: string;
  desc: string;
  w: number;
  h: number;
}

export const STAMP_SIZES: Record<StampShape, SizePreset[]> = {
  rect: [
    { label: "48 × 18 mm", desc: "Compact", w: 48, h: 18 },
    { label: "58 × 22 mm", desc: "Invoice standard", w: 58, h: 22 },
    { label: "70 × 25 mm", desc: "Large / TIN", w: 70, h: 25 },
  ],
  round: [
    { label: "35 mm", desc: "Small", w: 35, h: 35 },
    { label: "40 mm", desc: "Standard", w: 40, h: 40 },
    { label: "45 mm", desc: "Director", w: 45, h: 45 },
  ],
  oval: [
    { label: "45 × 30 mm", desc: "Standard", w: 45, h: 30 },
    { label: "55 × 35 mm", desc: "Large", w: 55, h: 35 },
    { label: "60 × 40 mm", desc: "Corporate", w: 60, h: 40 },
  ],
};

export const INK_COLOURS = [
  { name: "Official blue", value: "#1e3a8a" },
  { name: "Royal blue", value: "#1d4ed8" },
  { name: "Carbon black", value: "#111827" },
  { name: "Crimson red", value: "#b91c1c" },
  { name: "Emerald green", value: "#15803d" },
  { name: "Deep purple", value: "#6d28d9" },
];

const FONT = "'Plus Jakarta Sans Variable', Arial, sans-serif";

export function currentSize(design: StampDesign): SizePreset {
  const sizes = STAMP_SIZES[design.shape];
  const index = Math.min(Math.max(design.sizeIndex, 0), sizes.length - 1);
  return sizes[index];
}

export function regLabelOf(profile: Profile): string {
  return profile.regLabel === "Custom…"
    ? profile.regLabelCustom.trim()
    : profile.regLabel.trim();
}

export function contactLineOf(profile: Profile): string {
  const parts: string[] = [];
  if (profile.phone.trim()) parts.push(`Tel: ${profile.phone.trim()}`);
  if (profile.tin.trim()) parts.push(`TIN: ${profile.tin.trim()}`);
  if (parts.length === 0 && profile.email.trim()) parts.push(profile.email.trim());
  return parts.join("  |  ");
}

export function endorsementOf(design: StampDesign): string {
  if (design.endorsement === "CUSTOM") return design.endorsementCustom.trim();
  return design.endorsement;
}

function formatText(value: string, caps: boolean): string {
  const trimmed = value.trim();
  return caps ? trimmed.toUpperCase() : trimmed;
}

export interface RenderStampOptions {
  dpi?: number;
}

export function renderStamp(
  targetCanvas: HTMLCanvasElement,
  design: StampDesign,
  profile: Profile,
  options: RenderStampOptions = {}
): void {
  const dpi = options.dpi ?? 300;
  const preset = currentSize(design);
  const paddingMM = 6;

  const rawW = Math.max(
    1,
    Math.round(((preset.w + paddingMM * 2) / 25.4) * dpi)
  );
  const rawH = Math.max(
    1,
    Math.round(((preset.h + paddingMM * 2) / 25.4) * dpi)
  );

  targetCanvas.width = rawW;
  targetCanvas.height = rawH;
  const target = targetCanvas.getContext("2d");
  if (!target) return;
  target.clearRect(0, 0, rawW, rawH);

  const buffer = document.createElement("canvas");
  buffer.width = rawW;
  buffer.height = rawH;
  const ctx = buffer.getContext("2d");
  if (!ctx) return;

  const stampW = (preset.w / 25.4) * dpi;
  const stampH = (preset.h / 25.4) * dpi;
  const centerX = rawW / 2;
  const centerY = rawH / 2;
  const ink = design.ink;

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  if (design.shape === "rect") {
    drawRectangularStamp(
      ctx,
      centerX,
      centerY,
      stampW,
      stampH,
      ink,
      design.borderStyle,
      design,
      profile
    );
  } else {
    drawRoundStamp(
      ctx,
      centerX,
      centerY,
      stampW,
      stampH,
      ink,
      design.borderStyle,
      design,
      profile
    );
  }

  if (design.distress > 0) {
    applyInkDistress(ctx, rawW, rawH, design.distress / 100);
  }

  target.save();
  target.translate(centerX, centerY);
  target.rotate((design.angle * Math.PI) / 180);
  target.drawImage(buffer, -centerX, -centerY);
  target.restore();
}

function drawRectangularStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  ink: string,
  borderStyle: StampDesign["borderStyle"],
  design: StampDesign,
  profile: Profile
): void {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const lineWidth = Math.max(2, h * 0.016);
  const radius = h * 0.04;

  if (borderStyle !== "none") {
    ctx.lineWidth = lineWidth;
    roundedRect(ctx, x, y, w, h, radius);
    ctx.stroke();

    if (borderStyle === "double") {
      const inset = lineWidth * 2.1;
      ctx.lineWidth = lineWidth * 0.5;
      roundedRect(
        ctx,
        x + inset,
        y + inset,
        w - inset * 2,
        h - inset * 2,
        Math.max(1, radius - inset)
      );
      ctx.stroke();
    }
  }

  const padX = w * 0.045;
  const padY = h * 0.09;
  const contentX = x + padX;
  const contentW = w - padX * 2;

  const caps = design.autoCaps;
  const endorsement = endorsementOf(design);
  const name = formatText(profile.name, caps);
  const label = formatText(regLabelOf(profile), caps);
  const regNumber = formatText(profile.regNumber, caps);
  const regFull = [label, regNumber].filter(Boolean).join(" ");
  const address1 = formatText(profile.address1, caps);
  const address2 = formatText(profile.address2, caps);
  const contact = design.showContactLine
    ? formatText(contactLineOf(profile), caps)
    : "";

  const lines: Array<{ text: string; weight: string; scale: number }> = [];
  if (endorsement && endorsement !== "PAID") {
    lines.push({ text: endorsement, weight: "700", scale: 0.72 });
  }
  if (name) lines.push({ text: name, weight: "800", scale: 1.15 });
  if (regFull) lines.push({ text: regFull, weight: "700", scale: 0.85 });
  if (address1) lines.push({ text: address1, weight: "500", scale: 0.74 });
  if (address2) lines.push({ text: address2, weight: "500", scale: 0.74 });
  if (contact) lines.push({ text: contact, weight: "600", scale: 0.72 });

  const textCenterX = contentX + contentW / 2;
  const availableH = h - padY * 2;
  const signSpace = design.showSignLine ? availableH * 0.28 : 0;
  const textAreaH = availableH - signSpace;

  const totalWeight = lines.reduce((sum, line) => sum + line.scale, 0) || 1;
  const baseFontSize = Math.min(
    h * 0.145,
    (textAreaH / totalWeight) * 0.84
  );

  let cursorY =
    y +
    padY +
    (design.showSignLine
      ? 0
      : (textAreaH - totalWeight * baseFontSize * 1.15) / 2);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const line of lines) {
    const lineHeight = baseFontSize * line.scale * 1.15;
    let fontSize = baseFontSize * line.scale;
    ctx.font = `${line.weight} ${fontSize}px ${FONT}`;

    const measured = ctx.measureText(line.text).width;
    if (measured > contentW * 0.96) {
      fontSize *= (contentW * 0.96) / measured;
      ctx.font = `${line.weight} ${fontSize}px ${FONT}`;
    }

    ctx.fillText(line.text, textCenterX, cursorY + lineHeight / 2);
    cursorY += lineHeight;
  }

  if (design.showSignLine) {
    const lineY = y + h - padY * 1.55;
    const sigWidth = contentW * 0.65;
    ctx.lineWidth = Math.max(1, lineWidth * 0.45);
    ctx.beginPath();
    ctx.moveTo(textCenterX - sigWidth / 2, lineY);
    ctx.lineTo(textCenterX + sigWidth / 2, lineY);
    ctx.stroke();

    ctx.font = `600 ${baseFontSize * 0.65}px ${FONT}`;
    ctx.fillText("Authorised Signature", textCenterX, lineY + baseFontSize * 0.55);
  }

  if (endorsement === "PAID") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lineWidth * 1.2;
    const badgeW = w * 0.36;
    const badgeH = h * 0.36;
    ctx.strokeRect(-badgeW / 2, -badgeH / 2, badgeW, badgeH);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${badgeH * 0.62}px ${FONT}`;
    ctx.fillText("PAID", 0, 2);
    ctx.restore();
  }
}

function drawRoundStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  ink: string,
  borderStyle: StampDesign["borderStyle"],
  design: StampDesign,
  profile: Profile
): void {
  const rx = w / 2;
  const ry = h / 2;
  const lineWidth = Math.max(2, Math.min(w, h) * 0.016);

  if (borderStyle !== "none") {
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (borderStyle === "double") {
      ctx.lineWidth = lineWidth * 0.45;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        Math.max(1, rx - lineWidth * 1.6),
        Math.max(1, ry - lineWidth * 1.6),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    const insetInner = lineWidth * 6.8;
    ctx.lineWidth = lineWidth * 0.35;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      Math.max(1, rx - insetInner),
      Math.max(1, ry - insetInner),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  const caps = design.autoCaps;
  const name = formatText(profile.name, caps);
  const label = formatText(regLabelOf(profile), caps);
  const regNumber = formatText(profile.regNumber, caps);
  const bottom = [label, regNumber].filter(Boolean).join(" ");

  const scaleFactor = Math.min(w, h) / 400;
  const trackRx = Math.max(1, rx - lineWidth * 4.2);
  const trackRy = Math.max(1, ry - lineWidth * 4.2);

  if (name) {
    drawEllipseText(ctx, name, cx, cy, trackRx, trackRy, -Math.PI / 2, true, {
      size: design.nameSize * scaleFactor * 1.85,
      weight: "800",
      gap: design.nameGap * scaleFactor * 0.9,
      colour: ink,
    });
  }

  if (bottom) {
    drawEllipseText(ctx, bottom, cx, cy, trackRx, trackRy, Math.PI / 2, false, {
      size: Math.max(7, design.nameSize * 0.78) * scaleFactor * 1.75,
      weight: "700",
      gap: 1.5 * scaleFactor,
      colour: ink,
    });
  }

  if (design.icon) {
    const iconSize = Math.round(scaleFactor * 22);
    ctx.font = `${iconSize}px Georgia, serif`;
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(design.icon, cx - trackRx, cy);
    ctx.fillText(design.icon, cx + trackRx, cy);
  }

  const innerRx = Math.max(1, rx - lineWidth * 7.5);

  if (design.centerMode === "reg") {
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let fontSize = scaleFactor * 20;
    ctx.font = `800 ${fontSize}px ${FONT}`;
    const mainReg = regNumber || "202301234567";
    const measured = ctx.measureText(mainReg).width;
    if (measured > innerRx * 1.8) {
      fontSize *= (innerRx * 1.8) / measured;
      ctx.font = `800 ${fontSize}px ${FONT}`;
    }
    ctx.fillText(mainReg, cx, cy - fontSize * 0.45);

    const subSize = scaleFactor * 13;
    ctx.font = `700 ${subSize}px ${FONT}`;
    ctx.fillText("MALAYSIA", cx, cy + subSize * 0.95);
    return;
  }

  if (design.centerMode === "text") {
    const rawText = formatText(design.centerText, caps);
    const parts = rawText
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    parts.forEach((part, index) => {
      let fontSize = scaleFactor * (parts.length > 1 ? 16 : 20);
      ctx.font = `800 ${fontSize}px ${FONT}`;
      const measured = ctx.measureText(part).width;
      if (measured > innerRx * 1.8) {
        fontSize *= (innerRx * 1.8) / measured;
        ctx.font = `800 ${fontSize}px ${FONT}`;
      }
      const offsetY =
        parts.length > 1 ? (index === 0 ? -fontSize * 0.7 : fontSize * 0.7) : 0;
      ctx.fillText(part, cx, cy + offsetY);
    });
  }
}

interface ArcOptions {
  size: number;
  weight: string;
  gap: number;
  colour: string;
}

function drawEllipseText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  centerAngle: number,
  topSide: boolean,
  options: ArcOptions
): void {
  ctx.save();
  ctx.fillStyle = options.colour;
  ctx.font = `${options.weight} ${options.size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const chars = [...text];
  const avgRadius = (rx + ry) / 2;
  if (avgRadius <= 0) {
    ctx.restore();
    return;
  }

  let charWidths = chars.map((char) => ctx.measureText(char).width);
  let totalWidth =
    charWidths.reduce((sum, width) => sum + width, 0) +
    options.gap * Math.max(0, chars.length - 1);

  const maxArcLength = avgRadius * (Math.PI * 0.86);
  if (totalWidth > maxArcLength) {
    const scale = maxArcLength / totalWidth;
    ctx.font = `${options.weight} ${options.size * scale}px ${FONT}`;
    charWidths = chars.map((char) => ctx.measureText(char).width);
    totalWidth =
      charWidths.reduce((sum, width) => sum + width, 0) +
      options.gap * scale * Math.max(0, chars.length - 1);
  }

  const totalAngle = totalWidth / avgRadius;
  let angle = topSide
    ? centerAngle - totalAngle / 2
    : centerAngle + totalAngle / 2;

  for (let i = 0; i < chars.length; i++) {
    const charWidth = charWidths[i];
    const step = (charWidth + options.gap) / avgRadius;
    const charAngle = topSide
      ? angle + charWidth / 2 / avgRadius
      : angle - charWidth / 2 / avgRadius;

    const x = cx + rx * Math.cos(charAngle);
    const y = cy + ry * Math.sin(charAngle);

    const dx = -rx * Math.sin(charAngle);
    const dy = ry * Math.cos(charAngle);
    const tangent = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(topSide ? tangent : tangent + Math.PI);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();

    angle += topSide ? step : -step;
  }

  ctx.restore();
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function applyInkDistress(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  let seed = 4219;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      const noise = random();
      if (noise < intensity * 0.35) {
        data[i + 3] = Math.round(data[i + 3] * (0.25 + random() * 0.5));
      }
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

export function stampToBlob(
  design: StampDesign,
  profile: Profile
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  renderStamp(canvas, design, profile, { dpi: 300 });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export stamp"));
    }, "image/png");
  });
}
