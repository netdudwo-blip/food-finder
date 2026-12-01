'use strict';
(function(root){
 function money(amount){
  const value=BigInt(amount),eok=(value+50000000n)/100000000n;
  if(eok>=10000n)return (eok/10000n).toLocaleString('ko-KR')+'조 '+(eok%10000n).toLocaleString('ko-KR')+'억 원';
  return eok.toLocaleString('ko-KR')+'억 원';
 }
 if(typeof module==='object'){module.exports={money};return;}
 const doc=root.document,host=doc.getElementById('company-trends');if(!host)return;
 const panel=doc.getElementById('company-trends-panel'),buttons=[...host.querySelectorAll('[role="tab"]')];
 const node=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 let data,active='all';
 function render(){
  if(!data)return;
  const tab=data.tabs.find(t=>t.id===active);if(!tab)return;
  for(const b of buttons){const selected=b.dataset.trend===active;b.setAttribute('aria-selected',String(selected));b.classList.toggle('active',selected)}
  panel.setAttribute('aria-labelledby','company-trend-tab-'+active);panel.replaceChildren();
  const heading=node('div',null,'trend-summary');heading.append(node('h3',tab.label+' 매출 TOP 10'),node('span',data.year+'년 연간 · 확인 '+data.checkedAt,'smalllabel'));
  panel.append(heading,node('p',tab.scope,'trend-scope'),node('p',tab.basis,'trend-basis'));
  const wrap=node('div',null,'trend-table-wrap'),table=node('table',null,'trend-table');
  const caption=node('caption',data.year+'년 '+tab.label+' 기업 매출 비교');caption.className='trend-sr';table.append(caption);
  const thead=node('thead'),tr=node('tr');for(const label of ['순위','기업','연간 매출','출처'])tr.append(node('th',label));thead.append(tr);table.append(thead);
  const tbody=node('tbody');
  tab.rows.slice(0,10).forEach((r,i)=>{
   const row=node('tr'),rank=node('td',String(i+1).padStart(2,'0'),'trend-rank'),company=node('td');
   const name=r.id?node('button',r.name,'trend-company-link'):node('strong',r.name);
   if(r.id){name.type='button';name.onclick=()=>doc.dispatchEvent(new CustomEvent('foodfinder:company-trend',{detail:{id:r.id,query:r.query||r.name}}))}
   company.append(name,node('small',r.industry,'trend-industry'));if(r.note)company.append(node('small',r.note,'trend-row-note'));
   const revenue=node('td',money(r.amount),'trend-revenue');revenue.title=BigInt(r.amount).toLocaleString('ko-KR')+'원 · '+r.basis;revenue.append(node('small',r.basis,'trend-industry'));
   const source=node('td'),a=node('a','원문 ↗');a.href=r.source;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',r.name+' '+r.sourceLabel);source.append(a);
   row.append(rank,company,revenue,source);tbody.append(row);
  });table.append(tbody);wrap.append(table);panel.append(wrap,node('p','금액은 억 원 단위 반올림 표시입니다. 금액에 마우스를 올리면 정확액을 확인할 수 있습니다. 기업명을 누르면 등록된 기업정보로 이동합니다.','trend-footnote'));
 }
 buttons.forEach(b=>{b.onclick=()=>{active=b.dataset.trend;render()}});
 fetch('/static/company-trends-data.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;render()}).catch(()=>{panel.textContent='기업 트렌드 자료를 가져오지 못했습니다. 새로고침해 주세요.'});
})(globalThis);
