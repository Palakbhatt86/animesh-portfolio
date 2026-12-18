import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createClusterCanvas } from '../lib/tileRenderer';

const RADIUS_X = 42.0; // Broad, shallow horizontal curve (avoids tight circular ball look)
const RADIUS_Z = 24.0; // Smooth vertical horizon roll emerging from beneath the header

// Wide ellipsoidal dome projection matching labs.griflan.com:
// Broad, nearly-flat horizontal expanse across the middle & foreground with a gentle
// horizon roll under the header and exact grid-locked 4x2 cluster alignment.
function projectToDome(u, v) {
  const maxAngle = Math.PI * 0.44;
  const tx = Math.max(-maxAngle, Math.min(maxAngle, u / RADIUS_X));
  const tz = Math.max(-maxAngle, Math.min(maxAngle, v / RADIUS_Z));

  const cosTx = Math.cos(tx);
  const sinTx = Math.sin(tx);
  const cosTz = Math.cos(tz);
  const sinTz = Math.sin(tz);

  const x = RADIUS_X * sinTx * cosTz;
  const z = -RADIUS_Z * sinTz;
  const y = RADIUS_X * (cosTx - 1) + RADIUS_Z * (cosTz - 1);

  return { x, y, z, nx: sinTx, ny: cosTx * cosTz, nz: sinTz, upDot: cosTx * cosTz };
}

function buildCurvedTileGeometry(width, height, segX = 16, segY = 8) {
  return new THREE.PlaneGeometry(width, height, segX, segY);
}

function deformGeometry(geom, centerU, centerV, width, height) {
  const pos = geom.attributes.position;
  const segX = 16;
  const segY = 8;
  let idx = 0;
  const lift = 0.04;
  for (let iy = 0; iy <= segY; iy++) {
    // fy = +0.5 is top edge of tile (further toward horizon -> larger v)
    const fy = 0.5 - iy / segY;
    for (let ix = 0; ix <= segX; ix++) {
      const fx = ix / segX - 0.5;
      const u = centerU + fx * width;
      const v = centerV + fy * height;
      const p = projectToDome(u, v);
      // Slight lift along dome normal above the wireframe grid
      pos.setXYZ(idx, p.x + p.nx * lift, p.y + p.ny * lift, p.z + p.nz * lift);
      idx++;
    }
  }
  pos.needsUpdate = true;
  geom.computeBoundingSphere();
}

