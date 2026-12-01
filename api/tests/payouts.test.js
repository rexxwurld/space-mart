const test = require('node:test'), assert = require('node:assert/strict');
const { planPayouts, canPayoutTransition, validAccount, toCsv, naira } = require('../src/services/payouts');
const acct = { bankName: 'GTBank', accountName: 'Ada Stores', accountNumber: '0123456789' };
const so = (id, shop, subtotal, commissionAmount) => ({ _id: id, shop, subtotal, commissionAmount, vendorEarnings: subtotal - commissionAmount });
const shops = new Map([['s1', { vendor: 'v1', payoutAccount: acct }], ['s2', { vendor: 'v2', payoutAccount: null }], ['s3', { vendor: 'v3', payoutAccount: acct }]]);
test('one payout per shop; gross = commission + net', () => {
  const { payouts, skipped } = planPayouts([so('a', 's1', 100000, 10000), so('b', 's1', 50000, 5000), so('c', 's3', 20000, 2000)], shops);
  assert.equal(payouts.length, 2); assert.equal(skipped.length, 0);
  const p1 = payouts.find((p) => p.shop === 's1'); assert.deepEqual(p1.subOrders, ['a', 'b']);
  assert.deepEqual([p1.gross, p1.commission, p1.net], [150000, 15000, 135000]); assert.equal(p1.gross, p1.commission + p1.net); assert.equal(p1.vendor, 'v1');
});
test('shops with no bank account, unknown shops and amounts below the minimum are skipped with a reason', () => {
  const { payouts, skipped } = planPayouts([so('a', 's2', 100000, 10000), so('b', 's9', 100000, 10000), so('c', 's3', 1000, 100)], shops, { minNet: 5000 });
  assert.equal(payouts.length, 0); assert.deepEqual(skipped.map((s) => s.reason).sort(), ['below_minimum', 'no_payout_account', 'shop_not_found']);
});
test('nothing eligible -> empty plan', () => assert.deepEqual(planPayouts([], shops), { payouts: [], skipped: [] }));
test('account validation: 10-digit number, bank and name required', () => {
  assert.ok(validAccount(acct));
  for (const a of [null, {}, { ...acct, accountNumber: '12345' }, { ...acct, accountNumber: '01234567890' }, { ...acct, accountNumber: 'abcdefghij' }, { ...acct, bankName: ' ' }, { ...acct, accountName: '' }]) assert.ok(!validAccount(a), JSON.stringify(a));
});
test('payout status flow: paid and cancelled are final', () => {
  assert.ok(canPayoutTransition('pending', 'processing')); assert.ok(canPayoutTransition('pending', 'paid')); assert.ok(canPayoutTransition('processing', 'paid')); assert.ok(canPayoutTransition('processing', 'cancelled'));
  for (const to of ['pending', 'processing', 'paid', 'cancelled']) { assert.ok(!canPayoutTransition('paid', to)); assert.ok(!canPayoutTransition('cancelled', to)); }
  assert.ok(!canPayoutTransition('processing', 'pending'));
});
test('naira formatting from kobo', () => { assert.equal(naira(135000), '1350.00'); assert.equal(naira(5), '0.05'); });
test('CSV escapes commas, quotes, newlines and blocks spreadsheet formulas', () => {
  const out = toCsv(['shop', 'amount'], [['Ada, "Best" Stores', '10.00'], ['=HYPERLINK("http://x")', '1'], ['+234', '2'], ['line\nbreak', '3'], [null, 4]]);
  assert.equal(out, 'shop,amount\r\n"Ada, ""Best"" Stores",10.00\r\n"\'=HYPERLINK(""http://x"")",1\r\n\'+234,2\r\n"line\nbreak",3\r\n,4\r\n');
});
