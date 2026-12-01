'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=require('./static/company-trends-data.json');
test('trend data has three scoped annual top tens with descending exact revenue and reusable source provenance',async()=>{
 assert.equal(data.year,2025);assert.deepEqual(data.tabs.map(t=>t.id),['all','food','bakery']);
 for(const t of data.tabs){assert.equal(t.rows.length,10);assert.ok(t.scope&&t.basis);const ids=new Set();let previous=null;
 for(const r of t.rows){const amount=BigInt(r.amount);assert.ok(amount>0n);if(previous!==null)assert.ok(previous>=amount);previous=amount;assert.ok(!ids.has(r.name));ids.add(r.name);assert.ok(r.basis&&r.sourceLabel);assert.ok(['dart.fss.or.kr'].includes(new URL(r.source).hostname));if(r.id)assert.match(r.id,/^\d{13}$/)}}
 assert.equal(data.tabs[0].rows[0].amount,'333605938000000');assert.ok(data.tabs[0].rows.every(r=>r.basis==='연결'));assert.ok(data.tabs[1].rows.every(r=>r.basis==='별도·개별'));
 const p=await require('./lib/company').profile(data.tabs[0].rows.find(r=>r.name==='LG전자').id);assert.equal(p.stock,'066570');
 assert.match(data.tabs[2].rows.find(r=>r.name.includes('파리크라상')).note,/분할 전/);
});
test('revenue labels round only at display time and preserve original amounts',()=>{
 const {money}=require('./static/company-trends');assert.equal(money('1978001066837'),'1조 9,780억 원');assert.equal(money('103821861362'),'1,038억 원');assert.equal(money('333605900000000'),'333조 6,059억 원');
});
test('trend tabs switch locally after one load and exact company identity opens the profile',async()=>{
 class Element{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.classList={toggle(){}}}append(...c){this.children.push(...c)}replaceChildren(...c){this.children=c}setAttribute(k,v){this.attrs[k]=v}}
 const host=new Element('section'),panel=new Element('div'),buttons=data.tabs.map(t=>{const b=new Element('button');b.dataset.trend=t.id;return b});host.querySelectorAll=()=>buttons;
 let fetches=0;const events=[];const context=vm.createContext({fetch:async()=>{fetches++;return {ok:true,json:async()=>data}},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail}},document:{getElementById:id=>id==='company-trends'?host:panel,createElement:t=>new Element(t),dispatchEvent:e=>events.push(e)}});
 vm.runInContext(fs.readFileSync(__dirname+'/static/company-trends.js','utf8'),context);await new Promise(setImmediate);
 function collect(el,tag){return [...(el.tag===tag?[el]:[]),...el.children.flatMap(c=>collect(c,tag))]}
 assert.equal(collect(panel,'tbody')[0].children.length,10);buttons[2].onclick();assert.equal(fetches,1);assert.equal(panel.attrs['aria-labelledby'],'company-trend-tab-bakery');
 const companyButton=collect(panel,'button')[0];assert.equal(companyButton.textContent,'롯데웰푸드');companyButton.onclick();assert.equal(events[0].detail.id,'1101116536481');buttons[1].onclick();assert.equal(fetches,1);assert.equal(collect(panel,'tbody')[0].children.length,10);
});
