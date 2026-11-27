import { CheckCircle2, MessageCircle, ShoppingBag, Star, User } from 'lucide-react';
import Link from 'next/link';
import { fetchPublicSettingsServer } from '@/lib/api/server';
import { sanitizeStoreWhatsappUrl } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

interface CheckoutSuccessPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const sp = await searchParams;
  const orderId = readParam(sp.id);
  const orderNumber = readParam(sp.order);
  const pendingPay = readParam(sp.pendingPay);
  const waFromOrder = readParam(sp.wa);
  const reviewHref = orderId
    ? `/avis?commande=${encodeURIComponent(orderId)}${orderNumber ? `&order=${encodeURIComponent(orderNumber)}` : ''}`
    : '/avis';

  const settings = await fetchPublicSettingsServer();
  const whatsappLink = sanitizeStoreWhatsappUrl(
    waFromOrder,
    settings.whatsappPhone,
    `Bonjour ${settings.storeName}, je viens de passer la commande ${orderNumber || ''} et je souhaite confirmer le suivi.`,
  );

  return (
    <div className="container-x py-16 sm:py-24 max-w-2xl mx-auto">
      <div className="card p-8 sm:p-12 text-center space-y-5">
        <div className="h-16 w-16 rounded-full border border-[var(--border-strong)] bg-[var(--sage)]/15 text-[var(--sage)] flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <span className="eyebrow">Merci pour votre confiance</span>
        <h1 className="display text-4xl sm:text-5xl">
          Commande enregistrée
        </h1>

        {orderNumber && (
          <div className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-1.5 text-sm font-mono text-[var(--gold)]">
            Réf. {orderNumber}
          </div>
        )}

        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          {pendingPay
            ? 'Votre commande est enregistrée. Un conseiller Malado va finaliser le lien de règlement avec vous sur WhatsApp.'
            : 'Notre équipe à Dakar prépare votre écrin avec le plus grand soin. Vous pouvez confirmer ou suivre votre expédition directement sur WhatsApp.'}
        </p>

        <div className="pt-4 flex flex-wrap justify-center gap-3">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="btn-wa"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Confirmer sur WhatsApp</span>
          </a>

          <Link href={reviewHref} className="btn-ghost text-xs">
            <Star className="h-4 w-4 text-[var(--gold)]" />
            <span>Donner mon avis</span>
          </Link>

          <Link href="/compte" className="btn-ghost text-xs">
            <User className="h-4 w-4 text-[var(--gold)]" />
            <span>Suivre mes commandes</span>
          </Link>

          <Link href="/boutique" className="btn-primary text-xs">
            <ShoppingBag className="h-4 w-4" />
            <span>Retour à la boutique</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
