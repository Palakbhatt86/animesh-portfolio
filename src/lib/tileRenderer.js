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

export function createClusterCanvas(project, onTextureUpdate) {
  const width = 1024;
  const height = 624;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const gap = 10;
  const radius = 0;
  const rowH = (height - gap) / 2;
  const halfW = (width - gap) / 2;
  const quarterW = (halfW - gap) / 2;

  // Exact labs.griflan.com asymmetric 6-tile layout:
  // Row 1: 2:1 (left) + 1:1 (mid) + 1:1 (right)
  // Row 2: 1:1 (left) + 1:1 (mid) + 2:1 (right)
  const rects = [
    { x: 0, y: 0, w: halfW, h: rowH, isWide: true },
    { x: halfW + gap, y: 0, w: quarterW, h: rowH, isWide: false },
    { x: halfW + gap + quarterW + gap, y: 0, w: quarterW, h: rowH, isWide: false },
    { x: 0, y: rowH + gap, w: quarterW, h: rowH, isWide: false },
    { x: quarterW + gap, y: rowH + gap, w: quarterW, h: rowH, isWide: false },
    { x: halfW + gap, y: rowH + gap, w: halfW, h: rowH, isWide: true }
  ];

  const tiles = project.tiles || [];

  const renderAll = (loadedMedia = {}) => {
    ctx.clearRect(0, 0, width, height);
    rects.forEach((rect, i) => {
      const tile = tiles[i] || { title: project.title, subtitle: project.category, bg: '#221f1f', accent: project.accent || '#ff3831', pattern: 'kinetic' };
      ctx.save();
      drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
      ctx.clip();

      const media = loadedMedia[i];
      if (media) {
        const mw = media.videoWidth || media.naturalWidth || 0;
        const mh = media.videoHeight || media.naturalHeight || 0;
        if (mw > 0 && mh > 0) {
          const scale = Math.max(rect.w / mw, rect.h / mh);
          const dw = mw * scale;
          const dh = mh * scale;
          const dx = rect.x + (rect.w - dw) / 2;
          const dy = rect.y + (rect.h - dh) / 2;
          ctx.drawImage(media, dx, dy, dw, dh);

          const grad = ctx.createLinearGradient(rect.x, rect.y + rect.h * 0.55, rect.x, rect.y + rect.h);
          grad.addColorStop(0, 'transparent');
          grad.addColorStop(1, 'rgba(0,0,0,0.45)');
          ctx.fillStyle = grad;
          ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        } else {
          drawPattern(ctx, tile, rect.x, rect.y, rect.w, rect.h, rect.isWide);
        }
      } else {
        drawPattern(ctx, tile, rect.x, rect.y, rect.w, rect.h, rect.isWide);
      }

      // iPhone Liquid Glass diagonal sheen overlay
      const gloss = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w * 0.65, rect.y + rect.h * 0.85);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      gloss.addColorStop(0.32, 'rgba(255, 255, 255, 0.05)');
      gloss.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0.06)');
      ctx.fillStyle = gloss;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Luminous specular glass rim border (bright top-left, subtle bottom-right)
      const rim = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      rim.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
      rim.addColorStop(0.45, 'rgba(255, 255, 255, 0.16)');
      rim.addColorStop(1, 'rgba(255, 255, 255, 0.26)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, rect.x + 1.25, rect.y + 1.25, rect.w - 2.5, rect.h - 2.5, radius - 1);
      ctx.stroke();
      ctx.restore();
    });
  };

  renderAll({});

  // Load custom images, videos, and embed thumbnails asynchronously
  const loadedMedia = {};
  const videoElements = [];
  let hiddenVideoHost = null;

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
      vid.autoplay = true;
      vid.preload = 'auto';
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
      img.onload = () => {
        loadedMedia[i] = img;
        renderAll(loadedMedia);
        if (onTextureUpdate) onTextureUpdate();
      };
      img.src = parsed.thumbnailUrl || parsed.url;
    }
  });

  const redrawVideos = () => {
    if (videoElements.length === 0) return false;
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

  return { canvas, hasVideos: videoElements.length > 0, redrawVideos, dispose };
}
