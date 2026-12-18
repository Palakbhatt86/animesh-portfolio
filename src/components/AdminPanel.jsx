import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  ArrowLeft,
  Save,
  X,
  Briefcase,
  Sparkles,
  FolderKanban,
  Mail,
  LogOut,
  Check,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Link2,
  SlidersHorizontal
} from 'lucide-react';
import { parseMediaUrl } from '../lib/mediaUrl';

const PATTERNS = ['kinetic', 'bold-type', 'waveform', 'grid-poster', 'rings', 'horizon'];

const LAYOUT_OPTIONS = [
  { value: 'auto', label: 'Auto Fit (Detect)' },
  { value: '1080x1350', label: 'Post Portrait (1080×1350)' },
  { value: '1080x1080', label: 'Square (1080×1080)' },
  { value: '1920x1080', label: 'Video Horizontal (1920×1080)' },
  { value: '1080x1920', label: 'Video Vertical (1080×1920)' },
  { value: '45x35', label: 'Banner (45×35)' },
  { value: 'custom', label: 'Custom Ratio...' }
];

function isVideoUrl(url, mediaType) {
  if (mediaType === 'video') return true;
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url);
}

function detectFileLayout(file) {
  return new Promise((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const classify = (w, h) => {
      URL.revokeObjectURL(objUrl);
      if (!w || !h) return { layout: 'auto', customRatio: '' };
      const ratio = w / h;
      const presets = [
        { key: '1920x1080', r: 1920 / 1080 },
        { key: '45x35', r: 45 / 35 },
        { key: '1080x1080', r: 1 },
        { key: '1080x1350', r: 1080 / 1350 },
        { key: '1080x1920', r: 1080 / 1920 }
      ];
      let best = presets[0];
      let minDiff = Math.abs(ratio - best.r);
      for (const p of presets) {
        const diff = Math.abs(ratio - p.r);
        if (diff < minDiff) {
          minDiff = diff;
          best = p;
        }
      }
      if (minDiff <= 0.12) {
        return { layout: best.key, customRatio: '' };
      }
      return { layout: 'custom', customRatio: `${w}x${h}` };
    };
    if (file.type.startsWith('video/')) {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => resolve(classify(v.videoWidth, v.videoHeight));
      v.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ layout: 'auto', customRatio: '' });
      };
      v.src = objUrl;
    } else {
      const img = new Image();
      img.onload = () => resolve(classify(img.naturalWidth, img.naturalHeight));
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve({ layout: 'auto', customRatio: '' });
      };
      img.src = objUrl;
    }
  });
}

function makeDefaultTiles(title = 'NEW PROJECT', accent = '#ff3831') {
  return [
    { title, subtitle: '01 / HERO FRAME', bg: '#1a0b0b', accent, pattern: 'kinetic', image: '', layout: 'auto' },
    { title: '02', subtitle: 'MOTION DETAIL', bg: accent, accent: '#fffddb', pattern: 'bold-type', image: '', layout: 'auto' },
    { title: '24 FPS', subtitle: 'AFTER EFFECTS', bg: '#0e1217', accent: '#5ce1e6', pattern: 'waveform', image: '', layout: 'auto' },
    { title: 'SYSTEM', subtitle: 'VISUAL GRID', bg: '#f5efe0', accent: '#181616', pattern: 'grid-poster', image: '', layout: 'auto' },
    { title: 'CRAFT', subtitle: 'ART DIRECTION', bg: '#1d1a16', accent: '#ffb800', pattern: 'rings', image: '', layout: 'auto' },
    { title, subtitle: 'FULL CAMPAIGN', bg: '#140f1f', accent: '#c084fc', pattern: 'horizon', image: '', layout: 'auto' }
  ];
}

