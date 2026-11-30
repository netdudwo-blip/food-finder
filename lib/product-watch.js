'use strict';
// Corporate markers and spacing differ across manufacturing reports.
function manufacturerTerm(value){
 const q=String(value||'').trim();
 if(q.length<2||q.length>80)throw Object.assign(Error('제조사명은 2~80자로 입력하세요.'),{status:400});
 const term=q.replace(/주식회사|㈜|\(주\)|\s+/g,'');
 if(term.length<2)throw Object.assign(Error('법인 표시를 제외한 제조사명을 입력하세요.'),{status:400});
 return term;
}
function latest(rows,term){
 const matching=rows.filter(p=>String(p.BSSH_NM||'').replace(/주식회사|㈜|\(주\)|\s+/g,'').includes(term));
 const selected=require('../static/result-page')(matching,{page:1,size:10,sort:'date'});
 const fields=['PRDLST_NM','BSSH_NM','PRDLST_REPORT_NO','LCNS_NO','PRDLST_DCNM','PRMS_DT'];
 return {total:selected.total,rows:selected.rows.map(p=>Object.fromEntries(fields.map(k=>[k,p[k]])))};
}
module.exports={manufacturerTerm,latest};
