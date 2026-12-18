import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, CheckCircle2, Check } from 'lucide-react';

const DEFAULT_PROJECT_SCOPES = [
  'Motion Graphics & Promotional Reels',
  'Video Editing & Post-Production',
  'Brand Identity & Social Media Creatives',
  'AI-Powered Visual Campaign',
  'Product Retouching & Catalogues',
  'Full Retainer / Ongoing Collaboration'
];

function WireframeGlobeDecoration() {
  return (
    <svg
      viewBox="0 0 420 220"
      className="pointer-events-none w-full select-none opacity-45"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="210" cy="240" r="215" stroke="#46443d" strokeWidth="1" />
      <ellipse cx="210" cy="240" rx="165" ry="215" stroke="#46443d" strokeWidth="1" />
      <ellipse cx="210" cy="240" rx="105" ry="215" stroke="#46443d" strokeWidth="1" />
      <ellipse cx="210" cy="240" rx="45" ry="215" stroke="#46443d" strokeWidth="1" />
      <line x1="210" y1="25" x2="210" y2="220" stroke="#46443d" strokeWidth="1" />
      <path d="M22 140 Q210 92 398 140" stroke="#46443d" strokeWidth="1" />
      <path d="M62 84 Q210 50 358 84" stroke="#46443d" strokeWidth="1" />
      <path d="M5 196 Q210 154 415 196" stroke="#46443d" strokeWidth="1" />
    </svg>
  );
}

const WEB3FORMS_ACCESS_KEY = 'b7741030-762a-40fa-a61b-cc9b86896469';

