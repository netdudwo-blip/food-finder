'use strict';
// Official reusable dataset 3073978. Never infer missing quarters/months.
const PORTAL='https://www.data.go.kr/data/3073978/fileData.do';
const clean=s=>s.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/g,' ').replace(/\uFEFF/g,'').trim();
function parse(html){
 const rows=[...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>[...m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>clean(c[1])));
 const headers=rows.find(r=>r[0]==='품목');if(!headers)throw Error('공식 표 형식 변경');
 const columns=headers.map((h,i)=>{const m=h.match(/^(\d{4})_([1-4])분기$/);return m?{i,date:m[1]+'-Q'+m[2]}:null}).filter(Boolean);
 return ['에틸렌','나프타'].map(name=>{
  const row=rows.find(r=>r[0]===name);if(!row)throw Error('필수 종목 누락');
  const quarterly=columns.flatMap(c=>{const raw=(row[c.i]||'').replaceAll(',','');return /^\d+(?:\.\d+)?$/.test(raw)&&Number(raw)>0?[[c.date,Number(raw)]]:[]}).sort((a,b)=>a[0].localeCompare(b[0]));
  if(!quarterly.length)throw Error('공식 수치 없음');
  const years=[...new Set(quarterly.map(p=>p[0].slice(0,4)))];
  const annual=years.flatMap(year=>{const q=quarterly.filter(p=>p[0].startsWith(year));return q.length===4?[[year,Math.round(q.reduce((s,p)=>s+p[1],0)/4*100)/100]]:[]});
  return {name,quarterly,annual};
 });
}
function card(series,checkedAt){return {id:'materials',title:'에틸렌·나프타 가격',unit:'USD/톤',type:'line',source:'산업통상부 · 공공데이터포털',url:PORTAL,checkedAt,modes:['quarterly','annual'],defaultMode:'quarterly',note:'공식 분기별 가격. 연간은 4개 분기가 모두 있는 해의 단순평균(자체 계산)이며 월간값은 제공하지 않습니다. 공개 원본 갱신을 하루마다 재확인합니다. 나프타·에틸렌의 거래 기준은 원문을 확인하세요.',series};}
function create({fetcher=fetch,now=Date.now,seed=require('../static/market-data.json').cards.find(c=>c.id==='materials')}={}){
 let saved=seed,pending,checked=0,retryAt=0;const day=86400000;
 async function refresh(){
  const signal=AbortSignal.timeout(12000);
  const page=await fetcher(PORTAL,{signal});if(!page.ok)throw Error('공식 목록 조회 실패');
  const html=await page.text(),id=html.match(/id="publicDataDetailPk"[^>]*value="(uddi:[\w-]+)"/)?.[1];
  if(!id)throw Error('공식 파일 식별자 변경');
  const result=await fetcher('https://www.data.go.kr/tcs/dss/selectHistAndCsvData.do',{method:'POST',signal,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({publicDataPk:'3073978',publicDataDetailPk:id})});
  if(!result.ok)throw Error('공식 표 조회 실패');
  const next=card(parse(await result.text()),new Date(now()).toISOString().slice(0,10));
  // An incomplete preview must not silently replace a longer last-good history.
  if(saved?.series?.some(s=>{const n=next.series.find(v=>v.name===s.name);return n.quarterly.at(-1)[0]<s.quarterly.at(-1)[0]}))throw Error('공식 자료 기간 역행');
  saved=next;checked=now();return saved;
 }
 function start(){if(!pending&&now()>=retryAt)pending=refresh().catch(()=>{retryAt=now()+300000}).finally(()=>{pending=null});return pending;}
 async function get(){if(!saved?.series?.length){await start();if(!saved?.series?.length)throw Error('원자재 공식 자료 조회 지연');}else if(now()-checked>=day)start();return {...saved,refreshPending:!!pending,lastSuccessfulCheck:checked?new Date(checked).toISOString():null};}
 return {get};
}
module.exports={parse,card,create};
