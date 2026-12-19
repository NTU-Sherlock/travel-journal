import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/ledger-math.js';

const { toCents, allocateEqual, summarize, suggestTransfers } = globalThis.TripLedgerMath;

test('hundredths split exactly and the payer owes their own share', () => {
  const shares = allocateEqual(1.01, [true, true, true, false]);
  assert.deepEqual(shares, [0.34, 0.34, 0.33, 0]);
  const twd = summarize([{ currency:'TWD', amount:1.01, payer:'Mia', shares }], 'TWD');
  assert.equal(twd.total, 1.01);
  assert.deepEqual(twd.people.map((person) => person.net), [0.67, -0.34, -0.33, 0]);
  assert.deepEqual(suggestTransfers(twd), [
    { from:'Kai', to:'Mia', amount:0.34 },
    { from:'Emma', to:'Mia', amount:0.33 },
  ]);
  assert.equal(toCents('12.345'), null);
});

test('TWD and JPY never enter one another’s totals or transfers', () => {
  const records = [
    { currency:'TWD', amount:10.01, payer:'Noah', shares:[0, 0, 5.01, 5] },
    { currency:'JPY', amount:5000.25, payer:'Emma', shares:[1000, 1000, 1000, 2000.25] },
    { currency:'TWD', amount:999, payer:'Mia', shares:[0, 0, 999, 0], deletedAt:'2037-11-08' },
  ];
  const twd = summarize(records, 'TWD');
  const jpy = summarize(records, 'JPY');
  assert.equal(twd.total, 10.01);
  assert.equal(jpy.total, 5000.25);
  assert.deepEqual(suggestTransfers(twd), [{ from:'Emma', to:'Noah', amount:5.01 }]);
  assert.deepEqual(jpy.people.map((person) => person.net), [-1000, -1000, 4000.25, -2000.25]);
});

test('each person’s balance is paid minus owed within each currency', () => {
  const records = [
    { currency:'TWD', amount:101.25, payer:'Mia', shares:[25.31,25.31,25.31,25.32] },
    { currency:'TWD', amount:40.10, payer:'Emma', shares:[20.05,0,20.05,0] },
    { currency:'JPY', amount:1000, payer:'Noah', shares:[0,0,500,500] },
  ];
  const twd = summarize(records, 'TWD');
  const jpy = summarize(records, 'JPY');
  assert.deepEqual(twd.people.map(({ paid, owed, net }) => [paid, owed, net]), [
    [101.25,45.36,55.89], [0,25.31,-25.31], [40.10,45.36,-5.26], [0,25.32,-25.32],
  ]);
  assert.deepEqual(jpy.people.map(({ net }) => net), [0,0,-500,500]);
  assert.equal(twd.people.reduce((sum, person) => sum + toCents(Math.abs(person.net)) * Math.sign(person.net), 0), 0);
});

test('family settlement nets couple members, retains unequal splits, never mixes currencies', () => {
  const {summarizeFamilies} = globalThis.TripLedgerMath;
  const records = [
    {currency:'TWD',amount:210.04,payer:'Mia',shares:[52.51,52.51,52.51,52.51]},
    {currency:'TWD',amount:15001,payer:'Kai',shares:[4500.5,4500.5,3000,3000]},
    {currency:'JPY',amount:9000,payer:'Noah',shares:[2250,2250,2250,2250]},
    {currency:'JPY',amount:13500,payer:'Mia',shares:[3375,3375,3375,3375]},
    {currency:'JPY',amount:2500,payer:'Noah',shares:[625,625,625,625]},
  ];
  assert.deepEqual(suggestTransfers(summarizeFamilies(summarize(records,'TWD'))),[{from:'Noah＋Emma',to:'Kai＋Mia',amount:6105.02}]);
  assert.deepEqual(suggestTransfers(summarizeFamilies(summarize(records,'JPY'))),[{from:'Noah＋Emma',to:'Kai＋Mia',amount:1000}]);
  assert.deepEqual(suggestTransfers(summarizeFamilies(summarize([{currency:'TWD',amount:100,payer:'Kai',shares:[100,0,0,0]}],'TWD'))),[]);
});

test('item detail totals must reconcile exactly with household shares; no guessing or unsafe malformed rows', () => {
  const {familyShares,parseItemDetails}=globalThis.TripLedgerMath;
  assert.deepEqual(familyShares([10.01,10,20,20]),[20.01,40]);
  const data=parseItemDetails('明細:餐點甲|20.01|0;餐點乙|0|40\n含稅。',[10.01,10,20,20]);
  assert.deepEqual(data.totals,[20.01,40]);
  assert.equal(data.rows.length,2);
  assert.equal(data.note,'含稅。');
  assert.equal(parseItemDetails('明細:餐點甲|1|40',[10.01,10,20,20]),null);
  assert.equal(parseItemDetails('明細:餐點甲|x|40',[10.01,10,20,20]),null);
  assert.equal(parseItemDetails('一般備註',[10.01,10,20,20]),null);
});
