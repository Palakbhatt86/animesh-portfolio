// Classifies and normalizes media URLs (Direct Image, Direct Video, Google Drive, YouTube, Vimeo, Instagram)

export function parseMediaUrl(rawUrl, explicitMediaType, fallbackThumb = '') {
  const url = String(rawUrl || '').trim();
  if (!url) return { type: 'none', url: '' };

  // 1. Google Drive file share link (works for both Images and direct-streaming Videos!)
  const driveMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.usercontent\.google\.com\/download\?.*id=([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    const id = driveMatch[1];
    // Sized Google Drive endpoints load 5-15x faster than raw multi-MB originals
    const fullImg = `https://lh3.googleusercontent.com/d/${id}=w1200`;
    const thumb = `https://lh3.googleusercontent.com/d/${id}=w600`;
    if (explicitMediaType === 'video') {
      return {
        type: 'video',
        provider: 'gdrive',
        url: `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
        fallbackEmbedUrl: `https://drive.google.com/file/d/${id}/preview`,
        embedUrl: `https://drive.google.com/file/d/${id}/preview`,
        modalEmbedUrl: `https://drive.google.com/file/d/${id}/preview`,
        thumbnailUrl: fallbackThumb || thumb
      };
    }
    return {
      type: 'image',
      provider: 'gdrive',
      url: fullImg,
      fallbackUrls: [
        `https://drive.google.com/thumbnail?id=${id}&sz=w1200`,
        `https://lh3.googleusercontent.com/d/${id}`,
        `https://drive.usercontent.google.com/download?id=${id}&export=view`
      ],
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      thumbnailUrl: thumb
    };
  }

  // 1b. Dropbox share link -> direct raw stream
  let normalizedUrl = url;
  if (/dropbox\.com\//i.test(url)) {
    try {
      const u = new URL(url);
      u.searchParams.delete('dl');
      u.searchParams.set('raw', '1');
      normalizedUrl = u.toString();
    } catch {}
  }

  // 2. Direct video file (or explicitly marked video)
  if (explicitMediaType === 'video' || /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(normalizedUrl)) {
    return { type: 'video', url: normalizedUrl, thumbnailUrl: fallbackThumb };
  }

  // 3. YouTube / YouTube Shorts
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    const isShort = /youtube\.com\/shorts\//i.test(url);
    return {
      type: 'embed',
      provider: 'youtube',
      url,
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&modestbranding=1&playsinline=1`,
      modalEmbedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
      thumbnailUrl: fallbackThumb || `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      suggestedLayout: isShort ? 'tall' : 'wide'
    };
  }

  // 4. Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      type: 'embed',
      provider: 'vimeo',
      url,
      embedUrl: `https://player.vimeo.com/video/${id}?background=1&autoplay=1&loop=1&muted=1&playsinline=1`,
      modalEmbedUrl: `https://player.vimeo.com/video/${id}?autoplay=1&playsinline=1`,
      thumbnailUrl: fallbackThumb,
      suggestedLayout: 'wide'
    };
  }

  // 5. Instagram Post / Reel / TV / Share
  const igPostMatch = url.match(/instagram\.com\/(p|reel|reels|tv)\/([a-zA-Z0-9_-]+)/i);
  if (igPostMatch) {
    const kind = igPostMatch[1].toLowerCase() === 'reels' ? 'reel' : igPostMatch[1].toLowerCase();
    const code = igPostMatch[2];
    return {
      type: 'embed',
      provider: 'instagram',
      url,
      embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
      modalEmbedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
      thumbnailUrl: fallbackThumb,
      suggestedLayout: kind === 'reel' ? 'tall' : 'square'
    };
  }

  if (/instagram\.com\/share\//i.test(url)) {
    return {
      type: 'embed',
      provider: 'instagram',
      url,
      needsResolve: true,
      embedUrl: url,
      modalEmbedUrl: url,
      thumbnailUrl: fallbackThumb,
      suggestedLayout: 'tall'
    };
  }

  // Default: direct image URL
  return { type: 'image', url, thumbnailUrl: url };
}