export default function AdminPanel({ data, onRefresh, onExit }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('animesh_admin_token') || '');
  const [checkingAuth, setCheckingAuth] = useState(Boolean(sessionStorage.getItem('animesh_admin_token')));
  const [authed, setAuthed] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Change password modal state
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');

  const [tab, setTab] = useState(() => sessionStorage.getItem('animesh_admin_tab') || 'projects');
  const selectTab = (nextTab) => {
    setTab(nextTab);
    sessionStorage.setItem('animesh_admin_tab', nextTab);
  };
  const [toast, setToast] = useState('');

  // Editors
  const [editingProject, setEditingProject] = useState(null);
  const [editingExp, setEditingExp] = useState(null);
  const [skillForm, setSkillForm] = useState({ id: null, name: '', category: 'CORE SKILLS', level: 'Expert' });
  const [siteForm, setSiteForm] = useState(() => ({
    profile: { ...(data.profile || {}) },
    education: Array.isArray(data.education) ? data.education.map((e) => ({ ...e })) : []
  }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSiteForm({
      profile: {
        firstName: data.profile?.firstName || '',
        lastName: data.profile?.lastName || '',
        role: data.profile?.role || '',
        taglineLeft: data.profile?.taglineLeft || '',
        taglineRight: data.profile?.taglineRight || '',
        aboutHeading: data.profile?.aboutHeading || '',
        aboutParagraphs: Array.isArray(data.profile?.aboutParagraphs) ? [...data.profile.aboutParagraphs] : [''],
        phone: data.profile?.phone || '',
        email: data.profile?.email || '',
        behance: data.profile?.behance || '',
        behanceDisplay: data.profile?.behanceDisplay || '',
        location: data.profile?.location || '',
        tickerItems: Array.isArray(data.profile?.tickerItems) ? [...data.profile.tickerItems] : [],
        projectScopes: Array.isArray(data.profile?.projectScopes)
          ? [...data.profile.projectScopes]
          : [
              'Motion Graphics & Promotional Reels',
              'Video Editing & Post-Production',
              'Brand Identity & Social Media Creatives',
              'AI-Powered Visual Campaign',
              'Product Retouching & Catalogues',
              'Full Retainer / Ongoing Collaboration'
            ]
      },
      education: Array.isArray(data.education) ? data.education.map((e) => ({ ...e })) : []
    });
  }, [data.profile, data.education]);

  const saveSiteSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedProfile = {
        ...siteForm.profile,
        aboutParagraphs: (siteForm.profile.aboutParagraphs || []).map((p) => p.trim()).filter(Boolean),
        tickerItems: (siteForm.profile.tickerItems || []).map((t) => t.trim()).filter(Boolean),
        projectScopes: (siteForm.profile.projectScopes || []).map((s) => s.trim()).filter(Boolean)
      };
      const cleanedEducation = (siteForm.education || [])
        .filter((ed) => ed.degree?.trim() || ed.institution?.trim())
        .map((ed, i) => ({
          id: ed.id || `edu-${Date.now()}-${i}`,
          degree: (ed.degree || '').trim(),
          institution: (ed.institution || '').trim(),
          period: (ed.period || '').trim()
        }));

      const res = await adminFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ profile: cleanedProfile, education: cleanedEducation })
      });
      if (!res.ok) throw new Error('Save failed');
      await onRefresh();
      showToast('Website profile & settings saved');
    } catch {
      showToast('Failed to save site settings');
    } finally {
      setSaving(false);
    }
  };
  const [uploadingTileIdx, setUploadingTileIdx] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  // Verify existing session token on mount
  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      setAuthed(false);
      return;
    }
    let cancelled = false;
    fetch('/api/auth/verify', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setAuthed(true);
          onRefresh();
        } else {
          sessionStorage.removeItem('animesh_admin_token');
          setToken('');
          setAuthed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setAuthed(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingAuth(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Authenticated API helper
  const adminFetch = async (url, options = {}) => {
    const activeToken = token || sessionStorage.getItem('animesh_admin_token') || '';
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        Authorization: `Bearer ${activeToken}`
      }
    });
    if (res.status === 401) {
      sessionStorage.removeItem('animesh_admin_token');
      setToken('');
      setAuthed(false);
      setAuthError('Session expired. Please sign in again.');
      throw new Error('Unauthorized');
    }
    return res;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: username.trim(), password })
      });
      const json = await res.json();
      if (!res.ok || !json.token) {
        setAuthError(json.error || 'Invalid email or password');
        return;
      }
      sessionStorage.setItem('animesh_admin_token', json.token);
      setToken(json.token);
      setAuthed(true);
      setPassword('');
      await onRefresh();
    } catch {
      setAuthError('Unable to reach authentication server');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('animesh_admin_token');
    setToken('');
    setAuthed(false);
    setPassword('');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    try {
      const res = await adminFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setPwError(json.error || 'Failed to update password');
        return;
      }
      sessionStorage.setItem('animesh_admin_token', json.token);
      setToken(json.token);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwModalOpen(false);
      showToast('Admin password updated');
    } catch {
      setPwError('Failed to update password');
    }
  };

  // --- PROJECT HANDLERS ---
  const openNewProject = () => {
    setEditingProject({
      id: null,
      title: '',
      slug: '',
      category: 'MOTION GRAPHICS',
      client: '',
      year: String(new Date().getFullYear()),
      description: '',
      accent: '#ff3831',
      tiles: makeDefaultTiles('NEW PROJECT', '#ff3831')
    });
  };

  const openEditProject = (proj) => {
    const tiles =
      Array.isArray(proj.tiles) && proj.tiles.length > 0
        ? proj.tiles.map((t) => ({ layout: 'auto', ...t }))
        : makeDefaultTiles(proj.title, proj.accent || '#ff3831');
    setEditingProject({ ...proj, tiles });
  };

  const addCreativeTile = () => {
    setEditingProject((prev) => {
      const nextNum = (prev.tiles || []).length + 1;
      const newTile = {
        title: `CREATIVE ${String(nextNum).padStart(2, '0')}`,
        subtitle: 'BRAND ASSET',
        bg: '#1c1919',
        accent: prev.accent || '#ff3831',
        pattern: PATTERNS[nextNum % PATTERNS.length],
        image: '',
        layout: 'auto'
      };
      return { ...prev, tiles: [...(prev.tiles || []), newTile] };
    });
  };

  const removeCreativeTile = (idx) => {
    setEditingProject((prev) => {
      if ((prev.tiles || []).length <= 1) return prev;
      return { ...prev, tiles: prev.tiles.filter((_, i) => i !== idx) };
    });
  };

  const handleTileUpload = async (idx, file) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name);
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(file.name);
    if (!isVideo && !isImage) {
      showToast('Please select an image or video file');
      return;
    }
    if (file.size > 1024 * 1024 * 1024) {
      showToast('File exceeds 1 GB limit');
      return;
    }

    setUploadingTileIdx(idx);
    try {
      let uploadedUrl = '';
      const cfgRes = await adminFetch('/api/upload-config');
      const cfg = cfgRes.ok ? await cfgRes.json() : {};

      if (cfg.supabaseUrl && cfg.supabaseKey && cfg.bucket) {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const objectPath = `projects/${Date.now()}-${cleanName}`;
        const uploadUrl = `${cfg.supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${objectPath}`;
        const putRes = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            apikey: cfg.supabaseKey,
            Authorization: `Bearer ${cfg.supabaseKey}`,
            'x-upsert': 'true',
            'Content-Type': file.type || (isVideo ? 'video/mp4' : 'image/png')
          },
          body: file
        });
        if (!putRes.ok) {
          const errText = await putRes.text().catch(() => '');
          throw new Error(errText || 'Direct upload failed');
        }
        uploadedUrl = `${cfg.supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${objectPath}`;
      } else {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Read failed'));
          reader.readAsDataURL(file);
        });
        const res = await adminFetch('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, data: dataUrl })
        });
        const json = await res.json();
        if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed');
        uploadedUrl = json.url;
      }

      setEditingProject((prev) => {
        if (!prev) return prev;
        const next = [...prev.tiles];
        next[idx] = {
          ...next[idx],
          image: uploadedUrl,
          mediaType: isVideo ? 'video' : 'image',
          thumbnailUrl: ''
        };
        return { ...prev, tiles: next };
      });
      showToast(isVideo ? 'Video uploaded' : 'Image uploaded');
    } catch (err) {
      showToast(`Upload failed: ${err.message || 'Try a smaller file or link'}`);
    } finally {
      setUploadingTileIdx(null);
    }
  };

  const handleResolveMediaUrl = async (idx, rawUrl, explicitType) => {
    const trimmed = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(trimmed)) return;
    const parsed = parseMediaUrl(trimmed, explicitType);

    // Resolve Instagram share/post links to canonical embed + thumbnail
    if (parsed.provider === 'instagram' || parsed.needsResolve) {
      setUploadingTileIdx(idx);
      try {
        const res = await adminFetch('/api/resolve-media', {
          method: 'POST',
          body: JSON.stringify({ url: trimmed })
        });
        const json = await res.json();
        if (res.ok && json.resolvedUrl) {
          const resolvedParsed = parseMediaUrl(json.resolvedUrl, explicitType, json.thumbnailUrl);
          setEditingProject((prev) => {
            if (!prev) return prev;
            const next = [...prev.tiles];
            const cur = next[idx];
            next[idx] = {
              ...cur,
              image: json.directVideoUrl || json.resolvedUrl,
              mediaType: json.directVideoUrl ? 'video' : cur.mediaType || resolvedParsed.type,
              thumbnailUrl: json.thumbnailUrl || resolvedParsed.thumbnailUrl || cur.thumbnailUrl || '',
              layout:
                cur.layout && cur.layout !== 'auto'
                  ? cur.layout
                  : resolvedParsed.suggestedLayout || 'auto'
            };
            return { ...prev, tiles: next };
          });
          showToast('Link resolved');
        }
      } catch {
        // Keep pasted link as-is
      } finally {
        setUploadingTileIdx(null);
      }
      return;
    }

    // Apply suggested layout (e.g. YouTube Shorts -> vertical, YouTube -> wide) if layout is still auto
    if (parsed.suggestedLayout || parsed.thumbnailUrl) {
      setEditingProject((prev) => {
        if (!prev) return prev;
        const next = [...prev.tiles];
        const cur = next[idx];
        next[idx] = {
          ...cur,
          thumbnailUrl: parsed.thumbnailUrl || cur.thumbnailUrl || '',
          layout: cur.layout && cur.layout !== 'auto' ? cur.layout : parsed.suggestedLayout || 'auto'
        };
        return { ...prev, tiles: next };
      });
    }
  };

  const saveProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editingProject.id);
      const url = isEdit ? `/api/projects/${editingProject.id}` : '/api/projects';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await adminFetch(url, {
        method,
        body: JSON.stringify(editingProject)
      });
      if (!res.ok) throw new Error('Save failed');
      await onRefresh();
      setEditingProject(null);
      showToast(isEdit ? 'Project updated' : 'Project created');
    } catch {
      showToast('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (id) => {
    await adminFetch(`/api/projects/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('Project moved to Trash');
  };

  // --- EXPERIENCE HANDLERS ---
  const openNewExp = () => {
    setEditingExp({ id: null, role: '', company: '', period: '', bullets: [''] });
  };

  const openEditExp = (exp) => {
    setEditingExp({
      ...exp,
      bullets: Array.isArray(exp.bullets) && exp.bullets.length > 0 ? [...exp.bullets] : ['']
    });
  };

  const saveExperience = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editingExp.id);
      const url = isEdit ? `/api/experience/${editingExp.id}` : '/api/experience';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await adminFetch(url, {
        method,
        body: JSON.stringify({
          ...editingExp,
          bullets: editingExp.bullets.map((b) => b.trim()).filter(Boolean)
        })
      });
      if (!res.ok) throw new Error('Save failed');
      await onRefresh();
      setEditingExp(null);
      showToast(isEdit ? 'Experience updated' : 'Experience added');
    } catch {
      showToast('Failed to save experience');
    } finally {
      setSaving(false);
    }
  };

  const deleteExperience = async (id) => {
    await adminFetch(`/api/experience/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('Experience moved to Trash');
  };

  // --- SKILLS HANDLERS ---
  const saveSkill = async (e) => {
    e.preventDefault();
    if (!skillForm.name.trim()) return;
    setSaving(true);
    try {
      const isEdit = Boolean(skillForm.id);
      const url = isEdit ? `/api/skills/${skillForm.id}` : '/api/skills';
      const method = isEdit ? 'PUT' : 'POST';
      await adminFetch(url, {
        method,
        body: JSON.stringify(skillForm)
      });
      await onRefresh();
      setSkillForm({ id: null, name: '', category: skillForm.category || 'CORE SKILLS', level: 'Expert' });
      showToast(isEdit ? 'Skill updated' : 'Skill added');
    } finally {
      setSaving(false);
    }
  };

  const deleteSkill = async (id) => {
    await adminFetch(`/api/skills/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('Skill moved to Trash');
  };

  const deleteInquiry = async (id) => {
    await adminFetch(`/api/inquiries/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('Inquiry moved to Trash');
  };

  // --- TRASH HANDLERS ---
  const restoreTrashItem = async (type, id) => {
    await adminFetch(`/api/trash/${type}/${id}/restore`, { method: 'POST' });
    await onRefresh();
    showToast('Item restored');
  };

  const permanentDeleteItem = async (type, id) => {
    await adminFetch(`/api/trash/${type}/${id}`, { method: 'DELETE' });
    await onRefresh();
    showToast('Permanently deleted');
  };

  const emptyTrash = async () => {
    await adminFetch('/api/trash/empty', { method: 'DELETE' });
    await onRefresh();
    showToast('Trash emptied permanently');
  };

  if (checkingAuth) {
    return (
      <div className="admin-light-bg fixed inset-0 z-50 flex items-center justify-center">
        <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-[#181616]/55">
          VERIFYING SESSION...
        </p>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="admin-light-bg fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="admin-glass-card w-full max-w-[430px] rounded-[28px] p-7 md:p-9">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
              <Lock className="h-3.5 w-3.5" /> PROTECTED ADMIN
            </span>
            <button
              onClick={onExit}
              className="flex items-center gap-1.5 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/70 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" /> Portfolio
            </button>
          </div>

          <h1 className="mt-5 font-display text-[44px] uppercase leading-none text-[#181616]">
            ADMIN SIGN IN
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#181616]/60">
            Sign in with your administrator email and password to manage Projects, Experience,
            Skills, and Inquiries.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-[0.14em] text-[#181616]/60">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin email"
                className="admin-input mt-1.5 w-full rounded-[14px] px-4 py-3 text-[14px] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-[0.14em] text-[#181616]/60">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="admin-input w-full rounded-[14px] py-3 pl-4 pr-11 text-[14px] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#181616]/45 hover:text-[#181616] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p className="rounded-[12px] border border-[#ff3831]/30 bg-[#ff3831]/8 px-3 py-2 font-mono-ui text-[11px] text-[#ff3831]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="glass-cta mt-2 w-full rounded-full py-3 font-display text-[21px] text-white transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {loggingIn ? 'Signing In...' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const projects = data.projects || [];
  const experience = data.experience || [];
  const skills = data.skills || [];
  const inquiries = data.inquiries || [];
  const trash = data.trash || { projects: [], experience: [], skills: [], inquiries: [] };
  const trashItems = [
    ...(trash.projects || []).map((p) => ({
      type: 'projects',
      badge: 'PROJECT',
      id: p.id,
      title: p.title,
      subtitle: `${p.category || ''} ${p.client ? `• ${p.client}` : ''}`.trim(),
      deletedAt: p.deletedAt
    })),
    ...(trash.experience || []).map((e) => ({
      type: 'experience',
      badge: 'EXPERIENCE',
      id: e.id,
      title: e.role,
      subtitle: `${e.company} • ${e.period}`,
      deletedAt: e.deletedAt
    })),
    ...(trash.skills || []).map((s) => ({
      type: 'skills',
      badge: 'SKILL',
      id: s.id,
      title: s.name,
      subtitle: `${s.category} • ${s.level}`,
      deletedAt: s.deletedAt
    })),
    ...(trash.inquiries || []).map((i) => ({
      type: 'inquiries',
      badge: 'INQUIRY',
      id: i.id,
      title: `${i.name}${i.company ? ` — ${i.company}` : ''}`,
      subtitle: `${i.email}${i.budget ? ` • ${i.budget}` : ''}`,
      deletedAt: i.deletedAt
    }))
  ].sort((a, b) => new Date(b.deletedAt || 0) - new Date(a.deletedAt || 0));

  return (
    <div className="admin-light-bg fixed inset-0 z-50 flex flex-col text-[#181616]">
      {/* Floating White Liquid Glass Top Bar */}
      <div className="shrink-0 space-y-2.5 px-3.5 pt-3 md:px-6 md:pt-3.5">
        <header className="admin-glass-pill flex h-[58px] items-center justify-between rounded-full px-3.5 md:h-[64px] md:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={onExit}
              className="flex items-center gap-1.5 rounded-full border border-[#181616]/12 bg-white px-3 py-1.5 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/80 transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer md:text-[11px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Live Site
            </button>
            <div className="hidden items-baseline gap-1.5 lg:flex">
              <span className="text-[20px] font-bold tracking-tight text-[#181616]">Animesh</span>
              <span className="font-display italic text-[22px] text-[#181616]/80">Admin</span>
            </div>
          </div>

          {/* Desktop Tabs */}
          <nav className="hidden items-center gap-1 rounded-full border border-[#181616]/8 bg-[#181616]/[0.04] p-1 md:flex">
            {[
              { id: 'projects', label: 'Projects', count: projects.length, icon: FolderKanban },
              { id: 'experience', label: 'Experience', count: experience.length, icon: Briefcase },
              { id: 'skills', label: 'Skills', count: skills.length, icon: Sparkles },
              { id: 'site', label: 'Site & Profile', count: null, icon: SlidersHorizontal },
              { id: 'inquiries', label: 'Inquiries', count: inquiries.length, icon: Mail },
              { id: 'trash', label: 'Trash', count: trashItems.length, icon: Trash2 }
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    selectTab(item.id);
                    setEditingProject(null);
                    setEditingExp(null);
                  }}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? 'bg-[#ff3831] text-white shadow-sm'
                      : 'text-[#181616]/65 hover:bg-white hover:text-[#181616]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.count !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-black/20 text-white' : 'bg-[#181616]/8 text-[#181616]/70'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPwModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-[#181616]/12 bg-white px-3 py-1.5 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/75 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer md:text-[11px]"
              title="Change Admin Password"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Password</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60 hover:text-[#ff3831] cursor-pointer md:text-[11px]"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Mobile Scrollable Tab Pill */}
        <nav className="admin-glass-pill flex items-center gap-1 overflow-x-auto rounded-full p-1 md:hidden">
          {[
            { id: 'projects', label: 'Projects', count: projects.length },
            { id: 'experience', label: 'Exp', count: experience.length },
            { id: 'skills', label: 'Skills', count: skills.length },
            { id: 'site', label: 'Site', count: null },
            { id: 'inquiries', label: 'Inbox', count: inquiries.length },
            { id: 'trash', label: 'Trash', count: trashItems.length }
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  selectTab(item.id);
                  setEditingProject(null);
                  setEditingExp(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1 rounded-full px-3 py-1.5 font-mono-ui text-[10px] font-medium uppercase tracking-wider whitespace-nowrap ${
                  active ? 'bg-[#ff3831] text-white' : 'text-[#181616]/65'
                }`}
              >
                <span>{item.label}</span>
                {item.count !== null && <span className="opacity-75">({item.count})</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Change Password Modal */}
      {pwModalOpen && (
        <div
          onClick={() => setPwModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleChangePassword}
            className="admin-glass-card w-full max-w-[400px] space-y-4 rounded-[26px] p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[30px] uppercase leading-none text-[#181616]">
                Change Password
              </h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="rounded-full p-1.5 text-[#181616]/50 hover:text-[#181616] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="admin-input w-full rounded-[14px] px-4 py-2.5 text-[14px] focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="New Password (min 6 chars)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="admin-input w-full rounded-[14px] px-4 py-2.5 text-[14px] focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Confirm New Password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="admin-input w-full rounded-[14px] px-4 py-2.5 text-[14px] focus:outline-none"
            />
            {pwError && <p className="font-mono-ui text-[11px] text-[#ff3831]">{pwError}</p>}
            <button
              type="submit"
              className="glass-cta w-full rounded-full py-2.5 font-mono-ui text-[12px] uppercase tracking-wider text-white cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="admin-glass-pill fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full px-4 py-2.5 font-mono-ui text-[12px] font-medium text-[#181616]">
          <Check className="h-4 w-4 text-[#ff3831]" />
          {toast}
        </div>
      )}

      {/* Main Scrollable Content */}
      <main className="dark-scroll flex-1 px-4 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-[1200px]">
          {/* ================= PROJECTS TAB ================= */}
          {tab === 'projects' && !editingProject && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181616]/10 pb-5">
                <div>
                  <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                    3D GLOBE &amp; BENTO SHOWCASE
                  </span>
                  <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[44px]">
                    PROJECTS ({projects.length})
                  </h2>
                </div>
                <button
                  onClick={openNewProject}
                  className="glass-cta flex items-center gap-2 rounded-full px-5 py-2.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white transition-all hover:brightness-105 cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add Project
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="admin-glass-card mt-8 rounded-[24px] p-12 text-center">
                  <FolderKanban className="mx-auto h-9 w-9 text-[#181616]/25" />
                  <h3 className="mt-3 font-display text-[30px] uppercase text-[#181616]">
                    No Projects Yet
                  </h3>
                  <p className="mt-1 text-[13px] text-[#181616]/55">
                    Click &ldquo;Add Project&rdquo; to upload your brand images and motion videos.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="admin-glass-card flex flex-col justify-between rounded-[24px] p-5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono-ui text-[10px] font-medium uppercase tracking-[0.12em] text-[#ff3831]">
                              {proj.category} • {proj.year}
                            </span>
                            <h3 className="mt-1 text-[19px] font-semibold text-[#181616]">
                              {proj.title}
                            </h3>
                            <p className="font-mono-ui text-[11px] text-[#181616]/55">
                              {proj.client} • {(proj.tiles || []).length} creatives
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openEditProject(proj)}
                              className="rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/75 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                              title="Edit project"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteProject(proj.id)}
                              className="rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                              title="Move to Trash"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Mini creatives preview */}
                        <div className="mt-4 grid grid-cols-4 gap-1.5">
                          {(proj.tiles || []).slice(0, 6).map((t, i) => {
                            const hex = (t.bg || '#242121').replace('#', '');
                            const r = parseInt(hex.substring(0, 2), 16) || 24;
                            const g = parseInt(hex.substring(2, 4), 16) || 22;
                            const b = parseInt(hex.substring(4, 6), 16) || 22;
                            const isLight = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
                            return (
                              <div
                                key={i}
                                className={`h-12 overflow-hidden rounded-[12px] border border-[#181616]/10 ${
                                  i === 0 || i === 5 ? 'col-span-2' : 'col-span-1'
                                }`}
                                style={{ backgroundColor: t.bg || '#242121' }}
                              >
                                {t.image ? (
                                  (() => {
                                    const parsed = parseMediaUrl(t.image, t.mediaType, t.thumbnailUrl);
                                    if (parsed.type === 'video') {
                                      return (
                                        <video
                                          src={parsed.url}
                                          muted
                                          loop
                                          autoPlay
                                          playsInline
                                          className="h-full w-full object-cover"
                                        />
                                      );
                                    }
                                    if (parsed.type === 'embed') {
                                      return parsed.thumbnailUrl ? (
                                        <img
                                          src={parsed.thumbnailUrl}
                                          alt=""
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                          }}
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-full items-center justify-center gap-1.5 px-2">
                                          <Link2 className="h-3 w-3 shrink-0 text-[#ff3831]" />
                                          <span className="truncate font-mono-ui text-[9px] font-medium uppercase tracking-wider text-[#fffddb]">
                                            {parsed.provider || 'LINK'}
                                          </span>
                                        </div>
                                      );
                                    }
                                    return (
                                      <img
                                        src={parsed.url}
                                        alt=""
                                        onError={(e) => {
                                          e.currentTarget.style.display = 'none';
                                        }}
                                        className="h-full w-full object-cover"
                                      />
                                    );
                                  })()
                                ) : (
                                  <div className="flex h-full items-end p-1.5">
                                    <span
                                      className={`truncate font-mono-ui text-[8px] font-medium uppercase ${
                                        isLight ? 'text-[#181616]/85' : 'text-[#fffddb]/85'
                                      }`}
                                    >
                                      {t.title}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= PROJECT EDITOR ================= */}
          {tab === 'projects' && editingProject && (
            <form onSubmit={saveProject} className="space-y-6 pb-16">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#181616]/10 pb-4">
                <div>
                  <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                    {editingProject.id ? 'EDIT PROJECT' : 'CREATE PROJECT'}
                  </span>
                  <h2 className="mt-1 font-display text-[34px] uppercase leading-none text-[#181616] md:text-[38px]">
                    {editingProject.title || 'Untitled Project'}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="flex items-center gap-1.5 rounded-full border border-[#181616]/15 bg-white px-4 py-2 font-mono-ui text-[11px] uppercase tracking-wider text-[#181616]/75 hover:text-[#181616] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="glass-cta flex items-center gap-1.5 rounded-full px-5 py-2 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white hover:brightness-105 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Project'}
                  </button>
                </div>
              </div>

              <div className="admin-glass-card grid grid-cols-1 gap-4 rounded-[24px] p-6 md:grid-cols-2">
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Project Title *
                  </label>
                  <input
                    required
                    value={editingProject.title}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    placeholder="e.g. Purple Fox Brand Reels"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Category *
                  </label>
                  <input
                    required
                    value={editingProject.category}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                    placeholder="MOTION GRAPHICS / BRAND IDENTITY / AI CAMPAIGNS"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Client / Brand
                  </label>
                  <input
                    value={editingProject.client}
                    onChange={(e) => setEditingProject({ ...editingProject, client: e.target.value })}
                    placeholder="e.g. Purple Fox Leisure"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Year
                  </label>
                  <input
                    value={editingProject.year}
                    onChange={(e) => setEditingProject({ ...editingProject, year: e.target.value })}
                    placeholder="2026"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={editingProject.description}
                    onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                    placeholder="Short editorial summary of the work..."
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
              </div>

              {/* Unlimited Brand Creatives Editor */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-mono-ui text-[12px] font-medium uppercase tracking-[0.12em] text-[#ff3831]">
                      BRAND CREATIVES ({editingProject.tiles.length}) — AUTO-FITS IMAGE &amp; VIDEO RATIOS
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#181616]/55">
                      Paste direct Image/Video, Google Drive, YouTube, Vimeo, or Instagram links (uses zero Supabase storage).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCreativeTile}
                    className="glass-cta flex items-center gap-1.5 rounded-full px-4 py-2 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white hover:brightness-105 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Creative
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {editingProject.tiles.map((tile, idx) => (
                    <div key={idx} className="admin-glass-card space-y-3 rounded-[20px] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                          CREATIVE {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-2">
                          {tile.image && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...editingProject.tiles];
                                next[idx] = { ...next[idx], image: '', mediaType: undefined, layout: 'auto' };
                                setEditingProject({ ...editingProject, tiles: next });
                              }}
                              className="font-mono-ui text-[10px] font-medium text-[#ff3831] hover:underline cursor-pointer"
                            >
                              Clear Media
                            </button>
                          )}
                          {editingProject.tiles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCreativeTile(idx)}
                              title="Remove creative slot"
                              className="rounded-full border border-[#181616]/12 bg-white p-1 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Media Link Input + Media Type (Auto / Image / Video) */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            value={tile.image || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              const next = [...editingProject.tiles];
                              const cur = next[idx];
                              const parsed = parseMediaUrl(val, cur.mediaType);
                              next[idx] = {
                                ...cur,
                                image: val,
                                thumbnailUrl: parsed.thumbnailUrl || ''
                              };
                              setEditingProject({ ...editingProject, tiles: next });
                            }}
                            onBlur={(e) => handleResolveMediaUrl(idx, e.target.value, tile.mediaType)}
                            placeholder="Paste image, video, Drive, YouTube, Vimeo, or IG link..."
                            className="admin-input min-w-0 flex-1 rounded-[10px] px-2.5 py-2 text-[12px] focus:outline-none"
                          />
                          {tile.image &&
                            (() => {
                              const parsed = parseMediaUrl(tile.image, tile.mediaType, tile.thumbnailUrl);
                              if (parsed.type === 'video') {
                                return (
                                  <video
                                    src={parsed.url}
                                    poster={parsed.thumbnailUrl || undefined}
                                    crossOrigin="anonymous"
                                    muted
                                    loop
                                    autoPlay
                                    playsInline
                                    className="h-9 w-12 shrink-0 rounded-[8px] border border-[#181616]/15 object-cover"
                                  />
                                );
                              }
                              if (parsed.type === 'embed') {
                                return parsed.thumbnailUrl ? (
                                  <img
                                    src={parsed.thumbnailUrl}
                                    alt=""
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="h-9 w-12 shrink-0 rounded-[8px] border border-[#181616]/15 object-cover"
                                  />
                                ) : (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ff3831]/10 px-2.5 py-1 font-mono-ui text-[9px] font-medium uppercase text-[#ff3831]">
                                    <Link2 className="h-3 w-3" /> {parsed.provider || 'LINK'}
                                  </span>
                                );
                              }
                              return (
                                <img
                                  src={parsed.url}
                                  alt=""
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                  className="h-9 w-12 shrink-0 rounded-[8px] border border-[#181616]/15 object-cover"
                                />
                              );
                            })()}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[9.5px] font-medium uppercase tracking-wider text-[#181616]/80 transition-colors hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer">
                            <Upload className="h-3 w-3" />
                            <span>
                              {uploadingTileIdx === idx ? 'Uploading...' : 'Upload Image / Video'}
                            </span>
                            <input
                              type="file"
                              accept="image/*,video/*"
                              disabled={uploadingTileIdx === idx}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) handleTileUpload(idx, file);
                              }}
                              className="hidden"
                            />
                          </label>
                          <div className="flex items-center gap-1 rounded-full border border-[#181616]/10 bg-[#181616]/[0.03] p-0.5">
                            {[
                              { id: '', label: 'Auto' },
                              { id: 'image', label: 'Image' },
                              { id: 'video', label: 'Video' }
                            ].map((opt) => {
                              const active = (tile.mediaType || '') === opt.id;
                              return (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() => {
                                    const next = [...editingProject.tiles];
                                    next[idx] = {
                                      ...next[idx],
                                      mediaType: opt.id || undefined
                                    };
                                    setEditingProject({ ...editingProject, tiles: next });
                                  }}
                                  className={`rounded-full px-2.5 py-0.5 font-mono-ui text-[9px] font-medium uppercase tracking-wider transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#ff3831] text-white'
                                      : 'text-[#181616]/60 hover:text-[#181616]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          value={tile.title || ''}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          placeholder="Hover Label"
                          className="admin-input rounded-[10px] px-2.5 py-1.5 text-[12px] focus:outline-none"
                        />
                        <select
                          value={tile.layout || 'auto'}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], layout: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          title="Container size / ratio"
                          className="admin-input rounded-[10px] px-2 py-1.5 font-mono-ui text-[10px]"
                        >
                          {LAYOUT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {tile.layout === 'custom' && (
                        <input
                          value={tile.customRatio || ''}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], customRatio: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          placeholder="Enter ratio (e.g. 45x35, 1080x1350, 16:9, 4:5)"
                          className="admin-input w-full rounded-[10px] px-2.5 py-1.5 font-mono-ui text-[11px] focus:outline-none"
                        />
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={tile.bg || '#1a0b0b'}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], bg: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          title="Background color"
                          className="h-7 w-9 cursor-pointer rounded border border-[#181616]/15 bg-white"
                        />
                        <input
                          type="color"
                          value={tile.accent || '#ff3831'}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], accent: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          title="Accent color"
                          className="h-7 w-9 cursor-pointer rounded border border-[#181616]/15 bg-white"
                        />
                        <select
                          value={tile.pattern || 'kinetic'}
                          onChange={(e) => {
                            const next = [...editingProject.tiles];
                            next[idx] = { ...next[idx], pattern: e.target.value };
                            setEditingProject({ ...editingProject, tiles: next });
                          }}
                          className="admin-input flex-1 rounded-[10px] px-2 py-1 font-mono-ui text-[11px] uppercase"
                        >
                          {PATTERNS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* ================= EXPERIENCE TAB ================= */}
          {tab === 'experience' && !editingExp && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181616]/10 pb-5">
                <div>
                  <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                    EXPERIENCE TIMELINE
                  </span>
                  <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[44px]">
                    WORK EXPERIENCE ({experience.length})
                  </h2>
                </div>
                <button
                  onClick={openNewExp}
                  className="glass-cta flex items-center gap-2 rounded-full px-5 py-2.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white hover:brightness-105 cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add Experience
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {experience.map((exp) => (
                  <div key={exp.id} className="admin-glass-card rounded-[24px] p-5 md:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#ff3831]">
                          {exp.period}
                        </span>
                        <h3 className="mt-1 text-[19px] font-semibold text-[#181616]">{exp.role}</h3>
                        <p className="font-mono-ui text-[12px] uppercase tracking-wider text-[#181616]/60">
                          {exp.company}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditExp(exp)}
                          className="rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/75 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => deleteExperience(exp.id)}
                          className="rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[13.5px] text-[#181616]/75">
                      {(exp.bullets || []).map((b, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff3831]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= EXPERIENCE EDITOR ================= */}
          {tab === 'experience' && editingExp && (
            <form onSubmit={saveExperience} className="admin-glass-card max-w-[740px] space-y-5 rounded-[26px] p-6 md:p-8">
              <div className="flex items-center justify-between border-b border-[#181616]/10 pb-4">
                <h2 className="font-display text-[36px] uppercase leading-none text-[#181616]">
                  {editingExp.id ? 'Edit Experience' : 'New Experience'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingExp(null)}
                  className="font-mono-ui text-[11px] uppercase text-[#181616]/55 hover:text-[#181616] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Role / Job Title *
                  </label>
                  <input
                    required
                    value={editingExp.role}
                    onChange={(e) => setEditingExp({ ...editingExp, role: e.target.value })}
                    placeholder="e.g. Senior Motion Graphic Designer"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Company *
                  </label>
                  <input
                    required
                    value={editingExp.company}
                    onChange={(e) => setEditingExp({ ...editingExp, company: e.target.value })}
                    placeholder="e.g. Purple Fox Leisure Pvt. Ltd."
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Period *
                  </label>
                  <input
                    required
                    value={editingExp.period}
                    onChange={(e) => setEditingExp({ ...editingExp, period: e.target.value })}
                    placeholder="e.g. Dec 2025 – Present"
                    className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616]/60">
                    Key Highlights / Responsibilities
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditingExp({ ...editingExp, bullets: [...editingExp.bullets, ''] })}
                    className="font-mono-ui text-[11px] font-medium uppercase text-[#ff3831] hover:underline cursor-pointer"
                  >
                    + Add Bullet
                  </button>
                </div>
                <div className="mt-2 space-y-2">
                  {editingExp.bullets.map((b, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        value={b}
                        onChange={(e) => {
                          const next = [...editingExp.bullets];
                          next[idx] = e.target.value;
                          setEditingExp({ ...editingExp, bullets: next });
                        }}
                        placeholder="Describe an impact or responsibility..."
                        className="admin-input flex-1 rounded-[12px] px-3.5 py-2 text-[13px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = editingExp.bullets.filter((_, i) => i !== idx);
                          setEditingExp({ ...editingExp, bullets: next.length ? next : [''] });
                        }}
                        className="rounded-[12px] border border-[#181616]/12 bg-white px-2.5 text-[#181616]/55 hover:text-[#ff3831] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="glass-cta flex items-center gap-2 rounded-full px-6 py-2.5 font-mono-ui text-[12px] font-medium uppercase tracking-wider text-white hover:brightness-105 cursor-pointer"
              >
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Experience'}
              </button>
            </form>
          )}

          {/* ================= SKILLS TAB ================= */}
          {tab === 'skills' && (
            <div className="space-y-8">
              <div className="border-b border-[#181616]/10 pb-5">
                <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                  CORE &amp; SOFTWARE CAPABILITIES
                </span>
                <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[44px]">
                  SKILLS ({skills.length})
                </h2>
              </div>

              <form
                onSubmit={saveSkill}
                className="admin-glass-card grid grid-cols-1 gap-3 rounded-[22px] p-5 md:grid-cols-12"
              >
                <input
                  required
                  value={skillForm.name}
                  onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                  placeholder="Skill name (e.g. Cinema 4D, Motion Graphics)"
                  className="admin-input rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none md:col-span-5"
                />
                <input
                  required
                  value={skillForm.category}
                  onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                  placeholder="Category (CORE SKILLS / SOFTWARE SKILLS)"
                  className="admin-input rounded-[14px] px-3.5 py-2.5 font-mono-ui text-[12px] uppercase focus:outline-none md:col-span-3"
                />
                <select
                  value={skillForm.level}
                  onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value })}
                  className="admin-input rounded-[14px] px-3 py-2.5 font-mono-ui text-[12px] focus:outline-none md:col-span-2"
                >
                  <option value="Expert">Expert</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Proficient">Proficient</option>
                </select>
                <div className="flex gap-2 md:col-span-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="glass-cta flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white hover:brightness-105 cursor-pointer"
                  >
                    {skillForm.id ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {skillForm.id ? 'Update' : 'Add'}
                  </button>
                  {skillForm.id && (
                    <button
                      type="button"
                      onClick={() => setSkillForm({ id: null, name: '', category: 'CORE SKILLS', level: 'Expert' })}
                      className="rounded-full border border-[#181616]/15 bg-white px-2.5 text-[#181616]/70 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {Object.entries(
                  skills.reduce((acc, s) => {
                    const c = (s.category || 'CORE SKILLS').toUpperCase();
                    if (!acc[c]) acc[c] = [];
                    acc[c].push(s);
                    return acc;
                  }, {})
                ).map(([cat, list]) => (
                  <div key={cat} className="admin-glass-card rounded-[24px] p-5 md:p-6">
                    <h3 className="font-mono-ui text-[12px] font-medium uppercase tracking-[0.12em] text-[#ff3831]">
                      {cat} ({list.length})
                    </h3>
                    <ul className="mt-3 divide-y divide-[#181616]/8">
                      {list.map((s) => (
                        <li key={s.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <span className="text-[14px] font-medium text-[#181616]">{s.name}</span>
                            <span className="ml-2 rounded-full bg-[#181616]/6 px-2 py-0.5 font-mono-ui text-[10px] uppercase text-[#181616]/55">
                              {s.level}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setSkillForm(s)}
                              className="rounded p-1.5 text-[#181616]/55 hover:text-[#181616] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => deleteSkill(s.id)}
                              className="rounded p-1.5 text-[#181616]/45 hover:text-[#ff3831] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= INQUIRIES TAB ================= */}
          {tab === 'inquiries' && (
            <div>
              <div className="border-b border-[#181616]/10 pb-5">
                <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                  START A PROJECT SUBMISSIONS
                </span>
                <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[44px]">
                  INQUIRIES ({inquiries.length})
                </h2>
              </div>

              {inquiries.length === 0 ? (
                <div className="admin-glass-card mt-8 rounded-[24px] p-10 text-center">
                  <Mail className="mx-auto h-8 w-8 text-[#181616]/25" />
                  <p className="mt-3 font-mono-ui text-[12px] uppercase tracking-wider text-[#181616]/50">
                    No inquiries yet. Messages submitted via &ldquo;Start A Project&rdquo; will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="admin-glass-card rounded-[24px] p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#ff3831]">
                            {inq.budget || 'Project Inquiry'} • {new Date(inq.createdAt).toLocaleDateString()}
                          </span>
                          <h3 className="mt-1 text-[17px] font-semibold text-[#181616]">
                            {inq.name} — {inq.company}
                          </h3>
                          <p className="font-mono-ui text-[11px] text-[#181616]/60">
                            {inq.email} • {inq.phone}
                          </p>
                        </div>
                        <button
                          onClick={() => deleteInquiry(inq.id)}
                          className="rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                          title="Move to Trash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {inq.message && (
                        <p className="mt-3 text-[14px] leading-relaxed text-[#181616]/80">
                          {inq.message}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TRASH TAB ================= */}
          {tab === 'trash' && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181616]/10 pb-5">
                <div>
                  <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff3831]">
                    RECENTLY DELETED ITEMS
                  </span>
                  <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[44px]">
                    TRASH ({trashItems.length})
                  </h2>
                </div>
                {trashItems.length > 0 && (
                  <button
                    onClick={emptyTrash}
                    className="flex items-center gap-2 rounded-full border border-[#ff3831]/40 bg-[#ff3831]/10 px-5 py-2.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#ff3831] transition-colors hover:bg-[#ff3831] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Empty Trash Permanently
                  </button>
                )}
              </div>

              {trashItems.length === 0 ? (
                <div className="admin-glass-card mt-8 rounded-[24px] p-10 text-center">
                  <Trash2 className="mx-auto h-8 w-8 text-[#181616]/25" />
                  <p className="mt-3 font-mono-ui text-[12px] uppercase tracking-wider text-[#181616]/50">
                    Trash is empty. Deleted projects, experience, skills, or inquiries will appear
                    here before permanent removal.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-3.5">
                  {trashItems.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      className="admin-glass-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-[#ff3831]/30 bg-[#ff3831]/10 px-2.5 py-0.5 font-mono-ui text-[9px] font-medium uppercase tracking-widest text-[#ff3831]">
                            {item.badge}
                          </span>
                          {item.deletedAt && (
                            <span className="font-mono-ui text-[10px] text-[#181616]/45">
                              Deleted {new Date(item.deletedAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 truncate text-[17px] font-semibold text-[#181616]">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <p className="truncate font-mono-ui text-[11px] text-[#181616]/55">
                            {item.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => restoreTrashItem(item.type, item.id)}
                          className="flex items-center gap-1.5 rounded-full border border-[#181616]/15 bg-white px-4 py-2 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#181616] transition-colors hover:border-[#181616] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                        <button
                          onClick={() => permanentDeleteItem(item.type, item.id)}
                          className="flex items-center gap-1.5 rounded-full border border-[#ff3831]/40 bg-[#ff3831]/10 px-4 py-2 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-[#ff3831] transition-colors hover:bg-[#ff3831] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete Forever
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= SITE & PROFILE TAB ================= */}
          {tab === 'site' && (
            <form onSubmit={saveSiteSettings} className="space-y-6 pb-16">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181616]/10 pb-5">
                <div>
                  <span className="font-mono-ui text-[10px] font-medium uppercase tracking-[0.16em] text-[#ff3831]">
                    WEBSITE CONTENT CMS
                  </span>
                  <h2 className="mt-1 font-display text-[36px] uppercase leading-none text-[#181616] md:text-[42px]">
                    SITE &amp; PROFILE SETTINGS
                  </h2>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="glass-cta flex items-center gap-2 rounded-full px-6 py-2.5 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save All Changes'}
                </button>
              </div>

              {/* 1. Header & Brand Identity */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                  01 / HEADER &amp; BRAND IDENTITY
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      First Name
                    </label>
                    <input
                      value={siteForm.profile.firstName || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, firstName: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Last Name
                    </label>
                    <input
                      value={siteForm.profile.lastName || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, lastName: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Role / Subtitle (Center Header &amp; About)
                    </label>
                    <input
                      value={siteForm.profile.role || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, role: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Location
                    </label>
                    <input
                      value={siteForm.profile.location || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, location: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Left Header Tagline
                    </label>
                    <input
                      value={siteForm.profile.taglineLeft || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, taglineLeft: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Right Header Tagline
                    </label>
                    <input
                      value={siteForm.profile.taglineRight || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, taglineRight: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 2. About Me Section */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                    02 / ABOUT ME SECTION
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        profile: {
                          ...siteForm.profile,
                          aboutParagraphs: [...(siteForm.profile.aboutParagraphs || []), '']
                        }
                      })
                    }
                    className="flex items-center gap-1 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616] hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Paragraph
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      About Heading
                    </label>
                    <input
                      value={siteForm.profile.aboutHeading || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, aboutHeading: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Bio Paragraphs
                    </label>
                    {(siteForm.profile.aboutParagraphs || []).map((para, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-2">
                        <textarea
                          rows={2}
                          value={para}
                          onChange={(e) => {
                            const next = [...(siteForm.profile.aboutParagraphs || [])];
                            next[pIdx] = e.target.value;
                            setSiteForm({
                              ...siteForm,
                              profile: { ...siteForm.profile, aboutParagraphs: next }
                            });
                          }}
                          className="admin-input flex-1 rounded-[14px] px-3.5 py-2.5 text-[13.5px] focus:outline-none"
                        />
                        {(siteForm.profile.aboutParagraphs || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = (siteForm.profile.aboutParagraphs || []).filter((_, i) => i !== pIdx);
                              setSiteForm({
                                ...siteForm,
                                profile: { ...siteForm.profile, aboutParagraphs: next }
                              });
                            }}
                            className="mt-2 rounded-full border border-[#181616]/12 bg-white p-1.5 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Contact & Social Links */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                  03 / CONTACT &amp; PORTFOLIO LINKS
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Public Email
                    </label>
                    <input
                      value={siteForm.profile.email || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, email: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Phone Number
                    </label>
                    <input
                      value={siteForm.profile.phone || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, phone: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Behance / Portfolio URL
                    </label>
                    <input
                      value={siteForm.profile.behance || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, behance: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-ui text-[10px] uppercase tracking-wider text-[#181616]/60">
                      Behance Display Label
                    </label>
                    <input
                      value={siteForm.profile.behanceDisplay || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          profile: { ...siteForm.profile, behanceDisplay: e.target.value }
                        })
                      }
                      className="admin-input mt-1.5 w-full rounded-[14px] px-3.5 py-2.5 text-[14px] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Contact Form Project Scopes */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                    04 / CONTACT FORM PROJECT SCOPES
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        profile: {
                          ...siteForm.profile,
                          projectScopes: [...(siteForm.profile.projectScopes || []), '']
                        }
                      })
                    }
                    className="flex items-center gap-1 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616] hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Scope
                  </button>
                </div>
                <div className="mt-4 space-y-2.5">
                  {(siteForm.profile.projectScopes || []).map((scope, sIdx) => (
                    <div key={sIdx} className="flex items-center gap-2">
                      <input
                        value={scope}
                        onChange={(e) => {
                          const next = [...(siteForm.profile.projectScopes || [])];
                          next[sIdx] = e.target.value;
                          setSiteForm({
                            ...siteForm,
                            profile: { ...siteForm.profile, projectScopes: next }
                          });
                        }}
                        placeholder="e.g. Video Editing & Post-Production"
                        className="admin-input flex-1 rounded-[12px] px-3.5 py-2 text-[13.5px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (siteForm.profile.projectScopes || []).filter((_, i) => i !== sIdx);
                          setSiteForm({
                            ...siteForm,
                            profile: { ...siteForm.profile, projectScopes: next }
                          });
                        }}
                        className="rounded-full border border-[#181616]/12 bg-white p-1.5 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Bottom Scrolling Ticker */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                    05 / BOTTOM SCROLLING TICKER ITEMS
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        profile: {
                          ...siteForm.profile,
                          tickerItems: [...(siteForm.profile.tickerItems || []), '']
                        }
                      })
                    }
                    className="flex items-center gap-1 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616] hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Ticker Line
                  </button>
                </div>
                <div className="mt-4 space-y-2.5">
                  {(siteForm.profile.tickerItems || []).map((item, tIdx) => (
                    <div key={tIdx} className="flex items-center gap-2">
                      <input
                        value={item}
                        onChange={(e) => {
                          const next = [...(siteForm.profile.tickerItems || [])];
                          next[tIdx] = e.target.value;
                          setSiteForm({
                            ...siteForm,
                            profile: { ...siteForm.profile, tickerItems: next }
                          });
                        }}
                        placeholder="e.g. OPEN FOR BRAND CAMPAIGNS & MOTION COLLABORATIONS"
                        className="admin-input flex-1 rounded-[12px] px-3.5 py-2 text-[13px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (siteForm.profile.tickerItems || []).filter((_, i) => i !== tIdx);
                          setSiteForm({
                            ...siteForm,
                            profile: { ...siteForm.profile, tickerItems: next }
                          });
                        }}
                        className="rounded-full border border-[#181616]/12 bg-white p-1.5 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Education Section */}
              <div className="admin-glass-card rounded-[24px] p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff3831]">
                    06 / EDUCATION
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteForm({
                        ...siteForm,
                        education: [
                          ...(siteForm.education || []),
                          { id: `edu-${Date.now()}`, degree: '', institution: '', period: '' }
                        ]
                      })
                    }
                    className="flex items-center gap-1 rounded-full border border-[#181616]/15 bg-white px-3 py-1 font-mono-ui text-[10px] font-medium uppercase tracking-wider text-[#181616] hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Education
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {(siteForm.education || []).map((edu, eIdx) => (
                    <div
                      key={edu.id || eIdx}
                      className="grid grid-cols-1 gap-3 rounded-[16px] border border-[#181616]/10 bg-white/70 p-4 md:grid-cols-[1fr_1fr_160px_auto]"
                    >
                      <input
                        value={edu.degree || ''}
                        onChange={(e) => {
                          const next = [...siteForm.education];
                          next[eIdx] = { ...next[eIdx], degree: e.target.value };
                          setSiteForm({ ...siteForm, education: next });
                        }}
                        placeholder="Degree / Course"
                        className="admin-input rounded-[10px] px-3 py-2 text-[13px] focus:outline-none"
                      />
                      <input
                        value={edu.institution || ''}
                        onChange={(e) => {
                          const next = [...siteForm.education];
                          next[eIdx] = { ...next[eIdx], institution: e.target.value };
                          setSiteForm({ ...siteForm, education: next });
                        }}
                        placeholder="Institute / University"
                        className="admin-input rounded-[10px] px-3 py-2 text-[13px] focus:outline-none"
                      />
                      <input
                        value={edu.period || ''}
                        onChange={(e) => {
                          const next = [...siteForm.education];
                          next[eIdx] = { ...next[eIdx], period: e.target.value };
                          setSiteForm({ ...siteForm, education: next });
                        }}
                        placeholder="2022 – 2024"
                        className="admin-input rounded-[10px] px-3 py-2 text-[13px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSiteForm({
                            ...siteForm,
                            education: siteForm.education.filter((_, i) => i !== eIdx)
                          })
                        }
                        className="self-center rounded-full border border-[#181616]/12 bg-white p-2 text-[#181616]/55 hover:border-[#ff3831] hover:text-[#ff3831] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="glass-cta flex items-center gap-2 rounded-full px-7 py-3 font-mono-ui text-[11px] font-medium uppercase tracking-wider text-white transition-all hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save All Website Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
