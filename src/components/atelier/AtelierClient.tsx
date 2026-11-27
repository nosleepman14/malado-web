'use client';

import {
  MessageCircle,
  RotateCw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { formatFcfa, getProductImage } from '@/lib/format';
import { buildWhatsappUrl } from '@/lib/whatsapp';
import { useCartStore } from '@/stores/useCartStore';
import type { PublicProduct } from '@/types/storefront';

const Watch3D = dynamic(
  () => import('@/components/atelier/Watch3D').then((m) => m.Watch3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center text-xs text-[var(--ink-muted)]">
        Initialisation du studio 3D...
      </div>
    ),
  },
);

const emptySubscribe = () => () => {};

function checkWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

const DIAL_OPTIONS = [
  { id: 'ebene', label: 'Ébène Nocturne', color: '#14110f' },
  { id: 'champagne', label: 'Or Champagne', color: '#c69e4f' },
  { id: 'terracotta', label: 'Latérite Gorée', color: '#8f3f26' },
  { id: 'ivoire', label: 'Ivoire Sahel', color: '#ede4d5' },
  { id: 'emerald', label: 'Vert Casamance', color: '#1b4736' },
];

const CASE_OPTIONS = [
  { id: 'gold', label: 'Or 18k PVD', color: '#d4a853' },
  { id: 'steel', label: 'Acier Brossé', color: '#c2c5c8' },
  { id: 'black', label: 'Titane Noir', color: '#262423' },
];

const STRAP_OPTIONS: Array<{
  id: string;
  label: string;
  color: string;
  type: 'leather' | 'metal';
}> = [
  { id: 'leather-noir', label: 'Cuir Noir', color: '#181412', type: 'leather' },
  { id: 'leather-camel', label: 'Cuir Camel', color: '#8d5631', type: 'leather' },
  { id: 'metal-gold', label: 'Acier Or', color: '#cfa34e', type: 'metal' },
  { id: 'metal-silver', label: 'Acier Argent', color: '#b7bcc0', type: 'metal' },
];

