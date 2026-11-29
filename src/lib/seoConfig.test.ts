import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_LOGO_PATH,
  DEFAULT_OG_IMAGE_PATH,
  OG_MEDIA_DELIVERY_REVISION,
  buildOpenGraphImageDescriptor,
  capSeoKeywords,
  ensureJfifApp0Header,
  getMetadataForPage,
  inferImageMimeType,
  isLegacyMonochromeAssetUrl,
  isLegacyOpaqueLogoAssetUrl,
  isProgressiveJpegBuffer,
  parseByteRangeHeader,
  readImageDimensionsFromBuffer,
  resolveBrandFaviconUrl,
  resolveBrandLogoDisplayUrl,
  resolveCanonicalUrl,
  resolveSeoOgImage,
  resolveSiteAssetUrl,
} from './seoConfig';

test('resolveSeoOgImage returns empty string when rawUrl is empty (no favicon or static fallback)', () => {
  assert.equal(resolveSeoOgImage(''), '');
  assert.equal(resolveSeoOgImage(undefined), '');
  assert.equal(resolveSeoOgImage(null), '');
  assert.equal(resolveSeoOgImage('   '), '');
});

test('resolveSeoOgImage resolves relative Admin media URL onto canonical HTTPS origin with cache buster', () => {
  const updatedAt = '2026-09-28T14:23:48.812Z';
  const expectedTs = new Date(updatedAt).getTime();
  const resolved = resolveSeoOgImage(
    '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
    updatedAt
  );
  assert.equal(
    resolved,
    `https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=${expectedTs}-${OG_MEDIA_DELIVERY_REVISION}`
  );
  assert.equal(
    resolveSeoOgImage('/api/media/brand/1786446225171-Indira_Photography_logo.jpeg'),
    `https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=${OG_MEDIA_DELIVERY_REVISION}`
  );
});

test('resolveSeoOgImage preserves query strings and external HTTPS CDN URLs without duplicating query params', () => {
  const external = 'https://res.cloudinary.com/demo/image/upload/v1/brand/logo.jpg?quality=auto';
  assert.equal(resolveSeoOgImage(external, '2026-09-28T14:23:48.812Z'), external);
});

test('resolveSiteAssetUrl upgrades http://indirathakur.com links to https://', () => {
  assert.equal(
    resolveSiteAssetUrl('http://www.indirathakur.com/api/media/brand/logo.jpeg'),
    'https://www.indirathakur.com/api/media/brand/logo.jpeg'
  );
});

test('inferImageMimeType detects JPEG, PNG, WEBP, and AVIF accurately', () => {
  assert.equal(
    inferImageMimeType('https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg'),
    'image/jpeg'
  );
  assert.equal(inferImageMimeType('https://example.com/photo.png?v=123'), 'image/png');
  assert.equal(inferImageMimeType('https://example.com/photo.webp'), 'image/webp');
  assert.equal(inferImageMimeType('https://example.com/file', 'image/jpg; charset=utf-8'), 'image/jpeg');
});

test('buildOpenGraphImageDescriptor produces complete OG descriptor with secureUrl, type, and exact dimensions', () => {
  const desc = buildOpenGraphImageDescriptor({
    url: 'https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=1790605428812-bl3',
    alt: 'Indira Thakur Photography Studio Mumbai',
    type: 'image/jpeg',
    width: 1046,
    height: 1000,
  });

  assert.deepEqual(desc, {
    url: 'https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=1790605428812-bl3',
    secureUrl:
      'https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=1790605428812-bl3',
    type: 'image/jpeg',
    width: 1046,
    height: 1000,
    alt: 'Indira Thakur Photography Studio Mumbai',
  });
});

