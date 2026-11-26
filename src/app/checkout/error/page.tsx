import { AlertTriangle, MessageCircle, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { fetchPublicSettingsServer } from '@/lib/api/server';
import { buildWhatsappUrl } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export default async function CheckoutErrorPage() {
  const settings = await fetchPublicSettingsServer();
  const whatsappLink = buildWhatsappUrl(
    settings.whatsappPhone,
    `Bonjour ${settings.storeName}, j'ai rencontré un souci lors du paiement de ma commande.`,
  );

  return (
    <div className="container-x py-16 sm:py-24 max-w-2xl mx-auto">
      <div className="card p-8 sm:p-12 text-center space-y-5">
        <div className="h-16 w-16 rounded-full border border-[var(--terracotta)]/40 bg-[var(--terracotta)]/15 text-[var(--terracotta)] flex items-center justify-center mx-auto">
          <AlertTriangle className="h-8 w-8" />
        </div>

        <span className="eyebrow">Paiement interrompu</span>
        <h1 className="display text-4xl sm:text-5xl">
          Le règlement n’a pas abouti
        </h1>

        <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
          Aucun montant n’a été débité définitivement. Vous pouvez réessayer un
          autre moyen de paiement ou contacter notre conciergerie WhatsApp.
        </p>

        <div className="pt-4 flex flex-wrap justify-center gap-3">
          <Link href="/checkout" className="btn-primary text-xs">
            <RotateCcw className="h-4 w-4" />
            <span>Réessayer le paiement</span>
          </Link>

          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="btn-wa"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Assistance WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
