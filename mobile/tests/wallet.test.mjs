import assert from 'node:assert/strict';
import test from 'node:test';
import { apiRequest, feeFor, validateTransfer } from '../src/wallet.ts';

const sender = { account_number: 'a', name: 'Aline', balance: 10101 };
test('fee boundaries use whole francs and floor rounding', () => {
  assert.equal(feeFor(10000), 0);
  assert.equal(feeFor(10001), 100);
  assert.equal(feeFor(10199), 101);
});
test('transfer validation accepts an exact balance including fee', () => {
  assert.equal(validateTransfer(sender, 'b', '10001'), '');
});
test('invalid amounts and account selections are rejected', () => {
  for (const amount of ['0', '-1', '1.5', '', 'abc', '9007199254740992'])
    assert.ok(validateTransfer(sender, 'b', amount));
  assert.ok(validateTransfer(sender, 'a', '100'));
  assert.ok(validateTransfer(undefined, 'b', '100'));
  assert.ok(validateTransfer(sender, '', '100'));
});
test('amount plus fee must fit available funds', () => {
  assert.match(validateTransfer({ ...sender, balance: 10001 }, 'b', '10001'), /Insufficient/);
});
test('API adapter sends the transfer and surfaces server rejection', async () => {
  const original = globalThis.fetch;
  try {
    let captured;
    globalThis.fetch = async (url, options) => {
      captured = { url, options };
      return { ok: true, json: async () => ({ fee: 100 }) };
    };
    assert.deepEqual(await apiRequest('http://localhost:8000/', '/transfers', { amount: 10001 }), { fee: 100 });
    assert.equal(captured.url, 'http://localhost:8000/transfers');
    assert.equal(captured.options.method, 'POST');
    assert.deepEqual(JSON.parse(captured.options.body), { amount: 10001 });
    globalThis.fetch = async () => ({ ok: false, json: async () => ({ error: 'insufficient funds' }) });
    await assert.rejects(apiRequest('http://localhost:8000', '/transfers', {}), /insufficient funds/);
  } finally { globalThis.fetch = original; }
});
