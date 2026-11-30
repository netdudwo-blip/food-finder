'use strict';
(()=>{
 const host=document.getElementById('product-watch-grid');if(!host)return;
 const defaults=['행복모아','현대무브','주식회사삼립','씨제이푸드빌주식회사'];
 const storageKey='food-finder-product-watch-v1';
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 let saved;try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const names=Array.isArray(saved)&&saved.length===4&&saved.every(x=>typeof x==='string'&&x.trim().length>=2&&x.length<=80)?saved:defaults.slice();
 function persist(){try{localStorage.setItem(storageKey,JSON.stringify(names))}catch{}}
 function date(value){const t=String(value||'').replace(/\D/g,'');return t.length===8?t.slice(0,4)+'.'+t.slice(4,6)+'.'+t.slice(6):'보고일자 미제공'}
 const cards=[];
 for(let index=0;index<4;index++){
  const card=node('article',null,'watch-card'),head=node('header',null,'watch-card-head');
  head.append(node('span','관심 제조사 '+(index+1),'watch-label'));
  const form=node('form',null,'watch-form'),input=node('input');input.type='search';input.value=names[index];input.maxLength=80;input.minLength=2;input.required=true;input.setAttribute('aria-label','관심 제조사 '+(index+1)+' 이름');
  const submit=node('button','검색');submit.type='submit';form.append(input,submit);
  const title=node('h3',names[index]),status=node('p','조회 준비 중','watch-status');status.setAttribute('role','status');
  const filterLabel=node('label','세부 제조사·공장','watch-filter'),filter=node('select');filter.setAttribute('aria-label','관심 제조사 '+(index+1)+' 세부 제조사');filter.disabled=true;filter.append(node('option','전체 제조사'));filter.children[0].value='';filterLabel.append(filter);
  head.append(form,title,status,filterLabel);const list=node('ol',null,'watch-list'),foot=node('p',null,'watch-updated');
  const pager=node('nav',null,'watch-pager');pager.setAttribute('aria-label','관심 제조사 '+(index+1)+' 제품 페이지');
  card.append(head,list,foot,pager);host.append(card);
  const state={card,input,submit,title,status,list,foot,id:0,controller:null,timer:null,query:names[index]};cards.push(state);
  async function load(query,manufacturer="",wantedPage=1){
   query=query.trim();if(query.length<2||query.length>80){status.textContent='제조사명을 2~80자로 입력하세요.';return}
   pager.replaceChildren();
   const id=++state.id;state.controller?.abort();clearInterval(state.timer);state.controller=new AbortController();
   state.query=query;names[index]=query;persist();title.textContent=manufacturer||query;
   if(!manufacturer){filter.replaceChildren();const all=node('option','전체 제조사');all.value='';filter.append(all);filter.value=''}filter.disabled=true;list.replaceChildren();foot.textContent='';
   card.setAttribute('aria-busy','true');submit.disabled=true;submit.textContent='조회 중';
   const started=Date.now();status.textContent='데이터를 가져오는 중 · 0초';
   const loading=node('li',null,'watch-wait'),spinner=node('span',null,'ios-spinner');spinner.setAttribute('aria-hidden','true');
   for(let i=0;i<12;i++){const spoke=node('i');spoke.style.setProperty('--spoke',i);spinner.append(spoke)}
   loading.append(spinner,node('span','최신 보고 제품을 확인하고 있습니다.'));list.append(loading);
   state.timer=setInterval(()=>{if(id===state.id)status.textContent='데이터를 가져오는 중 · '+Math.floor((Date.now()-started)/1000)+'초'},1000);
   try{
    const response=await fetch('/api/product-watch?'+new URLSearchParams({q:query,manufacturer,page:String(wantedPage)}),{signal:state.controller.signal});
    const data=await response.json();if(!response.ok)throw Error(data.error||'조회에 실패했습니다.');if(id!==state.id)return;
    if(!Array.isArray(data.rows))throw Error('제품 응답을 확인할 수 없습니다.');
    filter.replaceChildren();const all=node('option','전체 제조사');all.value='';filter.append(all);
    for(const name of data.manufacturers||[]){const option=node('option',name);option.value=name;filter.append(option)}filter.value=manufacturer;filter.disabled=!(data.manufacturers?.length);
    list.replaceChildren();status.textContent=(manufacturer?'선택 제조사':'전체 제조사')+' · 보고일자 최신순 · '+data.rows.length+'개 / '+Number(data.total||0).toLocaleString('ko-KR')+'건';
    if(!data.rows.length)list.append(node('li','일치하는 제조사 제품이 없습니다. 회사명 일부로 다시 검색해 주세요.','watch-empty'));
    data.rows.slice(0,10).forEach((p,i)=>{
     const li=node('li'),button=node('button',null,'watch-product');button.type='button';
     const content=node('span',null,'watch-product-info');content.append(node('strong',p.PRDLST_NM||'제품명 미제공'),node('small',(p.BSSH_NM||'제조사 미제공')+' · '+date(p.PRMS_DT)));
     button.append(node('span',String(i+1).padStart(2,'0'),'watch-number'),content);button.onclick=()=>document.dispatchEvent(new CustomEvent('foodfinder:watch-product',{detail:{...p}}));li.append(button);list.append(li);
    });
    const current=data.page||1,pages=data.pages||1;
    if(data.rows.length){const previous=node('button','이전'),next=node('button','다음');previous.type=next.type='button';previous.disabled=current<=1;next.disabled=current>=pages;previous.onclick=()=>load(state.query,filter.value,current-1);next.onclick=()=>load(state.query,filter.value,current+1);pager.append(previous,node('span',current+' / '+pages),next)}
    foot.textContent=(data.checkedAt?'자료 확인 '+new Date(data.checkedAt).toLocaleString('ko-KR'):'확인 시각 미제공')+(data.stale?' · 저장 결과 표시 중, 서버 갱신 중':'');
   }catch(e){if(id!==state.id)return;list.replaceChildren();if(e.name!=='AbortError'){status.textContent='조회 실패';list.append(node('li',e.message+' 다시 검색을 눌러 재시도하세요.','watch-empty'))}}
   finally{if(id===state.id){clearInterval(state.timer);card.setAttribute('aria-busy','false');submit.disabled=false;submit.textContent='검색'}}
  }
  form.onsubmit=e=>{e.preventDefault();load(input.value)};filter.onchange=()=>load(state.query,filter.value);state.load=load;
 }
 // First visit always starts all four; later searches are isolated to their own card.
 cards.forEach(s=>s.load(s.query));
})();
