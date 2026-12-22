import {
  buildCardCacheKey,
  buildCardHtml,
  buildOpenGraphMeta,
  renderOpenGraphMetaTags,
} from '../../packages/core/src/index.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const DEFAULT_CACHE_CONTROL = 'public, max-age=31536000, immutable';

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function timingSafeEqual(a, b) {
  const left = new TextEncoder().encode(String(a || ''));
  const right = new TextEncoder().encode(String(b || ''));
  if (left.length !== right.length || left.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left[i] ^ right[i];
  }
  return diff === 0;
}

function isAuthorized(request, env) {
  const expected = env?.OPENGRAPH_ADMIN_TOKEN || '';
  if (!expected) return false;
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  return timingSafeEqual(auth.slice(7).trim(), expected);
}

function isInternalServiceBinding(url) {
  return url.hostname === 'pallattu-opengraph';
}

function parseCardRoute(pathname) {
  const match = String(pathname || '').match(/^\/v1\/cards\/([^/]+)\/(.+)$/);
  if (!match) return null;
  const app = decodeURIComponent(match[1]);
  const key = decodeURIComponent(match[2]);
  try {
    return { app, key, cacheKey: buildCardCacheKey(app, key) };
  } catch {
    return null;
  }
}

function inferContentType(cacheKey, explicitType = '') {
  const cleaned = String(explicitType || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_IMAGE_TYPES.has(cleaned)) return cleaned;
  if (cacheKey.endsWith('.jpg') || cacheKey.endsWith('.jpeg')) return 'image/jpeg';
  if (cacheKey.endsWith('.png')) return 'image/png';
  if (cacheKey.endsWith('.webp')) return 'image/webp';
  return '';
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;

  if (request.method === 'GET' && (pathname === '/health' || pathname === '/v1/health')) {
    return json({
      ok: true,
      service: env?.SERVICE_NAME || 'pallattu-opengraph',
      version: '0.1.0',
      dependencies: 0,
      hasBucket: Boolean(env?.CARDS_BUCKET),
      hasBrowser: Boolean(env?.BROWSER),
    });
  }

  if (request.method === 'POST' && pathname === '/v1/meta') {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }
    const meta = buildOpenGraphMeta(body || {});
    return json({ meta, html: renderOpenGraphMetaTags(meta) });
  }

  const cardRoute = parseCardRoute(pathname);
  if (cardRoute) {
    if (!env?.CARDS_BUCKET) {
      return json({ error: 'Card storage bucket is not bound' }, 503);
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      const object = await env.CARDS_BUCKET.get(cardRoute.cacheKey);
      if (!object) {
        return json({ error: 'Card not found', key: cardRoute.cacheKey }, 404, {
          'Cache-Control': 'public, max-age=60',
          'X-Pallattu-OG-Cache': 'MISS',
        });
      }
      const contentType = inferContentType(cardRoute.cacheKey, object.httpMetadata?.contentType) || 'application/octet-stream';
      return new Response(request.method === 'HEAD' ? null : object.body, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': env?.CACHE_CONTROL || DEFAULT_CACHE_CONTROL,
          'X-Content-Type-Options': 'nosniff',
          'X-Pallattu-OG-Cache': 'HIT',
          ETag: object.httpEtag || '',
        },
      });
    }

    if (request.method === 'PUT') {
      if (!isAuthorized(request, env)) {
        return json({ error: 'Unauthorized' }, 401);
      }
      const contentType = inferContentType(cardRoute.cacheKey, request.headers.get('Content-Type') || '');
      if (!contentType) {
        return json({ error: 'Unsupported content type. Use image/jpeg, image/png, or image/webp.' }, 415);
      }
      const buffer = await request.arrayBuffer();
      if (buffer.byteLength === 0) {
        return json({ error: 'Empty image payload' }, 400);
      }
      if (buffer.byteLength > MAX_UPLOAD_BYTES) {
        return json({ error: `Image exceeds ${MAX_UPLOAD_BYTES} byte limit` }, 413);
      }
      await env.CARDS_BUCKET.put(cardRoute.cacheKey, buffer, {
        httpMetadata: {
          contentType,
          cacheControl: env?.CACHE_CONTROL || DEFAULT_CACHE_CONTROL,
        },
      });
      return json({ ok: true, key: cardRoute.cacheKey, contentType, bytes: buffer.byteLength }, 201);
    }

    if (request.method === 'POST') {
      if (!isAuthorized(request, env) && !isInternalServiceBinding(url)) {
        return json({ error: 'Unauthorized' }, 401);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400);
      }

      if (!body?.force) {
        const cached = await env.CARDS_BUCKET.get(cardRoute.cacheKey);
        if (cached) {
          const cachedType = inferContentType(cardRoute.cacheKey, cached.httpMetadata?.contentType) || 'image/jpeg';
          return new Response(cached.body, {
            status: 200,
            headers: {
              'Content-Type': cachedType,
              'Cache-Control': env?.CACHE_CONTROL || DEFAULT_CACHE_CONTROL,
              'X-Content-Type-Options': 'nosniff',
              'X-Pallattu-OG-Cache': 'HIT',
              ETag: cached.httpEtag || '',
            },
          });
        }
      }

      if (!env?.BROWSER || typeof env.BROWSER.quickAction !== 'function') {
        return json({ error: 'Browser Run binding is not configured' }, 503);
      }

      const html = typeof body?.html === 'string' && body.html.trim()
        ? body.html
        : (body?.quote ? buildCardHtml(body) : '');
      if (!html) {
        return json({ error: 'Provide either quote or html to render a card' }, 400);
      }

      const width = Math.min(Math.max(Number(body?.width) || 1200, 320), 2400);
      const height = Math.min(Math.max(Number(body?.height) || 630, 200), 1600);
      const isPng = cardRoute.cacheKey.endsWith('.png');
      const screenshotOptions = isPng
        ? { type: 'png' }
        : { type: 'jpeg', quality: Math.min(Math.max(Number(body?.quality) || 86, 40), 95) };
      const contentType = isPng ? 'image/png' : 'image/jpeg';

      const shotRes = await env.BROWSER.quickAction('screenshot', {
        html,
        viewport: { width, height },
        screenshotOptions,
        gotoOptions: {
          waitUntil: 'networkidle0',
          timeout: 12000,
        },
      });
      if (!shotRes?.ok) {
        const detail = await shotRes?.text?.().catch(() => '');
        console.error('[pallattu-opengraph] Browser Run screenshot failed:', shotRes?.status, detail);
        return json({ error: 'Failed to render card', status: shotRes?.status || 502 }, 502);
      }

      const buffer = await shotRes.arrayBuffer();
      if (!buffer.byteLength) {
        return json({ error: 'Rendered card was empty' }, 502);
      }

      await env.CARDS_BUCKET.put(cardRoute.cacheKey, buffer, {
        httpMetadata: {
          contentType,
          cacheControl: env?.CACHE_CONTROL || DEFAULT_CACHE_CONTROL,
        },
      });

      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': env?.CACHE_CONTROL || DEFAULT_CACHE_CONTROL,
          'X-Content-Type-Options': 'nosniff',
          'X-Pallattu-OG-Cache': 'MISS',
          'X-Pallattu-OG-Rendered': 'browser-run',
        },
      });
    }

    if (request.method === 'DELETE') {
      if (!isAuthorized(request, env)) {
        return json({ error: 'Unauthorized' }, 401);
      }
      await env.CARDS_BUCKET.delete(cardRoute.cacheKey);
      return json({ ok: true, deleted: cardRoute.cacheKey });
    }

    return json({ error: 'Method Not Allowed' }, 405);
  }

  return json({ error: 'Not Found' }, 404);
}

export default {
  fetch: handleRequest,
};