export default function GlobeCanvas({ projects, dimmed, onSelectProject }) {
  const mountRef = useRef(null);
  const [coords, setCoords] = useState({ x: -72.923778, y: 61.914962 });
  const [hoverInfo, setHoverInfo] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: -200, y: -200 });

  const onSelectRef = useRef(onSelectProject);
  onSelectRef.current = onSelectProject;
  const dimmedRef = useRef(dimmed);
  dimmedRef.current = dimmed;
  const controllerRef = useRef(null);

  // Immediately pause/resume WebGL loop & background globe videos when switching away from Globe
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (dimmed) {
      ctrl.pause();
    } else {
      ctrl.resume();
    }
  }, [dimmed]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const safeProjects = projects && projects.length > 0 ? projects : [];
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#181616');
    // Smooth horizon fog fading the distant top & side dome limbs into charcoal #181616
    scene.fog = new THREE.Fog('#181616', 17.0, 35.0);

    const isMobile = width < 768;
    const camera = new THREE.PerspectiveCamera(isMobile ? 54 : 44, width / height, 0.1, 140);
    // Broad, shallow horizon vantage matching labs.griflan.com (not a tight circular sphere)
    if (isMobile) {
      camera.position.set(0, 8.6, 12.0);
      camera.lookAt(0, -1.85, -1.4);
    } else {
      camera.position.set(0, 7.6, 10.6);
      camera.lookAt(0, -1.85, -1.4);
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Build curved planetary wireframe grid (#46443d)
    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0x4a4840,
      transparent: true,
      opacity: 0.72
    });
    const gridGroup = new THREE.Group();
    scene.add(gridGroup);

    const GRID_STEP = 1.46; // Equal height & width -> larger true 1:1 square wireframe boxes
    const MAX_ARC_X = 34;
    const MAX_ARC_Z = 28;
    const vLines = [];
    const hLines = [];

    const V_COUNT = 28;
    for (let ix = -V_COUNT; ix <= V_COUNT; ix++) {
      const pts = [];
      for (let s = -36; s <= 36; s++) {
        pts.push(new THREE.Vector3());
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(g, gridMaterial);
      line.frustumCulled = false;
      gridGroup.add(line);
      vLines.push({ base: ix * GRID_STEP, geom: g });
    }

    const H_COUNT = 24;
    for (let iz = -H_COUNT; iz <= H_COUNT; iz++) {
      const pts = [];
      for (let s = -36; s <= 36; s++) {
        pts.push(new THREE.Vector3());
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(g, gridMaterial);
      line.frustumCulled = false;
      gridGroup.add(line);
      hLines.push({ base: iz * GRID_STEP, geom: g });
    }

    function updateGridLines(offX, offY) {
      const modX = ((offX % GRID_STEP) + GRID_STEP) % GRID_STEP;
      const modY = ((offY % GRID_STEP) + GRID_STEP) % GRID_STEP;

      vLines.forEach(({ base, geom }) => {
        const pos = geom.attributes.position;
        const u = base + modX;
        let idx = 0;
        for (let s = -36; s <= 36; s++) {
          const v = (s / 36) * MAX_ARC_Z;
          const p = projectToDome(u, v);
          pos.setXYZ(idx, p.x, p.y, p.z);
          idx++;
        }
        pos.needsUpdate = true;
      });

      hLines.forEach(({ base, geom }) => {
        const pos = geom.attributes.position;
        const v = base + modY;
        let idx = 0;
        for (let s = -36; s <= 36; s++) {
          const u = (s / 36) * MAX_ARC_X;
          const p = projectToDome(u, v);
          pos.setXYZ(idx, p.x, p.y, p.z);
          idx++;
        }
        pos.needsUpdate = true;
      });
    }

    // Create textures per unique project (with live looping video playback support)
    const clusterEntries = safeProjects.map((proj) => {
      const texRef = { texture: null };
      const entry = createClusterCanvas(proj, () => {
        if (texRef.texture) texRef.texture.needsUpdate = true;
      });
      const tex = new THREE.CanvasTexture(entry.canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texRef.texture = tex;
      return { ...entry, texture: tex };
    });
    const textures = clusterEntries.map((e) => e.texture);

    // Exact grid-locked 7 x 7 infinite toroidal layout on true 1:1 square wireframe boxes:
    // Each project grid covers EXACTLY 3 square tiles wide x 2 square tiles tall (3:2),
    // with EXACTLY 2 square tiles of space column-wise AND 2 square tiles row-wise.
    const COLS = 7;
    const ROWS = 7;
    const CLUSTER_W = 3 * GRID_STEP; // 3 square tiles wide (eliminates side margins)
    const CLUSTER_H = 2 * GRID_STEP; // 2 square tiles tall
    const CELL_W = 5 * GRID_STEP;    // 3 grid + 2 square tiles column-wise space
    const CELL_H = 4 * GRID_STEP;    // 2 grid + 2 square tiles row-wise space
    const SPAN_W = COLS * CELL_W;
    const SPAN_H = ROWS * CELL_H;

    const clusterMeshes = [];
    const clusterGroup = new THREE.Group();
    scene.add(clusterGroup);

    if (safeProjects.length > 0) {
      const n = safeProjects.length;
      const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
      // Pick a row stride coprime to project count so every column & row cycles through ALL distinct projects
      const rowShift = [2, 3, 5, 4, 7, 1].find((s) => s < n && gcd(s, n) === 1) || 1;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const projIndex = (c + r * rowShift) % n;
          const proj = safeProjects[projIndex];
          const geom = buildCurvedTileGeometry(CLUSTER_W, CLUSTER_H, 16, 8);
          const mat = new THREE.MeshBasicMaterial({
            map: textures[projIndex],
            transparent: true,
            opacity: 0.98
          });
          const mesh = new THREE.Mesh(geom, mat);
          mesh.frustumCulled = false;
          mesh.userData = {
            project: proj,
            baseU: (c - (COLS - 1) / 2) * CELL_W + 0.5 * GRID_STEP,
            baseV: (r - (ROWS - 1) / 2) * CELL_H,
            hoverScale: 1
          };
          clusterGroup.add(mesh);
          clusterMeshes.push(mesh);
        }
      }
    }

    // Interactive state — calm, slow vertical downward glide by default
    let offsetX = 0.0;
    let offsetY = 2.35;
    let velX = 0.0;
    let velY = -0.011;
    let isDragging = false;
    let lastPointer = { x: 0, y: 0 };
    let totalDragDist = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-10, -10);
    let hoveredMesh = null;

    const wrap = (val, span) => {
      return (((val + span / 2) % span) + span) % span - span / 2;
    };

    const onPointerDown = (e) => {
      isDragging = true;
      totalDragDist = 0;
      lastPointer = { x: e.clientX, y: e.clientY };
      velX = 0;
      velY = 0;
    };

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      setCursorPos({ x: e.clientX, y: e.clientY });

      if (isDragging) {
        const dx = e.clientX - lastPointer.x;
        const dy = e.clientY - lastPointer.y;
        totalDragDist += Math.hypot(dx, dy);
        const factor = 0.016;
        offsetX += dx * factor;
        offsetY -= dy * factor;
        velX = dx * factor * 0.45;
        velY = -dy * factor * 0.45;
        lastPointer = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (totalDragDist < 8 && hoveredMesh && hoveredMesh.userData.project) {
        onSelectRef.current?.(hoveredMesh.userData.project);
      }
    };

    const onWheel = (e) => {
      e.preventDefault();
      velX -= e.deltaX * 0.0006;
      velY += e.deltaY * 0.0006;
    };

    const onPointerLeave = () => {
      isDragging = false;
      pointerNDC.set(-10, -10);
      setHoverInfo(null);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const mobile = w < 768;
      camera.fov = mobile ? 54 : 44;
      camera.aspect = w / h;
      if (mobile) {
        camera.position.set(0, 8.6, 12.0);
        camera.lookAt(0, -1.85, -1.4);
      } else {
        camera.position.set(0, 7.6, 10.6);
        camera.lookAt(0, -1.85, -1.4);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let frameCount = 0;
    let isPaused = Boolean(dimmedRef.current);

    const animate = () => {
      if (isPaused) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      frameCount++;

      if (!isDragging) {
        // Calm, slow vertical downward glide by default (gently eases on hover for easy clicking)
        const hoverDamp = hoveredMesh ? 0.45 : 1.0;
        const targetDriftX = 0.0;
        const targetDriftY = -0.011 * hoverDamp;
        velX = velX * 0.92 + targetDriftX * 0.08;
        velY = velY * 0.94 + targetDriftY * 0.06;
        offsetX += velX;
        offsetY += velY;
      }

      updateGridLines(offsetX, offsetY);

      clusterMeshes.forEach((mesh) => {
        const u = wrap(mesh.userData.baseU + offsetX, SPAN_W);
        const v = wrap(mesh.userData.baseV + offsetY, SPAN_H);
        const centerProj = projectToDome(u, v);

        // Smooth fade past horizon dome limb
        const edgeFade = Math.max(0, Math.min(1, (centerProj.upDot - 0.12) / 0.24));
        mesh.visible = edgeFade > 0.01;
        if (!mesh.visible) return;

        mesh.material.opacity = 0.98 * edgeFade;

        const targetScale = mesh === hoveredMesh ? 1.018 : 1.0;
        mesh.userData.hoverScale += (targetScale - mesh.userData.hoverScale) * 0.14;
        const s = mesh.userData.hoverScale;
        deformGeometry(mesh.geometry, u, v, CLUSTER_W * s, CLUSTER_H * s);
      });

      // Raycast hover every 3rd frame to save CPU
      if (!isDragging && pointerNDC.x > -2 && frameCount % 3 === 0) {
        raycaster.setFromCamera(pointerNDC, camera);
        const visibleMeshes = clusterMeshes.filter((m) => m.visible);
        const hits = raycaster.intersectObjects(visibleMeshes, false);
        const nextHover = hits.length > 0 ? hits[0].object : null;
        if (nextHover !== hoveredMesh) {
          hoveredMesh = nextHover;
          if (hoveredMesh) {
            setHoverInfo({
              title: hoveredMesh.userData.project.title,
              category: hoveredMesh.userData.project.category,
              client: hoveredMesh.userData.project.client
            });
          } else {
            setHoverInfo(null);
          }
        }
      }

      // Refresh live looping video frames on the 3D globe (~15fps — smooth & light on GPU)
      if (frameCount % 4 === 0) {
        for (const entry of clusterEntries) {
          if (entry.hasVideos) entry.redrawVideos();
        }
      }

      if (frameCount % 10 === 0) {
        setCoords({
          x: -37.73585 - offsetX * 3.17,
          y: 174.134838 + (offsetY - 2.35) * 3.17
        });
      }

      renderer.render(scene, camera);
    };

    const pause = () => {
      isPaused = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clusterEntries.forEach((e) => e.pauseVideos && e.pauseVideos());
    };

    const resume = () => {
      if (!isPaused) return;
      isPaused = false;
      clusterEntries.forEach((e) => e.resumeVideos && e.resumeVideos());
      if (!rafId) animate();
    };

    controllerRef.current = { pause, resume };

    if (isPaused) {
      // Render 1 initial static frame then stay paused while dimmed
      updateGridLines(offsetX, offsetY);
      clusterMeshes.forEach((mesh) => {
        const u = wrap(mesh.userData.baseU + offsetX, SPAN_W);
        const v = wrap(mesh.userData.baseV + offsetY, SPAN_H);
        const centerProj = projectToDome(u, v);
        const edgeFade = Math.max(0, Math.min(1, (centerProj.upDot - 0.12) / 0.24));
        mesh.visible = edgeFade > 0.01;
        if (!mesh.visible) return;
        mesh.material.opacity = 0.98 * edgeFade;
        deformGeometry(mesh.geometry, u, v, CLUSTER_W, CLUSTER_H);
      });
      renderer.render(scene, camera);
      clusterEntries.forEach((e) => e.pauseVideos && e.pauseVideos());
    } else {
      animate();
    }

    return () => {
      controllerRef.current = null;
      isPaused = true;
      cancelAnimationFrame(rafId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      clusterEntries.forEach((e) => {
        e.dispose();
        e.texture.dispose();
      });
      clusterMeshes.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      vLines.forEach((l) => l.geom.dispose());
      hLines.forEach((l) => l.geom.dispose());
      gridMaterial.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [projects]);

  return (
    <div className="fixed inset-0 z-0 select-none overflow-hidden bg-[#181616] touch-none">
      <div
        ref={mountRef}
        className={`h-full w-full transition-opacity duration-300 ${
          dimmed ? 'opacity-35 pointer-events-none' : 'opacity-100 cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Solid top cap above the header so the globe fades smoothly right below it */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-10 h-[192px]"
        style={{
          background:
            'linear-gradient(180deg, #181616 0%, #181616 46%, rgba(24,22,22,0.55) 80%, transparent 100%)'
        }}
      />

      {/* Live coordinate readouts */}
      {!dimmed && (
        <>
          <div className="pointer-events-none fixed left-6 top-[202px] z-10 hidden font-mono-ui text-[12px] tracking-wider text-[#fffddb]/35 md:block">
            {coords.x.toFixed(6)}
          </div>
          <div className="pointer-events-none fixed right-6 top-[202px] z-10 hidden font-mono-ui text-[12px] tracking-wider text-[#fffddb]/35 md:block">
            {coords.y.toFixed(6)}
          </div>
        </>
      )}

      {/* Empty state over the live 3D wireframe globe when no projects are published yet */}
      {!dimmed && (!projects || projects.length === 0) && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6">
          <div className="glass-panel max-w-[440px] rounded-[28px] px-8 py-7 text-center">
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[#ff3831]">
              PORTFOLIO GLOBE READY
            </span>
            <h2 className="mt-2 font-display text-[36px] uppercase leading-none text-[#fffddb]">
              NO PROJECTS YET
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-[#fffddb]/70">
              Your Supabase database is connected. Add your first project in{' '}
              <span className="font-mono-ui text-[#fffddb]">/admin</span> to populate the 3D globe
              clusters.
            </p>
          </div>
        </div>
      )}

      {/* Custom trailing Liquid Glass mono pill on hover (matching ticker pill format) */}
      {!dimmed && hoverInfo && (
        <div
          className="glass-pill pointer-events-none fixed z-30 hidden -translate-x-1/2 -translate-y-[145%] items-center gap-3 rounded-full px-5 py-2 transition-opacity duration-150 md:flex"
          style={{ left: cursorPos.x, top: cursorPos.y }}
        >
          <span className="font-mono-ui text-[11px] font-medium uppercase tracking-[0.12em] text-white whitespace-nowrap">
            {hoverInfo.title}
            {hoverInfo.category ? `   •   ${hoverInfo.category}` : ''}
            {hoverInfo.client ? `   •   ${hoverInfo.client}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
