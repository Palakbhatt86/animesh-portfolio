import React, { useEffect, useState } from 'react';
import { X, Menu } from 'lucide-react';

export default function Header({
  profile,
  view,
  onNavigateHome,
  onOpenShowcase,
  onToggleSection,
  onToggleContact
}) {
  const isContact = view === 'contact';
  const [timecode, setTimecode] = useState('00:00:00');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const ist = now.toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      setTimecode(ist);
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  const navItems = [
    { id: 'home', label: 'Globe', onClick: onNavigateHome },
    { id: 'project', label: 'Projects', onClick: onOpenShowcase },
    { id: 'about', label: 'About Me', onClick: () => onToggleSection('about') },
    { id: 'skills', label: 'Skills', onClick: () => onToggleSection('skills') },
    { id: 'experience', label: 'Experience', onClick: () => onToggleSection('experience') }
  ];

  const handleMobileNav = (fn) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <header className="pointer-events-none fixed left-0 top-0 z-40 w-full px-3.5 pt-3 md:px-6 md:pt-3.5">
      {/* Desktop Floating iPhone Liquid Glass Single-Band Studio Header */}
      <div className="glass-pill pointer-events-auto mx-auto hidden h-[68px] w-full items-center justify-between rounded-full px-4 md:flex lg:px-6">
        {/* Left: Brand Wordmark + Role */}
        <button
          onClick={onNavigateHome}
          className="group flex items-center pl-2 text-left cursor-pointer"
        >
          <div className="flex flex-col">
            <span className="flex items-baseline gap-1.5 text-[24px] leading-none text-[#fffddb] lg:text-[26px]">
              <span className="font-bold tracking-[-0.03em]">{profile.firstName}</span>
              <span className="font-display italic font-normal text-[28px] lg:text-[30px]">
                {profile.lastName}
              </span>
            </span>
            <span className="mt-1 font-mono-ui text-[10px] uppercase tracking-[0.16em] text-[#fffddb]/50">
              {profile.role || 'Motion & Graphic Designer'}
            </span>
          </div>
        </button>

        {/* Center: Navigation Pill */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-1 rounded-full border border-white/12 bg-black/25 p-1"
        >
          {navItems.map((item) => {
            const isActive = view === item.id;
            const isDrawerTab = item.id === 'about' || item.id === 'skills' || item.id === 'experience';
            return (
              <button
                key={item.id}
                onClick={item.onClick}
                className={`rounded-full px-4 py-1.5 font-mono-ui text-[11px] font-medium uppercase tracking-[0.1em] transition-all cursor-pointer ${
                  isActive
                    ? isDrawerTab
                      ? 'bg-[#ff3831] text-[#fffddb]'
                      : 'bg-[#fffddb] text-[#181616]'
                    : 'text-[#fffddb]/75 hover:text-[#fffddb]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Live Studio Timecode + Coral-Red CTA */}
        <div className="flex items-center gap-4">
          <div className="hidden flex-col items-end xl:flex">
            <div className="flex items-center gap-1.5 font-mono-ui text-[10px] uppercase tracking-[0.12em] text-[#fffddb]/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3831] animate-pulse" />
              <span>IN • {timecode} IST</span>
            </div>
            <span className="mt-0.5 font-mono-ui text-[9px] uppercase tracking-[0.14em] text-[#fffddb]/45">
              {profile.taglineLeft || 'Motion + Graphic + AI'}
            </span>
          </div>

          <button
            onClick={onToggleContact}
            className="glass-cta flex items-center gap-2 rounded-full px-5 py-2.5 font-display text-[19px] leading-none text-[#fffddb] transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            {isContact ? (
              <>
                <X className="h-4 w-4 stroke-[2.5]" />
                <span>Close</span>
              </>
            ) : (
              <span>Start A Project</span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Floating Liquid Glass Header */}
      <div className="glass-pill pointer-events-auto flex h-[56px] items-center justify-between rounded-full px-3 md:hidden">
        <button
          onClick={() => handleMobileNav(onNavigateHome)}
          className="group flex items-center pl-1.5 text-left"
        >
          <span className="flex items-baseline gap-1 text-[19px] leading-none text-[#fffddb]">
            <span className="font-bold tracking-tight">{profile.firstName}</span>
            <span className="font-display italic text-[22px]">{profile.lastName}</span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleMobileNav(onToggleContact)}
            className="glass-cta rounded-full px-3.5 py-1.5 font-display text-[15px] leading-none text-[#fffddb]"
          >
            {isContact ? 'Close' : 'Hire Me'}
          </button>
          <button
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#fffddb]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4 text-[#ff3831]" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Liquid Glass Navigation Sheet */}
      {mobileMenuOpen && (
        <div className="glass-panel animate-fade-fast pointer-events-auto mt-2.5 rounded-[24px] p-4 md:hidden">
          <nav aria-label="Mobile Primary" className="grid grid-cols-1 gap-1.5">
            {navItems.map((item, idx) => {
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleMobileNav(item.onClick)}
                  className={`flex items-center justify-between rounded-[14px] px-4 py-3 font-mono-ui text-[12px] font-medium uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? 'bg-[#ff3831] text-[#fffddb]'
                      : 'bg-white/5 text-[#fffddb]/85 active:bg-white/10'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] opacity-60">0{idx + 1}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3 font-mono-ui text-[10px] uppercase tracking-wider text-[#fffddb]/55">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3831] animate-pulse" />
              IN • {timecode} IST
            </span>
            <span>{profile.taglineLeft || 'Motion + Graphic + AI'}</span>
          </div>
        </div>
      )}
    </header>
  );
}
