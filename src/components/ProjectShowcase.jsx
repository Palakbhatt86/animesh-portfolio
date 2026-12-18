import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, X, Maximize2, Play, ExternalLink } from 'lucide-react';
import { parseMediaUrl } from '../lib/mediaUrl';

function isVideoTile(tile) {
  if (!tile) return false;
  return parseMediaUrl(tile.image, tile.mediaType, tile.thumbnailUrl).type === 'video';
}

function AutoPlayVideo({ parsed, title, isModal, onDetectedRatio }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const [useCors, setUseCors] = useState(true);
  const [useEmbedFallback, setUseEmbedFallback] = useState(false);
  const [inView, setInView] = useState(Boolean(isModal));

  useEffect(() => {
    setUseCors(true);
    setUseEmbedFallback(false);
  }, [parsed.url]);

  // Only download & play videos that are actually near/inside the viewport (pauses off-screen videos!)
  useEffect(() => {
    if (isModal) {
      setInView(true);
      return;
    }
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        setInView(visible);
        const v = videoRef.current;
        if (v) {
          if (visible) {
            v.muted = true;
            v.play().catch(() => {});
          } else if (!v.paused) {
            v.pause();
          }
        }
      },
      { rootMargin: '180px 0px', threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isModal]);

  const ensurePlaying = () => {
    const v = videoRef.current;
    if (!v || (!inView && !isModal)) return;
    if (!isModal) v.muted = true;
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        v.muted = true;
        v.play().catch(() => {});
      });
    }
  };

  useEffect(() => {
    if (inView || isModal) ensurePlaying();
  }, [parsed.url, useCors, isModal, inView]);

  if (useEmbedFallback && parsed.fallbackEmbedUrl) {
    return (
      <iframe
        src={parsed.fallbackEmbedUrl}
        title={title || 'Embedded video'}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        className={`relative z-10 h-full w-full border-0 ${isModal ? '' : 'pointer-events-none'}`}
      />
    );
  }

  return (
    <div ref={wrapRef} className="relative z-10 h-full w-full">
      <video
        ref={videoRef}
        key={`${parsed.url}-${useCors ? 'cors' : 'nocors'}`}
        src={inView || isModal ? parsed.url : undefined}
        poster={parsed.thumbnailUrl || undefined}
        crossOrigin={useCors ? 'anonymous' : undefined}
        autoPlay={inView || isModal}
        loop
        muted={!isModal}
        controls={isModal}
        playsInline
        preload={inView || isModal ? 'metadata' : 'none'}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (onDetectedRatio && v.videoWidth && v.videoHeight) {
            onDetectedRatio(v.videoWidth / v.videoHeight);
          }
          ensurePlaying();
        }}
        onCanPlay={ensurePlaying}
        onError={() => {
          if (!inView && !isModal) return;
          if (useCors) {
            setUseCors(false);
          } else if (parsed.fallbackEmbedUrl) {
            setUseEmbedFallback(true);
          }
        }}
        className={`h-full w-full transition-transform duration-500 ${
          isModal ? 'object-contain bg-black/50' : 'object-contain group-hover:scale-[1.02]'
        }`}
      />
    </div>
  );
}

function ResilientImage({ parsed, alt, isModal, priority, onDetectedRatio }) {
  const candidates = [parsed.url, ...(parsed.fallbackUrls || [])].filter(Boolean);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
  }, [parsed.url]);

  const currentSrc = candidates[Math.min(attempt, candidates.length - 1)] || parsed.url;

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority || isModal ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority || isModal ? 'high' : 'low'}
      onLoad={(e) => {
        setFailed(false);
        const img = e.currentTarget;
        if (onDetectedRatio && img.naturalWidth && img.naturalHeight) {
          onDetectedRatio(img.naturalWidth / img.naturalHeight);
        }
      }}
      onError={() => {
        if (attempt + 1 < candidates.length) {
          const delay = 450 * (attempt + 1);
          setTimeout(() => setAttempt((a) => a + 1), delay);
        } else if (!failed) {
          setFailed(true);
          // Final staggered retry of primary URL in case of Google Drive 429 burst limit
          setTimeout(() => {
            setAttempt(0);
          }, 1800);
        }
      }}
      className={`relative z-10 h-full w-full transition-transform duration-500 ${
        isModal ? 'object-contain bg-black/40' : 'object-contain group-hover:scale-[1.02]'
      }`}
    />
  );
}

