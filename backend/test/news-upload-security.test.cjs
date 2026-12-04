const { test, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const express = require('express');
const jwt = require('jsonwebtoken');
const { once } = require('node:events');
require('tsconfig-paths').register({ baseUrl: require('node:path').join(__dirname, '../dist'), paths: { '@/*': ['*'] } });
process.env.JWT_SECRET = 'isolated-security-tests-only-not-a-production-secret';
const id = '00000000-0000-4000-8000-000000000001';
let role = 'EDITOR';
let article;
let lastWhere;
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === '@prisma/client') return { PrismaClient: class {
    user = { async findUnique() { return { id, role, isActive: true }; } };
    news = {
      async findMany({ where }) { lastWhere = where; return []; },
      async count() { return 0; },
      async findUnique() { return article; }
    };
  } };
  return originalLoad.call(this, request, ...rest);
};
const news = require('../dist/routes/news.js').default;
const upload = require('../dist/routes/upload.js').default;
const { detectImageExtension } = require('../dist/utils/imageSignature.js');
Module._load = originalLoad;
mock.method(console, 'error', () => {});
const app = express(); app.use('/news', news); app.use('/upload', upload);
const server = app.listen(0, '127.0.0.1');
after(() => { server.closeAllConnections(); server.close(); });
const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: '1h' });
async function request(path, { auth, ...options } = {}) {
  if (!server.listening) await once(server, 'listening');
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    ...options, headers: auth ? { Authorization: `Bearer ${auth}` } : {}
  });
}

test('drafts are visible to editors only', async () => {
  for (const value of ['false', 'all', 'anything', '']) {
    assert.equal((await request(`/news?published=${value}`)).status, 401, value);
  }
  assert.equal((await request('/news')).status, 200);
  assert.equal(lastWhere.isPublished, true);
  assert.equal((await request('/news?published=true', { auth: 'expired-or-invalid' })).status, 200);
  assert.equal((await request('/news?published=all', { auth: token })).status, 200);
  assert.equal(lastWhere.isPublished, undefined);
  role = 'USER';
  assert.equal((await request('/news?published=all', { auth: token })).status, 403);

  article = { id, isPublished: false, publishedAt: null };
  assert.equal((await request(`/news/${id}`)).status, 404);
  assert.equal((await request(`/news/${id}`, { auth: token })).status, 404);
  role = 'EDITOR';
  assert.equal((await request(`/news/${id}`, { auth: token })).status, 200);
  article = { id, isPublished: true, publishedAt: new Date(Date.now() + 86400000) };
  assert.equal((await request(`/news/${id}`)).status, 404);
  article = { id, isPublished: true, publishedAt: new Date(0) };
  assert.equal((await request(`/news/${id}`)).status, 200);
});

test('ordinary accounts cannot upload or delete images', async () => {
  role = 'USER';
  assert.equal((await request('/upload/image', { method: 'POST', auth: token })).status, 403);
  assert.equal((await request('/upload/image/image-1-1.png', { method: 'DELETE', auth: token })).status, 403);
});

test('upload rejects files that only claim to be images', async () => {
  role = 'EDITOR';
  const body = new FormData();
  body.append('image', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'x.html');
  assert.equal((await request('/upload/image', { method: 'POST', auth: token, body })).status, 400);
  assert.equal(detectImageExtension(Buffer.from('<svg onload=alert(1)>')), null);
  assert.equal(detectImageExtension(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), '.jpg');
});
