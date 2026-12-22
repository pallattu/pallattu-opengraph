import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../src/index.js';

function createMemoryBucket() {
  const store = new Map();
  return {
    async get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      return {
        body: entry.bytes,
        httpMetadata: { contentType: entry.contentType },
        httpEtag: '"test-etag"',
      };
    },
    async put(key, bytes, options) {
      store.set(key, {
        bytes: new Uint8Array(bytes),
        contentType: options?.httpMetadata?.contentType || 'application/octet-stream',
      });
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

test('Worker health, meta, and R2 card lifecycle work with zero dependencies', async () => {
  const env = {
    CARDS_BUCKET: createMemoryBucket(),
    OPENGRAPH_ADMIN_TOKEN: 'secret-token-123',
    SERVICE_NAME: 'pallattu-opengraph',
  };

  const health = await handleRequest(new Request('https://og.local/health'), env);
  assert.equal(health.status, 200);
  const healthJson = await health.json();
  assert.equal(healthJson.dependencies, 0);

  const metaRes = await handleRequest(
    new Request('https://og.local/v1/meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'John 3:16', description: 'For God so loved the world' }),
    }),
    env
  );
  assert.equal(metaRes.status, 200);
  assert.match((await metaRes.json()).html, /og:title/);

  const unauthPut = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: new Uint8Array([1, 2, 3]),
    }),
    env
  );
  assert.equal(unauthPut.status, 401);

  const missGet = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg'),
    env
  );
  assert.equal(missGet.status, 404);

  const putRes = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg', {
      method: 'PUT',
      headers: {
        'Content-Type': 'image/jpeg',
        Authorization: 'Bearer secret-token-123',
      },
      body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
    }),
    env
  );
  assert.equal(putRes.status, 201);

  const hitGet = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg'),
    env
  );
  assert.equal(hitGet.status, 200);
  assert.equal(hitGet.headers.get('Content-Type'), 'image/jpeg');
  assert.equal(hitGet.headers.get('X-Pallattu-OG-Cache'), 'HIT');

  const delRes = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer secret-token-123' },
    }),
    env
  );
  assert.equal(delRes.status, 200);

  const afterDel = await handleRequest(
    new Request('https://og.local/v1/cards/biblestudy/kjv/john/3/16.jpg'),
    env
  );
  assert.equal(afterDel.status, 404);
});

test('POST /v1/cards renders via first-party BROWSER binding and caches in R2', async () => {
  let renderCalls = 0;
  const env = {
    CARDS_BUCKET: createMemoryBucket(),
    OPENGRAPH_ADMIN_TOKEN: 'secret-token-123',
    BROWSER: {
      async quickAction(action, payload) {
        assert.equal(action, 'screenshot');
        assert.match(payload.html, /Rejoicing in hope/);
        assert.equal(payload.viewport.width, 1200);
        assert.equal(payload.viewport.height, 630);
        assert.equal(payload.screenshotOptions.type, 'jpeg');
        renderCalls += 1;
        return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), {
          status: 200,
          headers: { 'Content-Type': 'image/jpeg' },
        });
      },
    },
  };

  // External host without Bearer token must be rejected
  const unauthExternal = await handleRequest(
    new Request('https://opengraph-api.pallattu.dev/v1/cards/biblestudy/kjv/romans/12/12.jpg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quote: 'Rejoicing in hope', reference: 'Romans 12:12' }),
    }),
    env
  );
  assert.equal(unauthExternal.status, 401);
  assert.equal(renderCalls, 0);

  // Internal Service Binding renders on cache miss and stores in R2
  const firstRender = await handleRequest(
    new Request('https://pallattu-opengraph/v1/cards/biblestudy/kjv/romans/12/12.jpg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quote: 'Rejoicing in hope; patient in tribulation; continuing instant in prayer;',
        reference: 'Romans 12:12',
        badge: 'KJV',
        brand: 'Kootayma Bible Study',
        domain: 'biblestudy.kootayma.com',
      }),
    }),
    env
  );
  assert.equal(firstRender.status, 200);
  assert.equal(firstRender.headers.get('Content-Type'), 'image/jpeg');
  assert.equal(firstRender.headers.get('X-Pallattu-OG-Cache'), 'MISS');
  assert.equal(firstRender.headers.get('X-Pallattu-OG-Rendered'), 'browser-run');
  assert.equal(renderCalls, 1);

  // Second call hits R2 without calling BROWSER again
  const secondRender = await handleRequest(
    new Request('https://pallattu-opengraph/v1/cards/biblestudy/kjv/romans/12/12.jpg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quote: 'Rejoicing in hope', reference: 'Romans 12:12' }),
    }),
    env
  );
  assert.equal(secondRender.status, 200);
  assert.equal(secondRender.headers.get('X-Pallattu-OG-Cache'), 'HIT');
  assert.equal(renderCalls, 1);
});
