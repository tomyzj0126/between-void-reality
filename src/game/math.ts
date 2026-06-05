export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const randomRange = (min: number, max: number) => Math.random() * (max - min) + min;
export const randomInt = (min: number, max: number) => Math.floor(randomRange(min, max + 1));
export const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const rectIntersect = (r1: Rect, r2: Rect): boolean => {
  return !(
    r2.x >= r1.x + r1.w ||
    r2.x + r2.w <= r1.x ||
    r2.y >= r1.y + r1.h ||
    r2.y + r2.h <= r1.y
  );
};

// Generates a sketchy path for drawing rough rects
export const drawSketchyRect = (ctx: CanvasRenderingContext2D, rect: Rect, strokeStyle: string, lineWidth: number = 1.5, fillStyle?: string) => {
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  
  const jitter = 4;
  
  // Top
  ctx.moveTo(rect.x - randomRange(0, jitter), rect.y + randomRange(-jitter, jitter));
  ctx.lineTo(rect.x + rect.w + randomRange(0, jitter), rect.y + randomRange(-jitter, jitter));
  
  // Right
  ctx.moveTo(rect.x + rect.w + randomRange(-jitter, jitter), rect.y - randomRange(0, jitter));
  ctx.lineTo(rect.x + rect.w + randomRange(-jitter, jitter), rect.y + rect.h + randomRange(0, jitter));
  
  // Bottom
  ctx.moveTo(rect.x + rect.w + randomRange(0, jitter), rect.y + rect.h + randomRange(-jitter, jitter));
  ctx.lineTo(rect.x - randomRange(0, jitter), rect.y + rect.h + randomRange(-jitter, jitter));
  
  // Left
  ctx.moveTo(rect.x + randomRange(-jitter, jitter), rect.y + rect.h + randomRange(0, jitter));
  ctx.lineTo(rect.x + randomRange(-jitter, jitter), rect.y - randomRange(0, jitter));

  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  ctx.stroke();
  
  // Extra rough lines
  ctx.beginPath();
  ctx.moveTo(rect.x + randomRange(0, rect.w), rect.y + randomRange(-jitter, jitter));
  ctx.lineTo(rect.x + randomRange(0, rect.w), rect.y + randomRange(-jitter, jitter));
  ctx.stroke();
};

export const drawCrossHatch = (ctx: CanvasRenderingContext2D, rect: Rect, density: number, color: string) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < rect.w + rect.h; i += density) {
    // Diagonal lines
    const startX = Math.max(rect.x, rect.x + i - rect.h);
    const startY = Math.max(rect.y, rect.y + rect.h - i);
    const endX = Math.min(rect.x + rect.w, rect.x + i);
    const endY = Math.min(rect.y + rect.h, rect.y + rect.h - i + rect.w);
    
    // Only draw if inside rect bounds roughly
    if (startX <= rect.x + rect.w && startY >= rect.y) {
       ctx.moveTo(startX + randomRange(-2, 2), startY + randomRange(-2, 2));
       ctx.lineTo(endX + randomRange(-2, 2), endY + randomRange(-2, 2));
    }
  }
  ctx.stroke();
};
