import { parseMediaUrl } from './mediaUrl';

// Renders a project's 6-tile asymmetric bento cluster onto a crisp high-DPI HTML5 Canvas
// Used by the Three.js 3D Curved Globe so every tile curves authentically on the sphere.

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPattern(ctx, tile, x, y, w, h, isWide) {
  const bg = tile.bg || '#1a1818';
  const accent = tile.accent || '#ff3831';
  const pattern = tile.pattern || 'kinetic';

  // Background fill
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Determine light vs dark bg for contrast text
  const hex = bg.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 24;
  const g = parseInt(hex.substring(2, 4), 16) || 22;
  const b = parseInt(hex.substring(4, 6), 16) || 22;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const textCol = luminance > 0.62 ? '#181616' : '#fffddb';

  // Pattern graphics
  ctx.save();
  if (pattern === 'kinetic') {
    const grad = ctx.createRadialGradient(x + w * 0.78, y + h * 0.25, 10, x + w * 0.7, y + h * 0.3, w * 0.85);
    grad.addColorStop(0, accent + '66');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = accent + '55';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(x + w * 0.82, y + h * 0.5, 24 + i * 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'waveform') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    const bars = isWide ? 22 : 12;
    const step = (w - 40) / bars;
    for (let i = 0; i < bars; i++) {
      const barH = (Math.sin(i * 0.85 + 1.2) * 0.5 + 0.55) * (h * 0.36);
      const bx = x + 24 + i * step;
      const by = y + h * 0.52 - barH / 2;
      ctx.fillStyle = i % 3 === 0 ? accent : accent + '66';
      ctx.fillRect(bx, by, Math.max(4, step * 0.45), barH);
    }
  } else if (pattern === 'rings') {
    ctx.strokeStyle = accent + 'aa';
    ctx.lineWidth = 2.5;
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    for (let i = 1; i <= 5; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.08 * i, h * 0.08 * i, i * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (pattern === 'grid-poster') {
    ctx.strokeStyle = textCol + '22';
    ctx.lineWidth = 1.5;
    const cols = isWide ? 8 : 4;
    const rows = 4;
    for (let i = 1; i < cols; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w / cols) * i, y);
      ctx.lineTo(x + (w / cols) * i, y + h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      ctx.beginPath();
      ctx.moveTo(x, y + (h / rows) * j);
      ctx.lineTo(x + w, y + (h / rows) * j);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.fillRect(x + w - 42, y + 18, 24, 24);
  } else if (pattern === 'horizon') {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, bg);
    grad.addColorStop(0.55, accent + '44');
    grad.addColorStop(1, bg);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = accent + '88';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const ly = y + h * 0.52 + i * (h * 0.08);
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
  } else {
    // bold-type
    ctx.fillStyle = accent + '24';
    ctx.beginPath();
    ctx.arc(x + w * 0.85, y + h * 0.85, Math.min(w, h) * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle corner dot only — pure visual tile (no title/subtitle text on card)
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x + w - 22, y + h - 24, 5, 0, Math.PI * 2);
  ctx.fill();
}

function resolveTileAspect(tile, media, idx) {
  if (media) {
    const mw = media.videoWidth || media.naturalWidth || 0;
    const mh = media.videoHeight || media.naturalHeight || 0;
    if (mw > 0 && mh > 0) {
      return Math.max(0.45, Math.min(2.6, mw / mh));
    }
  }
  const layout = tile?.layout || 'auto';
  if (layout === '1080x1350') return 1080 / 1350;
  if (layout === '1080x1080' || layout === 'square') return 1;
  if (layout === '1920x1080' || layout === 'wide') return 16 / 9;
  if (layout === '1080x1920' || layout === 'tall') return 9 / 16;
  if (layout === '45x35') return 45 / 35;
  if (layout === 'custom' && tile?.customRatio) {
    const m = String(tile.customRatio).trim().match(/^(\d+(?:\.\d+)?)\s*[:xX×/]\s*(\d+(?:\.\d+)?)$/);
    if (m && parseFloat(m[1]) > 0 && parseFloat(m[2]) > 0) {
      return Math.max(0.45, Math.min(2.6, parseFloat(m[1]) / parseFloat(m[2])));
    }
  }
  return idx % 6 === 0 || idx % 6 === 5 ? 1.5 : 1.0;
}

// Computes zero-crop justified rows inside (width x height) so every tile's box
// matches its exact natural image/video aspect ratio and NO image is ever cut.
function computeJustifiedRects(tileList, loadedMedia, width, height, gap) {
  const count = tileList.length;
  if (count === 0) return [];

  const items = tileList.map((tile, i) => ({
    i,
    ratio: resolveTileAspect(tile, loadedMedia[i], i)
  }));

  // Split into 1 row (<= 3 items) or 2 balanced rows (4..6 items)
  let rows;
  if (count <= 3) {
    rows = [items];
  } else {
    // Choose split point (2..count-2) that best balances the two rows' ratio sums
    let bestSplit = Math.ceil(count / 2);
    let bestDiff = Infinity;
    for (let s = 2; s <= count - 2; s++) {
      const sumA = items.slice(0, s).reduce((acc, it) => acc + it.ratio, 0);
      const sumB = items.slice(s).reduce((acc, it) => acc + it.ratio, 0);
      const diff = Math.abs(sumA - sumB);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = s;
      }
    }
    rows = [items.slice(0, bestSplit), items.slice(bestSplit)];
  }

  // Natural row height when each row spans full canvas width
  const rowMetrics = rows.map((row) => {
    const sumR = row.reduce((acc, it) => acc + it.ratio, 0);
    const availW = width - gap * (row.length - 1);
    const natH = availW / sumR;
    return { row, sumR, natH };
  });

  const totalGapY = gap * (rows.length - 1);
  const totalNatH = rowMetrics.reduce((acc, m) => acc + m.natH, 0);
  const scale = totalNatH > height - totalGapY ? (height - totalGapY) / totalNatH : 1;

  const finalTotalH = totalNatH * scale + totalGapY;
  let curY = (height - finalTotalH) / 2;

  const rects = new Array(count);
  for (const { row, natH } of rowMetrics) {
    const rowH = natH * scale;
    const rowTileW = row.reduce((acc, it) => acc + rowH * it.ratio, 0);
    const rowTotalW = rowTileW + gap * (row.length - 1);
    let curX = (width - rowTotalW) / 2;

    for (const it of row) {
      const w = rowH * it.ratio;
      rects[it.i] = {
        x: curX,
        y: curY,
        w,
        h: rowH,
        isWide: it.ratio >= 1.35
      };
      curX += w + gap;
    }
    curY += rowH + gap;
  }

  return rects;
}

export function createClusterCanvas(project, onTextureUpdate) {
  // Exact 3:2 cluster resolution (768 x 512) matching 3x2 square wireframe tiles so cards fill edge-to-edge without extra side margins
  const width = 768;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const gap = 6;
  const radius = 0;

  const rawTiles = Array.isArray(project.tiles) && project.tiles.length > 0 ? project.tiles.slice(0, 6) : [];
  const tiles =
    rawTiles.length > 0
      ? rawTiles
      : Array.from({ length: 6 }, () => ({
          title: project.title,
          subtitle: project.category,
          bg: '#221f1f',
          accent: project.accent || '#ff3831',
          pattern: 'kinetic'
        }));

  const renderAll = (loadedMedia = {}) => {
    ctx.clearRect(0, 0, width, height);
    const rects = computeJustifiedRects(tiles, loadedMedia, width, height, gap);

    rects.forEach((rect, i) => {
      if (!rect) return;
      const tile = tiles[i] || {
        title: project.title,
        subtitle: project.category,
        bg: '#221f1f',
        accent: project.accent || '#ff3831',
        pattern: 'kinetic'
      };
      ctx.save();
      drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
      ctx.clip();

      const media = loadedMedia[i];
      if (media) {
        const mw = media.videoWidth || media.naturalWidth || 0;
        const mh = media.videoHeight || media.naturalHeight || 0;
        if (mw > 0 && mh > 0) {
          // Draw using exact aspect-fit (contain) inside the ratio-matched rect so 0 pixels are ever cut
          ctx.fillStyle = '#141212';
          ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
          const scale = Math.min(rect.w / mw, rect.h / mh);
          const dw = mw * scale;
          const dh = mh * scale;
          const dx = rect.x + (rect.w - dw) / 2;
          const dy = rect.y + (rect.h - dh) / 2;
          ctx.drawImage(media, dx, dy, dw, dh);
        } else {
          drawPattern(ctx, tile, rect.x, rect.y, rect.w, rect.h, rect.isWide);
        }
      } else {
        drawPattern(ctx, tile, rect.x, rect.y, rect.w, rect.h, rect.isWide);
      }

      // Subtle iPhone Liquid Glass diagonal sheen overlay
      const gloss = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w * 0.65, rect.y + rect.h * 0.85);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      gloss.addColorStop(0.32, 'rgba(255, 255, 255, 0.03)');
      gloss.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
      ctx.fillStyle = gloss;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Crisp hairline edge border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
      ctx.restore();
    });
  };

  renderAll({});

  // Load custom images, videos, and embed thumbnails asynchronously
  const loadedMedia = {};
  const videoElements = [];
  let hiddenVideoHost = null;
  let videosPaused = false;

  const ensureVideoHost = () => {
    if (hiddenVideoHost || typeof document === 'undefined' || !document.body) return hiddenVideoHost;
    hiddenVideoHost = document.createElement('div');
    hiddenVideoHost.setAttribute('aria-hidden', 'true');
    hiddenVideoHost.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0.001;pointer-events:none;overflow:hidden;';
    document.body.appendChild(hiddenVideoHost);
    return hiddenVideoHost;
  };

  tiles.slice(0, 6).forEach((tile, i) => {
    if (!tile || !tile.image) return;
    const parsed = parseMediaUrl(tile.image, tile.mediaType, tile.thumbnailUrl);
    if (parsed.type === 'video') {
      // Immediately show thumbnail while video buffers
      if (parsed.thumbnailUrl) {
        const thumbImg = new Image();
        thumbImg.crossOrigin = 'anonymous';
        thumbImg.onload = () => {
          if (!loadedMedia[i]) {
            loadedMedia[i] = thumbImg;
            renderAll(loadedMedia);
            if (onTextureUpdate) onTextureUpdate();
          }
        };
        thumbImg.src = parsed.thumbnailUrl;
      }

      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous';
      vid.muted = true;
      vid.defaultMuted = true;
      vid.setAttribute('muted', '');
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.autoplay = false;
      vid.preload = 'metadata';
      vid.src = parsed.url;

      const host = ensureVideoHost();
      if (host) host.appendChild(vid);
      videoElements.push(vid);

      const drawFrame = () => {
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          loadedMedia[i] = vid;
          renderAll(loadedMedia);
          if (onTextureUpdate) onTextureUpdate();
        }
      };
      const tryPlay = () => {
        if (videosPaused) return;
        vid.muted = true;
        vid.play().catch(() => {});
      };
      vid.addEventListener('loadeddata', () => {
        drawFrame();
        tryPlay();
      });
      vid.addEventListener('canplay', tryPlay);
      vid.addEventListener('playing', drawFrame);
      vid.addEventListener('seeked', drawFrame);
      vid.load();
      tryPlay();
    } else if (parsed.thumbnailUrl || parsed.type === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';
      let retryStep = 0;
      img.onload = () => {
        loadedMedia[i] = img;
        renderAll(loadedMedia);
        if (onTextureUpdate) onTextureUpdate();
      };
      img.onerror = () => {
        const fallbacks = parsed.fallbackUrls || [];
        if (retryStep < fallbacks.length) {
          const nextUrl = fallbacks[retryStep++];
          setTimeout(() => {
            img.src = nextUrl;
          }, 500 * retryStep);
        }
      };
      img.src = parsed.thumbnailUrl || parsed.url;
    }
  });

  const pauseVideos = () => {
    videosPaused = true;
    for (const v of videoElements) {
      try {
        if (!v.paused) v.pause();
      } catch {}
    }
  };

  const resumeVideos = () => {
    videosPaused = false;
    for (const v of videoElements) {
      try {
        if (v.readyState >= 2 && v.paused) {
          v.muted = true;
          v.play().catch(() => {});
        }
      } catch {}
    }
  };

  const redrawVideos = () => {
    if (videosPaused || videoElements.length === 0) return false;
    let anyReady = false;
    for (const v of videoElements) {
      if (v.readyState >= 2 && v.videoWidth > 0) {
        if (v.paused) {
          v.muted = true;
          v.play().catch(() => {});
        }
        anyReady = true;
      }
    }
    if (anyReady) {
      renderAll(loadedMedia);
      if (onTextureUpdate) onTextureUpdate();
      return true;
    }
    return false;
  };

  const dispose = () => {
    videosPaused = true;
    videoElements.forEach((v) => {
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
        if (v.parentNode) v.parentNode.removeChild(v);
      } catch {}
    });
    if (hiddenVideoHost && hiddenVideoHost.parentNode) {
      hiddenVideoHost.parentNode.removeChild(hiddenVideoHost);
      hiddenVideoHost = null;
    }
  };

  return {
    canvas,
    hasVideos: videoElements.length > 0,
    redrawVideos,
    pauseVideos,
    resumeVideos,
    dispose
  };
}
