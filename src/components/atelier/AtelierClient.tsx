'use client';

import {
  Camera,
  Hand,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';
import type { BagCameraPreset } from '@/components/atelier/Bag3D';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import type {
  EngravingFont,
  LeatherGrain,
  MonogramFinish,
} from '@/lib/atelier/materials';
import { formatFcfa, getProductImage } from '@/lib/format';
import { buildWhatsappUrl } from '@/lib/whatsapp';
import { useCartStore } from '@/stores/useCartStore';
import type { PublicProduct } from '@/types/storefront';

const Bag3D = dynamic(
  () => import('@/components/atelier/Bag3D').then((m) => m.Bag3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-xs text-[var(--ink-muted)]">
        Chargement du studio cuir 3D...
      </div>
    ),
  },
);

const Watch3D = dynamic(
  () => import('@/components/atelier/Watch3D').then((m) => m.Watch3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-xs text-[var(--ink-muted)]">
        Chargement de la montre 3D...
      </div>
    ),
  },
);

const emptySubscribe = () => () => {};

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

type AtelierMode = 'bag' | 'watch';

const LEATHER_GRAINS: Array<{ id: LeatherGrain; label: string }> = [
  { id: 'graine', label: 'Cuir Grainé Togo' },
  { id: 'lisse', label: 'Cuir Lisse' },
  { id: 'croco', label: 'Embossed Croco' },
];

const LEATHER_COLORS = [
  { id: 'ebene', label: 'Ébène Noir', color: '#1b1613' },
  { id: 'cognac', label: 'Cognac Dakar', color: '#8a4c28' },
  { id: 'bordeaux', label: 'Bordeaux Gorée', color: '#5c1f24' },
  { id: 'vert', label: 'Vert Casamance', color: '#1f4434' },
  { id: 'ivoire', label: 'Ivoire Sahel', color: '#e6dcc9' },
];

const HARDWARE_OPTIONS = [
  { id: 'gold', label: 'Or 18k', color: '#d4a853' },
  { id: 'silver', label: 'Acier Palladium', color: '#c4c9ce' },
  { id: 'gunmetal', label: 'Titane Noir', color: '#2b2826' },
];

const STITCH_COLORS = [
  { id: 'tonal', label: 'Ton sur ton', color: '#3b322b' },
  { id: 'ecru', label: 'Écru Sellier', color: '#efe5d3' },
  { id: 'or', label: 'Fil Doré', color: '#d4a853' },
];

const FONT_OPTIONS: Array<{ id: EngravingFont; label: string }> = [
  { id: 'serif', label: 'Classique Serif' },
  { id: 'sans', label: 'Moderne Sans' },
  { id: 'script', label: 'Calligraphie' },
];

const MONOGRAM_FINISHES: Array<{ id: MonogramFinish; label: string }> = [
  { id: 'gold', label: 'Dorure à chaud' },
  { id: 'silver', label: 'Argent' },
  { id: 'blind', label: 'Embossé à sec' },
];

const BAG_CAMERA_PRESETS: Array<{ id: BagCameraPreset; label: string }> = [
  { id: 'hero', label: 'Vue 3/4' },
  { id: 'detail', label: 'Grain & Coutures' },
  { id: 'clasp', label: 'Fermoir' },
  { id: 'monogram', label: 'Initiales' },
];

