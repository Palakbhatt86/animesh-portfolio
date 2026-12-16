import React from 'react';

export default function Ticker({ items = [] }) {
  const safeItems =
    items.length > 0
      ? items
      : [
          'SENIOR MOTION GRAPHIC DESIGNER AT PURPLE FOX LEISURE',
          '4+ YEARS IN MOTION & GRAPHIC DESIGN',
          'AI-POWERED CREATIVE CAMPAIGNS'
        ];

  const textTrack = safeItems.join('   •   ') + '   •   ';

  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-30 w-[90vw] max-w-[680px] -translate-x-1/2">
      <div className="glass-pill pointer-events-auto overflow-hidden rounded-full py-2.5">
        <div className="ticker-mask overflow-hidden">
          <div className="animate-marquee font-mono-ui text-[11px] font-medium uppercase tracking-[0.08em] text-white">
            <span className="whitespace-pre pr-8">{textTrack}</span>
            <span className="whitespace-pre pr-8" aria-hidden="true">
              {textTrack}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
