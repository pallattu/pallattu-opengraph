import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCardCacheKey,
  buildCardUrl,
  buildOpenGraphMeta,
  renderOpenGraphMetaTags,
  sanitizeCardKey,
  truncateText,
} from '../src/index.js';

test('buildCardCacheKey and buildCardUrl sanitize app and key safely', () => {
  assert.equal(sanitizeCardKey('/kjv/john/3/16/'), 'kjv/john/3/16');
  assert.equal(buildCardCacheKey('BibleStudy', 'kjv/john/3/16', 'jpg'), 'cards/biblestudy/kjv/john/3/16.jpg');
  assert.equal(
    buildCardUrl('https://opengraph-api.pallattu.dev/', 'biblestudy', 'mal1910/john/3/16', 'jpg'),
    'https://opengraph-api.pallattu.dev/v1/cards/biblestudy/mal1910/john/3/16.jpg'
  );
  assert.throws(() => buildCardCacheKey('', 'abc'), /required/);
});

test('buildOpenGraphMeta and renderOpenGraphMetaTags escape HTML and set dimensions', () => {
  const meta = buildOpenGraphMeta({
    title: 'John 3:16 "KJV"',
    description: 'For God so loved the world <script>alert(1)</script>',
    url: 'https://biblestudy.kootayma.com/bible/john/3/16',
    imageUrl: 'https://biblestudy.kootayma.com/api/og/bible/kjv/john/3/16.jpg',
    locale: 'en',
    siteName: 'Kootayma Bible Study',
  });
  assert.equal(meta.locale, 'en_US');
  assert.equal(meta.imageWidth, 1200);
  assert.equal(meta.imageHeight, 630);
  const html = renderOpenGraphMetaTags(meta);
  assert.match(html, /property="og:title" content="John 3:16 &quot;KJV&quot;"/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /property="og:image:type" content="image\/jpeg"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
});

test('truncateText trims on word boundaries', () => {
  assert.equal(truncateText('Short line', 50), 'Short line');
  const out = truncateText('One two three four five six seven eight nine ten', 22);
  assert.ok(out.length <= 22);
  assert.ok(out.endsWith('…'));
});