export function AtelierClient({
  bags,
  watches,
}: {
  bags: PublicProduct[];
  watches: PublicProduct[];
}) {
  const { settings } = useStorefront();
  const addProduct = useCartStore((s) => s.addProduct);

  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    checkWebGLSupport,
    () => true,
  );

  const [mode, setMode] = useState<AtelierMode>(
    bags.length > 0 ? 'bag' : 'watch',
  );

  // Bag state (full artisanal leather customization)
  const [selectedBagId, setSelectedBagId] = useState(() => bags[0]?.id ?? '');
  const [grain, setGrain] = useState<LeatherGrain>('graine');
  const [bodyColorIdx, setBodyColorIdx] = useState(1);
  const [flapColorIdx, setFlapColorIdx] = useState(0);
  const [hardwareIdx, setHardwareIdx] = useState(0);
  const [stitchIdx, setStitchIdx] = useState(1);
  const [monogramText, setMonogramText] = useState('');
  const [monogramFont, setMonogramFont] = useState<EngravingFont>('serif');
  const [monogramFinish, setMonogramFinish] = useState<MonogramFinish>('gold');
  const [bagCamera, setBagCamera] = useState<BagCameraPreset>('hero');

  // Watch state (caseback name + font engraving ONLY)
  const [selectedWatchId, setSelectedWatchId] = useState(
    () => watches[0]?.id ?? '',
  );
  const [watchEngraving, setWatchEngraving] = useState('');
  const [watchFont, setWatchFont] = useState<EngravingFont>('serif');
  const [watchViewSide, setWatchViewSide] = useState<'front' | 'back'>('back');

  const [autoRotate, setAutoRotate] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [mobileTouch3D, setMobileTouch3D] = useState(false);

  const selectedBag = bags.find((b) => b.id === selectedBagId) ?? bags[0] ?? null;
  const selectedWatch =
    watches.find((w) => w.id === selectedWatchId) ?? watches[0] ?? null;

  const bodyColor = LEATHER_COLORS[bodyColorIdx] ?? LEATHER_COLORS[0];
  const flapColor = LEATHER_COLORS[flapColorIdx] ?? LEATHER_COLORS[0];
  const hardware = HARDWARE_OPTIONS[hardwareIdx] ?? HARDWARE_OPTIONS[0];
  const stitch = STITCH_COLORS[stitchIdx] ?? STITCH_COLORS[0];

  const activeProduct = mode === 'bag' ? selectedBag : selectedWatch;

  const bagConfigSummary = [
    `Cuir ${LEATHER_GRAINS.find((g) => g.id === grain)?.label ?? grain}`,
    `Corps ${bodyColor.label}`,
    `Rabat/Anse ${flapColor.label}`,
    `Bouclerie ${hardware.label}`,
    `Couture ${stitch.label}`,
    monogramText.trim()
      ? `Monogramme « ${monogramText.trim()} » (${FONT_OPTIONS.find((f) => f.id === monogramFont)?.label}, ${MONOGRAM_FINISHES.find((m) => m.id === monogramFinish)?.label})`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const watchConfigSummary = watchEngraving.trim()
    ? `Gravure dos boîtier : « ${watchEngraving.trim()} » (Police ${FONT_OPTIONS.find((f) => f.id === watchFont)?.label})`
    : 'Gravure dos boîtier (sans texte)';

  const handleAddToCart = () => {
    if (!activeProduct) return;
    if (mode === 'bag') {
      addProduct({
        produitId: activeProduct.id,
        nom: activeProduct.nom,
        slug: activeProduct.slug,
        unitPrice: activeProduct.effectivePrice,
        compareAt: activeProduct.compareAt,
        imageUrl: getProductImage(activeProduct, 0),
        quantite: 1,
        customization: {
          ...(monogramText.trim() ? { inscription: monogramText.trim() } : {}),
          ...(monogramText.trim() ? { font: monogramFont, monogramFinish } : {}),
          grain: grain === 'wax' ? 'lisse' : grain,
          bodyColor: bodyColor.label,
          flapColor: flapColor.label,
          hardware: hardware.label,
          stitching: stitch.label,
          note: bagConfigSummary,
        },
      });
    } else {
      addProduct({
        produitId: activeProduct.id,
        nom: activeProduct.nom,
        slug: activeProduct.slug,
        unitPrice: activeProduct.effectivePrice,
        compareAt: activeProduct.compareAt,
        imageUrl: getProductImage(activeProduct, 0),
        quantite: 1,
        customization: {
          ...(watchEngraving.trim()
            ? { inscription: watchEngraving.trim(), font: watchFont }
            : {}),
          note: watchConfigSummary,
        },
      });
    }
  };

  const whatsappText = activeProduct
    ? mode === 'bag'
      ? `Bonjour ${settings.storeName}, je souhaite commander ce sac personnalisé :\n• Modèle : ${activeProduct.nom} (${formatFcfa(activeProduct.effectivePrice, settings.currency)})\n• Configuration : ${bagConfigSummary}`
      : `Bonjour ${settings.storeName}, je souhaite commander cette montre avec gravure au dos :\n• Modèle : ${activeProduct.nom} (${formatFcfa(activeProduct.effectivePrice, settings.currency)})\n• ${watchConfigSummary}`
    : `Bonjour ${settings.storeName}, je souhaite un renseignement sur l’Atelier 3D.`;

  return (
    <div className="container-x py-6 sm:py-12 pb-28 md:pb-14 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <span className="eyebrow">Studio Sur Mesure · Dakar</span>
          <h1 className="display text-3xl sm:text-5xl">Atelier 3D Malado</h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
            Composez votre pièce de maroquinerie (cuir, bouclerie, surpiqûres
            et marquage à chaud) ou gravez votre nom au dos de votre montre.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Univers de personnalisation 3D"
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)] w-full sm:w-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'bag'}
            onClick={() => setMode('bag')}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              mode === 'bag'
                ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Sacs &amp; Cuir
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'watch'}
            onClick={() => setMode('watch')}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              mode === 'watch'
                ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Gravure Montre
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* 3D Canvas Stage */}
        <div className="lg:col-span-7 card relative h-[320px] sm:h-[460px] lg:h-[540px] overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(212,168,83,0.16),transparent_65%)]">
          {webglSupported ? (
            <>
              <div
                className={`h-full w-full ${
                  mobileTouch3D ? 'pointer-events-auto' : 'pointer-events-none lg:pointer-events-auto'
                }`}
              >
                {mode === 'bag' ? (
                  <Bag3D
                    bodyColor={bodyColor.color}
                    flapColor={flapColor.color}
                    hardwareColor={hardware.color}
                    stitchColor={stitch.color}
                    leatherGrain={grain}
                    monogramText={monogramText}
                    monogramFont={monogramFont}
                    monogramFinish={monogramFinish}
                    cameraPreset={bagCamera}
                    autoRotate={autoRotate}
                    model3dUrl={selectedBag?.model3dUrl}
                  />
                ) : (
                  <Watch3D
                    dialColor="#14110f"
                    caseColor="#d4a853"
                    strapColor="#1b1613"
                    strapType="leather"
                    engravingText={watchEngraving}
                    engravingFont={watchFont}
                    viewSide={watchViewSide}
                    autoRotate={autoRotate}
                    model3dUrl={selectedWatch?.model3dUrl}
                  />
                )}
              </div>

              {!mobileTouch3D && (
                <div className="lg:hidden absolute inset-0 z-10 pointer-events-none" />
              )}
            </>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2">
              <Sparkles className="h-7 w-7 text-[var(--gold)]" />
              <p className="font-serif text-xl text-[var(--ink)]">
                Prévisualisation 3D indisponible sur cet appareil
              </p>
              <p className="text-xs text-[var(--ink-muted)] max-w-sm">
                Vous pouvez tout de même configurer votre création ci-contre et
                l’ajouter au panier.
              </p>
            </div>
          )}

          {/* Top Canvas Controls */}
          <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
            {mode === 'bag' ? (
              <div className="flex flex-wrap gap-1.5">
                {BAG_CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAutoRotate(false);
                      setBagCamera(preset.id);
                    }}
                    className={`rounded-full px-2.5 py-1.5 text-[11px] border backdrop-blur transition-colors cursor-pointer ${
                      !autoRotate && bagCamera === preset.id
                        ? 'bg-[var(--gold)] text-[var(--gold-ink)] border-[var(--gold)] font-semibold'
                        : 'bg-[var(--bg)]/80 text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Camera className="h-3 w-3 inline mr-1" aria-hidden="true" />
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex gap-1.5">
                {(
                  [
                    ['back', 'Dos (Plaque gravée)'],
                    ['front', 'Cadran'],
                  ] as const
                ).map(([side, label]) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => {
                      setAutoRotate(false);
                      setWatchViewSide(side);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] border backdrop-blur transition-colors cursor-pointer ${
                      !autoRotate && watchViewSide === side
                        ? 'bg-[var(--gold)] text-[var(--gold-ink)] border-[var(--gold)] font-semibold'
                        : 'bg-[var(--bg)]/80 text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileTouch3D((prev) => !prev)}
                className="lg:hidden rounded-full border border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur px-3 py-1.5 text-[11px] text-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Hand className="h-3 w-3 text-[var(--gold)]" aria-hidden="true" />
                <span>{mobileTouch3D ? 'Défiler page' : 'Pivoter 3D'}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur px-3 py-1.5 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {autoRotate ? (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    <span>Auto</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Configurator Controls */}
        <div className="lg:col-span-5 card p-5 sm:p-7 space-y-5">
          {mode === 'bag' ? (
            <>
              {bags.length > 0 && (
                <div>
                  <label
                    htmlFor="atelier-bag-ref"
                    className="block text-xs text-[var(--ink-muted)] mb-1.5"
                  >
                    Modèle de sac / maroquinerie
                  </label>
                  <select
                    id="atelier-bag-ref"
                    value={selectedBag?.id ?? ''}
                    onChange={(e) => setSelectedBagId(e.target.value)}
                    className="input"
                  >
                    {bags.map((bag) => (
                      <option key={bag.id} value={bag.id}>
                        {bag.nom} — {formatFcfa(bag.effectivePrice, settings.currency)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Leather Grain / Texture */}
              <div>
                <span className="block text-xs text-[var(--ink-muted)] mb-2">
                  Matière &amp; Grain du cuir
                </span>
                <div className="flex flex-wrap gap-2">
                  {LEATHER_GRAINS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      data-active={grain === g.id}
                      onClick={() => setGrain(g.id)}
                      className="chip"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Body Color */}
              <div>
                <span className="block text-xs text-[var(--ink-muted)] mb-2">
                  Cuir principal : <strong className="text-[var(--ink)]">{bodyColor.label}</strong>
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {LEATHER_COLORS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBodyColorIdx(idx)}
                      aria-label={opt.label}
                      title={opt.label}
                      className={`h-9 w-9 rounded-full border-2 transition-transform cursor-pointer ${
                        bodyColorIdx === idx
                          ? 'border-[var(--gold)] scale-110'
                          : 'border-[var(--border)]'
                      }`}
                      style={{ backgroundColor: opt.color }}
                    />
                  ))}
                </div>
              </div>

              {/* Flap & Handle Color */}
              <div>
                <span className="block text-xs text-[var(--ink-muted)] mb-2">
                  Rabat &amp; Anse : <strong className="text-[var(--ink)]">{flapColor.label}</strong>
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {LEATHER_COLORS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlapColorIdx(idx)}
                      aria-label={`Rabat ${opt.label}`}
                      title={opt.label}
                      className={`h-9 w-9 rounded-full border-2 transition-transform cursor-pointer ${
                        flapColorIdx === idx
                          ? 'border-[var(--gold)] scale-110'
                          : 'border-[var(--border)]'
                      }`}
                      style={{ backgroundColor: opt.color }}
                    />
                  ))}
                </div>
              </div>

              {/* Hardware & Stitching */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs text-[var(--ink-muted)] mb-2">
                    Bouclerie
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {HARDWARE_OPTIONS.map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={hardwareIdx === idx}
                        onClick={() => setHardwareIdx(idx)}
                        className="chip"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs text-[var(--ink-muted)] mb-2">
                    Surpiqûres
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STITCH_COLORS.map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-active={stitchIdx === idx}
                        onClick={() => setStitchIdx(idx)}
                        className="chip"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hot-Stamped Monogram */}
              <div className="space-y-3 pt-2 border-t border-[var(--border)]">
                <div>
                  <label
                    htmlFor="bag-monogram"
                    className="block text-xs text-[var(--ink-muted)] mb-1.5"
                  >
                    Marquage à chaud (initiales ou nom)
                  </label>
                  <input
                    id="bag-monogram"
                    type="text"
                    maxLength={14}
                    value={monogramText}
                    onChange={(e) => {
                      setMonogramText(e.target.value);
                      setAutoRotate(false);
                      setBagCamera('monogram');
                    }}
                    placeholder="Ex. A.D. ou AMINATA"
                    className="input"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      data-active={monogramFont === f.id}
                      onClick={() => setMonogramFont(f.id)}
                      className="chip"
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MONOGRAM_FINISHES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      data-active={monogramFinish === m.id}
                      onClick={() => setMonogramFinish(m.id)}
                      className="chip"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs text-[var(--ink-muted)] leading-relaxed">
                Les montres Malado conservent leurs finitions horlogères
                d’origine. Personnalisez uniquement la{' '}
                <strong className="text-[var(--ink)]">
                  gravure sur la plaque métallique au dos du boîtier
                </strong>
                .
              </div>

              {watches.length > 0 && (
                <div>
                  <label
                    htmlFor="atelier-watch-ref"
                    className="block text-xs text-[var(--ink-muted)] mb-1.5"
                  >
                    Modèle de montre
                  </label>
                  <select
                    id="atelier-watch-ref"
                    value={selectedWatch?.id ?? ''}
                    onChange={(e) => setSelectedWatchId(e.target.value)}
                    className="input"
                  >
                    {watches.map((watch) => (
                      <option key={watch.id} value={watch.id}>
                        {watch.nom} —{' '}
                        {formatFcfa(watch.effectivePrice, settings.currency)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="watch-engraving-name"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Nom ou texte à graver au dos (max 22 car.)
                </label>
                <input
                  id="watch-engraving-name"
                  type="text"
                  maxLength={22}
                  value={watchEngraving}
                  onChange={(e) => {
                    setWatchEngraving(e.target.value);
                    setAutoRotate(false);
                    setWatchViewSide('back');
                  }}
                  placeholder="Ex. MOUSSA DIOP · 2026"
                  className="input"
                />
              </div>

              <div>
                <span className="block text-xs text-[var(--ink-muted)] mb-2">
                  Police d’écriture
                </span>
                <div className="flex flex-wrap gap-2">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      data-active={watchFont === f.id}
                      onClick={() => {
                        setWatchFont(f.id);
                        setAutoRotate(false);
                        setWatchViewSide('back');
                      }}
                      className="chip"
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Reset & Action CTAs */}
          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            {activeProduct && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--ink-muted)]">Total création</span>
                <span className="text-lg font-semibold text-[var(--gold)]">
                  {formatFcfa(activeProduct.effectivePrice, settings.currency)}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              {activeProduct && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-primary flex-1"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>Ajouter au panier</span>
                </button>
              )}

              <a
                href={buildWhatsappUrl(settings.whatsappPhone, whatsappText)}
                target="_blank"
                rel="noreferrer"
                className="btn-wa flex-1"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Commander sur WhatsApp</span>
              </a>

              <button
                type="button"
                aria-label="Réinitialiser la configuration"
                onClick={() => {
                  if (mode === 'bag') {
                    setGrain('graine');
                    setBodyColorIdx(1);
                    setFlapColorIdx(0);
                    setHardwareIdx(0);
                    setStitchIdx(1);
                    setMonogramText('');
                    setBagCamera('hero');
                  } else {
                    setWatchEngraving('');
                    setWatchFont('serif');
                    setWatchViewSide('back');
                  }
                }}
                className="btn-ghost !px-3.5"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
