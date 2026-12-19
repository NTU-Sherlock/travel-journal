import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('mobile meal selector shows 3 direct buttons, only exposes selected meal context and choices on tap', async()=>{
 const elements=new Map(), el=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',hidden:true,addEventListener(type,fn){this[type]=fn},querySelectorAll(){return buttons}});return elements.get(id)};
 const buttons=['tonight','lunch','bbq'].map(meal=>({dataset:{meal},setAttribute(k,v){this[k]=v}}));
 const root=el('restaurant-vote-root');const source=readFileSync(new URL('../public/restaurant-votes.js',import.meta.url),'utf8');
 const sandbox={document:{getElementById:el,hidden:false},window:{},location:{href:'https://example.com/'},setInterval(){},fetch:async()=>({ok:true,json:async()=>({totals:{}})}),URL,encodeURIComponent};vm.runInNewContext(source,sandbox);
 assert.equal((root.innerHTML.match(/data-meal=/g)||[]).length,3);assert.ok(root.innerHTML.includes('id="rv-detail" hidden'));assert.ok(!root.innerHTML.includes('<select'));
 for(const button of buttons){el('rv-meals').click({target:{closest:()=>button}});await new Promise(r=>setImmediate(r));assert.equal(el('rv-detail').hidden,false);assert.equal(button['aria-pressed'],'true');assert.ok(el('rv-context-text').textContent.length>20);assert.ok(el('rv-list').innerHTML.includes('為什麼適合我們'));assert.ok(el('rv-list').innerHTML.includes('食べログ'));assert.ok(el('rv-list').innerHTML.includes('data-choice="yes"'))}
});