test('readImageDimensionsFromBuffer parses progressive JPEG dimensions and detects SOF2 vs SOF0', async () => {
  const buf = fs.readFileSync(path.resolve(process.cwd(), 'public/icon.jpeg'));
  const dims = readImageDimensionsFromBuffer(buf);
  assert.deepEqual(dims, {
    width: 1046,
    height: 1000,
    contentType: 'image/jpeg',
  });
  assert.equal(isProgressiveJpegBuffer(buf), true);

  const sharp = (await import('sharp')).default;
  const rawBaselineBuf = await sharp(buf)
    .jpeg({ quality: 92, progressive: false, chromaSubsampling: '4:2:0', mozjpeg: false })
    .toBuffer();
  assert.equal(rawBaselineBuf[2], 0xff);
  assert.equal(rawBaselineBuf[3], 0xdb); // Sharp omits JFIF APP0

  const jfifResult = ensureJfifApp0Header(rawBaselineBuf);
  assert.equal(jfifResult.modified, true);
  assert.equal(jfifResult.buffer[2], 0xff);
  assert.equal(jfifResult.buffer[3], 0xe0); // JFIF APP0 injected
  assert.equal(jfifResult.buffer.toString('ascii', 6, 10), 'JFIF');
  assert.equal(isProgressiveJpegBuffer(jfifResult.buffer), false);
  assert.deepEqual(readImageDimensionsFromBuffer(jfifResult.buffer), {
    width: 1046,
    height: 1000,
    contentType: 'image/jpeg',
  });

  // Calling again is idempotent
  const secondPass = ensureJfifApp0Header(jfifResult.buffer);
  assert.equal(secondPass.modified, false);
  assert.equal(secondPass.buffer.length, jfifResult.buffer.length);
});

test('parseByteRangeHeader detects full-object crawler ranges vs strict sub-ranges', () => {
  assert.deepEqual(parseByteRangeHeader('bytes=0-524287', 83222), {
    start: 0,
    end: 83221,
    coversWhole: true,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=0-', 83222), {
    start: 0,
    end: 83221,
    coversWhole: true,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=0-1023', 83222), {
    start: 0,
    end: 1023,
    coversWhole: false,
  });
  assert.equal(parseByteRangeHeader('bytes=999999-1000000', 83222), null);
  assert.equal(parseByteRangeHeader(undefined, 83222), null);
});

test('resolveCanonicalUrl rejects stale off-origin canonicalUrl and keeps og:url on https://www.indirathakur.com', () => {
  assert.equal(
    resolveCanonicalUrl('https://indirathakurphotography.com', '/'),
    'https://www.indirathakur.com'
  );
  assert.equal(
    resolveCanonicalUrl('http://indirathakur.com', '/'),
    'https://www.indirathakur.com'
  );
  assert.equal(
    resolveCanonicalUrl('https://indirathakurphotography.com', '/services'),
    'https://www.indirathakur.com/services'
  );
  assert.equal(
    resolveCanonicalUrl(null, '/gallery?category=newborn'),
    'https://www.indirathakur.com/gallery?category=newborn'
  );
});

