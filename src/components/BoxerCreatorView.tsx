import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Check,
  Palette,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { createOpponentBoxer } from '../three/models';
import {
  BoxerAppearance,
  BoxerProfile,
  BoxerStats,
  FaceFeatureStyle,
  TrunkPattern,
} from '../types/boxing';
import { DEFAULT_CUSTOM_BOXER } from '../utils/storage';

interface BoxerCreatorViewProps {
  initialBoxer: BoxerProfile;
  onSaveBoxer: (boxer: BoxerProfile) => void;
  onBack: () => void;
}

const SKIN_PALETTE = [
  { label: 'Claro', hex: 0xe6b89c },
  { label: 'Bronceado', hex: 0xc68b63 },
  { label: 'Trigueño', hex: 0xb57b56 },
  { label: 'Canela', hex: 0x8d5534 },
  { label: 'Ébano', hex: 0x5c3723 },
];

const HAIR_PALETTE = [
  { label: 'Negro', hex: 0x141416 },
  { label: 'Castaño', hex: 0x4a2c18 },
  { label: 'Cobrizo', hex: 0xa83814 },
  { label: 'Rubio', hex: 0xd4a44a },
  { label: 'Platino', hex: 0xd6dce5 },
];

const GEAR_COLORS = [
  { label: 'Negro', hex: 0x111827 },
  { label: 'Carmesí', hex: 0xb91c1c },
  { label: 'Dorado', hex: 0xf59e0b },
  { label: 'Azul Real', hex: 0x1d4ed8 },
  { label: 'Esmeralda', hex: 0x15803d },
  { label: 'Blanco', hex: 0xf8fafc },
  { label: 'Púrpura', hex: 0x7e22ce },
  { label: 'Titanio', hex: 0x475569 },
];

const BASE_STAT_VALUE = 76;
const STAT_POOL_LIMIT = 430; // 5 * 76 + 50 bonus pts total