function BentoTileCard({ tile, onClick, onHover, onLeave, onDetectedRatio, isModal = false, priority = false }) {
  const bg = tile.bg || '#221f1f';
  const accent = tile.accent || '#ff3831';

  // Luminance check for text contrast
  const hex = bg.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 24;
  const g = parseInt(hex.substring(2, 4), 16) || 22;
  const b = parseInt(hex.substring(4, 6), 16) || 22;
  const isLight = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
  const textCol = isLight ? '#181616' : '#fffddb';

  if (tile.image) {
    const parsed = parseMediaUrl(tile.image, tile.mediaType, tile.thumbnailUrl);
    const isVid = parsed.type === 'video';
    const isEmbed = parsed.type === 'embed';

    return (
      <div
        onClick={onClick}
        onMouseEnter={onHover}
        onMouseLeave={onLeave}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onClick() : undefined}
        className={`glass-tile group relative h-full w-full overflow-hidden rounded-none bg-[#161414] ${
          onClick ? 'cursor-pointer' : ''
        }`}
      >
        {isEmbed ? (
          <div className="relative z-10 h-full w-full bg-[#121010]">
            {parsed.embedUrl && !parsed.needsResolve ? (
              <iframe
                src={isModal ? parsed.modalEmbedUrl : parsed.embedUrl}
                title={tile.title || 'Embedded media'}
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                className={`h-full w-full border-0 ${isModal ? '' : 'pointer-events-none'}`}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                <span className="rounded-full bg-[#ff3831]/15 px-3 py-1 font-mono-ui text-[10px] uppercase tracking-widest text-[#ff3831]">
                  {parsed.provider || 'EXTERNAL MEDIA'}
                </span>
                <a
                  href={parsed.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono-ui text-[11px] uppercase tracking-wider text-[#fffddb] hover:border-[#ff3831]"
                >
                  Open Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        ) : isVid ? (
          <AutoPlayVideo
            parsed={parsed}
            title={tile.title}
            isModal={isModal}
            onDetectedRatio={onDetectedRatio}
          />
        ) : (
          <ResilientImage
            parsed={parsed}
            alt={tile.title || 'Project visual'}
            isModal={isModal}
            priority={priority}
            onDetectedRatio={onDetectedRatio}
          />
        )}
        {!isModal && (
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 35%, transparent 65%)'
            }}
          />
        )}
        {(isVid || isEmbed) && !isModal && (
          <div className="glass-pill pointer-events-none absolute left-3.5 top-3.5 z-20 flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-ui text-[9px] uppercase tracking-wider text-[#fffddb]">
            <Play className="h-2.5 w-2.5 fill-[#ff3831] text-[#ff3831]" />
            <span>{isEmbed ? parsed.provider || 'EMBED' : 'VIDEO'}</span>
          </div>
        )}
        {onClick && (
          <div className="glass-pill pointer-events-none absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <Maximize2 className="h-3.5 w-3.5 text-[#fffddb]" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onClick() : undefined}
      className={`glass-tile group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-none transition-transform duration-300 ${
        isModal ? 'p-8 md:p-12' : 'p-6 hover:scale-[1.012]'
      } ${onClick ? 'cursor-pointer' : ''}`}
      style={{ backgroundColor: bg, color: textCol }}
    >
      {/* iPhone Liquid Glass diagonal sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.04) 36%, transparent 68%)'
        }}
      />
      {/* Decorative art-directed backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35 transition-opacity duration-300 group-hover:opacity-55"
        style={{
          background: `radial-gradient(circle at 82% 24%, ${accent}66 0%, transparent 62%)`
        }}
      />
      <div className="relative z-10 flex items-center justify-end">
        <div className="flex items-center gap-2">
          {onClick && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-current/20 bg-black/20 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
              <Maximize2 className="h-3 w-3" />
            </span>
          )}
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} />
        </div>
      </div>

      {/* Subtle architectural motif */}
      {tile.pattern === 'waveform' && (
        <div className="relative z-10 my-auto flex items-center gap-2 py-4 opacity-75">
          {[36, 72, 48, 92, 60, 84, 42, 76, 52, 68, 38, 80, 56, 88].map((h, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full md:w-2"
              style={{
                height: `${h * (isModal ? 0.95 : 0.45)}px`,
                backgroundColor: i % 3 === 0 ? accent : `${accent}66`
              }}
            />
          ))}
        </div>
      )}

      {tile.pattern === 'rings' && (
        <div className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 opacity-40">
          <div
            className={`${isModal ? 'h-56 w-56' : 'h-28 w-28'} rounded-full border`}
            style={{ borderColor: accent }}
          />
          <div
            className={`absolute ${isModal ? 'inset-8' : 'inset-4'} rounded-full border`}
            style={{ borderColor: accent }}
          />
          {isModal && (
            <div className="absolute inset-16 rounded-full border" style={{ borderColor: accent }} />
          )}
        </div>
      )}
    </div>
  );
}

export default function ProjectShowcase({
  profile,
  projects = [],
  activeSlug,
  onSelectSlug,
  onBackToGlobe,
  onOpenSection,
  onToggleContact
}) {
  const scrollRef = useRef(null);
  const sectionRefs = useRef({});
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Lightbox popup state: { project, index }
  const [lightbox, setLightbox] = useState(null);
  // Hover pill state for pure-visual bento cards
  const [hoverLabel, setHoverLabel] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: -200, y: -200 });
  // Auto-detected natural aspect ratios per tile key (`${projId}-${tileIdx}`)
  const [detectedRatios, setDetectedRatios] = useState({});

  const parseRatioString = (str) => {
    const m = String(str || '')
      .trim()
      .match(/^(\d+(?:\.\d+)?)\s*[:xX×/]\s*(\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const w = parseFloat(m[1]);
    const h = parseFloat(m[2]);
    if (!w || !h) return null;
    return { w, h, ratio: w / h };
  };

  const resolveTileRatio = (projId, tile, idx) => {
    const layout = tile?.layout || 'auto';
    const detected = detectedRatios[`${projId}-${idx}`];

    // If custom ratio was explicitly entered, honor it
    if (layout === 'custom') {
      const custom = parseRatioString(tile?.customRatio);
      if (custom) return custom;
    }

    // For any uploaded/linked image or video, ALWAYS auto-fit to its exact natural dimensions so nothing is ever cut
    if (tile?.image && detected && detected > 0.1 && detected < 10) {
      return { w: Math.round(detected * 1000), h: 1000, ratio: detected };
    }

    // Before media finishes loading (or for presets/embeds), use selected preset
    if (layout === '1080x1350') return { w: 1080, h: 1350, ratio: 1080 / 1350 };
    if (layout === '1080x1080' || layout === 'square') return { w: 1, h: 1, ratio: 1 };
    if (layout === '1920x1080' || layout === 'wide') return { w: 16, h: 9, ratio: 16 / 9 };
    if (layout === '1080x1920' || layout === 'tall') return { w: 9, h: 16, ratio: 9 / 16 };
    if (layout === '45x35') return { w: 45, h: 35, ratio: 45 / 35 };

    // Fallback for decorative pattern tiles with no uploaded media
    const isWideFallback = idx % 6 === 0 || idx % 6 === 5;
    return isWideFallback ? { w: 16, h: 9, ratio: 16 / 9 } : { w: 1, h: 1, ratio: 1 };
  };

  // Packs tiles into flush, zero-crop justified rows where every card's width is
  // proportional to its exact natural aspect ratio (so all cards in a row share the
  // exact same height and 0 pixels of any image or video are ever cut).
  const buildJustifiedRows = (projId, tiles) => {
    const items = tiles.map((tile, idx) => ({
      tile,
      idx,
      ratioInfo: resolveTileRatio(projId, tile, idx)
    }));

    const rows = [];
    let current = [];
    let sumRatio = 0;

    for (const item of items) {
      current.push(item);
      sumRatio += item.ratioInfo.ratio;

      // Finish row once combined aspect ratios fill a balanced horizontal band
      if (sumRatio >= 2.55 || current.length >= 4 || (current.length >= 2 && sumRatio >= 2.15)) {
        rows.push({ items: current, sumRatio });
        current = [];
        sumRatio = 0;
      }
    }

    if (current.length > 0) {
      rows.push({ items: current, sumRatio, isPartial: sumRatio < 2.0 });
    }

    return rows;
  };

  const handleCloseToGlobe = () => {
    if (isClosing) return;
    setDropdownOpen(false);
    setHoverLabel(null);
    setIsClosing(true);
    const activeCount = Math.min((activeProject?.tiles || []).length || 6, 8);
    const closeDuration = Math.min(720, 320 + activeCount * 55);
    setTimeout(() => {
      onBackToGlobe();
    }, closeDuration);
  };

  const activeProject = projects.find((p) => p.slug === activeSlug) || projects[0];

  // Scroll to initially selected project
  useEffect(() => {
    if (!activeSlug) return;
    const el = sectionRefs.current[activeSlug];
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, []);

  const activeSlugRef = useRef(activeSlug);
  activeSlugRef.current = activeSlug;

  // Scroll-sync active project dropdown reliably for projects of ANY height
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || projects.length === 0) return;

    let rafPending = false;
    const syncActiveFromScroll = () => {
      rafPending = false;
      const rootRect = root.getBoundingClientRect();
      // Anchor line right below the floating top navbar (28% down the viewport)
      const anchorY = rootRect.top + Math.min(260, rootRect.height * 0.3);

      let matchedSlug = projects[0]?.slug;
      for (const proj of projects) {
        const el = sectionRefs.current[proj.slug];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY) {
          matchedSlug = proj.slug;
          if (rect.bottom > anchorY) break;
        }
      }

      if (matchedSlug && matchedSlug !== activeSlugRef.current) {
        activeSlugRef.current = matchedSlug;
        onSelectSlug(matchedSlug);
      }
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(syncActiveFromScroll);
      }
    };

    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [projects, onSelectSlug]);

  // On-demand Per-Row Editorial Scroll Curve Animation (zero idle CPU/reflow when not scrolling!)
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;

    let rafId = 0;
    let lastScrollTop = root.scrollTop;
    let smoothVel = 0;

    const applyRowCurve = () => {
      const currentTop = root.scrollTop;
      const rawVel = currentTop - lastScrollTop;
      lastScrollTop = currentTop;

      smoothVel = smoothVel * 0.85 + rawVel * 0.15;
      const velTilt = Math.max(-3.2, Math.min(3.2, -smoothVel * 0.045));

      const viewH = root.clientHeight || window.innerHeight;
      const viewCenter = viewH * 0.5;
      const rows = root.querySelectorAll('.justified-row');

      rows.forEach((rowEl) => {
        const rect = rowEl.getBoundingClientRect();
        if (rect.bottom < -220 || rect.top > viewH + 220) return;

        const elCenter = rect.top + rect.height * 0.5;
        const norm = Math.max(-1.15, Math.min(1.15, (elCenter - viewCenter) / (viewH * 0.65)));
        const absNorm = Math.abs(norm);

        const edgeFactor = Math.max(0, absNorm - 0.32) / 0.83;
        const smoothEdge = edgeFactor * edgeFactor * (3 - 2 * edgeFactor);

        const rotateX = Math.sign(norm) * smoothEdge * 6.5 + velTilt * (0.4 + 0.6 * smoothEdge);
        const translateY = Math.sign(norm) * smoothEdge * 14;
        const scale = 1 - smoothEdge * 0.035;
        const opacity = Math.max(0.55, 1 - smoothEdge * 0.42);

        rowEl.style.transform = `perspective(1600px) translate3d(0, ${translateY.toFixed(1)}px, 0) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        rowEl.style.opacity = opacity.toFixed(3);
      });

      if (Math.abs(rawVel) > 0.05 || Math.abs(smoothVel) > 0.05) {
        rafId = requestAnimationFrame(applyRowCurve);
      } else {
        rafId = 0;
      }
    };

    const kickLoop = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(applyRowCurve);
      }
    };

    // Apply once on mount & whenever user scrolls or resizes
    kickLoop();
    root.addEventListener('scroll', kickLoop, { passive: true });
    window.addEventListener('resize', kickLoop, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      root.removeEventListener('scroll', kickLoop);
      window.removeEventListener('resize', kickLoop);
    };
  }, [projects]);

  // Keyboard navigation for Lightbox (Esc, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!lightbox) return;
    const total = Math.max(1, (lightbox.project.tiles || []).length);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
      } else if (e.key === 'ArrowRight') {
        setLightbox((prev) => (prev ? { ...prev, index: (prev.index + 1) % total } : null));
      } else if (e.key === 'ArrowLeft') {
        setLightbox((prev) => (prev ? { ...prev, index: (prev.index - 1 + total) % total } : null));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const jumpToProject = (slug) => {
    setDropdownOpen(false);
    onSelectSlug(slug);
    const el = sectionRefs.current[slug];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Group projects by category for the dropdown switcher
  const grouped = projects.reduce((acc, proj) => {
    const cat = (proj.category || 'FEATURED').toUpperCase();
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(proj);
    return acc;
  }, {});

  const lightboxTiles = lightbox ? lightbox.project.tiles || [] : [];
  const currentLightboxTile = lightbox
    ? lightboxTiles[lightbox.index] || { title: lightbox.project.title }
    : null;

  return (
    <div
      onMouseMove={(e) => setCursorPos({ x: e.clientX, y: e.clientY })}
      className={`fixed inset-0 z-40 transition-colors duration-400 ${
        isClosing ? 'bg-[#181616]/0 pointer-events-none' : 'bg-[#181616]/94 backdrop-blur-sm'
      }`}
    >
      {/* Top pinned nav bar — Desktop */}
      <div
        className={`pointer-events-none fixed left-0 right-0 top-0 z-50 hidden items-start justify-between px-5 pt-4 transition-opacity duration-300 md:flex md:px-7 ${
          isClosing ? 'opacity-0' : 'animate-pill-in'
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-4 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#fffddb]">
          <button onClick={handleCloseToGlobe} className="transition-colors hover:text-[#ff3831] cursor-pointer">
            GLOBE
          </button>
          <button onClick={() => onOpenSection('about')} className="transition-colors hover:text-[#ff3831] cursor-pointer">
            ABOUT ME
          </button>
        </div>

        {/* Center Collapsed Sticky Frosted Glass Header Pill */}
        <div className="pointer-events-auto relative">
          <div className="glass-pill flex items-center gap-1 rounded-full p-1.5">
            <button
              onClick={handleCloseToGlobe}
              className="flex items-baseline gap-1 px-3.5 py-1 text-[17px] text-[#fffddb] transition-opacity hover:opacity-85 cursor-pointer"
            >
              <span className="font-bold tracking-tight">{profile.firstName}</span>
              <span className="font-display italic text-[19px]">{profile.lastName}</span>
            </button>

            <div className="h-5 w-[1px] bg-white/15" />

            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex min-w-[170px] items-center justify-between gap-3 px-3 py-1 text-[13px] font-medium text-[#fffddb] transition-colors hover:text-[#ff3831] cursor-pointer md:min-w-[190px]"
            >
              <span className="truncate">{activeProject?.title || 'Select Project'}</span>
              {dropdownOpen ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#ff3831]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#fffddb]/70" />
              )}
            </button>

            <button
              onClick={onToggleContact}
              className="glass-cta rounded-full px-4 py-1.5 font-display text-[15px] leading-none text-[#fffddb] transition-all hover:brightness-110 cursor-pointer"
            >
              Start A Project
            </button>
          </div>

          {/* Project Switcher Dropdown */}
          {dropdownOpen && (
            <div className="glass-dropdown dark-scroll absolute left-1/2 top-[calc(100%+10px)] max-h-[65vh] w-[270px] -translate-x-1/2 rounded-[22px] p-3">
              {Object.entries(grouped).map(([cat, list]) => (
                <div key={cat} className="mb-3 last:mb-0">
                  <div className="px-2 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-[0.12em] text-[#fffddb]/45">
                    {cat}
                  </div>
                  <div className="space-y-0.5">
                    {list.map((p) => {
                      const active = p.slug === activeProject?.slug;
                      return (
                        <button
                          key={p.id}
                          onClick={() => jumpToProject(p.slug)}
                          className={`block w-full rounded-[10px] px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#ff3831]/15 font-medium text-[#ff3831]'
                              : 'text-[#fffddb]/85 hover:bg-[#fffddb]/8 hover:text-[#fffddb]'
                          }`}
                        >
                          {p.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-4 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#fffddb]">
          <button onClick={() => onOpenSection('skills')} className="transition-colors hover:text-[#ff3831] cursor-pointer">
            SKILLS
          </button>
          <button onClick={() => onOpenSection('experience')} className="transition-colors hover:text-[#ff3831] cursor-pointer">
            EXPERIENCE
          </button>
        </div>
      </div>

      {/* Top pinned nav bar — Mobile (clean, zero overlap) */}
      <div
        className={`pointer-events-none fixed left-0 right-0 top-0 z-50 px-3.5 pt-3 transition-opacity duration-300 md:hidden ${
          isClosing ? 'opacity-0' : 'animate-pill-in'
        }`}
      >
        <div className="glass-pill pointer-events-auto relative flex h-[54px] items-center justify-between gap-2 rounded-full px-3">
          <button
            onClick={handleCloseToGlobe}
            className="shrink-0 rounded-full border border-white/15 bg-black/25 px-3 py-1 font-mono-ui text-[10px] uppercase tracking-wider text-[#fffddb]"
          >
            Globe
          </button>

          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 text-[13px] font-medium text-[#fffddb]"
          >
            <span className="truncate">{activeProject?.title || 'Projects'}</span>
            {dropdownOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#ff3831]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#fffddb]/70" />
            )}
          </button>

          <button
            onClick={onToggleContact}
            className="glass-cta shrink-0 rounded-full px-3 py-1.5 font-display text-[14px] leading-none text-[#fffddb]"
          >
            Hire
          </button>
        </div>

        {dropdownOpen && (
          <div className="glass-dropdown dark-scroll pointer-events-auto mt-2 max-h-[60vh] w-full rounded-[22px] p-3">
            {Object.entries(grouped).map(([cat, list]) => (
              <div key={cat} className="mb-3 last:mb-0">
                <div className="px-2 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-[0.12em] text-[#fffddb]/45">
                  {cat}
                </div>
                <div className="space-y-0.5">
                  {list.map((p) => {
                    const active = p.slug === activeProject?.slug;
                    return (
                      <button
                        key={p.id}
                        onClick={() => jumpToProject(p.slug)}
                        className={`block w-full rounded-[10px] px-2.5 py-2 text-left text-[13px] ${
                          active ? 'bg-[#ff3831]/15 font-medium text-[#ff3831]' : 'text-[#fffddb]/85'
                        }`}
                      >
                        {p.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full-width Vertical Scrolling Bento Feed */}
      <div
        ref={scrollRef}
        className="dark-scroll h-full w-full px-4 pb-28 pt-24 md:px-10 md:pt-28"
      >
        {projects.length === 0 ? (
          <div className="flex min-h-[65vh] items-center justify-center">
            <div className="glass-panel max-w-[440px] rounded-[28px] px-8 py-9 text-center">
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#ff3831]">
                SUPABASE CONNECTED
              </span>
              <h2 className="mt-2 font-display text-[38px] uppercase leading-none text-[#fffddb]">
                NO PROJECTS PUBLISHED
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[#fffddb]/70">
                Add your projects and upload images in <span className="font-mono-ui text-[#fffddb]">/admin</span> — they will appear here and on the 3D globe automatically.
              </p>
              <button
                onClick={handleCloseToGlobe}
                className="glass-cta mt-6 rounded-full px-6 py-2.5 font-mono-ui text-[11px] uppercase tracking-wider text-[#fffddb] cursor-pointer"
              >
                Back to Globe
              </button>
            </div>
          </div>
        ) : (
        <div className="mx-auto max-w-[1340px] space-y-24 md:space-y-32">
          {projects.map((proj, projIdx) => {
            const tiles = proj.tiles || [];
            return (
              <article
                key={proj.id}
                data-slug={proj.slug}
                ref={(el) => {
                  sectionRefs.current[proj.slug] = el;
                }}
                className="scroll-mt-28"
              >
                {/* Project Folder Main Title Header */}
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/12 pb-3.5 md:mb-6">
                  <div>
                    <span className="font-mono-ui text-[10px] font-medium uppercase tracking-[0.18em] text-[#ff3831]">
                      {String(projIdx + 1).padStart(2, '0')} / {proj.category || 'PROJECT'}
                    </span>
                    <h2 className="mt-1 font-display text-[34px] uppercase leading-none tracking-tight text-[#fffddb] md:text-[46px]">
                      {proj.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 font-mono-ui text-[10.5px] uppercase tracking-[0.14em] text-[#fffddb]/50">
                    {proj.client && <span>{proj.client}</span>}
                    {proj.client && proj.year && <span className="text-[#fffddb]/25">•</span>}
                    {proj.year && <span>{proj.year}</span>}
                    <span className="text-[#fffddb]/25">•</span>
                    <span>{tiles.length} {tiles.length === 1 ? 'Creative' : 'Creatives'}</span>
                  </div>
                </div>

                {/* Zero-Crop Justified Auto-Fit Editorial Grid */}
                <div className="flex flex-col gap-3 md:gap-4">
                  {buildJustifiedRows(proj.id, tiles).map((row, rowIdx) => {
                    const partialMaxWidth = row.isPartial
                      ? `${Math.round(Math.min(100, Math.max(36, (row.sumRatio / 2.45) * 100)))}%`
                      : '100%';
                    return (
                      <div
                        key={`${proj.id}-row-${rowIdx}`}
                        className="justified-row flex origin-center flex-col gap-3 will-change-transform sm:flex-row md:gap-4"
                        style={{ '--row-max-w': partialMaxWidth }}
                      >
                        {row.items.map(({ tile, idx, ratioInfo }) => {
                          const key = `${proj.id}-${idx}`;
                          const openDelay = Math.min(idx * 70, 560);
                          const reverseIdx = Math.max(0, tiles.length - 1 - idx);
                          const closeDelay = Math.min(reverseIdx * 55, 385);
                          return (
                            <div
                              key={key}
                              className={`${isClosing ? 'tile-cascade-out' : 'tile-cascade-in'} min-w-0 w-full`}
                              style={{
                                flex: `${ratioInfo.ratio} 1 0%`,
                                aspectRatio: `${ratioInfo.w} / ${ratioInfo.h}`,
                                animationDelay: `${isClosing ? closeDelay : openDelay}ms`
                              }}
                            >
                              <BentoTileCard
                                tile={tile || { title: proj.title }}
                                priority={proj.slug === activeProject?.slug && idx < 6}
                                onDetectedRatio={(ratio) => {
                                  setDetectedRatios((prev) =>
                                    prev[key] && Math.abs(prev[key] - ratio) < 0.01
                                      ? prev
                                      : { ...prev, [key]: ratio }
                                  );
                                }}
                                onHover={() =>
                                  setHoverLabel(
                                    [proj.title, tile?.title, proj.category].filter(Boolean).join('   •   ')
                                  )
                                }
                                onLeave={() => setHoverLabel(null)}
                                onClick={() => setLightbox({ project: proj, index: idx })}
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>

      {/* Floating Liquid Glass Hover Pill (matching ticker pill format) */}
      {hoverLabel && !lightbox && (
        <div
          className="glass-pill pointer-events-none fixed z-[60] hidden -translate-x-1/2 -translate-y-[145%] items-center rounded-full px-5 py-2 md:flex"
          style={{ left: cursorPos.x, top: cursorPos.y }}
        >
          <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.12em] text-white whitespace-nowrap">
            {hoverLabel}
          </span>
        </div>
      )}

      {/* Bottom-Left Fixed "Back to the globe" Frosted Wireframe Orb */}
      <button
        onClick={handleCloseToGlobe}
        title="Back to the 3D Globe"
        className={`glass-orb group fixed bottom-6 left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 hover:scale-105 cursor-pointer ${
          isClosing ? 'scale-75 opacity-0' : 'animate-orb-in'
        }`}
      >
        <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full opacity-55" fill="none">
          <circle cx="24" cy="24" r="20" stroke="#fffddb" strokeWidth="0.9" />
          <ellipse cx="24" cy="24" rx="10" ry="20" stroke="#fffddb" strokeWidth="0.8" />
          <line x1="4" y1="24" x2="44" y2="24" stroke="#fffddb" strokeWidth="0.8" />
          <path d="M8 14 Q24 19 40 14" stroke="#fffddb" strokeWidth="0.8" />
          <path d="M8 34 Q24 29 40 34" stroke="#fffddb" strokeWidth="0.8" />
        </svg>
        <span className="relative z-10 font-mono-ui text-[13px] font-bold text-[#fffddb] transition-colors group-hover:text-[#ff3831]">
          A
        </span>
      </button>

      {/* ================= LIQUID GLASS IMAGE POP-UP LIGHTBOX ================= */}
      {lightbox && currentLightboxTile && (
        <div
          onClick={() => setLightbox(null)}
          className="animate-fade-fast fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-2xl md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative flex max-h-[92vh] w-full max-w-[1040px] flex-col rounded-[28px] p-4 md:p-6"
          >
            {/* Top Bar */}
            <div className="mb-4 flex items-center justify-between gap-4 px-1">
              <div className="min-w-0">
                <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[#ff3831]">
                  {lightbox.project.title} • {String(lightbox.index + 1).padStart(2, '0')} /{' '}
                  {String(lightboxTiles.length).padStart(2, '0')}
                </span>
                <h3 className="truncate font-display text-[26px] uppercase leading-tight text-[#fffddb] md:text-[32px]">
                  {currentLightboxTile.title || lightbox.project.title}
                </h3>
              </div>

              <button
                onClick={() => setLightbox(null)}
                aria-label="Close image preview"
                className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#fffddb] transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Main Large Image / Artwork Stage */}
            <div className="relative flex flex-1 items-center justify-center">
              {/* Prev Arrow */}
              <button
                onClick={() =>
                  setLightbox((prev) => ({
                    ...prev,
                    index: (prev.index - 1 + lightboxTiles.length) % lightboxTiles.length
                  }))
                }
                aria-label="Previous image"
                className="glass-pill absolute left-3 z-20 flex h-11 w-11 items-center justify-center rounded-full text-[#fffddb] transition-transform hover:scale-105 hover:text-[#ff3831] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="h-[64vh] w-full md:h-[75vh]">
                <BentoTileCard tile={currentLightboxTile} isWide isModal />
              </div>

              {/* Next Arrow */}
              <button
                onClick={() =>
                  setLightbox((prev) => ({
                    ...prev,
                    index: (prev.index + 1) % lightboxTiles.length
                  }))
                }
                aria-label="Next image"
                className="glass-pill absolute right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full text-[#fffddb] transition-transform hover:scale-105 hover:text-[#ff3831] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
