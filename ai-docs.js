(function(){
 const $=s=>document.querySelector(s), keyName='gci_gemini_key', model='gemini-3.5-flash-lite';
 const key=()=>localStorage.getItem(keyName)||'';
 function status(){const e=$('#gciKeyStatus');if(e)e.textContent=key()?'API key saved locally on this device.':'No API key saved.';}
 function setup(){const cv=$('#cv');if(!cv||$('#gci-ai-setup'))return;const box=document.createElement('div');box.id='gci-ai-setup';box.className='card';
 box.innerHTML='<h3>Free AI document generator</h3><p class="meta">One-time setup. Create a free Gemini API key and save it on this device. It is never committed to GitHub.</p><p><a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">Create free Gemini API key ↗</a></p><input id="gciGeminiKey" type="password" autocomplete="off" placeholder="Paste API key here" style="width:100%"><button id="gciSaveKey">Save key on this device</button><button id="gciForgetKey">Forget saved key</button><p id="gciKeyStatus" class="meta"></p><p class="meta">Your baseline CV and vacancy details are sent to Google Gemini when generating documents. Google free-tier data may be used to improve its products. Your CV stays in this browser and is not uploaded to GitHub.</p>';
 const base=cv.querySelector('.card');if(base)cv.insertBefore(box,base);else cv.prepend(box);
 $('#gciSaveKey').onclick=()=>{const v=$('#gciGeminiKey').value.trim();if(!v){alert('Paste your Gemini API key first.');return;}localStorage.setItem(keyName,v);$('#gciGeminiKey').value='';status();};
 $('#gciForgetKey').onclick=()=>{localStorage.removeItem(keyName);status();};status();}
 function dk(v){return String(v.id||v.url||v.title||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
 function store(){return d.generated_docs||(d.generated_docs={});}
  function roleFileSlug(role){
   return String(role||'Professional Role').normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/-+/g,'-').slice(0,64)||'Professional-Role';
  }
  function documentFilename(rec,type){
   const role=roleFileSlug(rec?.title||rec?.cv?.headline||rec?.cover_letter?.subject||'Professional Role');
   return 'Arsalan-Khalid-'+(type==='cv'?'CV':'Cover-Letter')+'-'+role+'.pdf';
  }
 function matchVacancy(a,v){if(!a||!v)return false;const aid=String(a.vacancy_id||a.id||'').toLowerCase(),vid=String(v.id||'').toLowerCase();if(aid&&vid&&aid===vid)return true;const au=String(a.url||'').toLowerCase(),vu=String(v.url||'').toLowerCase();if(au&&vu&&au===vu)return true;return !!a.title&&a.title===v.title&&(!a.employer||!v.employer||a.employer===v.employer);}
 function attach(){document.querySelectorAll('[data-ai-action]').forEach(b=>{if(b.textContent!=='Generate CV + Cover Letter PDFs')b.textContent='Generate CV + Cover Letter PDFs';});
 document.querySelectorAll('#joblist .card,#recent .card').forEach(card=>{const h=card.querySelector('h3');if(!h||card.querySelector('[data-gci-download]'))return;const v=(d.vacancies||[]).find(x=>x.title===h.textContent);const rec=v&&store()[dk(v)];if(!rec)return;const row=document.createElement('div');row.className='actions';row.innerHTML='<button data-gci-download="cv">Download CV (PDF)</button><button data-gci-download="cover">Download cover letter (PDF)</button>';card.appendChild(row);row.querySelector('[data-gci-download="cv"]').onclick=()=>download(rec,'cv');row.querySelector('[data-gci-download="cover"]').onclick=()=>download(rec,'cover');});document.querySelectorAll('#applist .card').forEach(card=>{const h=card.querySelector('h3');if(!h||card.querySelector('[data-gci-applied-download]'))return;const app=(d.applications||[]).find(a=>a.title===h.textContent);const v=app&&(d.vacancies||[]).find(x=>matchVacancy(app,x));const rec=v&&store()[dk(v)];if(!rec)return;const row=document.createElement('div');row.className='actions';row.dataset.gciAppliedDownload='1';row.innerHTML='<button>Download CV (PDF)</button><button>Download cover letter (PDF)</button>';card.appendChild(row);row.children[0].onclick=()=>download(rec,'cv');row.children[1].onclick=()=>download(rec,'cover');});}
 async function generate(v,b){if(!key()){show('cv');alert('Open CV Studio and save a free Gemini API key once.');return;}if(!d.baseline_cv||!d.baseline_cv.extracted_text){show('cv');alert('Import your original master CV PDF once in CV Studio first.');return;}
 const old=b.textContent;b.disabled=true;b.textContent='Generating both PDFs…';
 try{const prompt=[
'You are a senior executive recruiter and expert ATS CV strategist. Produce two genuinely tailored, polished application documents for the exact vacancy below. This is a high-stakes application: generic rewriting is not acceptable.',
'',
'SOURCE-OF-TRUTH AND INTEGRITY RULES:',
'- Use the baseline CV as the sole source for the candidate’s personal facts, employers, job titles, dates, responsibilities, achievements, education, certifications, skills, languages and work rights.',
'- Never invent, assume, embellish or imply an unsupported achievement, metric, qualification, system, industry exposure, seniority, language, licence or work authorisation.',
'- Do not convert a transferable skill into direct experience in a sector or function unless the baseline supports it. Describe transferability honestly.',
'- Preserve every substantive employment entry and its correct employer and dates. Do not silently omit older roles; shorten less relevant roles only where necessary.',
'- CRITICAL CAREER HISTORY RULE: consolidate Business Development Manager into Regional Business Manager as ONE entry dated January 2015–January 2021. Never list Business Development Manager separately. Preserve the relevant responsibilities from both periods under the consolidated Regional Business Manager entry.',
'- Do not add a date, recipient name, address, phone, email or qualification if it is absent from the source. Use a neutral placeholder only if essential.',
'',
'VACANCY ANALYSIS BEFORE WRITING:',
'- Read the complete vacancy details. Identify its real purpose, seniority, essential criteria, desirable criteria, core deliverables, technical capabilities, stakeholder expectations and ATS terminology.',
'- Map each important requirement to concrete evidence already present in the baseline CV. Prioritise the strongest and closest evidence; distinguish direct evidence from transferable evidence.',
'- Tailor the headline, profile, section headings, skills order and experience bullets to this role. Make the fit obvious in the first half-page.',
'- Reframe existing work in the employer’s language where accurate, but do not merely copy the job description or insert unsupported keywords.',
'- Replace generic duties with concise, specific, outcome-oriented bullets grounded in the source. Retain the substance and scope of the original work; do not fabricate results.',
'- Avoid repetitive bullets, vague adjectives, keyword stuffing and claims such as expert/strategic leader unless clearly supported.',
'',
'CV QUALITY REQUIREMENTS:',
'- Produce a complete, ATS-readable CV with a role-specific headline and a strong, evidence-led profile (about 70–110 words).',
'- Put the most relevant skills first. Include only skills evidenced by the baseline CV.',
'- Tailor the experience bullets individually to the vacancy, retaining factual accuracy and chronology. Use strong verbs and explain scope, controls, stakeholders, processes, products or analytical work only where supported.',
'- Preserve the full education and certification record accurately. Do not omit IBM certifications or other source credentials.',
'- Do not include a fabricated ATS keyword section. Integrate relevant exact terms naturally into truthful profile, skills and experience content.',
'- Use concise professional language, consistent tense, consistent date formatting and no first-person pronouns in the CV.',
'',
'COVER LETTER QUALITY REQUIREMENTS:',
'- Write a compelling, role-specific letter of approximately 300–400 words unless the vacancy clearly calls for a shorter format.',
'- Address the actual employer and role where the vacancy provides them. Open with a clear, credible reason for applying; do not use a generic template opening.',
'- In the body, connect 2–3 of the vacancy’s most important requirements to specific evidence from the candidate’s actual career. Explain relevance and transferable value without claiming experience the candidate does not have.',
'- Explain why this candidate is credible for this particular role and organisation using only available facts. Do not invent knowledge of the employer, personal motivation, referrals or prior contact.',
'- Avoid repeating the CV verbatim. Make the letter persuasive, natural, confident and specific, with a professional close.',
'',
'OUTPUT FORMAT: Return ONLY valid JSON with keys cv and cover_letter. No markdown fences, commentary or extra keys.',
'CV schema: {"name":"...","headline":"...","contact":"...","profile":"...","skills":["..."],"experience":[{"role":"...","employer":"...","dates":"...","bullets":["..."]}],"education":["..."],"certifications":["..."],"languages":["..."]}.',
'Cover letter schema: {"date":"...","recipient":"...","subject":"...","paragraphs":["...","...","...","..."],"closing":"Yours sincerely,","name":"Arsalan Khalid"}.',
'Before returning the JSON, silently audit every factual statement against the baseline CV, check that the vacancy-specific tailoring is substantial rather than cosmetic, check that no experience entry or credential was fabricated, and verify the consolidated Regional Business Manager dates.'
].join('\n\n')+'\n\nVACANCY DETAILS:\n'+JSON.stringify(v,null,2)+'\n\nBASELINE CV (complete extracted source text):\n'+d.baseline_cv.extracted_text.slice(0,40000);
 const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key()},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.25,maxOutputTokens:12000}})});
 const data=await res.json();if(!res.ok)throw Error(data.error?.message||('Gemini API error '+res.status));
 const raw=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');const result=JSON.parse(raw);
 if(!result.cv||!result.cover_letter)throw Error('The AI response did not contain both documents.');
 store()[dk(v)]={vacancy_id:String(v.id||v.url||v.title),title:v.title||'Vacancy',cv:result.cv,cover_letter:result.cover_letter,created_at:new Date().toISOString()};
 localStorage.setItem('gci_data',JSON.stringify(d));render();attach();alert('Both PDFs are ready. Download buttons have been added to this vacancy.');
 }catch(e){alert('Generation failed: '+e.message+'. Check your free-tier quota, API key and internet connection. Your baseline CV was not changed.');}
 finally{b.disabled=false;b.textContent=old;}}
 function download(rec,type){if(!window.jspdf||!window.jspdf.jsPDF){alert('PDF library did not load. Reload with an internet connection.');return;}const PDF=window.jspdf.jsPDF,p=new PDF({unit:'mm',format:'a4'}),m=18,w=174;let y=20;
 const text=(t,size=9,bold=false,indent=0)=>{p.setFont('helvetica',bold?'bold':'normal');p.setFontSize(size);for(const line of p.splitTextToSize(String(t||''),w-indent)){if(y>278){p.addPage();y=18;}p.text(line,m+indent,y);y+=size*.48+1.2;}};
 const section=t=>{if(y>270){p.addPage();y=18;}y+=2;p.setFont('helvetica','bold');p.setFontSize(11);p.setTextColor(26,67,95);p.text(t.toUpperCase(),m,y);y+=7;p.setTextColor(35,48,60);};
 if(type==='cv'){const c=rec.cv;p.setFont('helvetica','bold');p.setFontSize(21);p.setTextColor(16,42,64);p.text(String(c.name||'Arsalan Khalid'),m,y);y+=9;text(c.headline,10,true);text(c.contact,9);section('Professional Profile');text(c.profile,9);section('Core Skills');text((c.skills||[]).join('  •  '),9);section('Professional Experience');(c.experience||[]).forEach(e=>{text(e.role,10,true);text([e.employer,e.dates].filter(Boolean).join(' | '),9);(e.bullets||[]).forEach(x=>text('• '+x,9,false,2));y+=2;});[['Education',c.education],['Certifications & Professional Development',c.certifications],['Languages',c.languages]].forEach(([h,a])=>{if(a&&a.length){section(h);a.forEach(x=>text('• '+x,9));}});p.setProperties({title:'Arsalan Khalid CV - '+(rec.title||c.headline||'Professional Role'),author:'Arsalan Khalid',subject:'CV application document'});p.save(documentFilename(rec,'cv'));
 }else{const c=rec.cover_letter;p.setFont('helvetica','bold');p.setFontSize(19);p.setTextColor(16,42,64);p.text('Arsalan Khalid',m,y);y+=10;text(c.date||new Date().toLocaleDateString(),9);y+=3;text(c.recipient||'Hiring Manager',9);y+=5;text(c.subject||('Application for '+rec.title),10,true);y+=5;(c.paragraphs||[]).forEach(x=>{text(x,10);y+=5;});y+=3;text(c.closing||'Yours sincerely,',10);y+=8;text(c.name||'Arsalan Khalid',10,true);p.setProperties({title:'Arsalan Khalid Cover Letter - '+(rec.title||'Professional Role'),author:'Arsalan Khalid',subject:'Job application cover letter'});p.save(documentFilename(rec,'cover'));}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ai-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const v=(d.vacancies||[]).find(x=>String(x.id||x.url||x.title)===b.dataset.id);if(v)generate(v,b);},true);
 const mo=new MutationObserver(()=>{setup();attach();});mo.observe(document.body,{childList:true,subtree:true});setup();attach();
})();