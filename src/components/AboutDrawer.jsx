import React from 'react';
import { X, ArrowUpRight } from 'lucide-react';

export default function AboutDrawer({
  section = 'about',
  profile,
  experience = [],
  skills = [],
  education = [],
  onSwitchSection,
  onClose
}) {
  // Group skills by category dynamically
  const skillGroups = skills.reduce((acc, item) => {
    const cat = (item.category || 'CORE SKILLS').toUpperCase();
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 top-[76px] z-30 flex p-3 md:top-[118px] md:p-5">
      {/* Floating Curvy iPhone Liquid Glass Panel */}
      <aside
        key={section}
        className="glass-panel animate-slide-left dark-scroll relative flex h-full w-full flex-col rounded-[28px] px-7 py-8 md:w-[39%] md:min-w-[420px] md:px-9 md:py-9"
      >
        {/* Top bar with close button */}
        <div className="mb-6 flex items-center justify-between border-b border-[#46443d]/70 pb-3">
          <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
            {section === 'about' && '01 / ABOUT ME'}
            {section === 'skills' && '02 / SKILLS & SOFTWARE'}
            {section === 'experience' && '03 / WORK EXPERIENCE'}
          </span>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="flex items-center gap-1 rounded-full border border-[#46443d] px-2.5 py-1 font-mono-ui text-[10px] uppercase tracking-wider text-[#fffddb]/70 transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
          >
            <X className="h-3 w-3" /> Close
          </button>
        </div>

        {/* ================= ABOUT ME VIEW ================= */}
        {section === 'about' && (
          <div className="pb-10">
            <h1 className="font-display text-[48px] uppercase leading-[0.95] tracking-tight text-[#fffddb] lg:text-[60px]">
              {profile.aboutHeading || `${profile.firstName} ${profile.lastName}`}
            </h1>
            <p className="mt-2 font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[#ff3831]">
              {profile.role || 'Motion & Graphic Designer'}
            </p>

            <div className="mt-6 space-y-4 text-[15px] leading-[1.6] text-[#fffddb]/90">
              {(profile.aboutParagraphs || []).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Direct Links & Contact */}
            <div className="glass-card mt-8 grid grid-cols-1 gap-3 rounded-[20px] p-4 font-mono-ui text-[11px] uppercase tracking-wider">
              <div className="flex items-center justify-between">
                <span className="text-[#fffddb]/45">Location</span>
                <span className="text-[#fffddb]">{profile.location || 'Mumbai, India'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#fffddb]/45">Email</span>
                <a href={`mailto:${profile.email}`} className="text-[#fffddb] hover:text-[#ff3831]">
                  {profile.email}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#fffddb]/45">Phone</span>
                <a href={`tel:${profile.phone}`} className="text-[#fffddb] hover:text-[#ff3831]">
                  {profile.phone}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#fffddb]/45">Portfolio</span>
                <a
                  href={profile.behance || 'https://www.behance.net/animeshk'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#ff3831] hover:underline"
                >
                  {profile.behanceDisplay || 'behance.net/animeshk'}
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Education */}
            {education.length > 0 && (
              <section className="mt-9">
                <h2 className="font-mono-ui text-[12px] font-medium uppercase tracking-[0.12em] text-[#ff3831]">
                  EDUCATION
                </h2>
                <div className="mt-3 divide-y divide-[#fffddb]/15 border-t border-[#fffddb]/15">
                  {education.map((edu) => (
                    <div key={edu.id} className="py-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[14px] font-medium text-[#fffddb]">{edu.degree}</span>
                        <span className="font-mono-ui text-[10px] text-[#fffddb]/50">{edu.period}</span>
                      </div>
                      <p className="mt-1 text-[13px] text-[#fffddb]/65">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quick jump links to Skills & Experience */}
            <div className="mt-8 flex gap-3">
              <button
                onClick={() => onSwitchSection('skills')}
                className="glass-card flex-1 rounded-full py-2.5 font-mono-ui text-[11px] uppercase tracking-wider text-[#fffddb]/85 transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
              >
                View Skills ({skills.length})
              </button>
              <button
                onClick={() => onSwitchSection('experience')}
                className="glass-card flex-1 rounded-full py-2.5 font-mono-ui text-[11px] uppercase tracking-wider text-[#fffddb]/85 transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
              >
                Experience ({experience.length})
              </button>
            </div>
          </div>
        )}

        {/* ================= SKILLS VIEW ================= */}
        {section === 'skills' && (
          <div className="pb-10">
            <h1 className="font-display text-[48px] uppercase leading-[0.95] tracking-tight text-[#fffddb] lg:text-[58px]">
              SKILLS &amp; STACK
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#fffddb]/75">
              Core motion, graphic design, VFX compositing, AI-powered visual creation, and
              industry-standard Adobe Creative Cloud tools.
            </p>

            {Object.entries(skillGroups).map(([category, items]) => (
              <section key={category} className="mt-8">
                <div className="flex items-center justify-between">
                  <h2 className="font-mono-ui text-[12px] font-medium uppercase tracking-[0.12em] text-[#ff3831]">
                    {category}
                  </h2>
                  <span className="font-mono-ui text-[10px] text-[#fffddb]/40">
                    {items.length} ITEMS
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[#fffddb]/15 border-t border-[#fffddb]/15">
                  {items.map((skill) => (
                    <li
                      key={skill.id}
                      className="flex items-center justify-between py-3 text-[15px] text-[#fffddb]/85 transition-colors hover:text-[#fffddb]"
                    >
                      <span>{skill.name}</span>
                      {skill.level && (
                        <span className="rounded-full border border-[#fffddb]/15 px-2.5 py-0.5 font-mono-ui text-[10px] uppercase tracking-wider text-[#fffddb]/55">
                          {skill.level}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {/* ================= EXPERIENCE VIEW ================= */}
        {section === 'experience' && (
          <div className="pb-10">
            <h1 className="font-display text-[48px] uppercase leading-[0.95] tracking-tight text-[#fffddb] lg:text-[58px]">
              EXPERIENCE
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#fffddb]/75">
              4+ years delivering motion graphics, promotional video campaigns, brand identities,
              and high-converting digital creatives.
            </p>

            <div className="mt-8 divide-y divide-[#fffddb]/15 border-t border-[#fffddb]/15">
              {experience.map((exp, idx) => (
                <article key={exp.id} className="py-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-ui text-[10px] uppercase tracking-[0.14em] text-[#ff3831]">
                      0{idx + 1} • {exp.period}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-[18px] font-semibold text-[#fffddb]">{exp.role}</h2>
                  <p className="mt-0.5 font-mono-ui text-[11px] uppercase tracking-wider text-[#fffddb]/60">
                    {exp.company}
                  </p>
                  {Array.isArray(exp.bullets) && exp.bullets.length > 0 && (
                    <ul className="mt-3.5 space-y-2 text-[13.5px] leading-[1.5] text-[#fffddb]/80">
                      {exp.bullets.map((b, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff3831]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Clicking right dimmed globe area closes the drawer */}
      <button
        type="button"
        aria-label="Close drawer"
        onClick={onClose}
        className="hidden flex-1 cursor-pointer bg-transparent md:block"
      />
    </div>
  );
}