test('isLegacyMonochromeAssetUrl & isLegacyOpaqueLogoAssetUrl flag legacy icons/white-box JPEGs while allowing /logo.png, /OpenGraph.png, and new Admin uploads', () => {
  assert.equal(isLegacyMonochromeAssetUrl('/icon.png'), true);
  assert.equal(isLegacyMonochromeAssetUrl('/favicon.ico'), true);
  assert.equal(isLegacyMonochromeAssetUrl('https://www.indirathakur.com/apple-touch-icon.png?v=1'), true);
  assert.equal(isLegacyMonochromeAssetUrl('/og-image.jpg'), true);
  assert.equal(isLegacyMonochromeAssetUrl('/og-image-v2.jpg'), true);
  assert.equal(isLegacyMonochromeAssetUrl('/logo.png'), false);
  assert.equal(isLegacyMonochromeAssetUrl('/OpenGraph.png'), false);

  assert.equal(isLegacyOpaqueLogoAssetUrl('/api/media/brand/1786446225171-Indira_Photography_logo.jpeg'), true);
  assert.equal(isLegacyOpaqueLogoAssetUrl('/api/media/footer/logo/1786430147426-Indira_Photography_logo.jpeg'), true);
  assert.equal(isLegacyOpaqueLogoAssetUrl('/icon.jpeg'), true);
  assert.equal(
    isLegacyOpaqueLogoAssetUrl('https://res.cloudinary.com/b8bbtdvh/image/upload/v1784433137/indira-thakur/brand/kgd5sxid5wuvfipgj0ns.jpg'),
    true
  );
  // New Admin Panel uploads with fresh timestamps or custom filenames are never flagged
  assert.equal(isLegacyOpaqueLogoAssetUrl('/api/media/brand/1799999999999-Indira_Photography_logo.jpeg'), false);
  assert.equal(isLegacyOpaqueLogoAssetUrl('/api/media/brand/1799999999999-new-logo.png'), false);
  assert.equal(isLegacyOpaqueLogoAssetUrl('/logo.png'), false);
  assert.equal(isLegacyOpaqueLogoAssetUrl('/OpenGraph.png'), false);
});

test('resolveBrandFaviconUrl skips legacy monochrome, legacy opaque JPEGs, and OG images, prioritizes new Admin uploads, and defaults to /logo.png', () => {
  const fromLegacyProdDb = resolveBrandFaviconUrl({
    seoFavicon: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
    brandFaviconUrl: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
    brandLogoUrl: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
    updatedAt: '2026-09-28T14:23:48.812Z',
  });
  assert.deepEqual(fromLegacyProdDb, {
    url: 'https://www.indirathakur.com/logo.png',
    type: 'image/png',
  });

  const resolvedNewAdminLogo = resolveBrandFaviconUrl({
    seoFavicon: '/favicon.ico',
    brandFaviconUrl: '/icon.png',
    brandLogoUrl: '/api/media/brand/1799999999999-custom-logo.png',
    updatedAt: '2026-11-29T14:00:00.000Z',
  });
  assert.equal(resolvedNewAdminLogo.type, 'image/png');
  assert.match(resolvedNewAdminLogo.url, /^https:\/\/www\.indirathakur\.com\/api\/media\/brand\/1799999999999-custom-logo\.png\?v=/);

  const brandFavPriority = resolveBrandFaviconUrl({
    seoFavicon: '',
    brandFaviconUrl: '/api/media/brand/custom-favicon.png',
    brandLogoUrl: '/api/media/brand/admin-logo.png',
  });
  assert.equal(brandFavPriority.type, 'image/png');
  assert.match(brandFavPriority.url, /custom-favicon\.png/);

  const ignoresOgImage = resolveBrandFaviconUrl({
    seoFavicon: '/OpenGraph.png',
    brandFaviconUrl: 'https://www.indirathakur.com/OpenGraph.png',
    brandLogoUrl: '',
  });
  assert.deepEqual(ignoresOgImage, {
    url: 'https://www.indirathakur.com/logo.png',
    type: 'image/png',
  });

  const fallback = resolveBrandFaviconUrl({
    seoFavicon: '/favicon.ico',
    brandLogoUrl: '',
  });
  assert.deepEqual(fallback, {
    url: 'https://www.indirathakur.com/logo.png',
    type: 'image/png',
  });
});

test('capSeoKeywords deduplicates and caps keyword list length to keep head metadata compact', () => {
  const input = Array.from({ length: 30 }, (_, i) => `Keyword ${i}`);
  input.push('Keyword 0', '  ', 'Keyword 1');
  const result = capSeoKeywords(input, 12);
  assert.equal(result?.length, 12);
  assert.equal(result?.[0], 'Keyword 0');
  assert.equal(capSeoKeywords('', 12), undefined);
});

