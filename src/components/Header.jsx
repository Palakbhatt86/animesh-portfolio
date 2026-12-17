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
    { id: 'home', label: 'Home', onClick: onNavigateHome },
    { id: 'about', label: 'About Me', onClick: () => onToggleSection('about') },
    { id: 'project', label: 'Projects', onClick: onOpenShowcase },
    { id: 'skills', label: 'Skills', onClick: () => onToggleSection('skills') },
    { id: 'experience', label: 'Experience', onClick: () => onToggleSection('experience') }
  ];

  const handleMobileNav = (fn) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <header className="pointer-events-auto fixed left-0 top-0 z-40 w-full border-b border-white/12 bg-[#181616]">
      {/* Desktop Full-Bleed Architectural Square-Grid Header */}
      <div className="hidden h-[184px] w-full grid-cols-[1fr_minmax(340px,420px)_1fr] md:grid">
        {/* LEFT SECTION */}
        <div className="flex flex-col border-r border-white/12">
          {/* Top Bar: About Me | Projects | spacer */}
          <div className="flex h-[54px] items-stretch border-b border-white/12">
            <button
              onClick={() => onToggleSection('about')}
              className={`flex min-w-[112px] items-center justify-center border-r border-white/12 px-5 font-mono-ui text-[11.5px] font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                view === 'about'
                  ? 'bg-[#ff3831] text-[#fffddb]'
                  : 'text-[#fffddb]/80 hover:bg-white/5 hover:text-[#fffddb]'
              }`}
            >
              About Me
            </button>
            <button
              onClick={onOpenShowcase}
              className={`flex min-w-[112px] items-center justify-center border-r border-white/12 px-5 font-mono-ui text-[11.5px] font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                view === 'project'
                  ? 'bg-[#fffddb] text-[#181616]'
                  : 'text-[#fffddb]/80 hover:bg-white/5 hover:text-[#fffddb]'
              }`}
            >
              Projects
            </button>
            <div className="flex-1" />
          </div>

          {/* Bottom Bar: AK Monogram Square | Motion + Graphic + Video + AI / Live IST */}
          <div className="flex flex-1 items-stretch">
            <button
              onClick={onNavigateHome}
              title="Return to Home"
              className="group flex w-[140px] shrink-0 items-center justify-center border-r border-white/12 transition-colors hover:bg-white/5 cursor-pointer"
            >
              <div className="flex h-[72px] w-[72px] flex-col items-center justify-center border border-[#ff3831]/60 bg-[#ff3831]/10 transition-colors group-hover:bg-[#ff3831]">
                <span className="font-display text-[36px] leading-none tracking-tight text-[#fffddb]">
                  AK
                </span>
              </div>
            </button>

            <div className="flex flex-1 flex-col">
              <div className="flex h-1/2 items-center justify-center border-b border-white/12 px-4">
                <span className="font-display text-[22px] leading-none tracking-[0.02em] text-[#fffddb] lg:text-[26px]">
                  {profile.taglineLeft || 'Motion + Graphic + Video + AI'}
                </span>
              </div>
              <div className="flex h-1/2 items-center justify-center px-4">
                <span className="flex items-center gap-1.5 font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[#fffddb]/55">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff3831] animate-pulse" />
                  <span>IN • {timecode} IST</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER SECTION: Brand Wordmark + Role */}
        <button
          onClick={onNavigateHome}
          title="Return to Home"
          className="group flex flex-col items-center justify-center px-6 text-center transition-colors hover:bg-white/[0.02] cursor-pointer"
        >
          <span className="flex items-baseline gap-2.5 text-[44px] leading-none text-[#fffddb] lg:text-[52px]">
            <span className="font-bold tracking-[-0.03em]">{profile.firstName}</span>
            <span className="font-display italic font-normal text-[48px] lg:text-[56px]">
              {profile.lastName}
            </span>
          </span>
          <span className="mt-3 font-mono-ui text-[11.5px] uppercase tracking-[0.2em] text-[#fffddb]/55">
            {profile.role || 'Motion & Graphic Designer'}
          </span>
        </button>

        {/* RIGHT SECTION */}
        <div className="flex flex-col border-l border-white/12">
          {/* Top Bar: spacer | Skills | Experience */}
          <div className="flex h-[54px] items-stretch border-b border-white/12">
            <div className="flex-1" />
            <button
              onClick={() => onToggleSection('skills')}
              className={`flex min-w-[106px] items-center justify-center border-l border-white/12 px-5 font-mono-ui text-[11.5px] font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                view === 'skills'
                  ? 'bg-[#ff3831] text-[#fffddb]'
                  : 'text-[#fffddb]/80 hover:bg-white/5 hover:text-[#fffddb]'
              }`}
            >
              Skills
            </button>
            <button
              onClick={() => onToggleSection('experience')}
              className={`flex min-w-[124px] items-center justify-center border-l border-white/12 px-5 font-mono-ui text-[11.5px] font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                view === 'experience'
                  ? 'bg-[#ff3831] text-[#fffddb]'
                  : 'text-[#fffddb]/80 hover:bg-white/5 hover:text-[#fffddb]'
              }`}
            >
              Experience
            </button>
          </div>

          {/* Bottom Bar: Tagline Right / Location | Start A Project Square CTA */}
          <div className="flex flex-1 items-stretch">
            <div className="flex flex-1 flex-col">
              <div className="flex h-1/2 items-center justify-center border-b border-white/12 px-4">
                <span className="font-display text-[22px] leading-none tracking-[0.02em] text-[#fffddb] lg:text-[26px]">
                  {profile.taglineRight || 'Creative Visual Designer'}
                </span>
              </div>
              <div className="flex h-1/2 items-center justify-center px-4">
                <span className="font-mono-ui text-[11px] uppercase tracking-[0.16em] text-[#fffddb]/45">
                  {profile.location || 'Mumbai, India'}
                </span>
              </div>
            </div>

            <div className="flex w-[156px] shrink-0 items-stretch border-l border-white/12 p-2">
              <button
                onClick={onToggleContact}
                className="flex h-full w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#ff3831] px-2 font-display text-[23px] leading-none text-[#fffddb] transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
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
        </div>
      </div>

      {/* Mobile Square-Grid Header */}
      <div className="flex h-[78px] items-stretch justify-between md:hidden">
        <button
          onClick={() => handleMobileNav(onNavigateHome)}
          className="flex items-center px-3.5 text-left"
        >
          <span className="flex items-baseline gap-1 text-[20px] leading-none text-[#fffddb]">
            <span className="font-bold tracking-tight">{profile.firstName}</span>
            <span className="font-display italic text-[23px]">{profile.lastName}</span>
          </span>
        </button>

        <div className="flex items-stretch">
          <div className="flex items-center border-l border-white/12 p-1.5">
            <button
              onClick={() => handleMobileNav(onToggleContact)}
              className="h-full rounded-[3px] bg-[#ff3831] px-3.5 font-display text-[15px] leading-none text-[#fffddb]"
            >
              {isContact ? 'Close' : 'Start A Project'}
            </button>
          </div>
          <button
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex w-[54px] items-center justify-center border-l border-white/12 text-[#fffddb]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4 text-[#ff3831]" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Square-Grid Menu */}
      {mobileMenuOpen && (
        <div className="animate-fade-fast border-t border-white/12 bg-[#181616] md:hidden">
          <nav aria-label="Mobile Primary" className="grid grid-cols-1 divide-y divide-white/12">
            {navItems.map((item, idx) => {
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleMobileNav(item.onClick)}
                  className={`flex items-center justify-between px-4 py-3.5 font-mono-ui text-[12px] font-medium uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? 'bg-[#ff3831] text-[#fffddb]'
                      : 'text-[#fffddb]/85 active:bg-white/10'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] opacity-60">0{idx + 1}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center justify-between border-t border-white/12 px-4 py-3 font-mono-ui text-[10px] uppercase tracking-wider text-[#fffddb]/55">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3831] animate-pulse" />
              IN • {timecode} IST
            </span>
            <span>{profile.taglineLeft || 'Motion + Graphic + Video + AI'}</span>
          </div>
        </div>
      )}
    </header>
  );
}
