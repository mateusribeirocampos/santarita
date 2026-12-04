const { test, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const express = require('express');
const { once } = require('node:events');
require('tsconfig-paths').register({ baseUrl: path.join(__dirname, '../dist'), paths: { '@/*': ['*'] } });
process.env.STRIPE_SECRET_KEY = 'sk_test_isolated_tests_only_000000';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_isolated_tests_only';
process.env.FRONTEND_URL = 'https://front.example.test/';

const saved = [];
let failWrites = false;
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === '@prisma/client') return { PrismaClient: class {
    donation = { async upsert(args) { if (failWrites) throw new Error('db down'); saved.push(args); } };
  } };
  return originalLoad.call(this, request, ...rest);
};
mock.method(console, 'log', () => {});
mock.method(console, 'error', () => {});
const controller = require('../dist/controllers/stripeController.js').default;
const { resolveReturnOrigin } = require('../dist/utils/origins.js');
Module._load = originalLoad;
const stripe = new (require('stripe'))(process.env.STRIPE_SECRET_KEY);

const app = express();
app.post('/webhook', express.raw({ type: 'application/json' }), controller.handleWebhook.bind(controller));
app.post('/checkout', express.json(), controller.createCheckoutSession.bind(controller));
const server = app.listen(0, '127.0.0.1');
after(() => { server.closeAllConnections(); server.close(); });
async function post(url, body, headers = {}) {
  if (!server.listening) await once(server, 'listening');
  return fetch(`http://127.0.0.1:${server.address().port}${url}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body
  });
}
function webhook(type, object) {
  const payload = JSON.stringify({ id: 'evt_1', type, data: { object } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
  return post('/webhook', payload, { 'stripe-signature': signature });
}
const session = { id: 'cs_1', amount_total: 2500, currency: 'brl', mode: 'payment', payment_status: 'paid', customer_details: { email: 'a@example.test', name: 'A' } };

test('paid checkout is stored once per Stripe id', async () => {
  assert.equal((await webhook('checkout.session.completed', session)).status, 200);
  assert.deepEqual(saved.at(-1).where, { stripeId: 'cs_1' });
  assert.equal(saved.at(-1).create.amount, 25);
  assert.equal(saved.at(-1).create.status, 'PAID');
  await webhook('checkout.session.completed', { ...session, payment_status: 'unpaid' });
  assert.equal(saved.at(-1).create.status, 'PENDING');
});

test('first subscription invoice is not counted twice', async () => {
  const before = saved.length;
  const invoice = { id: 'in_1', amount_paid: 1000, currency: 'brl', billing_reason: 'subscription_create' };
  await webhook('invoice.paid', invoice);
  assert.equal(saved.length, before);
  await webhook('invoice.paid', { ...invoice, billing_reason: 'subscription_cycle' });
  assert.equal(saved.length, before + 1);
});

test('database failure asks Stripe to retry; bad signature is rejected', async () => {
  failWrites = true;
  assert.equal((await webhook('checkout.session.completed', session)).status, 500);
  failWrites = false;
  assert.equal((await post('/webhook', '{}', { 'stripe-signature': 'invalid' })).status, 400);
});

test('invalid donations are rejected before reaching Stripe', async () => {
  for (const body of [{ amount: 0.5, donationType: 'once' }, { amount: 10001, donationType: 'once' }, { amount: '10abc', donationType: 'once' }, { amount: 10, donationType: 'yearly' }]) {
    assert.equal((await post('/checkout', JSON.stringify(body))).status, 400, JSON.stringify(body));
  }
});

test('return URL never uses an unknown origin', () => {
  assert.equal(resolveReturnOrigin('https://evil.example'), 'https://front.example.test');
  assert.equal(resolveReturnOrigin(undefined), 'https://front.example.test');
  assert.equal(resolveReturnOrigin('http://localhost:5173'), 'http://localhost:5173');
});