test('resolveBrandLogoDisplayUrl skips legacy opaque JPEGs & /OpenGraph.png, prioritizes new Admin Panel logos, and falls back to /logo.png', () => {
  assert.equal(resolveBrandLogoDisplayUrl(null, ''), DEFAULT_LOGO_PATH);
  assert.equal(resolveBrandLogoDisplayUrl({ logo: { url: '' } }, ''), DEFAULT_LOGO_PATH);
  assert.equal(resolveBrandLogoDisplayUrl({ logoUrl: '/OpenGraph.png' }, ''), DEFAULT_LOGO_PATH);
  // Exact production MongoDB legacy JPEG records fall back to transparent /logo.png
  assert.equal(
    resolveBrandLogoDisplayUrl(
      { logo: { url: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg' } },
      '/api/media/footer/logo/1786430147426-Indira_Photography_logo.jpeg'
    ),
    DEFAULT_LOGO_PATH
  );
  // New Admin Panel uploads still override /logo.png
  assert.equal(
    resolveBrandLogoDisplayUrl({ logoUrl: '/api/media/brand/admin-logo.png', logo: { url: '/api/media/brand/other.png' } }, ''),
    '/api/media/brand/admin-logo.png'
  );
  assert.equal(
    resolveBrandLogoDisplayUrl({ logo: { url: '/api/media/brand/uploaded.png' } }, ''),
    '/api/media/brand/uploaded.png'
  );
  assert.equal(
    resolveBrandLogoDisplayUrl({ logo: { url: '' } }, '/api/media/footer/logo.png'),
    '/api/media/footer/logo.png'
  );
});

test('getMetadataForPage defaults to /OpenGraph.png, ignores /logo.png and legacy opaque logo JPEGs, and honors custom OG overrides', () => {
  const defaultMeta = getMetadataForPage('home');
  assert.equal((defaultMeta.openGraph?.images as any)?.[0]?.url, `https://www.indirathakur.com${DEFAULT_OG_IMAGE_PATH}`);
  assert.equal((defaultMeta.twitter?.images as any)?.[0]?.url, `https://www.indirathakur.com${DEFAULT_OG_IMAGE_PATH}`);

  const rejectLogoAsOg = getMetadataForPage('home', { ogImage: '/logo.png' });
  assert.equal((rejectLogoAsOg.openGraph?.images as any)?.[0]?.url, `https://www.indirathakur.com${DEFAULT_OG_IMAGE_PATH}`);

  const rejectLegacyOpaqueAsOg = getMetadataForPage('home', {
    ogImage: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
  });
  assert.equal((rejectLegacyOpaqueAsOg.openGraph?.images as any)?.[0]?.url, `https://www.indirathakur.com${DEFAULT_OG_IMAGE_PATH}`);

  const customMeta = getMetadataForPage('about', { ogImage: '/api/media/seo/custom-og.jpg' });
  assert.equal((customMeta.openGraph?.images as any)?.[0]?.url, 'https://www.indirathakur.com/api/media/seo/custom-og.jpg');
});

test('public/OpenGraph.png, public/logo.png (with RGBA alpha channel), and site.webmanifest are intact', () => {
  const ogBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/OpenGraph.png'));
  const ogDims = readImageDimensionsFromBuffer(ogBuf);
  assert.ok(ogDims && ogDims.width > 0 && ogDims.height > 0);
  assert.equal(ogDims?.contentType, 'image/png');

  const logoBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/logo.png'));
  const logoDims = readImageDimensionsFromBuffer(logoBuf);
  assert.ok(logoDims && logoDims.width > 0 && logoDims.height > 0);
  assert.equal(logoDims?.contentType, 'image/png');
  // PNG colorType byte at offset 25: 6 = RGBA (true color with alpha channel)
  assert.equal(logoBuf[25], 6);

  const manifest = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'public/site.webmanifest'), 'utf8')
  );
  assert.equal(manifest.icons?.[0]?.src, '/logo.png');
  assert.equal(manifest.icons?.[0]?.type, 'image/png');
});
