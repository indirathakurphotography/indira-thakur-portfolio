import type { Metadata } from 'next';
import { Playfair_Display, Inter, DM_Mono } from 'next/font/google';
import './globals.css';
import ServerDataProvider from '@/components/layout/ServerDataProvider';
import { getGlobalJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';
import MetaPixel from '@/components/analytics/MetaPixel';
import HashScrollHandler from '@/components/navigation/HashScrollHandler';
import {
  DEFAULT_LOGO_PATH,
  DEFAULT_OG_IMAGE_PATH,
  SITE_METADATA,
} from '@/lib/seoConfig';
import {
  fetchAdminSeoRecord,
  fetchBrandDefaultOgImageUrl,
  fetchResolvedBrandFaviconUrl,
  fetchResolvedBrandLogoUrl,
  resolveAdminBrandIcons,
  resolveAdminSocialImages,
} from '@/lib/seoMetadata';

export const revalidate = 60;

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const baseMetadata: Metadata = {
  metadataBase: new URL('https://www.indirathakur.com'),
  title: {
    default: 'Indira Thakur Photography | Luxury Newborn, Maternity & Portrait Photography Mumbai',
    template: '%s | Indira Thakur Photography',
  },
  description: 'Indira Thakur Photography — Premier luxury fine art photographer specializing in newborn, maternity, portrait, and wedding/event photography and films in Mumbai, India.',
  keywords: [
    'Indira Thakur',
    'Indira Thakur Photography',
    'Maternity Photographer Mumbai',
    'Newborn Photographer Mumbai',
    'Baby Photography Mumbai',
    'Fine Art Portrait Photography',
    'Wedding Photographer Mumbai',
    'Birth Photography Mumbai',
    'Luxury Photography Studio Mumbai',
  ],
  authors: [{ name: 'Indira Thakur' }],
  creator: 'Indira Thakur',
  publisher: 'Indira Thakur Photography',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://www.indirathakur.com',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Indira Thakur Photography',
    title: 'Indira Thakur Photography | Fine Art Newborn & Maternity Studio Mumbai',
    description: 'Premier luxury photographer specializing in newborn, maternity, portrait, and wedding storytelling in Mumbai, Maharashtra, India.',
    url: 'https://www.indirathakur.com',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Indira Thakur Photography | Luxury Photography Studio Mumbai',
    description: 'Bespoke fine art photographer specializing in newborn, maternity, and portrait photography in Mumbai.',
  },
  manifest: '/site.webmanifest',
};

export async function generateMetadata(): Promise<Metadata> {
  const [seo, brandLogoUrl, brandFaviconUrl, brandDefaultOgUrl] = await Promise.all([
    fetchAdminSeoRecord(),
    fetchResolvedBrandLogoUrl(),
    fetchResolvedBrandFaviconUrl(),
    fetchBrandDefaultOgImageUrl(),
  ]);
  const ogTitle =
    seo?.ogTitle ||
    (baseMetadata.openGraph?.title as string) ||
    'Indira Thakur Photography | Fine Art Newborn & Maternity Studio Mumbai';
  const ogDescription =
    seo?.ogDescription ||
    (baseMetadata.openGraph?.description as string) ||
    'Premier luxury photographer specializing in newborn, maternity, portrait, and wedding storytelling in Mumbai, Maharashtra, India.';
  const twitterTitle = seo?.twitterTitle || (baseMetadata.twitter?.title as string) || ogTitle;
  const twitterDescription =
    seo?.twitterDescription || (baseMetadata.twitter?.description as string) || ogDescription;

  const [{ ogImage, twitterImage, twitterCard }, icons] = await Promise.all([
    resolveAdminSocialImages(seo, ogTitle, brandDefaultOgUrl),
    resolveAdminBrandIcons(seo, brandLogoUrl, brandFaviconUrl),
  ]);

  return {
    ...baseMetadata,
    icons,
    openGraph: {
      ...baseMetadata.openGraph,
      title: ogTitle,
      description: ogDescription,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    twitter: {
      ...baseMetadata.twitter,
      card: twitterCard as any,
      title: twitterTitle,
      description: twitterDescription,
      ...(twitterImage ? { images: [{ url: twitterImage.url, alt: twitterImage.alt }] } : {}),
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [seo, brandLogoUrl, brandDefaultOgUrl] = await Promise.all([
    fetchAdminSeoRecord(),
    fetchResolvedBrandLogoUrl(),
    fetchBrandDefaultOgImageUrl(),
  ]);
  const ogTitle =
    seo?.ogTitle ||
    (baseMetadata.openGraph?.title as string) ||
    'Indira Thakur Photography | Fine Art Newborn & Maternity Studio Mumbai';
  const { ogImage } = await resolveAdminSocialImages(seo, ogTitle, brandDefaultOgUrl);
  const globalSchema = getGlobalJsonLd({
    logoUrl: brandLogoUrl || `${SITE_METADATA.baseUrl}${DEFAULT_LOGO_PATH}`,
    imageUrl: ogImage?.url || `${SITE_METADATA.baseUrl}${DEFAULT_OG_IMAGE_PATH}`,
  });

  const metaPixelId =
    (seo?.metaPixelId && typeof seo.metaPixelId === 'string' && seo.metaPixelId.trim()) ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    '1533647998184514';

  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable} ${dmMono.variable}`} suppressHydrationWarning>
      <body className="bg-ivory text-rich-black font-sans antialiased" suppressHydrationWarning>
        <JsonLd schema={globalSchema} />
        <MetaPixel initialPixelId={metaPixelId} />
        <AnalyticsTracker />
        <HashScrollHandler />
        <ServerDataProvider>{children}</ServerDataProvider>
      </body>
    </html>
  );
}
