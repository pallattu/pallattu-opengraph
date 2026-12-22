export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