export const BoxerCreatorView: React.FC<BoxerCreatorViewProps> = ({
  initialBoxer,
  onSaveBoxer,
  onBack,
}) => {
  const [draft, setDraft] = useState<BoxerProfile>(() => ({
    ...initialBoxer,
    stats: { ...initialBoxer.stats },
    appearance: { ...initialBoxer.appearance },
    aiProfile: { ...initialBoxer.aiProfile },
  }));
  const [activeTab, setActiveTab] = useState<'identity' | 'brand' | 'stats'>(
    'identity',
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const previewYawRef = useRef(0.18);
  const dragRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  const usedStatPoints = useMemo(() => {
    const s = draft.stats;
    return s.power + s.speed + s.defense + s.chin + s.stamina;
  }, [draft.stats]);

  const remainingPoints = STAT_POOL_LIMIT - usedStatPoints;

  // Live 3D Turntable Boxer Preview
  useEffect(() => {
    const container = previewMountRef.current;
    if (!container) return;

    let destroyed = false;
    let frameId = 0;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        isSoftwareGl = true;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
          gpu,
        );
      }
    } catch {
      isSoftwareGl = true;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d14);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 1.32, 2.75);
    camera.lookAt(0, 1.05, 0);

    // Stage Pedestal
    const pedGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.14, 36);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x161b28,
      metalness: 0.72,
      roughness: 0.28,
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.07;
    scene.add(pedestal);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.016, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.9,
      }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.005;
    scene.add(rimRing);

    // 3-Point Studio Lighting
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1e1b24, 0.78));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(2.2, 3.6, 2.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.5);
    rimLight.position.set(-2.2, 2.8, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    fillLight.position.set(-2.0, 1.4, 2.2);
    scene.add(fillLight);

    const rig = createOpponentBoxer(draft, renderer);
    // Fighting guard pose for showcase
    rig.leftShoulder.rotation.set(-0.78, 0, -0.18);
    rig.leftElbow.rotation.x = -1.6;
    rig.rightShoulder.rotation.set(-0.88, 0, 0.18);
    rig.rightElbow.rotation.x = -1.68;
    scene.add(rig.root);

    const handleResize = () => {
      if (destroyed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (destroyed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const clock = new THREE.Clock();
    const tick = () => {
      if (destroyed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (!dragRef.current.active) {
        previewYawRef.current += dt * 0.35;
      }
      rig.root.rotation.y = previewYawRef.current;
      rig.pelvis.position.y = 0.94 + Math.sin(t * 2.8) * 0.012;
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [draft]);

  const updateAppearance = <K extends keyof BoxerAppearance>(
    key: K,
    value: BoxerAppearance[K],
  ) => {
    setDraft((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        [key]: value,
      },
    }));
  };

  const adjustStat = (key: keyof BoxerStats, nextVal: number) => {
    const clamped = Math.max(BASE_STAT_VALUE, Math.min(98, nextVal));
    const current = draft.stats[key];
    const diff = clamped - current;
    if (diff > remainingPoints) return;
    setDraft((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        [key]: clamped,
      },
    }));
  };

  const handleSave = () => {
    const cleanName = draft.name.trim() || 'Titán Guerrero';
    const cleanBrand =
      (draft.appearance.brandName ?? 'TITAN PRO').trim() || 'TITAN PRO';
    const updated: BoxerProfile = {
      ...draft,
      name: cleanName,
      countryCode: (draft.countryCode || 'TIT').toUpperCase().slice(0, 3),
      appearance: {
        ...draft.appearance,
        brandName: cleanBrand.toUpperCase().slice(0, 12),
      },
    };
    setDraft(updated);
    onSaveBoxer(updated);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="min-h-full bg-[#090A0D] text-white">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090A0D]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Menú</span>
          </button>

          <h1 className="truncate font-display text-xl font-extrabold tracking-wide text-white sm:text-2xl">
            CREADOR DE BOXEADOR Y MARCA
          </h1>

          <button
            type="button"
            onClick={handleSave}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black hover:bg-amber-400 sm:text-sm"
          >
            <Check className="h-4 w-4" />
            <span>{savedNotice ? '¡Guardado!' : 'Guardar'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 lg:grid-cols-12">
        {/* Live 3D Turntable Stage */}
        <section className="lg:col-span-5">
          <div className="sticky top-20 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D14]">
            <div
              ref={previewMountRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.lastX;
                dragRef.current.lastX = e.clientX;
                previewYawRef.current += dx * 0.012;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
              className="touch-control relative h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[430px]"
            />

            <div className="border-t border-white/10 bg-[#11131B] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-400">
                    Marca: {draft.appearance.brandName || 'TITAN PRO'} ·{' '}
                    {draft.countryCode}
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {draft.name || 'Titán Guerrero'}
                  </h2>
                </div>
                <span className="text-[11px] text-zinc-400">
                  Arrastra para girar 360°
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Customization Controls */}
        <section className="space-y-4 lg:col-span-7">
          {/* Sub-navigation Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#11131B] p-1">
            {(
              [
                { id: 'identity', label: 'Físico y Rostro', icon: User },
                { id: 'brand', label: 'Ropa y Marca', icon: Palette },
                { id: 'stats', label: 'Atributos', icon: Sparkles },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === t.id
                      ? 'bg-amber-500 text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'identity' && (
            <div className="space-y-5 rounded-2xl border border-white/10 bg-[#11131B] p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold text-zinc-400">
                    Nombre del Boxeador
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={draft.name}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, name: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0D] px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-amber-500"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    País (3 letras)
                  </span>
                  <input
                    type="text"
                    maxLength={3}
                    value={draft.countryCode}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        countryCode: e.target.value.toUpperCase(),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0D] px-3 py-2.5 font-mono-num text-sm font-bold uppercase text-white outline-none focus:border-amber-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    Apodo
                  </span>
                  <input
                    type="text"
                    maxLength={22}
                    value={draft.nickname}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, nickname: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0D] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                  />
                </label>

                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Guardia
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {[
                      { label: 'Ortodoxo', val: false },
                      { label: 'Zurdo', val: true },
                    ].map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => updateAppearance('southpawStance', s.val)}
                        className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                          draft.appearance.southpawStance === s.val
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Complexion & Height */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>Complexión Muscular</span>
                    <span className="font-mono-num text-white">
                      {Math.round(draft.appearance.bulkScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={1.16}
                    step={0.02}
                    value={draft.appearance.bulkScale}
                    onChange={(e) =>
                      updateAppearance('bulkScale', parseFloat(e.target.value))
                    }
                    className="mt-2 w-full accent-amber-500"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>Estatura</span>
                    <span className="font-mono-num text-white">
                      {Math.round(draft.appearance.heightScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.94}
                    max={1.08}
                    step={0.01}
                    value={draft.appearance.heightScale}
                    onChange={(e) =>
                      updateAppearance('heightScale', parseFloat(e.target.value))
                    }
                    className="mt-2 w-full accent-amber-500"
                  />
                </label>
              </div>

              {/* Skin & Hair Color */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Tono de Piel
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SKIN_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={c.label}
                        onClick={() => updateAppearance('skinHex', c.hex)}
                        className={`h-9 w-9 rounded-full border-2 ${
                          draft.appearance.skinHex === c.hex
                            ? 'border-amber-400 scale-110'
                            : 'border-white/20'
                        }`}
                        style={{
                          backgroundColor: `#${c.hex.toString(16).padStart(6, '0')}`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Color de Cabello / Barba
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {HAIR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={c.label}
                        onClick={() => updateAppearance('hairHex', c.hex)}
                        className={`h-9 w-9 rounded-full border-2 ${
                          draft.appearance.hairHex === c.hex
                            ? 'border-amber-400 scale-110'
                            : 'border-white/20'
                        }`}
                        style={{
                          backgroundColor: `#${c.hex.toString(16).padStart(6, '0')}`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Hair Style & Beard */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Corte de Cabello
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'fade', label: 'Fade' },
                        { id: 'short_crop', label: 'Corto' },
                        { id: 'bushy_top', label: 'Afro / Alto' },
                        { id: 'parted', label: 'Clásico' },
                        { id: 'shaved', label: 'Rapado' },
                      ] as const
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateAppearance('hairStyle', h.id)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                          draft.appearance.hairStyle === h.id
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Estilo de Barba
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Limpio' },
                        { id: 'stubble', label: 'Sombra' },
                        { id: 'mustache', label: 'Bigote' },
                        { id: 'goatee', label: 'Candado' },
                        { id: 'full_short', label: 'Cerrada' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => updateAppearance('beardStyle', b.id)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                          draft.appearance.beardStyle === b.id
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Facial Detail & Body Tattoos */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Rasgo Especial
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Ninguno' },
                        { id: 'tyson_tattoo', label: 'Tatuaje Facial' },
                        { id: 'chavez_bandana', label: 'Banda Roja' },
                        { id: 'canelo_freckles', label: 'Pecas' },
                      ] as Array<{ id: FaceFeatureStyle; label: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateAppearance('faceFeature', f.id)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                          (draft.appearance.faceFeature ?? 'none') === f.id
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Tatuaje Corporal
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Sin tatuaje' },
                        { id: 'tribal', label: 'Tribal Hombro' },
                        { id: 'trident', label: 'Emblema Pecho' },
                      ] as const
                    ).map((tat) => (
                      <button
                        key={tat.id}
                        type="button"
                        onClick={() => updateAppearance('bodyTattoo', tat.id)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold ${
                          (draft.appearance.bodyTattoo ?? 'none') === tat.id
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {tat.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'brand' && (
            <div className="space-y-5 rounded-2xl border border-white/10 bg-[#11131B] p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-zinc-400">
                    Nombre de Tu Marca (Impreso en Guantes y Pantaloneta)
                  </span>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="TITAN PRO"
                    value={draft.appearance.brandName ?? ''}
                    onChange={(e) =>
                      updateAppearance(
                        'brandName',
                        e.target.value.toUpperCase(),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0D] px-3 py-2.5 font-display text-lg font-extrabold tracking-wider uppercase text-amber-400 outline-none focus:border-amber-500"
                  />
                </label>

                <div>
                  <span className="text-xs font-semibold text-zinc-400">
                    Diseño de Ropa / Pantaloneta
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'classic_stripe', label: 'Franja Clásica' },
                        { id: 'champion_gold', label: 'Gala Campeón' },
                        { id: 'tricolor', label: 'Tricolor' },
                        { id: 'urban_camo', label: 'Camuflaje' },
                      ] as Array<{ id: TrunkPattern; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updateAppearance('trunkPattern', p.id)}
                        className={`min-h-[38px] rounded-lg border px-2 text-xs font-semibold ${
                          (draft.appearance.trunkPattern ?? 'classic_stripe') ===
                          p.id
                            ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#090A0D] text-zinc-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(
                [
                  {
                    key: 'trunksPrimary',
                    label: 'Color Principal de Pantaloneta',
                  },
                  {
                    key: 'trunksAccent',
                    label: 'Franjas y Detalles de Ropa',
                  },
                  {
                    key: 'waistbandHex',
                    label: 'Pretina de Marca (Cintura)',
                  },
                  {
                    key: 'glovePrimary',
                    label: 'Cuero Principal de Guantes (Primera Persona)',
                  },
                  {
                    key: 'gloveAccent',
                    label: 'Puño y Sello de Marca en Guantes',
                  },
                  {
                    key: 'wrapHex',
                    label: 'Color de Vendas de Mano',
                  },
                ] as const
              ).map((row) => (
                <div key={row.key}>
                  <span className="text-xs font-semibold text-zinc-400">
                    {row.label}
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {GEAR_COLORS.map((c) => {
                      const active =
                        (draft.appearance[row.key] ?? 0) === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.label}
                          onClick={() => updateAppearance(row.key, c.hex)}
                          className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                            active
                              ? 'scale-110 border-amber-400'
                              : 'border-white/20'
                          }`}
                          style={{
                            backgroundColor: `#${c.hex.toString(16).padStart(6, '0')}`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#11131B] p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs text-zinc-400">
                    Reparte tus puntos de entrenamiento
                  </p>
                  <p className="font-display text-xl font-bold text-white">
                    Puntos Disponibles:{' '}
                    <span className="font-mono-num text-amber-400">
                      {remainingPoints}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      stats: { ...DEFAULT_CUSTOM_BOXER.stats },
                    }))
                  }
                  className="flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reiniciar</span>
                </button>
              </div>

              {(
                [
                  {
                    key: 'power',
                    label: 'Poder de Pegada',
                    color: 'accent-rose-500',
                  },
                  {
                    key: 'speed',
                    label: 'Velocidad de Manos',
                    color: 'accent-amber-500',
                  },
                  {
                    key: 'defense',
                    label: 'Guardia y Reflejos',
                    color: 'accent-sky-500',
                  },
                  {
                    key: 'chin',
                    label: 'Quijada / Resistencia al Golpe',
                    color: 'accent-emerald-500',
                  },
                  {
                    key: 'stamina',
                    label: 'Cardio / Estamina',
                    color: 'accent-violet-500',
                  },
                ] as const
              ).map((stat) => (
                <label key={stat.key} className="block">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-zinc-300">{stat.label}</span>
                    <span className="font-mono-num text-base font-bold text-white">
                      {draft.stats[stat.key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={BASE_STAT_VALUE}
                    max={98}
                    value={draft.stats[stat.key]}
                    onChange={(e) =>
                      adjustStat(stat.key, parseInt(e.target.value, 10))
                    }
                    className={`mt-1.5 w-full ${stat.color}`}
                  />
                </label>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
