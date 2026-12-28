const $=s=>document.querySelector(s);
let d={vacancies:[],visa:[],cvs:[],applications:[],baseline_cv:null,hidden_vacancies:[]};
try{const old=JSON.parse(localStorage.getItem('gci_data'));if(old)d={...d,...old};}catch(e){}
if(!Array.isArray(d.applications))d.applications=[];
if(!Array.isArray(d.hidden_vacancies))d.hidden_vacancies=[];
function save(){localStorage.setItem('gci_data',JSON.stringify(d));render()}
function esc(x=''){return String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function show(id){document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==id)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.tab));
function normMatch(x){return String(x||'').normalize('NFKC').toLowerCase().replace(/https?:\/\//g,'').replace(/[?#].*$/,'').replace(/\/$/,'').replace(/[^a-z0-9]+/g,' ').trim()}
function normUrl(x){try{const u=new URL(String(x||''));return (u.hostname+u.pathname).toLowerCase().replace(/\/$/,'')}catch(e){return normMatch(x)}}
function sameVacancy(a,v){
 if(!a||!v)return false;
 const aid=normMatch(a.vacancy_id||a.id),vid=normMatch(v.id);
 if(aid&&vid&&aid===vid)return true;
 const au=normUrl(a.url),vu=normUrl(v.url);
 if(au&&vu&&au===vu)return true;
 const at=normMatch(a.title),vt=normMatch(v.title),ae=normMatch(a.employer),ve=normMatch(v.employer);
 return !!at&&at===vt&&(!ae||!ve||ae===ve);
}
function vacancyKey(v){return normMatch(v.id||v.url||v.title||'')}
function isAppliedVacancy(v){
 if(!v)return false;
 if(String(v.status||'').trim().toLowerCase()==='applied')return true;
 return d.applications.some(a=>{
  if(sameVacancy(a,v))return true;
  const at=normMatch(a.title),vt=normMatch(v.title),ae=normMatch(a.employer),ve=normMatch(v.employer);
  return !!at&&at===vt&&(!ae||!ve||ae===ve);
 });
}
function vacancyStatus(v){return String(v?.status||'Open').trim().toLowerCase().replace(/[ _-]+/g,' ')}
function vacancyFingerprint(v){
 const url=normUrl(v?.url);
 if(url)return 'url:'+url;
 return 'role:'+normMatch(v?.title)+'|'+normMatch(v?.employer);
}
function isHiddenVacancy(v){
 const status=vacancyStatus(v);
 // Only a user decision (Applied or Not interested/Rejected) removes a vacancy.
 // A job being marked Closed by research must remain visible in Vacancies.
 const userHidden=['rejected','not interested','declined'];
 if(userHidden.includes(status))return true;
 const key=vacancyFingerprint(v);
 if(d.vacancies.some(other=>other!==v&&
  userHidden.includes(vacancyStatus(other))&&
  vacancyFingerprint(other)===key))return true;
 // Older builds also stored Closed vacancies in hidden_vacancies. Ignore that
 // legacy auto-hide entry when the record itself is merely marked Closed.
 if(status==='closed')return false;
 return d.hidden_vacancies.includes(key);
}
function verifiedApplicationLink(v){
 if(!v?.url)return false;
 const proof=v?.application_verification||{};
 const access=String(v?.application_access||'').toLowerCase();
 // Never treat "verification pending", an unverified portal, or free ATS registration as a paywall.
 // Suppress a URL only when the source explicitly marks a paid subscription or jobseeker fee as required.
 if(proof.paywall===true||proof.subscription_required===true)return false;
 if(['subscription_required','paid_membership','jobseeker_fee_required'].includes(access))return false;
 return /^https:\/\//i.test(String(v.url));
}
function chromeApplyHref(raw){
 try{
  const u=new URL(raw,location.href);
  if(!/^https?:$/.test(u.protocol))return raw;
  if(!/Android/i.test(navigator.userAgent))return u.href;
  return 'intent://'+u.host+u.pathname+u.search+u.hash+
   '#Intent;scheme='+u.protocol.slice(0,-1)+
   ';action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.chrome'+
   ';S.browser_fallback_url='+encodeURIComponent(u.href)+';end';
 }catch(e){return raw}
}
function rejectVacancy(v){
 v.status='Rejected';
 const key=vacancyFingerprint(v);
 if(key&&!d.hidden_vacancies.includes(key))d.hidden_vacancies.push(key);
}
function isRejectedOrClosedVacancy(v){
 if(!v)return false;
 const hidden=new Set(['rejected','not interested','declined']);
 if(hidden.has(vacancyStatus(v)))return true;
 return d.vacancies.some(other=>{
  if(other===v||!hidden.has(vacancyStatus(other)))return false;
  return sameVacancy(other,v)||(
   !!normMatch(other.title)&&normMatch(other.title)===normMatch(v.title)&&
   (!normMatch(other.employer)||!normMatch(v.employer)||normMatch(other.employer)===normMatch(v.employer))
  );
 });
}
function appFor(v){return d.applications.find(a=>sameVacancy(a,v))}
function cvFor(v){return d.cvs.find(c=>sameVacancy(c,v)||String(c.cv_id||'')===String(v.cv_id||''))}
function card(v){const id=String(v.id||v.url||v.title||'');const app=appFor(v);return `<article class="card"><h3>${esc(v.title||'Role')}</h3><div class="meta">${esc(v.employer||'Employer')} · ${esc(v.location||v.country||'Location')}</div><p>${esc(v.summary||'')}</p><span class="pill">${esc(v.status||'Open')}</span>${v.match_score!=null?`<span class="pill">Match ${esc(v.match_score)}%</span>`:''}${v.visa_status?`<span class="pill">${esc(v.visa_status)}</span>`:''}<p class="meta">Deadline: ${esc(v.deadline||'Not verified')} · Checked: ${esc(v.checked_at||'Not stated')}</p><div class="actions">${v.url&&verifiedApplicationLink(v)?`<a class="apply-link" href="${esc(chromeApplyHref(v.url))}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Apply ↗</a>`:v.url?`<span class="meta apply-unverified" title="This application requires a paid subscription or jobseeker fee">Apply link withheld · paid application access required</span>`:''}<button data-id="${esc(id)}" data-status="Interested">Interested</button><button type="button" class="mark-applied-btn" data-id="${esc(id)}" data-mark-applied>Move to Applied</button><button data-id="${esc(id)}" data-status="Rejected">Not interested</button>${cvFor(v)?`<button data-cv="${esc(cvFor(v).cv_id||cvFor(v).vacancy_id)}">Download tailored CV (PDF)</button>`:`<button data-gci-generate="cv" data-id="${esc(id)}">Create tailored CV PDF</button>`}</div>${v.eligibility?`<p class="meta">Eligibility: ${esc(v.eligibility)}</p>`:''}${v.gaps?`<p class="meta">Gaps/transferable fit: ${esc(v.gaps)}</p>`:''}${app?`<p class="meta">Applied: ${esc(app.applied_at||'Date not set')} · Current status: ${esc(app.application_status||'Submitted')}</p>`:''}<div class="assistant-box"><b>Ask ChatGPT about this vacancy</b><p class="meta">Choose an action or write your own instruction.</p><textarea data-custom-instruction="${esc(id)}" rows="2" placeholder="Type your question or instruction here..."></textarea><button type="button" class="assistant-send" data-send-custom="${esc(id)}">Send to ChatGPT</button><div class="actions"><button data-gci-generate="cv" data-id="${esc(id)}">Create tailored CV PDF</button><button data-gci-generate="cover" data-id="${esc(id)}">Create cover letter PDF</button><button data-gci-generate="apply" data-id="${esc(id)}">Help me apply</button></div></div></article>`}
function render(){const base=$('#baselineStatus');if(base){base.innerHTML=d.baseline_cv?'<b>Baseline CV saved on this device</b><p>'+esc(d.baseline_cv.name||'Arsalan Khalid')+' · '+esc(d.baseline_cv.headline||'Original master CV')+'</p><p class="meta">Stored separately; daily reports and tailored CV imports do not change it.</p><div class="actions"><button data-baseline-print>Open / Save baseline PDF</button><button data-baseline-export>Export backup</button></div>':'<b>No baseline CV imported yet</b><p class="meta">Choose your original PDF or GCI JSON file below. It stays separate from all tailored versions.</p>';}let q=($('#q')?.value||'').toLowerCase(),f=$('#filter')?.value||'All statuses';let jobs=d.vacancies.filter(v=>!isAppliedVacancy(v)&&!isHiddenVacancy(v)&&(!q||[v.title,v.employer,v.country,v.location].join(' ').toLowerCase().includes(q))&&(f==='All statuses'||(v.status||'Open')===f));$('#joblist').innerHTML=jobs.map(card).join('')||'<p class="meta">No imported vacancies yet.</p>';$('#recent').innerHTML=jobs.slice(0,3).map(card).join('')||'<p class="meta">No research imported yet.</p>';$('#open').textContent=d.vacancies.filter(v=>!isAppliedVacancy(v)&&!isHiddenVacancy(v)).length;$('#strong').textContent=d.vacancies.filter(v=>(v.match_score||0)>=80).length;$('#appliedCount').textContent=d.applications.length;$('#visalist').innerHTML=d.visa.map(v=>`<article class="card"><h3>${esc(v.country)} · ${esc(v.route)}</h3><p>${esc(v.assessment)}</p>${v.source?`<a href="${esc(v.source)}" target="_blank">Evidence source ↗</a>`:''}</article>`).join('')||'<p class="meta">Import a report containing visa assessments.</p>';$('#applist').innerHTML=d.applications.map(a=>{const v=d.vacancies.find(x=>sameVacancy(a,x))||a;return `<article class="card"><h3>${esc(a.title||v.title)}</h3><div class="meta">${esc(a.employer||v.employer)} · ${esc(a.location||v.location||v.country)}</div><p class="meta">Applied: ${esc(a.applied_at||'Not set')} · Status: ${esc(a.application_status||'Submitted')}</p><label>Update application status <select data-appstatus="${esc(a.vacancy_id)}"><option>Submitted</option><option>Acknowledged</option><option>Assessment</option><option>Interview</option><option>Reference check</option><option>Offer</option><option>Rejected</option><option>Withdrawn</option></select></label><div class="actions">${v.url?`<a href="${esc(v.url)}" target="_blank">Vacancy ↗</a>`:''}${cvFor(v)?`<button data-cv="${esc(cvFor(v).cv_id||cvFor(v).vacancy_id)}">Tailored CV PDF</button>`:''}</div><p class="meta">Email update: ${esc(a.email_status||'Not checked')}</p><div class="assistant-box"><b>Ask about this application</b><p class="meta">Ask about interview preparation, follow-ups, application status, role requirements, visa eligibility or anything related to this opportunity.</p><textarea data-application-question="${esc(a.vacancy_id)}" rows="3" placeholder="Type your question about this application…"></textarea><div class="actions"><button data-application-ask="${esc(a.vacancy_id)}">Ask ChatGPT about this application</button></div></div></article>`}).join('')||'<p class="meta">No applied applications yet. Mark a vacancy as Applied and it will be stored here separately.</p>';d.applications.forEach(a=>{const el=document.querySelector(`[data-appstatus="${CSS.escape(String(a.vacancy_id))}"]`);if(el)el.value=a.application_status||'Submitted'});
 const apps=d.applications||[];
 const records=apps.map(a=>({a,v:d.vacancies.find(x=>String(x.id||x.url||x.title)===String(a.vacancy_id))||a}));
 const countBy=fn=>{const m={};records.forEach(({a,v})=>{const k=fn(a,v)||'Unspecified';m[k]=(m[k]||0)+1});return Object.entries(m).sort((x,y)=>y[1]-x[1]);};
 const countries=countBy((a,v)=>v.country||a.country||(a.location||'').split(/[,/]/).pop().trim());
 const roles=countBy((a,v)=>a.title||v.title||'Unspecified');
 const employers=countBy((a,v)=>a.employer||v.employer||'Unspecified');
 const statuses=countBy(a=>a.application_status||'Submitted');
 const interviews=records.filter(({a})=>['Interview','Reference check','Offer'].includes(a.application_status)).length;
 const offers=records.filter(({a})=>a.application_status==='Offer').length;
 const rejected=records.filter(({a})=>a.application_status==='Rejected').length;
 const active=records.filter(({a})=>!['Rejected','Withdrawn'].includes(a.application_status)).length;
 const last=records.map(({a})=>a.applied_at).filter(Boolean).sort().at(-1)||'—';
 const bar=items=>items.length?items.slice(0,6).map(([label,n])=>'<div class="dash-bar-row"><div class="dash-bar-label"><span>'+esc(label)+'</span><b>'+n+'</b></div><div class="dash-track"><span style="width:'+Math.max(5,n/Math.max(...items.map(x=>x[1]))*100)+'%"></span></div></div>').join(''):'<p class="meta">No application data yet.</p>';
 $('#dash-kpis').innerHTML=[['Total applications',apps.length],['Countries',countries.length],['Interviews / later',interviews],['Offers',offers]].map(([k,v])=>'<article><small>'+k+'</small><b>'+v+'</b></article>').join('');
 $('#dash-countries').innerHTML=bar(countries);
 $('#dash-roles').innerHTML=bar(roles);
 $('#dash-pipeline').innerHTML=bar(statuses);
 $('#dash-employers').innerHTML=bar(employers);
 const topCountry=countries[0],topRole=roles[0],topEmployer=employers[0];
 const conversion=apps.length?Math.round(interviews/apps.length*100):0;
 const insights=[];
 if(topCountry)insights.push('<b>Top destination:</b> '+esc(topCountry[0])+' ('+topCountry[1]+' applications).');
 if(topRole)insights.push('<b>Most applied role:</b> '+esc(topRole[0])+' ('+topRole[1]+' applications).');
 if(topEmployer)insights.push('<b>Most targeted employer:</b> '+esc(topEmployer[0])+' ('+topEmployer[1]+').');
 insights.push('<b>Interview-stage rate:</b> '+conversion+'% ('+interviews+' of '+apps.length+').');
 insights.push('<b>Active pipeline:</b> '+active+'; <b>rejected:</b> '+rejected+'; <b>last application recorded:</b> '+esc(last)+'.');
 if(!apps.length)insights.push('Start by marking a vacancy as Applied. Your dashboard will populate automatically.');
 $('#dash-insights').innerHTML='<b>Career intelligence</b><p>'+insights.join('<br>')+'</p>';
 $('#cvlist').innerHTML=d.cvs.map(v=>`<article class="card"><h3>${esc(v.role||'Tailored CV')}</h3><p>${esc(v.employer||'')} · ${esc(v.notes||v.profile||'')}</p><button data-cv="${esc(v.cv_id||v.vacancy_id)}">Open / Save PDF</button></article>`).join('')||'<p class="meta">No tailored CVs imported yet. Each report should include role-specific CV content in its cvs array.</p>'}
const REPORT_URL='./latest-report.json';
async function mergeReport(x,source='report'){
 if(!x||!Array.isArray(x.vacancies)||!Array.isArray(x.visa||[]))throw Error('Report format is invalid. Expected vacancies and visa arrays.');
 const merged=[...d.vacancies];
 let newlyAdded=0,duplicateRows=0;
 const seenInReport=[];
 x.vacancies.forEach(v=>{
  if(seenInReport.some(item=>sameVacancy(item,v)))duplicateRows++;
  else seenInReport.push(v);
  const idx=merged.findIndex(old=>sameVacancy(old,v));
  const old=idx>=0?merged[idx]:null;
  const applied=!!old&&isAppliedVacancy(old)||isAppliedVacancy(v)||d.applications.some(a=>sameVacancy(a,v));
  const hidden=!!old&&isHiddenVacancy(old)||isHiddenVacancy(v);
  const item={...old,...v,status:applied?'Applied':(hidden?'Rejected':(old?.status||v.status||'Open'))};
  if(hidden){const key=vacancyFingerprint(item);if(key&&!d.hidden_vacancies.includes(key))d.hidden_vacancies.push(key);}
  if(idx>=0)merged[idx]=item;else{merged.push(item);newlyAdded++;}
 });
 d.vacancies=merged;d.visa=x.visa||d.visa;
 // Never import CVs from the public report endpoint. Baseline and tailored CVs stay on this device.
 if(source!=='public'){
  const cm=new Map(d.cvs.map(c=>[String(c.cv_id||c.vacancy_id),c]));
  (x.cvs||[]).forEach(c=>cm.set(String(c.cv_id||c.vacancy_id),c));d.cvs=[...cm.values()];
 }
 save();show('jobs');
 const processed=(x.vacancies||[]).length;
 return {jobs:newlyAdded,processed,alreadyKnown:Math.max(0,processed-newlyAdded-duplicateRows),duplicates:duplicateRows,visa:(x.visa||[]).length};
}
async function importLatestReport(){
 const buttons=[$('#import1'),$('#import2')].filter(Boolean);buttons.forEach(b=>{b.disabled=true;b.textContent='Fetching latest report…'});
 try{
  const response=await fetch(REPORT_URL+'?t='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('The latest report is not published yet (HTTP '+response.status+').');
  const report=await response.json();const result=await mergeReport(report,'public');
  alert('Latest report fetched successfully. '+result.jobs+' genuinely new vacancies added. '+result.alreadyKnown+' were already in your list and refreshed; '+result.duplicates+' duplicate rows in the report were ignored. '+result.visa+' visa assessments imported. Your saved application statuses and private CVs were preserved.');
 }catch(err){alert('Could not fetch the latest report: '+err.message+'\\n\\nYou can still use “Import JSON file” to select a report manually.')}
 finally{buttons.forEach((b,i)=>{b.disabled=false;b.textContent=i===0?'Fetch latest report':'Fetch latest report'});}
}
function imp(){importLatestReport()}$('#import1').onclick=imp;$('#import2').onclick=imp;
$('#baselineImport').onclick=()=>$('#baselineFile').click();
$('#baselineFile').onchange=async e=>{
 try{
  const file=e.target.files&&e.target.files[0];if(!file)return;
  if(d.baseline_cv&&!confirm('Replace the saved baseline CV? Tailored CVs and applications will remain unchanged.'))return;
  let b;
  if(file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')){
   if(!window.pdfjsLib)throw Error('The PDF reader did not load. Check your internet connection and reload GCI.');
   const bytes=await file.arrayBuffer();
   const pdf=await window.pdfjsLib.getDocument({data:bytes}).promise;
   let pages=[];
   for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const tc=await page.getTextContent();pages.push(tc.items.map(x=>x.str).join(' '));}
   const extracted=pages.join('\n\n');
   if(extracted.trim().length<100)throw Error('Could not extract readable text from this PDF.');
   b={name:'Arsalan Khalid',headline:'Financial Services | Risk Management | Governance | Controls & Transformation',file_name:file.name,source:'Original master CV PDF',extracted_text:extracted,version:1,format:'PDF'};
  }else{
   const x=JSON.parse(await file.text());b=x.baseline_cv||x;
   if(!b||!Array.isArray(b.experience)||!b.name)throw Error('This is not a valid GCI baseline CV JSON file');
   b={...b,file_name:file.name,version:1,source:'Original master CV'};
  }
  d.baseline_cv=b;save();alert('Baseline CV saved on this device. Its text is available to GCI vacancy-assistant handoffs. Daily research will not overwrite it.');
 }catch(err){alert('Baseline import failed: '+err.message)}
 e.target.value='';
};
$('#file').onchange=async e=>{try{const chosen=e.target.files&&e.target.files[0];if(!chosen)return;const x=JSON.parse(await chosen.text());const result=await mergeReport(x,'local');alert('Report imported. '+result.jobs+' vacancies and '+result.visa+' visa assessments. Existing application statuses were preserved.')}catch(err){alert('Import failed: '+err.message)}e.target.value=''};

function chatgptHandoff(v,action,custom=''){
 const tasks={
  cv:'Create a complete, freshly tailored, ATS-readable CV for this vacancy using my original master CV as the immutable source of truth. DELIVERABLE REQUIREMENT: create and attach an actual downloadable PDF file; do not stop at a text response, outline, or editable text box. Preserve the original baseline CV PDF visual design, formatting, section hierarchy, typography, spacing and overall layout as closely as possible. Change headline, profile, section headings and skills order only where useful. Preserve every factual detail and keep Business Development Manager consolidated within Regional Business Manager (January 2015–January 2021). Proofread twice. Do not invent experience, metrics, qualifications or work rights. The app supplied extracted baseline text, not the original PDF design file; if you need the original PDF to faithfully reproduce its formatting, ask me to attach the original baseline CV before producing the final PDF.',
  cover:'Create a tailored, polished cover letter for this exact vacancy using only facts supported by my original master CV. DELIVERABLE REQUIREMENT: create and attach an actual downloadable PDF file, not just text in the chat or an editable text box. Use a professional visual style consistent with my baseline CV. Make it natural, specific and credible; do not invent experience or work authorisation.',
  apply:'Help me prepare an application for this exact vacancy. Assess eligibility and gaps, then prepare the CV, cover letter and likely application answers. Do not submit anything. I must review and explicitly approve the exact final application before submission.',
  custom:custom
 };
 const baseline=d.baseline_cv?.extracted_text?'\n\nORIGINAL BASELINE CV (private local copy):\n'+d.baseline_cv.extracted_text:'';
 const prompt=(tasks[action]||custom)+baseline+'\n\nVACANCY DETAILS:\n'+JSON.stringify(v,null,2)+'\n\nUse my original master CV, not a previous tailored version. If it is unavailable in this chat, ask me to attach it. Never submit an application without my explicit approval.';
 window.open('https://chatgpt.com/?q='+encodeURIComponent(prompt),'_blank','noopener');
}

document.addEventListener('click',e=>{const btn=e.target.closest('button[data-mark-applied]');if(!btn)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const v=d.vacancies.find(x=>String(x.id||x.url||x.title)===btn.dataset.id);if(!v)return;const id=String(v.id||v.url||v.title);v.status='Applied';if(!appFor(v)){d.applications.push({vacancy_id:id,title:v.title,employer:v.employer,location:v.location||v.country,applied_at:new Date().toISOString().slice(0,10),application_status:'Submitted',email_status:'Not checked'});}localStorage.setItem('gci_data',JSON.stringify(d));show('applied');render();show('applied');},true);
document.addEventListener('click',e=>{
 const ask=e.target.closest('[data-application-ask]');
 if(ask){
  const id=ask.dataset.applicationAsk;
  const a=d.applications.find(x=>String(x.vacancy_id)===id);
  const v=d.vacancies.find(x=>String(x.id||x.url||x.title)===id)||a;
  const box=document.querySelector('[data-application-question="'+CSS.escape(id)+'"]');
  const question=(box?.value||'').trim();
  if(!question){alert('Type your question first.');return;}
  const prompt='You are helping me manage this specific job application. Answer my question using the vacancy and application context below. Be practical and specific. Do not invent facts or claim to have checked my email or application portal. Do not submit anything or contact the employer. If my original master CV is needed and is not available in this chat, ask me to attach it.\\n\\nAPPLICATION RECORD:\\n'+JSON.stringify(a,null,2)+'\\n\\nVACANCY DETAILS:\\n'+JSON.stringify(v,null,2)+'\\n\\nMY QUESTION:\\n'+question;
  window.open('https://chatgpt.com/?q='+encodeURIComponent(prompt),'_blank','noopener');
  return;
 }
 const customSend=e.target.closest('[data-send-custom]');
 if(customSend){
  const id=customSend.dataset.sendCustom;
  const v=d.vacancies.find(x=>String(x.id||x.url||x.title)===id);
  const card=customSend.closest('article,.card');
  const localBox=card?.querySelector('textarea[data-custom-instruction]');
  const matchingBoxes=[...document.querySelectorAll('textarea[data-custom-instruction]')].filter(el=>el.dataset.customInstruction===id);
  const box=(localBox&&localBox.dataset.customInstruction===id)?localBox:(matchingBoxes.find(el=>el.value.trim())||matchingBoxes[0]);
  const question=(box?.value||'').trim();
  if(!question){alert('Please type your question or instruction first.');return;}
  if(!v){alert('This vacancy could not be found. Refresh the report and try again.');return;}
  chatgptHandoff(v,'custom',question);
  return;
 }
 /* Local PDF generation is handled by ai-docs.js using data-gci-generate. */if(e.target.closest('[data-baseline-print]')&&d.baseline_cv)printCV(d.baseline_cv);if(e.target.closest('[data-baseline-export]')&&d.baseline_cv){const blob=new Blob([JSON.stringify({baseline_cv:d.baseline_cv},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='GCI-Baseline-CV-Backup.json';a.click();URL.revokeObjectURL(url)}let b=e.target.closest('[data-status]');if(b){let v=d.vacancies.find(x=>String(x.id||x.url||x.title)===b.dataset.id);if(v){if(String(b.dataset.status).toLowerCase()==='rejected')rejectVacancy(v);else{v.status=b.dataset.status;d.hidden_vacancies=d.hidden_vacancies.filter(k=>k!==vacancyFingerprint(v));}if(v.status!=='Applied')d.applications=d.applications.filter(a=>String(a.vacancy_id)!==String(v.id||v.url||v.title));save();show('jobs')}}let c=e.target.closest('[data-cv]');if(c){const v=d.cvs.find(x=>String(x.cv_id||x.vacancy_id)===c.dataset.cv);if(v)printCV(v)}});
document.addEventListener('change',e=>{const id=e.target.dataset.appstatus;if(id){const a=d.applications.find(x=>String(x.vacancy_id)===id);if(a){a.application_status=e.target.value;save()}}});
function printCV(v){
 const list=x=>Array.isArray(x)?x.map(y=>typeof y==='string'?esc(y):(y.title?'<b>'+esc(y.title)+'</b> — ':'')+esc(y.description||y.detail||y.text||'')).map(x=>'<li>'+x+'</li>').join(''):'';
 const heads=v.section_headings||{};
 const heading=(key,fallback)=>esc(heads[key]||fallback);
 const exp=Array.isArray(v.experience)?v.experience.map(x=>'<section><h3>'+esc(x.role||x.title||'')+'</h3><b>'+esc(x.employer||'')+'</b><p>'+esc(x.dates||'')+'</p><ul>'+list(x.bullets||x.responsibilities||[])+'</ul></section>').join(''):'';
 const w=window.open('','_blank');if(!w){alert('Allow pop-ups for this site to create the PDF.');return}
 const name=v.name||d.baseline_cv?.name||'Arsalan Khalid';
 const contact=v.contact||d.baseline_cv?.contact||'Pakistan · English and Urdu';
 const headline=v.headline||d.baseline_cv?.headline||'Banking | Risk Governance | Transformation';
 const keywords=Array.isArray(v.ats_keywords)?v.ats_keywords.join(', '):(Array.isArray(v.keywords)?v.keywords.join(', '):'');
 w.onload=()=>setTimeout(()=>w.print(),350);
 w.document.write('<!doctype html><html><head><title>'+esc(headline)+'</title><style>body{font:11pt Arial,sans-serif;color:#172b3a;line-height:1.4;max-width:800px;margin:35px auto;padding:0 28px}h1{font-size:23pt;margin-bottom:3px}h2{font-size:13pt;border-bottom:1px solid #9aaab5;padding-bottom:4px;margin-top:20px}h3{font-size:12pt;margin-bottom:2px}p{margin:4px 0}li{margin:3px 0}@media print{body{margin:15mm auto}}</style></head><body><h1>'+esc(name)+'</h1><p><b>'+esc(headline)+'</b></p><p>'+esc(contact)+'</p><h2>'+heading('profile','Professional Profile')+'</h2><p>'+esc(v.profile||v.summary||'')+'</p><h2>'+heading('skills','Core Skills')+'</h2><ul>'+list(v.skills||[])+'</ul><h2>'+heading('experience','Professional Experience')+'</h2>'+exp+(Array.isArray(v.achievements)&&v.achievements.length?'<h2>'+heading('achievements','Selected Achievements')+'</h2><ul>'+list(v.achievements)+'</ul>':'')+'<h2>'+heading('education','Education')+'</h2><ul>'+list(v.education||[])+'</ul><h2>'+heading('certifications','Certifications & Professional Development')+'</h2><ul>'+list(v.certifications||[])+'</ul>'+(Array.isArray(v.languages)&&v.languages.length?'<h2>'+heading('languages','Languages')+'</h2><ul>'+list(v.languages)+'</ul>':'')+(keywords?'<h2>'+heading('keywords','Role Keywords')+'</h2><p>'+esc(keywords)+'</p>':'')+'</body></html>');
 w.document.close()
}
$('#q').oninput=render;$('#filter').onchange=render;
let gciInstallPrompt=null;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();gciInstallPrompt=e;const b=$('#installApp');if(b){b.textContent='Install GCI';b.classList.add('install-ready')}});
 addEventListener('appinstalled',()=>{gciInstallPrompt=null;const b=$('#installApp');if(b)b.textContent='GCI installed'});
 $('#installApp')?.addEventListener('click',async()=>{
  if(gciInstallPrompt){gciInstallPrompt.prompt();const choice=await gciInstallPrompt.userChoice;gciInstallPrompt=null;const b=$('#installApp');if(b)b.textContent=choice?.outcome==='accepted'?'GCI installed':'Install GCI';}
  else alert('To install GCI in Chrome: open this page in Google Chrome, tap the three-dot menu, then choose Install app or Add to Home screen. If neither option appears, update Chrome and reload this page.');
 });
 if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));render();