export function AtelierClient({ products }: { products: PublicProduct[] }) {
  const { settings } = useStorefront();
  const addProduct = useCartStore((s) => s.addProduct);

  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    checkWebGLSupport,
    () => true,
  );

  const watchOptions = products.filter((p) => p.estDisponible);
  const [selectedProductId, setSelectedProductId] = useState(
    () => watchOptions[0]?.id ?? '',
  );
  const [dialIdx, setDialIdx] = useState(0);
  const [caseIdx, setCaseIdx] = useState(0);
  const [strapIdx, setStrapIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [mobileTouch3D, setMobileTouch3D] = useState(false);
  const [inscription, setInscription] = useState('');

  const dial = DIAL_OPTIONS[dialIdx] ?? DIAL_OPTIONS[0];
  const watchCase = CASE_OPTIONS[caseIdx] ?? CASE_OPTIONS[0];
  const strap = STRAP_OPTIONS[strapIdx] ?? STRAP_OPTIONS[0];
  const selectedWatch =
    watchOptions.find((w) => w.id === selectedProductId) ?? null;

  const configSummary = `Cadran ${dial.label} · Boîtier ${watchCase.label} · Bracelet ${strap.label}`;

  const handleAddConfiguredWatch = () => {
    if (!selectedWatch) return;
    addProduct({
      produitId: selectedWatch.id,
      nom: selectedWatch.nom,
      slug: selectedWatch.slug,
      unitPrice: selectedWatch.effectivePrice,
      compareAt: selectedWatch.compareAt,
      imageUrl: getProductImage(selectedWatch, 0),
      quantite: 1,
      customization: {
        ...(inscription.trim() ? { inscription: inscription.trim() } : {}),
        note: configSummary,
      },
    });
  };

  const whatsappHref = buildWhatsappUrl(
    settings.whatsappPhone,
    `Bonjour ${settings.storeName}, voici ma configuration Atelier 3D Fusion : ${
      selectedWatch ? selectedWatch.nom : 'Montre Sur Mesure'
    } (${configSummary})${
      inscription.trim() ? ` — Gravure : "${inscription.trim()}"` : ''
    }.`,
  );

  return (
    <div className="container-x py-6 sm:py-14 pb-24 lg:pb-14 space-y-7 sm:space-y-10">
      <div className="max-w-2xl space-y-2">
        <span className="eyebrow">Studio Interactif</span>
        <h1 className="display text-3xl sm:text-5xl lg:text-6xl">
          Atelier 3D Malado Fusion
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)]">
          Faites pivoter votre garde-temps à 360°, composez vos harmonies de
          matières et personnalisez la gravure avant commande.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* 3D Viewport */}
        <div className="lg:col-span-7 card p-3 sm:p-6">
          <div className="relative h-[300px] sm:h-[440px] lg:h-[520px] w-full rounded-2xl bg-[radial-gradient(circle_at_center,rgba(212,168,83,0.16),transparent_68%)] overflow-hidden">
            {webglSupported ? (
              <div
                className={`h-full w-full ${
                  mobileTouch3D
                    ? 'pointer-events-auto'
                    : 'pointer-events-none lg:pointer-events-auto'
                }`}
              >
                <Watch3D
                  dialColor={dial.color}
                  caseColor={watchCase.color}
                  strapColor={strap.color}
                  strapType={strap.type}
                  autoRotate={autoRotate}
                  model3dUrl={selectedWatch?.model3dUrl}
                />
              </div>
            ) : (
              <div className="h-full w-full relative">
                <Image
                  src="/brand/hero-fusion.webp"
                  alt="Aperçu Malado Fusion"
                  fill
                  className="object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-black/75 p-3 text-xs text-white">
                  Votre navigateur n’active pas WebGL : voici l’aperçu haute
                  résolution.
                </div>
              </div>
            )}

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <button
                type="button"
                onClick={() => setMobileTouch3D((prev) => !prev)}
                className="lg:hidden chip pointer-events-auto !bg-[var(--bg)]/85 backdrop-blur"
                data-active={mobileTouch3D}
              >
                <span>
                  {mobileTouch3D ? 'Défilement page' : 'Pivoter au doigt'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                className="chip pointer-events-auto ml-auto !bg-[var(--bg)]/85 backdrop-blur"
              >
                <RotateCw className="h-3.5 w-3.5 text-[var(--gold)]" />
                <span>{autoRotate ? 'Pause' : 'Auto'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Controls */}
        <aside className="lg:col-span-5 card p-6 space-y-6">
          {watchOptions.length > 0 && (
            <div>
              <label htmlFor="atelier-model" className="label">
                Modèle de référence du catalogue
              </label>
              <select
                id="atelier-model"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="input"
              >
                {watchOptions.map((watch) => (
                  <option key={watch.id} value={watch.id}>
                    {watch.nom} —{' '}
                    {formatFcfa(watch.effectivePrice, settings.currency)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Dial */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="eyebrow">Cadran</span>
              <span className="text-[var(--ink-muted)]">{dial.label}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {DIAL_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDialIdx(idx)}
                  aria-label={`Cadran ${opt.label}`}
                  className={`h-9 w-9 rounded-full border-2 transition-transform cursor-pointer ${
                    idx === dialIdx
                      ? 'border-[var(--gold)] scale-110'
                      : 'border-[var(--border)]'
                  }`}
                  style={{ backgroundColor: opt.color }}
                />
              ))}
            </div>
          </div>

          {/* Case */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="eyebrow">Boîtier</span>
              <span className="text-[var(--ink-muted)]">{watchCase.label}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CASE_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  data-active={idx === caseIdx}
                  onClick={() => setCaseIdx(idx)}
                  className="chip"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/20"
                    style={{ backgroundColor: opt.color }}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Strap */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="eyebrow">Bracelet</span>
              <span className="text-[var(--ink-muted)]">{strap.label}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {STRAP_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  data-active={idx === strapIdx}
                  onClick={() => setStrapIdx(idx)}
                  className="chip"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/20"
                    style={{ backgroundColor: opt.color }}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Engraving */}
          <div>
            <label htmlFor="atelier-engraving" className="label">
              Gravure personnalisée (optionnel)
            </label>
            <input
              id="atelier-engraving"
              type="text"
              maxLength={28}
              value={inscription}
              onChange={(e) => setInscription(e.target.value)}
              placeholder="Ex. AMADOU · DAKAR 2026"
              className="input"
            />
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs text-[var(--ink-muted)] flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
            <span>{configSummary}</span>
          </div>

          <div className="space-y-2.5 pt-2">
            {selectedWatch && (
              <button
                type="button"
                onClick={handleAddConfiguredWatch}
                className="btn-primary w-full"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  Ajouter {selectedWatch.nom} (
                  {formatFcfa(selectedWatch.effectivePrice, settings.currency)})
                </span>
              </button>
            )}

            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost w-full text-xs"
            >
              <MessageCircle className="h-4 w-4 text-[var(--wa)]" />
              <span>Valider ce design avec un horloger</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
