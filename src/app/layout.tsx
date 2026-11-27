import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, JetBrains_Mono } from 'next/font/google';
import { TrackingScripts } from '@/components/analytics/TrackingScripts';
import { StorefrontProvider } from '@/components/storefront/StorefrontContext';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import {
  fetchCategoriesServer,
  fetchCollectionsServer,
  fetchPublicSettingsServer,
} from '@/lib/api/server';
import { getSiteUrl } from '@/lib/env';
import { serializeJsonLd } from '@/lib/format';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0c0a09' },
    { media: '(prefers-color-scheme: light)', color: '#faf6ef' },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchPublicSettingsServer();
  const storeName = settings.storeName?.trim() || 'MALADO';
  const tagline = settings.tagline?.trim() || 'Le temps, à l’africaine.';
  const siteUrl = getSiteUrl();
  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: './',
    },
    title: {
      default: `${storeName} — ${tagline}`,
      template: `%s · ${storeName}`,
    },
    description:
      'Maison Malado Dakar — Horlogerie africaine contemporaine, garde-temps sur mesure, coffrets signature et maroquinerie d’exception.',
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: storeName,
      title: `${storeName} — ${tagline}`,
      description:
        'Découvrez nos garde-temps, coffrets prestige et l’Atelier 3D Malado Fusion. Paiement Wave, Orange Money, Mixx by Yas et Carte.',
      images: ['/brand/hero-fusion.webp'],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories, collections] = await Promise.all([
    fetchPublicSettingsServer(),
    fetchCategoriesServer(),
    fetchCollectionsServer(),
  ]);

  const siteUrl = getSiteUrl();
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: settings.storeName?.trim() || 'MALADO',
        url: siteUrl,
        logo: `${siteUrl}/brand/logo.png`,
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: settings.whatsappPhone || '+221773558383',
          contactType: 'customer service',
          areaServed: ['SN', 'FR', 'US', 'CA'],
          availableLanguage: ['French'],
        },
      },
      {
        '@type': 'WebSite',
        name: settings.storeName?.trim() || 'MALADO',
        url: siteUrl,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/boutique?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <html
      lang="fr"
      data-theme="ebene"
      className={`${inter.variable} ${cormorant.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
        />
        <TrackingScripts />
        <StorefrontProvider
          settings={settings}
          categories={categories}
          collections={collections}
        >
          <StorefrontShell>{children}</StorefrontShell>
        </StorefrontProvider>
      </body>
    </html>
  );
}
