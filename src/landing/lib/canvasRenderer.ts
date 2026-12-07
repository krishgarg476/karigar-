import type { SampledBackdrop } from "./frames";

export interface EdgeStripCache {
  topCanvas: HTMLCanvasElement;
  topCtx: CanvasRenderingContext2D;
  bottomCanvas: HTMLCanvasElement;
  bottomCtx: CanvasRenderingContext2D;
  cornerCanvas: HTMLCanvasElement;
  cornerCtx: CanvasRenderingContext2D;
  bandCanvas: HTMLCanvasElement;
  bandCtx: CanvasRenderingContext2D;
}

const SMOOTH_STOPS = 6;
const EDGE_SAMPLE_DEPTH = 24;

function createOffscreenCanvas(
  width: number,
  height: number,
  alpha: boolean,
  willReadFrequently: boolean,
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha, willReadFrequently });
  if (!ctx) {
    throw new Error("Unable to initialize 2D context for canvas rendering.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

export function createEdgeStripCache(): EdgeStripCache {
  const top = createOffscreenCanvas(SMOOTH_STOPS, 1, false, true);
  const bottom = createOffscreenCanvas(SMOOTH_STOPS, 1, false, true);
  const corner = createOffscreenCanvas(1, 1, false, true);
  const band = createOffscreenCanvas(1, 1, true, true);

  return {
    topCanvas: top.canvas,
    topCtx: top.ctx,
    bottomCanvas: bottom.canvas,
    bottomCtx: bottom.ctx,
    cornerCanvas: corner.canvas,
    cornerCtx: corner.ctx,
    bandCanvas: band.canvas,
    bandCtx: band.ctx,
  };
}

function rgbToCss(r: number, g: number, b: number): string {
  return `rgb(${r}, ${g}, ${b})`;
}

function sampleRegionAverage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
): [number, number, number] {
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

/**
 * Samples the 4 outer 32x32 studio corners directly from the decoded frame
 * so any extended backdrop matches the supplied sequence lighting faithfully.
 */
export function sampleBackdropFromImage(
  img: HTMLImageElement,
  cache: EdgeStripCache,
  fallback: SampledBackdrop,
): SampledBackdrop {
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  if (!imgW || !imgH) {
    return fallback;
  }

  const patchW = Math.min(32, imgW);
  const patchH = Math.min(32, imgH);

  try {
    const tl = sampleRegionAverage(cache.cornerCtx, img, 0, 0, patchW, patchH);
    const tr = sampleRegionAverage(
      cache.cornerCtx,
      img,
      imgW - patchW,
      0,
      patchW,
      patchH,
    );
    const bl = sampleRegionAverage(
      cache.cornerCtx,
      img,
      0,
      imgH - patchH,
      patchW,
      patchH,
    );
    const br = sampleRegionAverage(
      cache.cornerCtx,
      img,
      imgW - patchW,
      imgH - patchH,
      patchW,
      patchH,
    );

    const avgR = Math.round((tl[0] + tr[0] + bl[0] + br[0]) / 4);
    const avgG = Math.round((tl[1] + tr[1] + bl[1] + br[1]) / 4);
    const avgB = Math.round((tl[2] + tr[2] + bl[2] + br[2]) / 4);

    return {
      ...fallback,
      base: rgbToCss(avgR, avgG, avgB),
      topLeft: rgbToCss(...tl),
      topRight: rgbToCss(...tr),
      bottomLeft: rgbToCss(...bl),
      bottomRight: rgbToCss(...br),
    };
  } catch {
    return fallback;
  }
}

function ensureBandSize(cache: EdgeStripCache, w: number, h: number): void {
  if (cache.bandCanvas.width !== w || cache.bandCanvas.height !== h) {
    cache.bandCanvas.width = w;
    cache.bandCanvas.height = h;
    cache.bandCtx.imageSmoothingEnabled = true;
    cache.bandCtx.imageSmoothingQuality = "high";
  }
}

function sampleInterpolatedStops(
  stops: Uint8ClampedArray,
  stopCount: number,
  t: number,
): [number, number, number] {
  const scaled = Math.min(stopCount - 1, Math.max(0, t * (stopCount - 1)));
  const i0 = Math.floor(scaled);
  const i1 = Math.min(stopCount - 1, i0 + 1);
  const frac = scaled - i0;
  const o0 = i0 * 4;
  const o1 = i1 * 4;
  return [
    stops[o0] + (stops[o1] - stops[o0]) * frac,
    stops[o0 + 1] + (stops[o1 + 1] - stops[o0 + 1]) * frac,
    stops[o0 + 2] + (stops[o1 + 2] - stops[o0 + 2]) * frac,
  ];
}

function drawFeatheredVerticalBand(
  mainCtx: CanvasRenderingContext2D,
  cache: EdgeStripCache,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  bgStops: Uint8ClampedArray,
  fromTopEdge: boolean,
): void {
  if (dw <= 0 || dh <= 0) return;

  ensureBandSize(cache, dw, dh);
  const bCtx = cache.bandCtx;
  bCtx.globalCompositeOperation = "source-over";
  bCtx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

  const imgData = bCtx.getImageData(0, 0, dw, dh);
  const data = imgData.data;

  const bgR = new Float32Array(dw);
  const bgG = new Float32Array(dw);
  const bgB = new Float32Array(dw);
  const denomX = Math.max(1, dw - 1);
  for (let x = 0; x < dw; x++) {
    const [r, g, b] = sampleInterpolatedStops(
      bgStops,
      SMOOTH_STOPS,
      x / denomX,
    );
    bgR[x] = r;
    bgG[x] = g;
    bgB[x] = b;
  }

  const denomY = Math.max(1, dh - 1);
  for (let y = 0; y < dh; y++) {
    const t = fromTopEdge ? y / denomY : (dh - 1 - y) / denomY;
    const baseAlpha = t * t * (3 - 2 * t);
    const rowOffset = y * dw * 4;

    for (let x = 0; x < dw; x++) {
      const idx = rowOffset + x * 4;
      const dr = Math.abs(data[idx] - bgR[x]);
      const dg = Math.abs(data[idx + 1] - bgG[x]);
      const db = Math.abs(data[idx + 2] - bgB[x]);
      const maxDiff = dr > dg ? (dr > db ? dr : db) : dg > db ? dg : db;

      const subjectBoost =
        maxDiff <= 22 ? 0 : maxDiff >= 52 ? 1 : (maxDiff - 22) / 30;
      const alpha = baseAlpha > subjectBoost ? baseAlpha : subjectBoost;
      data[idx + 3] = (alpha * 255 + 0.5) | 0;
    }
  }

  bCtx.putImageData(imgData, 0, 0);
  mainCtx.drawImage(cache.bandCanvas, dx, dy);
}

/**
 * Renders the animation frame proportionally across all viewport aspect ratios.
 */
export function drawSeamlessFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  backdrop: SampledBackdrop,
  edgeCache: EdgeStripCache,
): void {
  const imgW = img.naturalWidth || 1920;
  const imgH = img.naturalHeight || 1080;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const viewportAspect = width / Math.max(1, height);
  const imgAspect = imgW / imgH;

  if (viewportAspect >= imgAspect) {
    const maxCoverAspect = 2.35;
    const effectiveScale =
      viewportAspect <= maxCoverAspect
        ? width / imgW
        : (height * maxCoverAspect) / imgW;
    const drawW = Math.round(imgW * effectiveScale);
    const drawH = Math.round(imgH * effectiveScale);
    const drawX = Math.round((width - drawW) / 2);
    const overflowY = height - drawH;
    const drawY =
      overflowY >= 0
        ? Math.round(overflowY / 2)
        : Math.max(overflowY, Math.min(0, Math.round(overflowY * 0.24)));

    if (drawX > 0) {
      const baseGradient = ctx.createLinearGradient(0, 0, width, height);
      baseGradient.addColorStop(0, backdrop.topLeft);
      baseGradient.addColorStop(0.5, backdrop.base);
      baseGradient.addColorStop(1, backdrop.bottomRight);
      ctx.fillStyle = baseGradient;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    return;
  }

  const scale = width / imgW;
  const drawW = width;
  const drawH = Math.round(imgH * scale);
  const drawX = 0;
  const drawY = Math.round((height - drawH) / 2);

  if (Math.abs(drawH - height) <= 1) {
    ctx.drawImage(img, 0, 0, width, height);
    return;
  }

  const baseGradient = ctx.createLinearGradient(0, 0, width, height);
  baseGradient.addColorStop(0, backdrop.topLeft);
  baseGradient.addColorStop(0.5, backdrop.base);
  baseGradient.addColorStop(1, backdrop.bottomRight);
  ctx.fillStyle = baseGradient;
  ctx.fillRect(0, 0, width, height);

  const sampleH = Math.min(EDGE_SAMPLE_DEPTH, imgH);
  edgeCache.topCtx.drawImage(img, 0, 0, imgW, sampleH, 0, 0, SMOOTH_STOPS, 1);
  edgeCache.bottomCtx.drawImage(
    img,
    0,
    imgH - sampleH,
    imgW,
    sampleH,
    0,
    0,
    SMOOTH_STOPS,
    1,
  );

  const topStops = edgeCache.topCtx.getImageData(0, 0, SMOOTH_STOPS, 1).data;
  const botStops = edgeCache.bottomCtx.getImageData(0, 0, SMOOTH_STOPS, 1).data;

  const targetFeather = Math.min(
    Math.floor(drawH * 0.16),
    Math.max(32, Math.round(drawH * 0.045)),
  );
  const srcBandH = Math.max(1, Math.round((targetFeather / drawH) * imgH));
  const bandCssH = Math.max(1, Math.round((srcBandH / imgH) * drawH));

  ctx.drawImage(
    edgeCache.topCanvas,
    0,
    0,
    SMOOTH_STOPS,
    1,
    drawX,
    0,
    drawW,
    drawY + bandCssH + 1,
  );
  const bottomStartY = drawY + drawH - bandCssH - 1;
  ctx.drawImage(
    edgeCache.bottomCanvas,
    0,
    0,
    SMOOTH_STOPS,
    1,
    drawX,
    bottomStartY,
    drawW,
    height - bottomStartY,
  );

  const midSrcH = imgH - 2 * srcBandH;
  const midDstH = drawH - 2 * bandCssH;
  if (midSrcH > 0 && midDstH > 0) {
    ctx.drawImage(
      img,
      0,
      srcBandH,
      imgW,
      midSrcH,
      drawX,
      drawY + bandCssH,
      drawW,
      midDstH,
    );
  }

  drawFeatheredVerticalBand(
    ctx,
    edgeCache,
    img,
    0,
    0,
    imgW,
    srcBandH,
    drawX,
    drawY,
    drawW,
    bandCssH,
    topStops,
    true,
  );
  drawFeatheredVerticalBand(
    ctx,
    edgeCache,
    img,
    0,
    imgH - srcBandH,
    imgW,
    srcBandH,
    drawX,
    drawY + drawH - bandCssH,
    drawW,
    bandCssH,
    botStops,
    false,
  );
}
