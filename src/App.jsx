import React, { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import GlobeCanvas from './components/GlobeCanvas';
import Ticker from './components/Ticker';
import AboutDrawer from './components/AboutDrawer';
import ContactOverlay from './components/ContactOverlay';
import ProjectShowcase from './components/ProjectShowcase';
import AdminPanel from './components/AdminPanel';

function parseRoute() {
  const path = window.location.pathname;
  if (path === '/about') return { view: 'about', slug: null };
  if (path === '/skills') return { view: 'skills', slug: null };
  if (path === '/experience') return { view: 'experience', slug: null };
  if (path === '/contact') return { view: 'contact', slug: null };
  if (path === '/admin') return { view: 'admin', slug: null };
  if (path.startsWith('/projects/')) {
    return { view: 'project', slug: decodeURIComponent(path.replace('/projects/', '')) };
  }
  return { view: 'home', slug: null };
}

const FALLBACK_DATA = {
  profile: {
    firstName: 'Animesh',
    lastName: 'Kumar',
    role: 'Motion & Graphic Designer',
    taglineLeft: 'Motion + Graphic + Video + AI',
    taglineRight: 'Creative Visual Designer',
    aboutHeading: 'ANIMESH KUMAR',
    aboutParagraphs: [
      'Creative Motion Graphics & Graphic Designer with 4+ years of experience in motion design, graphic design, video editing, and visual communication.',
      'Experienced in creating engaging promotional videos, brand identities, social media creatives, marketing campaigns, and AI-powered visual content for 8+ ambitious brands.',
      'Combining kinetic storytelling in After Effects and Premiere Pro with sharp brand direction in Photoshop and Illustrator to build visuals that stop the scroll.'
    ],
    phone: '+91 9123179752',
    email: 'animesh913513@gmail.com',
    behance: 'https://www.behance.net/animeshk',
    behanceDisplay: 'www.behance.net/animeshk',
    location: 'Mumbai, India',
    tickerItems: [
      'SENIOR MOTION GRAPHIC DESIGNER AT PURPLE FOX LEISURE',
      '4+ YEARS IN MOTION DESIGN & VISUAL COMMUNICATION',
      '8+ BRANDS SCALED WITH PROMOTIONAL VIDEOS & MOTION GRAPHICS',
      'AI-POWERED CREATIVE CAMPAIGNS & VISUAL STORYTELLING',
      'AFTER EFFECTS • PREMIERE PRO • PHOTOSHOP • ILLUSTRATOR'
    ]
  },
  projects: [],
  experience: [],
  skills: [],
  education: [
    {
      id: 'edu-1',
      degree: 'VFX Compositing & Editing',
      institution: 'Arena Animation Institute, Andheri West (Mumbai)',
      period: '2022 – 2024'
    },
    {
      id: 'edu-2',
      degree: 'Bachelor of Commerce',
      institution: 'Yashwantrao Chavan Maharashtra Open University',
      period: '2018 – 2022'
    }
  ],
  inquiries: []
};

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState(parseRoute);

  const fetchPortfolio = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('animesh_admin_token') || '';
      const res = await fetch('/api/portfolio', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const json = await res.json();
      if (res.ok && json && json.profile) {
        setData(json);
      } else {
        console.error('Portfolio API error:', json);
        setData((prev) => prev || FALLBACK_DATA);
      }
    } catch (err) {
      console.error('Failed to load portfolio:', err);
      setData((prev) => prev || FALLBACK_DATA);
    } finally {
      setTimeout(() => setLoading(false), 350);
    }
  }, []);

  useEffect(() => {
    fetchPortfolio();
  }, [fetchPortfolio]);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path, nextRoute, replace = false) => {
    if (replace) {
      window.history.replaceState({}, '', path);
    } else {
      window.history.pushState({}, '', path);
    }
    setRoute(nextRoute);
  }, []);

  const goHome = () => navigate('/', { view: 'home', slug: null });
  const toggleSection = (section) =>
    route.view === section
      ? goHome()
      : navigate(`/${section}`, { view: section, slug: null });
  const openSection = (section) => navigate(`/${section}`, { view: section, slug: null });
  const toggleContact = () =>
    route.view === 'contact'
      ? goHome()
      : navigate('/contact', { view: 'contact', slug: null });
  const openProject = (proj) =>
    navigate(`/projects/${proj.slug}`, { view: 'project', slug: proj.slug });

  if (loading || !data) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#181616] text-[#fffddb]">
        <div className="flex items-baseline gap-1.5 text-[42px]">
          <span className="font-bold tracking-tight">Animesh</span>
          <span className="font-display italic text-[48px]">Kumar</span>
        </div>
        <p className="mt-3 font-mono-ui text-[11px] uppercase tracking-[0.22em] text-[#fffddb]/55">
          LOADING...
        </p>
      </div>
    );
  }

  const { profile, projects, experience, skills, education } = data;
  const isDrawerOpen = route.view === 'about' || route.view === 'skills' || route.view === 'experience';
  const showGlobe = route.view === 'home' || isDrawerOpen || route.view === 'contact' || route.view === 'project';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181616] text-[#fffddb]">
      {/* Full-viewport 3D Curved Wireframe Globe Canvas (stays live behind ProjectShowcase for seamless open/close morph) */}
      {showGlobe && (
        <div
          className={`fixed inset-0 z-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            route.view === 'project' ? 'scale-[1.12] opacity-25 pointer-events-none' : 'scale-100 opacity-100'
          }`}
        >
          <GlobeCanvas
            projects={projects}
            dimmed={isDrawerOpen || route.view === 'contact' || route.view === 'project'}
            onSelectProject={openProject}
          />
        </div>
      )}

      {/* Sleek Studio Header (hidden in project showcase & admin) */}
      {route.view !== 'project' && route.view !== 'admin' && (
        <Header
          profile={profile}
          view={route.view}
          onNavigateHome={goHome}
          onOpenShowcase={() => {
            if (projects && projects.length > 0) {
              openProject(projects[0]);
            } else {
              navigate('/projects/empty', { view: 'project', slug: 'empty' });
            }
          }}
          onToggleSection={toggleSection}
          onToggleContact={toggleContact}
        />
      )}

      {/* Bottom Floating Marquee Ticker on Home */}
      {route.view === 'home' && <Ticker items={profile.tickerItems} />}

      {/* Dedicated Left-Aligned Drawers for About Me, Skills, and Experience */}
      {isDrawerOpen && (
        <AboutDrawer
          section={route.view}
          profile={profile}
          experience={experience}
          skills={skills}
          education={education}
          onSwitchSection={openSection}
          onClose={goHome}
        />
      )}

      {/* 3-Column Contact / Start A Project Overlay */}
      {route.view === 'contact' && (
        <ContactOverlay profile={profile} onSubmitted={fetchPortfolio} />
      )}

      {/* Full-Width Project Showcase Bento Feed */}
      {route.view === 'project' && (
        <ProjectShowcase
          profile={profile}
          projects={projects}
          activeSlug={route.slug}
          onSelectSlug={(slug) => navigate(`/projects/${slug}`, { view: 'project', slug }, true)}
          onBackToGlobe={goHome}
          onOpenSection={openSection}
          onToggleContact={toggleContact}
        />
      )}

      {/* Full-Featured Admin CMS Panel (accessible directly via /admin) */}
      {route.view === 'admin' && (
        <AdminPanel data={data} onRefresh={fetchPortfolio} onExit={goHome} />
      )}
    </div>
  );
}
