export interface CropParams {
  sourceUrl: string;
  zoom: number;
  offset: { x: number; y: number };
  rotation: 0 | 90 | 180 | 270;
  addSignature: boolean;
}

export interface StoryParams extends CropParams {
  trackTitle: string;
  artistName: string;
  badgeText: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Renders the exact cropped square artwork onto any target square canvas (e.g. 3000x3000 or 860x860).
 * Keeps exact mathematical parity with the interactive CSS cropper.
 */
export async function drawCroppedSquare(
  ctx: CanvasRenderingContext2D,
  size: number,
  params: CropParams
) {
  const { sourceUrl, zoom, offset, rotation, addSignature } = params;
  const img = await loadImage(sourceUrl);

  // If rotated 90 or 270, bake rotation into an intermediate canvas first so pan/zoom parity is exact
  let workingSource: CanvasImageSource = img;
  let srcW = img.naturalWidth || img.width;
  let srcH = img.naturalHeight || img.height;

  if (rotation !== 0) {
    const rotCanvas = document.createElement('canvas');
    const swapped = rotation === 90 || rotation === 270;
    rotCanvas.width = swapped ? srcH : srcW;
    rotCanvas.height = swapped ? srcW : srcH;
    const rCtx = rotCanvas.getContext('2d');
    if (rCtx) {
      rCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
      rCtx.rotate((rotation * Math.PI) / 180);
      rCtx.drawImage(img, -srcW / 2, -srcH / 2);
      workingSource = rotCanvas;
      srcW = rotCanvas.width;
      srcH = rotCanvas.height;
    }
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const pctW = Math.max(1, srcW / srcH) * zoom;
  const pctH = Math.max(1, srcH / srcW) * zoom;
  const dx = (1 - pctW) * offset.x * size;
  const dy = (1 - pctH) * offset.y * size;
  const dw = pctW * size;
  const dh = pctH * size;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(workingSource, dx, dy, dw, dh);

  if (addSignature) {
    try {
      const signImg = await loadImage('/deVee Sign Transperent.png');
      const signW = size * (320 / 3000);
      const signH = (signImg.height / signImg.width) * signW;
      const margin = size * (90 / 3000);
      ctx.save();
      ctx.globalAlpha = 0.82;
      const posX = size - signW - margin;
      const posY = size - signH - margin;
      ctx.translate(posX + signW / 2, posY + signH / 2);
      ctx.rotate((-8 * Math.PI) / 180);
      ctx.drawImage(signImg, -signW / 2, -signH / 2, signW, signH);
      ctx.restore();
    } catch {
      // Signature asset missing — fail gracefully without breaking export
    }
  }
}

export async function exportMasterArtwork(
  params: CropParams,
  format: 'jpg' | 'png'
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 3000;
  canvas.height = 3000;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  await drawCroppedSquare(ctx, 3000, params);

  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'png' ? undefined : 0.95;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode artwork'));
      },
      mime,
      quality
    );
  });
}

export async function exportStoryCard(
  params: StoryParams,
  format: 'png' | 'jpg' = 'png'
): Promise<Blob> {
  const W = 1080;
  const H = 1920;

  // Render crisp cropped cover first
  const coverSize = 860;
  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = coverSize;
  coverCanvas.height = coverSize;
  const coverCtx = coverCanvas.getContext('2d');
  if (!coverCtx) throw new Error('Canvas 2D context unavailable');
  await drawCroppedSquare(coverCtx, coverSize, params);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Deep blurred cover backdrop
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.filter = 'blur(72px) saturate(1.25) brightness(0.45)';
  const bgScale = H / coverSize * 1.15;
  const bgW = coverSize * bgScale;
  const bgH = coverSize * bgScale;
  ctx.drawImage(coverCanvas, (W - bgW) / 2, (H - bgH) / 2, bgW, bgH);
  ctx.restore();

  // Architectural dark gradient vignette
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(4,4,7,0.72)');
  grad.addColorStop(0.35, 'rgba(4,4,7,0.34)');
  grad.addColorStop(0.72, 'rgba(4,4,7,0.58)');
  grad.addColorStop(1, 'rgba(4,4,7,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural corner frame lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // 2. Top status badge ("OUT NOW" / "NEW SINGLE" / "PRE-SAVE")
  const badge = (params.badgeText || 'OUT NOW').toUpperCase();
  ctx.font = '600 26px "JetBrains Mono", ui-monospace, monospace';
  const badgeMetrics = ctx.measureText(badge);
  const badgePadX = 34;
  const badgeW = badgeMetrics.width + badgePadX * 2 + 24;
  const badgeH = 56;
  const badgeX = (W - badgeW) / 2;
  const badgeY = 230;

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = 'rgba(251,191,36,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  // Gold dot
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(badgeX + 30, badgeY + badgeH / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, badgeX + 50, badgeY + badgeH / 2 + 1);

  // 3. Centered square cover artwork with sharp architectural frame
  const artX = (W - coverSize) / 2;
  const artY = 360;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 55;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = '#000';
  ctx.fillRect(artX, artY, coverSize, coverSize);
  ctx.restore();

  ctx.drawImage(coverCanvas, artX, artY, coverSize, coverSize);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(artX, artY, coverSize, coverSize);

  // 4. Track Title & Artist Name
  const title = (params.trackTitle || 'Untitled Track').trim();
  const artist = (params.artistName || 'Artist Name').trim();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 62px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(truncateText(ctx, title, W - 160), W / 2, artY + coverSize + 76);

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '400 38px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(truncateText(ctx, artist, W - 180), W / 2, artY + coverSize + 158);

  // 5. Minimal playback progress bar + streaming footer
  const barW = 540;
  const barX = (W - barW) / 2;
  const barY = artY + coverSize + 258;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(barX, barY, barW, 5);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(barX, barY, barW * 0.42, 5);

  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.font = '500 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('SPOTIFY  ·  APPLE MUSIC  ·  ALL PLATFORMS', W / 2, H - 150);

  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.94 : undefined;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode story card'));
      },
      mime,
      quality
    );
  });
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

export function slugifyFilename(input: string, fallback: string): string {
  const cleaned = input
    .trim()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9\u0590-\u05FF_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}
