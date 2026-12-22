export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isSafeAssetUrl(value) {
  const clean = String(value || '').trim();
  if (!clean) return false;
  if (clean.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildCardHtml({
  quote = '',
  reference = '',
  badge = '',
  brand = '',
  domain = '',
  isMalayalam = false,
  backgroundUrl = '',
  backgroundDataUrl = '',
  fontUrls = null,
} = {}) {
  const cleanQuote = String(quote || '').replace(/\s+/g, ' ').trim();
  const len = cleanQuote.length;
  let fontSize = isMalayalam ? 34 : 42;
  if (len > 240) fontSize = isMalayalam ? 25 : 30;
  else if (len > 170) fontSize = isMalayalam ? 28 : 34;
  else if (len > 120) fontSize = isMalayalam ? 31 : 38;

  const fontFaceRules = [];
  if (fontUrls?.regular && isSafeAssetUrl(fontUrls.regular)) {
    const family = isMalayalam ? 'PallattuMalayalam' : 'PallattuSerif';
    fontFaceRules.push(`@font-face { font-family: "${family}"; src: url("${escapeHtmlAttr(fontUrls.regular)}") format("truetype"); font-weight: 400; font-style: normal; font-display: block; }`);
    if (fontUrls.bold && isSafeAssetUrl(fontUrls.bold)) {
      fontFaceRules.push(`@font-face { font-family: "${family}"; src: url("${escapeHtmlAttr(fontUrls.bold)}") format("truetype"); font-weight: 700; font-style: normal; font-display: block; }`);
    }
  }

  const fontStack = isMalayalam
    ? `${fontUrls?.regular ? '"PallattuMalayalam", ' : ''}"Noto Sans Malayalam", "Malayalam Sangam MN", "Kohinoor Malayalam", sans-serif`
    : `${fontUrls?.regular ? '"PallattuSerif", ' : ''}"Noto Serif", Georgia, "Times New Roman", serif`;

  const resolvedBg = backgroundDataUrl || (isSafeAssetUrl(backgroundUrl) ? backgroundUrl : '');
  const bgCss = resolvedBg
    ? `background-image: linear-gradient(180deg, rgba(9,13,22,0.56) 0%, rgba(9,13,22,0.68) 50%, rgba(9,13,22,0.84) 100%), url("${escapeHtmlAttr(resolvedBg)}"); background-size: cover; background-position: center;`
    : 'background: linear-gradient(135deg, #152033 0%, #0b1220 100%);';

  return `<!doctype html>
<html lang="${isMalayalam ? 'ml' : 'en'}">
<head>
<meta charset="utf-8" />
<style>
  ${fontFaceRules.join('\n  ')}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  .card {
    width: 1200px;
    height: 630px;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 58px 86px 52px;
    ${bgCss}
    color: #ffffff;
    font-family: ${fontStack};
    text-align: center;
  }
  .frame {
    position: absolute;
    inset: 30px;
    border: 1.5px solid rgba(243, 208, 138, 0.36);
    border-radius: 18px;
    pointer-events: none;
  }
  .badge {
    font-size: ${isMalayalam ? '20px' : '17px'};
    font-weight: 700;
    color: #f3d08a;
    letter-spacing: ${isMalayalam ? '0' : '0.18em'};
    text-transform: ${isMalayalam ? 'none' : 'uppercase'};
  }
  .body {
    max-width: 960px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }
  .quote {
    font-size: ${fontSize}px;
    line-height: ${isMalayalam ? '1.58' : '1.38'};
    font-weight: 400;
    color: #ffffff;
    text-wrap: balance;
    text-shadow: 0 2px 18px rgba(0, 0, 0, 0.45);
  }
  .divider {
    width: 84px;
    height: 2px;
    background: rgba(243, 208, 138, 0.8);
  }
  .reference {
    font-size: ${isMalayalam ? '27px' : '26px'};
    font-weight: 700;
    color: #f8fafc;
  }
  .footer {
    font-size: 17px;
    font-weight: 600;
    color: rgba(248, 250, 252, 0.78);
    letter-spacing: ${isMalayalam ? '0' : '0.02em'};
  }
</style>
</head>
<body>
  <div class="card">
    <div class="frame"></div>
    <div class="badge">${escapeHtmlAttr(badge)}</div>
    <div class="body">
      <div class="quote">&ldquo;${escapeHtmlAttr(cleanQuote)}&rdquo;</div>
      <div class="divider"></div>
      <div class="reference">${escapeHtmlAttr(reference)}</div>
    </div>
    <div class="footer">${escapeHtmlAttr(brand)}${domain ? ` &nbsp;&middot;&nbsp; ${escapeHtmlAttr(domain)}` : ''}</div>
  </div>
</body>
</html>`;
}

export function truncateText(text, maxLen = 240) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function sanitizeSegment(value, fallback = 'default') {
  const clean = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || fallback;
}

export function sanitizeCardKey(key) {
  const parts = String(key ?? '')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map((part) => sanitizeSegment(part, ''))
    .filter(Boolean);
  return parts.join('/');
}

export function buildCardCacheKey(app, key, ext = '') {
  const safeApp = sanitizeSegment(app, '');
  const safeKey = sanitizeCardKey(key);
  if (!safeApp || !safeKey) {
    throw new Error('Both app and key are required for buildCardCacheKey');
  }
  const normalizedExt = String(ext || '').replace(/^\./, '').toLowerCase();
  const suffix = normalizedExt && !safeKey.endsWith(`.${normalizedExt}`) ? `.${normalizedExt}` : '';
  return `cards/${safeApp}/${safeKey}${suffix}`;
}

export function buildCardUrl(baseUrl, app, key, ext = 'jpg') {
  const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
  const safeApp = sanitizeSegment(app, '');
  const safeKey = sanitizeCardKey(key);
  if (!safeApp || !safeKey) {
    throw new Error('Both app and key are required for buildCardUrl');
  }
  const normalizedExt = String(ext || '').replace(/^\./, '').toLowerCase();
  const suffix = normalizedExt && !safeKey.endsWith(`.${normalizedExt}`) ? `.${normalizedExt}` : '';
  return `${cleanBase}/v1/cards/${safeApp}/${safeKey}${suffix}`;
}

export function buildOpenGraphMeta({
  title = '',
  description = '',
  url = '',
  imageUrl = '',
  imageAlt = '',
  imageWidth = 1200,
  imageHeight = 630,
  imageType = 'image/jpeg',
  type = 'article',
  locale = 'en',
  siteName = '',
  twitterCard = 'summary_large_image',
  maxDescriptionLength = 240,
} = {}) {
  const cleanTitle = String(title || '').trim();
  const cleanDescription = truncateText(description, maxDescriptionLength);
  const cleanImageAlt = String(imageAlt || cleanTitle).trim();
  const langTag = locale === 'ml' ? 'ml_IN' : 'en_US';
  return {
    title: cleanTitle,
    description: cleanDescription,
    url: String(url || '').trim(),
    imageUrl: String(imageUrl || '').trim(),
    imageAlt: cleanImageAlt,
    imageWidth: Number(imageWidth) || 1200,
    imageHeight: Number(imageHeight) || 630,
    imageType: String(imageType || 'image/jpeg').trim(),
    type: String(type || 'article').trim(),
    locale: langTag,
    siteName: String(siteName || '').trim(),
    twitterCard: String(twitterCard || 'summary_large_image').trim(),
  };
}

export function renderOpenGraphMetaTags(meta) {
  const tags = [];
  if (meta.description) tags.push(`<meta name="description" content="${escapeHtmlAttr(meta.description)}">`);
  if (meta.title) tags.push(`<meta property="og:title" content="${escapeHtmlAttr(meta.title)}">`);
  if (meta.description) tags.push(`<meta property="og:description" content="${escapeHtmlAttr(meta.description)}">`);
  if (meta.type) tags.push(`<meta property="og:type" content="${escapeHtmlAttr(meta.type)}">`);
  if (meta.url) tags.push(`<meta property="og:url" content="${escapeHtmlAttr(meta.url)}">`);
  if (meta.siteName) tags.push(`<meta property="og:site_name" content="${escapeHtmlAttr(meta.siteName)}">`);
  if (meta.locale) tags.push(`<meta property="og:locale" content="${escapeHtmlAttr(meta.locale)}">`);
  if (meta.imageUrl) {
    tags.push(`<meta property="og:image" content="${escapeHtmlAttr(meta.imageUrl)}">`);
    tags.push(`<meta property="og:image:width" content="${escapeHtmlAttr(meta.imageWidth)}">`);
    tags.push(`<meta property="og:image:height" content="${escapeHtmlAttr(meta.imageHeight)}">`);
    tags.push(`<meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}">`);
    if (meta.imageAlt) tags.push(`<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}">`);
  }
  tags.push(`<meta name="twitter:card" content="${escapeHtmlAttr(meta.twitterCard)}">`);
  if (meta.title) tags.push(`<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}">`);
  if (meta.description) tags.push(`<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}">`);
  if (meta.imageUrl) tags.push(`<meta name="twitter:image" content="${escapeHtmlAttr(meta.imageUrl)}">`);
  return tags.join('\n');
}

export function rewriteOpenGraphHtml(response, meta) {
  if (!meta || !response?.headers?.get('content-type')?.includes('text/html')) {
    return response;
  }
  if (typeof globalThis.HTMLRewriter !== 'function') {
    throw new Error('HTMLRewriter is unavailable in this runtime');
  }
  const set = (name, value) => ({
    element(el) {
      el.setAttribute(name, String(value));
    },
  });
  const remove = { element(el) { el.remove(); } };
  const extraTags = [
    meta.imageUrl ? `<meta property="og:image:width" content="${escapeHtmlAttr(meta.imageWidth)}" data-pallattu-og="true">` : '',
    meta.imageUrl ? `<meta property="og:image:height" content="${escapeHtmlAttr(meta.imageHeight)}" data-pallattu-og="true">` : '',
    meta.imageUrl ? `<meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}" data-pallattu-og="true">` : '',
    meta.imageUrl && meta.imageAlt ? `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}" data-pallattu-og="true">` : '',
    meta.siteName ? `<meta property="og:site_name" content="${escapeHtmlAttr(meta.siteName)}" data-pallattu-og="true">` : '',
    meta.title ? `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" data-pallattu-og="true">` : '',
    meta.description ? `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" data-pallattu-og="true">` : '',
    meta.imageUrl ? `<meta name="twitter:image" content="${escapeHtmlAttr(meta.imageUrl)}" data-pallattu-og="true">` : '',
  ].filter(Boolean).join('');

  return new globalThis.HTMLRewriter()
    .on('title', { element(el) { if (meta.title) el.setInnerContent(meta.title); } })
    .on('meta[name="description"], meta[property="og:description"]', set('content', meta.description))
    .on('meta[property="og:title"]', set('content', meta.title))
    .on('meta[property="og:type"]', set('content', meta.type))
    .on('meta[property="og:url"]', set('content', meta.url))
    .on('link[rel="canonical"]', set('href', meta.url))
    .on('meta[property="og:image"]', set('content', meta.imageUrl))
    .on('meta[name="twitter:card"]', set('content', meta.twitterCard))
    .on('meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:image:type"], meta[property="og:image:alt"], meta[property="og:site_name"], meta[name="twitter:title"], meta[name="twitter:description"], meta[name="twitter:image"], meta[data-pallattu-og]', remove)
    .on('head', { element(el) { if (extraTags) el.append(extraTags, { html: true }); } })
    .transform(response);
}
