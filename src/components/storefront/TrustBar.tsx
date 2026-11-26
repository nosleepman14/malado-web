'use client';

import { MessageCircle, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { PAYMENT_METHOD_META } from '@/lib/format';

export function TrustBar() {
  const { settings } = useStorefront();

  const methodNames = settings.enabledPaymentMethods
    .slice(0, 4)
    .map((m) => PAYMENT_METHOD_META[m]?.label ?? m)
    .join(', ');

  const logisticsLabel = settings.pickupEnabled
    ? `Livraison Dakar & Diaspora · Retrait ${settings.pickupAddress.split(',')[0]}`
    : 'Livraison express Dakar, régions & Diaspora';

  const items = [
    {
      icon: Sparkles,
      title: 'Maison Authentique',
      desc: 'Pièces contrôlées, numérotées et garanties dans leur écrin Malado.',
    },
    {
      icon: Truck,
      title: 'Logistique Sur-Mesure',
      desc: logisticsLabel,
    },
    {
      icon: ShieldCheck,
      title: 'Paiements Flexibles',
      desc: methodNames || 'Wave, Orange Money, Mixx by Yas, Carte bancaire',
    },
    {
      icon: MessageCircle,
      title: 'Conciergerie Dédiée',
      desc: 'Accompagnement personnalisé sur WhatsApp avant et après achat.',
    },
  ];

  return (
    <section className="py-12 border-y border-[var(--border)] bg-[var(--bg-elev)]/60">
      <div className="container-x grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] flex items-center justify-center shrink-0 text-[var(--gold)]">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
