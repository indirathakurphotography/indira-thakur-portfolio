import test from 'node:test';
import assert from 'node:assert/strict';
import { OG_MEDIA_DELIVERY_REVISION } from './seoConfig';
import { resolveAdminSocialImages } from './seoMetadata';

test('resolveAdminSocialImages falls back to /OpenGraph.png when no Admin SEO or Brand OG image exists', async () => {
  const fromNull = await resolveAdminSocialImages(null, 'Indira Thakur Photography');
  assert.equal(fromNull.ogImage?.url, 'https://www.indirathakur.com/OpenGraph.png');
  assert.equal(fromNull.ogImage?.secureUrl, 'https://www.indirathakur.com/OpenGraph.png');
  assert.equal(fromNull.ogImage?.type, 'image/png');
  assert.equal(fromNull.ogImage?.width, 230);
  assert.equal(fromNull.ogImage?.height, 220);
  assert.equal(fromNull.twitterImage?.url, 'https://www.indirathakur.com/OpenGraph.png');
  assert.equal(fromNull.twitterCard, 'summary_large_image');

  const fromEmpty = await resolveAdminSocialImages(
    { ogImage: '', twitterImage: '', twitterCard: 'summary_large_image' },
    'Indira Thakur Photography'
  );
  assert.equal(fromEmpty.ogImage?.url, 'https://www.indirathakur.com/OpenGraph.png');
  assert.equal(fromEmpty.twitterImage?.url, 'https://www.indirathakur.com/OpenGraph.png');
});

test('resolveAdminSocialImages prioritizes Admin SEO.ogImage and Brand defaultOgImage over /OpenGraph.png', async () => {
  const updatedAt = '2026-11-29T10:00:00.000Z';
  const expectedTs = new Date(updatedAt).getTime();

  const adminSeoPriority = await resolveAdminSocialImages(
    {
      ogImage: '/api/media/brand/1786446225171-Indira_Photography_logo.jpeg',
      twitterImage: '',
      updatedAt,
    },
    'Admin Custom Alt',
    '/api/media/icon.jpeg'
  );
  assert.equal(
    adminSeoPriority.ogImage?.url,
    `https://www.indirathakur.com/api/media/brand/1786446225171-Indira_Photography_logo.jpeg?v=${expectedTs}-${OG_MEDIA_DELIVERY_REVISION}`
  );
  assert.equal(adminSeoPriority.twitterImage?.url, adminSeoPriority.ogImage?.url);

  const brandOgPriority = await resolveAdminSocialImages(
    { ogImage: '', twitterImage: '' },
    'Brand Alt',
    '/api/media/icon.jpeg'
  );
  assert.equal(
    brandOgPriority.ogImage?.url,
    `https://www.indirathakur.com/api/media/icon.jpeg?v=${OG_MEDIA_DELIVERY_REVISION}`
  );
  assert.equal(
    brandOgPriority.twitterImage?.url,
    `https://www.indirathakur.com/api/media/icon.jpeg?v=${OG_MEDIA_DELIVERY_REVISION}`
  );
});

test('resolveAdminSocialImages honors separate Admin twitterImage while keeping OG fallback', async () => {
  const updatedAt = '2026-11-29T10:00:00.000Z';
  const expectedTs = new Date(updatedAt).getTime();
  const res = await resolveAdminSocialImages(
    {
      ogImage: '',
      twitterImage: '/logo.png',
      twitterCard: 'summary',
      updatedAt,
    },
    'Twitter Override'
  );
  assert.equal(res.ogImage?.url, 'https://www.indirathakur.com/OpenGraph.png');
  assert.equal(
    res.twitterImage?.url,
    `https://www.indirathakur.com/logo.png?v=${expectedTs}-${OG_MEDIA_DELIVERY_REVISION}`
  );
  assert.equal(res.twitterCard, 'summary');
});
