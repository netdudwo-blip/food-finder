'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {parse,create}=require('./lib/petrochemicals');
const html='<table><tr><th>품목</th>'+['2025_1분기','2025_2분기','2025_3분기','2025_4분기','2026_1분기'].map(s=>'<th>'+s+'</th>').join('')+'</tr>'+['에틸렌','나프타'].map(name=>'<tr><td>'+name+'</td>'+['800','900','-','1000','700'].map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>';
test('official quarterly parser does not invent missing values or incomplete annual averages',()=>{
 const rows=parse(html);assert.equal(rows.length,2);assert.equal(rows[0].quarterly.length,4);assert.deepEqual(rows[0].annual,[]);assert.deepEqual(rows[0].quarterly.at(-1),['2026-Q1',700]);
 assert.deepEqual(parse(html.replaceAll('<td>-</td>','<td>900</td>'))[0].annual,[['2025',900]]);
 assert.throws(()=>parse(html.replaceAll('에틸렌','other')));
});
test('materials cache returns last good data immediately, coalesces refresh and preserves data on failure',async()=>{
 let calls=0,time=Date.now();const seed=require('./static/market-data.json').cards.find(c=>c.id==='materials');
 const cache=create({seed,now:()=>time,fetcher:async()=>{calls++;throw Error('offline')}});
 const a=await cache.get(),b=await cache.get();assert.deepEqual(a.series,seed.series);assert.deepEqual(b.series,seed.series);await new Promise(setImmediate);assert.equal(calls,1);
 await cache.get();assert.equal(calls,1);time+=300001;await cache.get();await new Promise(setImmediate);assert.equal(calls,2);
});
