// Classifies and normalizes media URLs (Direct Image, Direct Video, Google Drive, YouTube, Vimeo, Instagram)

export function parseMediaUrl(rawUrl, explicitMediaType, fallbackThumb = '') {
  const url = String(rawUrl || '').trim();
  if (!url) return { type: 'none', url: '' };

  // 1. Google Drive file share link (works for both Images and Videos!)
  const driveMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/) ||
    url.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    const id = driveMatch[1];
    const thumb = `https://lh3.googleusercontent.com/d/${id}`;
    if (explicitMediaType === 'video') {
      return {
        type: 'embed',
        provider: 'gdrive',
        url,
        embedUrl: `https://drive.google.com/file/d/${id}/preview`,
        modalEmbedUrl: `https://drive.google.com/file/d/${id}/preview`,
        thumbnailUrl: fallbackThumb || thumb
      };
    }
    return {
      type: 'image',
      provider: 'gdrive',
      url: thumb,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      thumbnailUrl: thumb
    };
  }

  // 2. Direct video file (or explicitly marked video)
  if (explicitMediaType === 'video' || /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url)) {
    return { type: 'video', url, thumbnailUrl: fallbackThumb };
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
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&modestbranding=1`,
      modalEmbedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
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
      embedUrl: `https://player.vimeo.com/video/${id}?background=1&autoplay=1&loop=1&muted=1`,
      modalEmbedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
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