export default function ContactOverlay({ profile, onSubmitted }) {
  const projectScopes =
    Array.isArray(profile?.projectScopes) && profile.projectScopes.length > 0
      ? profile.projectScopes
      : DEFAULT_PROJECT_SCOPES;
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    budget: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [scopeOpen, setScopeOpen] = useState(false);
  const scopeRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (scopeRef.current && !scopeRef.current.contains(e.target)) {
        setScopeOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.budget) {
      setError('Please select a Project Scope.');
      setScopeOpen(true);
      return;
    }
    setSubmitting(true);
    try {
      // 1. Send email notification via Web3Forms
      const web3Res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `New Project Inquiry from ${form.name} — Animesh Kumar Portfolio`,
          from_name: 'Animesh Kumar Portfolio',
          name: form.name,
          email: form.email,
          company: form.company,
          phone: form.phone,
          project_scope: form.budget,
          message: form.message
        })
      });
      const web3Json = await web3Res.json();
      if (!web3Res.ok || !web3Json.success) {
        throw new Error(web3Json.message || 'Failed to send message via Web3Forms');
      }

      // 2. Also log locally so it appears in the /admin Inquiries tab
      fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      }).catch(() => {});

      setSent(true);
      setForm({ name: '', email: '', company: '', phone: '', budget: '', message: '' });
      onSubmitted?.();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-fast dark-scroll fixed inset-0 top-[78px] z-30 bg-[#181616]/80 backdrop-blur-2xl md:top-[184px]">
      <div className="mx-auto grid min-h-full max-w-[1440px] grid-cols-1 gap-4 p-4 md:grid-cols-11 md:p-6">
        {/* Left Column (4/11) */}
        <div className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-[28px] px-7 pt-9 md:col-span-4 md:px-9 md:pt-10">
          <div>
            <h1 className="font-display text-[50px] uppercase leading-[0.94] tracking-tight text-[#fffddb] lg:text-[64px]">
              BIG IDEA? YOU KNOW WHERE TO FIND ME.
            </h1>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-4 text-[14px] leading-[1.55] text-[#fffddb]/85">
                <p>
                  Schedule an introductory call to discuss your next motion video, brand campaign,
                  or AI-powered creative project.
                </p>
                <p>
                  Explore more work at{' '}
                  <a
                    href={profile.behance || 'https://www.behance.net/animeshk'}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-[#fffddb]/50 underline-offset-4 hover:text-[#ff3831]"
                  >
                    {profile.behanceDisplay || 'www.behance.net/animeshk'}
                  </a>
                  .
                </p>
              </div>

              <div className="space-y-5 font-mono-ui text-[12px] uppercase tracking-wider text-[#fffddb]">
                <div className="space-y-1.5">
                  <a href={`tel:${profile.phone}`} className="block transition-colors hover:text-[#ff3831]">
                    {profile.phone || '+91 9123179752'}
                  </a>
                  <a
                    href={`mailto:${profile.email}`}
                    className="block break-all transition-colors hover:text-[#ff3831]"
                  >
                    {profile.email || 'animesh913513@gmail.com'}
                  </a>
                </div>
                <div className="space-y-1.5 text-[#fffddb]/75">
                  <a
                    href={profile.behance || 'https://www.behance.net/animeshk'}
                    target="_blank"
                    rel="noreferrer"
                    className="block transition-colors hover:text-[#ff3831]"
                  >
                    BEHANCE
                  </a>
                  <span className="block text-[#fffddb]/50">{profile.location || 'MUMBAI, INDIA'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="-mx-10 mt-6">
            <WireframeGlobeDecoration />
          </div>
        </div>

        {/* Center Column (6/11): Inquiry Form */}
        <div className="glass-panel rounded-[28px] px-7 py-9 md:col-span-6 md:px-11 md:py-10">
          {sent ? (
            <div className="flex h-full max-w-[640px] flex-col justify-center py-12">
              <CheckCircle2 className="h-10 w-10 text-[#ff3831]" />
              <h2 className="mt-4 font-display text-[40px] uppercase leading-tight text-[#fffddb]">
                MESSAGE RECEIVED.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#fffddb]/75">
                Thanks for reaching out! Your project brief has been saved and Animesh will get back
                to you shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-7 w-fit rounded-[6px] bg-[#ff3831] px-6 py-3 font-display text-[19px] text-[#fffddb] transition-all hover:brightness-110 cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-[660px] space-y-3.5">
              <input
                type="text"
                required
                placeholder="Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="glass-input w-full rounded-[16px] px-4 py-3.5 text-[14px] text-[#fffddb] placeholder:text-[#fffddb]/45 focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="glass-input w-full rounded-[16px] px-4 py-3.5 text-[14px] text-[#fffddb] placeholder:text-[#fffddb]/45 focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Company / Brand *"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="glass-input w-full rounded-[16px] px-4 py-3.5 text-[14px] text-[#fffddb] placeholder:text-[#fffddb]/45 focus:outline-none"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="glass-input w-full rounded-[16px] px-4 py-3.5 text-[14px] text-[#fffddb] placeholder:text-[#fffddb]/45 focus:outline-none"
              />
              {/* Custom Curvy Liquid Glass Project Scope Dropdown */}
              <div ref={scopeRef} className="relative">
                <button
                  type="button"
                  onClick={() => setScopeOpen((o) => !o)}
                  aria-haspopup="listbox"
                  aria-expanded={scopeOpen}
                  className={`glass-input flex w-full items-center justify-between rounded-[16px] px-4 py-3.5 text-left text-[14px] focus:outline-none cursor-pointer ${
                    form.budget ? 'text-[#fffddb]' : 'text-[#fffddb]/45'
                  }`}
                >
                  <span className="truncate">{form.budget || 'Project Scope *'}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#ff3831] transition-transform duration-200 ${
                      scopeOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {scopeOpen && (
                  <ul
                    role="listbox"
                    className="glass-dropdown animate-fade-fast absolute left-0 right-0 top-[calc(100%+8px)] z-40 space-y-1 rounded-[20px] p-2"
                  >
                    {projectScopes.map((scope) => {
                      const selected = form.budget === scope;
                      return (
                        <li key={scope}>
                          <button
                            type="button"
                            onClick={() => {
                              setForm({ ...form, budget: scope });
                              setScopeOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-[12px] px-3.5 py-2.5 text-left text-[13.5px] transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#ff3831]/18 font-medium text-[#fffddb]'
                                : 'text-[#fffddb]/85 hover:bg-white/10 hover:text-[#fffddb]'
                            }`}
                          >
                            <span>{scope}</span>
                            {selected && <Check className="h-4 w-4 shrink-0 text-[#ff3831]" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <textarea
                rows={4}
                placeholder="A brief description of your project is always best :)"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="glass-input w-full resize-none rounded-[16px] px-4 py-3.5 text-[14px] text-[#fffddb] placeholder:text-[#fffddb]/45 focus:outline-none"
              />

              {error && <p className="font-mono-ui text-[12px] text-[#ff3831]">{error}</p>}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="glass-cta rounded-full px-8 py-3 font-display text-[20px] leading-none text-[#fffddb] transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : "Let's Connect!"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Column (1/11): Bottom-anchored micro tagline */}
        <div className="flex flex-col items-center justify-end px-2 pb-6 pt-4 md:col-span-1">
          <div className="flex flex-col items-center gap-2 text-center">
            <svg viewBox="0 0 36 36" className="h-6 w-6 text-[#ff3831]" fill="currentColor" aria-hidden="true">
              <path d="M18 30.5l-1.45-1.32C11.4 24.5 8 21.4 8 17.6 8 14.5 10.42 12 13.5 12c1.74 0 3.41.81 4.5 2.09C19.09 12.81 20.76 12 22.5 12 25.58 12 28 14.5 28 17.6c0 3.8-3.4 6.9-8.55 11.58L18 30.5z" />
            </svg>
            <p className="font-mono-ui text-[9px] font-medium uppercase leading-[1.35] tracking-[0.05em] text-[#fffddb]/80">
              FOR AMBITIOUS BRANDS READY TO SCALE
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
