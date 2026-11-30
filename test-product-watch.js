'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {manufacturerTerm,latest}=require('./lib/product-watch');
test('watch normalizes legal markers and selects latest ten globally by report date',()=>{
 assert.equal(manufacturerTerm('씨제이푸드빌주식회사'),'씨제이푸드빌');assert.equal(manufacturerTerm('주식회사삼립'),'삼립');
 assert.throws(()=>manufacturerTerm('(주)'));
 const rows=Array.from({length:21},(_,i)=>({PRDLST_REPORT_NO:String(i),BSSH_NM:'주식회사 삼립 청주공장',PRDLST_NM:'제품'+i,PRMS_DT:'202611'+String(i+1).padStart(2,'0')}));
 rows.push({BSSH_NM:'다른 회사',PRMS_DT:'20261201'});
 const result=latest(rows,'삼립');assert.equal(result.total,21);assert.equal(result.rows.length,10);assert.equal(result.rows[0].PRMS_DT,'20261121');assert.equal(result.rows.at(-1).PRMS_DT,'20261112');
});
test('four watch cards auto-load and changing one never reloads the other three; stale response cannot replace new company',async()=>{
 class Element{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={setProperty(){}};this.value=''}append(...c){this.children.push(...c)}replaceChildren(...c){this.children=c}setAttribute(k,v){this.attrs[k]=v}}
 const host=new Element('div'),requests=[],timers=new Map();let timer=0;
 const context=vm.createContext({URLSearchParams,AbortController,Date,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},localStorage:{getItem:()=>JSON.stringify(['대상','농심','오뚜기','롯데']),setItem(){throw Error('검색 기업을 저장하면 안 됩니다.')}},document:{getElementById:()=>host,createElement:t=>new Element(t),dispatchEvent(){}},setInterval:fn=>{timers.set(++timer,fn);return timer},clearInterval:id=>timers.delete(id),fetch:(url,options)=>new Promise(resolve=>requests.push({url,options,resolve}))});
 vm.runInContext(fs.readFileSync(__dirname+'/static/product-watch.js','utf8'),context);
 assert.equal(requests.length,4);assert.deepEqual(requests.map(r=>new URL(r.url,'http://test').searchParams.get('q')),['행복모아','현대무브','주식회사삼립','씨제이푸드빌주식회사']);
 const heads=host.children.map(c=>c.children[0]),form=heads[0].children[1];form.children[0].value='대상';form.onsubmit({preventDefault(){}});
 assert.equal(requests.length,5);assert.equal(requests[0].options.signal.aborted,true);assert.equal(requests[1].options.signal.aborted,false);
 requests[0].resolve({ok:true,json:async()=>({rows:[{PRDLST_NM:'이전제품'}],total:1})});await new Promise(setImmediate);
 assert.equal(heads[0].children[2].textContent,'대상');assert.equal(host.children[0].children[1].children[0].className,'watch-wait');
 requests[4].resolve({ok:true,json:async()=>({rows:[],total:0,checkedAt:'2026-11-30T00:00:00Z'})});await new Promise(setImmediate);
 assert.equal(form.children[1].disabled,false);assert.match(host.children[0].children[1].children[0].textContent,/없습니다/);
 for(const r of requests.slice(1,4))r.resolve({ok:false,json:async()=>({error:'공식 API 조회 오류'})});await new Promise(setImmediate);
 assert.equal(timers.size,0);assert.equal(heads[1].children[3].textContent,'조회 실패');
});

test('manufacturer selection uses exact names across full results and pages independently',()=>{
 const rows=Array.from({length:27},(_,i)=>({PRDLST_REPORT_NO:String(i),BSSH_NM:i<24?'대상 주식회사':'대상식품',PRMS_DT:'202611'+String(i+1).padStart(2,'0')}));
 const all=latest(rows,'대상');assert.equal(all.total,27);assert.equal(all.manufacturers.length,2);assert.equal(all.pages,3);
 const first=latest(rows,'대상','대상 주식회사',1),second=latest(rows,'대상','대상 주식회사',2),third=latest(rows,'대상','대상 주식회사',3);
 assert.equal(first.total,24);assert.equal(second.page,2);assert.equal(third.rows.length,4);
 assert.equal(new Set([...first.rows,...second.rows,...third.rows].map(p=>p.PRDLST_REPORT_NO)).size,24);
 assert.ok([...first.rows,...second.rows,...third.rows].every(p=>p.BSSH_NM==='대상 주식회사'));
 assert.throws(()=>latest(rows,'대상','없는 회사'));assert.throws(()=>latest(rows,'대상','',-1));
});
