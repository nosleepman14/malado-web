'use client';

import {
  ArrowRight,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { formatFcfa } from '@/lib/format';
import { buildWhatsappUrl } from '@/lib/whatsapp';
import {
  selectCartSubtotal,
  useCartStore,
} from '@/stores/useCartStore';

const emptySubscribe = () => () => {};

export function CartDrawer() {
  const { settings } = useStorefront();
  const items = useCartStore((s) => s.items);
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!mounted || !drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mounted, drawerOpen, setDrawerOpen]);

  if (!mounted || !drawerOpen) return null;

  const subtotal = selectCartSubtotal(items);
  const whatsappLines = items
    .map(
      (item) =>
        `• ${item.quantite}× ${item.nom} (${formatFcfa(item.unitPrice * item.quantite, settings.currency)})`,
    )
    .join('\n');
  const whatsappCartUrl = buildWhatsappUrl(
    settings.whatsappPhone,
    `Bonjour ${settings.storeName}, je souhaite commander mon panier :\n${whatsappLines}\nSous-total : ${formatFcfa(subtotal, settings.currency)}`,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={() => setDrawerOpen(false)}
    >
      <aside
        aria-label="Panier Malado"
        className="w-full max-w-md h-full bg-[var(--bg)] border-l border-[var(--border)] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between">
          <div>
            <span className="eyebrow">Votre Sélection</span>
            <h2
              id="cart-drawer-title"
              className="font-serif text-2xl text-[var(--ink)] mt-0.5"
            >
              Mon Panier
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Fermer le panier"
            className="h-9 w-9 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="h-14 w-14 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--gold)] mb-4">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="font-serif text-2xl text-[var(--ink)]">
                Votre écrin est vide
              </p>
              <p className="text-sm text-[var(--ink-muted)] mt-2 max-w-xs">
                Explorez nos garde-temps ou composez votre propre coffret
                sur mesure.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/boutique"
                  onClick={() => setDrawerOpen(false)}
                  className="btn-primary text-xs"
                >
                  Explorer la boutique
                </Link>
                <Link
                  href="/coffret"
                  onClick={() => setDrawerOpen(false)}
                  className="btn-ghost text-xs"
                >
                  <Gift className="h-3.5 w-3.5 text-[var(--gold)]" />
                  Composer un coffret
                </Link>
              </div>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="card p-3.5 flex gap-3.5 items-start"
              >
                <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-[var(--bg-elev-2)] shrink-0">
                  <Image
                    src={item.imageUrl || '/brand/hero-fusion.webp'}
                    alt={item.nom}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--ink)] truncate">
                        {item.nom}
                      </div>
                      {item.kind === 'product' && item.customization && (
                        <div className="mt-1 text-[11px] text-[var(--ink-soft)] space-y-0.5">
                          {item.customization.inscription && (
                            <div>Gravure : « {item.customization.inscription} »</div>
                          )}
                          {item.customization.wristSizeCm && (
                            <div>Tour de poignet : {item.customization.wristSizeCm} cm</div>
                          )}
                        </div>
                      )}
                      {item.kind === 'coffret' && (
                        <div className="mt-0.5 text-[11px] text-[var(--gold)]">
                          Coffret Maison · {item.tier}
                        </div>
                      )}
                      {item.kind === 'custom-coffret' && (
                        <div className="mt-1 text-[11px] text-[var(--ink-soft)] space-y-0.5">
                          <div className="text-[var(--gold)]">
                            Sur mesure · -{item.discountPercent}% ({item.items.length} pièces)
                          </div>
                          <div className="truncate">
                            {item.items.map((c) => `${c.quantite}× ${c.nom}`).join(', ')}
                          </div>
                          {item.giftMessage && (
                            <div className="italic truncate">« {item.giftMessage} »</div>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Retirer ${item.nom}`}
                      className="text-[var(--ink-soft)] hover:text-[var(--terracotta)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantite - 1)}
                        aria-label="Diminuer la quantité"
                        className="h-7 w-7 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-medium tabular-nums">
                        {item.quantite}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantite + 1)}
                        aria-label="Augmenter la quantité"
                        className="h-7 w-7 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-semibold text-[var(--gold)]">
                        {formatFcfa(
                          item.unitPrice * item.quantite,
                          settings.currency,
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[var(--border)] bg-[var(--bg-elev)] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--ink-muted)]">Sous-total</span>
              <span className="text-lg font-semibold text-[var(--ink)]">
                {formatFcfa(subtotal, settings.currency)}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-soft)]">
              Livraison calculée selon votre zone (
              {settings.pickupEnabled
                ? `ou retrait gratuit · ${settings.pickupAddress || 'Amitié, Dakar'}`
                : 'Dakar & Diaspora'}
              ).
            </p>

            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="btn-primary w-full"
              >
                <span>Commander maintenant</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={whatsappCartUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost w-full text-xs"
              >
                <MessageCircle className="h-4 w-4 text-[var(--wa)]" />
                <span>Commander via WhatsApp Conciergerie</span>
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
