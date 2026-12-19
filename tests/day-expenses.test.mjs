import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync('public/app.js','utf8');
const snippet=src.slice(src.indexOf('// Read-only day ledger:'),src.indexOf('function renderDay()'));
const ctx={window:{addEventListener(){}},trip:{days:[{date:'11/28'},{date:'11/29'},{date:'11/30'},{date:'12/01'},{date:'12/02'},{date:'12/03'},{date:'12/04'}]},photos:[{day:4,event:4,id:'exhibit-img'},{day:7,event:2,id:'other-img'}],esc:x=>String(x??'').replaceAll('<','&lt;'),photoUrl:x=>x,Intl};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/ledger-math.js','utf8'),ctx);vm.runInContext(snippet,ctx);
const rows=[{expenseDate:'2037-12-01',title:'示範展覽門票（4人）',amount:3600,currency:'JPY',payer:'Kai',shares:[900,900,900,900]}, {expenseDate:'2037-12-04',title:'示範計程車（4人）',amount:1920,currency:'JPY',payer:'Noah',shares:[480,480,480,480]}, {expenseDate:'2037-11-08',title:'梅田站示範飯店',amount:8240.03,currency:'TWD',payer:'Kai',shares:[2060.01,2060.01,2060.01,2060]}, {expenseDate:'2037-12-01',title:'removed',amount:920,currency:'JPY',payer:'Mia',shares:[230,230,230,230],deletedAt:'2037-12-06'}];
ctx.rows=rows;
test('filter exact day and prepayments independently, no deleted or other days',()=>{
 const r=vm.runInContext('expenseRowsForDay(rows,4,"2037-12-01")',ctx);
 assert.equal(r.actual.length,1);assert.equal(r.prepaid.length,1);assert.equal(r.actual[0].amount,3600);
 assert.equal(vm.runInContext('expenseGroupTotal(expenseRowsForDay(rows,4,"2037-12-01").actual,"JPY")',ctx),3600);
});
test('show family amount and prepayment without attaching old timeline photos to the wrong expense',()=>{
 const out=vm.runInContext('dailyExpenseRecords=rows;dailyExpenseState="ready";renderDailyExpenses(4)',ctx);
 assert.match(out,/展覽門票/);assert.match(out,/¥3,600/);assert.match(out,/¥1,800/);assert.match(out,/NT\$8,240\.03/);assert.doesNotMatch(out,/exhibit-img|other-img|示範計程車|removed/);
 assert.match(out,/行前已預付（不重複計入當日小計）/);
 const next=vm.runInContext('renderDailyExpenses(7)',ctx);
 assert.match(next,/示範計程車/);assert.match(next,/¥960/);assert.doesNotMatch(next,/展覽門票/);
});
test('logged-out or fetch failed never render personal records',()=>{
 const out=vm.runInContext('dailyExpenseState="unauthenticated";renderDailyExpenses(4)',ctx);assert.match(out,/登入後查看/);assert.doesNotMatch(out,/展覽門票/);
 const err=vm.runInContext('dailyExpenseState="error";renderDailyExpenses(4)',ctx);assert.match(err,/重新讀取/);assert.doesNotMatch(err,/展覽門票/);
});
test('day section wired at bottom, reload on switching back and on ledger mutation',()=>{
 assert.match(src,/renderDayPhotos\(selected\+1\).*daily-expenses-root/);assert.match(src,/view==='journey'\) loadDailyExpenses/);
 assert.match(fs.readFileSync('public/ledger.js','utf8'),/trip-ledger-changed/);
});
test('exact expense image survives day edit, excluded from unrelated record, upload metadata persists',()=>{
 const id='00000000-0000-4000-8000-000000000101';
 ctx.photos.push({day:3,event:0,id:'expense-linked-image',expenseId:id},{day:4,event:4,id:'wrong-expense',expenseId:'other'});
 ctx.record={...rows[0],id};
 const out=vm.runInContext('renderExpenseRecord(record,4,false)',ctx);
 assert.match(out,/expense-linked-image/);assert.match(out,/消費照片/);assert.doesNotMatch(out,/wrong-expense/);assert.match(out,/data-expense-id=/);
 const api=fs.readFileSync('app/api/photos/route.ts','utf8');assert.match(api,/include: \["customMetadata"\]/);assert.match(api,/customMetadata: \{ uploadedAt, uploadedBy: user.userId, .*expenseId/);
});
test('day navigation refetches the canonical ledger',()=>assert.match(src,/renderTabs\(\);renderDay\(\);loadDayUpdates\(selected\+1\);loadDailyExpenses\(\);/));
