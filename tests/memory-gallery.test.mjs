import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('memory gallery defaults to Japan today and filters selected date',()=>{
 const source=fs.readFileSync('public/app.js','utf8');
 const fn=source.slice(source.indexOf('function renderMemories()'),source.indexOf('function handleGlobalClick'));
 const gallery={innerHTML:'',querySelector:()=>null};
 const status={};const journal=[];
 const ctx={memoryDay:null,trip:{days:Array.from({length:9},(_,i)=>({date:'D'+(i+1),weekday:'四',label:'Day '+(i+1)}))},photos:[{day:6,id:'six'},{day:7,id:'seven'}],activeDayIndex:()=>5,$:()=>gallery,document:{querySelector:()=>status},esc:String,photoUrl:x=>x,photoCaption:()=>'',window:{tripJournalSelectDay:d=>journal.push(d)}};
 vm.createContext(ctx);vm.runInContext(fn+';renderMemories()',ctx);
 assert.equal(ctx.memoryDay,6);assert.match(gallery.innerHTML,/src="six"/);assert.doesNotMatch(gallery.innerHTML,/src="seven"/);assert.equal(journal.at(-1),6);
 ctx.memoryDay=7;vm.runInContext('renderMemories()',ctx);assert.match(gallery.innerHTML,/src="seven"/);assert.doesNotMatch(gallery.innerHTML,/src="six"/);assert.equal(journal.at(-1),7);
 ctx.memoryDay=8;vm.runInContext('renderMemories()',ctx);assert.match(gallery.innerHTML,/這一天還沒有照片/);
});
