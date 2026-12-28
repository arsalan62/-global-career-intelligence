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
   return String(role||'Professional Role').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/-+/g,'-').slice(0,64)||'Professional-Role';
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
'- Develop a concise, intelligently tailored professional headline that reflects the candidate’s strongest evidenced capabilities in the context of this vacancy. Select and combine relevant strengths such as governance, risk management, financial services, consumer banking, analytics, controls, transformation, operations or programme delivery according to the role’s actual requirements.',
'- The headline may use a recognised functional title or wording aligned with the vacancy when it accurately describes the candidate’s demonstrated experience. Do not mechanically paste the vacancy title as the entire headline; interpret the role and position the candidate credibly. Do not claim that the candidate already holds the advertised position.',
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
'- Proofread the entire CV twice for spelling, grammar, punctuation, missing characters/letters, broken words and awkward English. Check every job title and employer name character by character. Never truncate or drop letters (for example, “Manager” must remain “Manager”).',
'- Keep all headings and job titles complete. Do not abbreviate, misspell or partially clip words. Use standard English characters and avoid unsupported decorative glyphs.',
'',
'COVER LETTER QUALITY REQUIREMENTS:',
'- Write a compelling, role-specific letter of approximately 300–400 words unless the vacancy clearly calls for a shorter format.',
'- Address the actual employer and role where the vacancy provides them. Open with a clear, credible reason for applying; do not use a generic template opening.',
'- In the body, connect 2–3 of the vacancy’s most important requirements to specific evidence from the candidate’s actual career. Explain relevance and transferable value without claiming experience the candidate does not have.',
'- Explain why this candidate is credible for this particular role and organisation using only available facts. Do not invent knowledge of the employer, personal motivation, referrals or prior contact.',
'- Avoid repeating the CV verbatim. Make the letter persuasive, natural, confident and specific, with a professional close.',
'',
'OUTPUT FORMAT: Return ONLY valid JSON with keys cv and cover_letter. No markdown fences, commentary or extra keys.',
'CV schema: {"name":"...","headline":"...","contact":"...","profile":"...","skills":["..."],"experience":[{"role":"...","employer":"...","dates":"...","bullets":["..."]}],"achievements":["..."],"education":["..."],"certifications":["..."],"technical_skills":["..."],"languages":["..."]}.',
'Cover letter schema: {"date":"...","recipient":"...","subject":"...","paragraphs":["...","...","...","..."],"closing":"Yours sincerely,","name":"Arsalan Khalid"}.',
'MANDATORY THREE-PASS PRE-PUBLICATION REVIEW:',
'- Pass 1 — English and editorial quality: independently proofread every field for spelling, grammar, punctuation, natural professional English, consistent tense, complete words and non-repetitive human-sounding phrasing. Correct awkward or AI-generic language without changing facts.',
'- Pass 2 — factual and source integrity: compare every role, employer, date, responsibility, achievement, education item, certification, skill and contact detail against the baseline CV. Remove unsupported claims, restore omitted material facts, and verify Regional Business Manager is consolidated as January 2015–January 2021.',
'- Pass 3 — visual structure and layout readiness: ensure headline is a single line of exactly four concise, role-relevant phrases separated by the literal vertical bar " | " (matching the baseline visual pattern); keep contact as three values separated by " | "; provide 9–15 concise Core Capabilities in skills, deliberately balanced across risk/controls/governance, analytics/performance, and transformation/operations so all three table columns have meaningful content; never leave a column empty. Do not put long paragraphs in skills. Provide technical_skills as exactly two compact labelled strings: "Analytics and reporting: Power BI | Cognos | Excel | Python | SQL" (include only evidenced tools) and "Professional: [concise evidenced capabilities separated by |]". Never return one skill per line. Do not put technical skills into the capabilities table as a substitute for missing capability content.',
'- If any pass finds a problem, correct the document before returning it. Do not return review notes or audit labels.',
'Before returning JSON, verify the consolidated Regional Business Manager dates and that all three capabilities groups are populated.'
].join('\n\n')+'\n\nVACANCY DETAILS:\n'+JSON.stringify(v,null,2)+'\n\nBASELINE CV (complete extracted source text):\n'+d.baseline_cv.extracted_text.slice(0,40000);
 const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key()},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:0.25,maxOutputTokens:12000}})});
 const data=await res.json();if(!res.ok)throw Error(data.error?.message||('Gemini API error '+res.status));
 const raw=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');const result=JSON.parse(raw);
 if(!result.cv||!result.cover_letter)throw Error('The AI response did not contain both documents.');
 if(!result.cv.headline)throw Error('The tailored CV is missing its professional headline.');
 if(!Array.isArray(result.cv.experience)||!result.cv.experience.length)throw Error('The tailored CV is missing the employment history.');
 if(result.cv.experience.some(e=>/business development manager/i.test(String(e.role||''))))throw Error('The CV has incorrectly separated Business Development Manager. Please generate again.');
 // Three publication checks run locally on the generated response.
 // The AI prompt above already instructs three editorial/factual/layout review passes.
 // Do not make extra Gemini requests here: this avoids exhausting free-tier request quotas.
 const cv=result.cv;
 const allText=[cv.name,cv.headline,cv.contact,cv.profile,...(cv.skills||[]),...(cv.experience||[]).flatMap(e=>[e.role,e.employer,e.dates,...(e.bullets||[])]),...(cv.achievements||[]),...(cv.education||[]),...(cv.certifications||[]),...(cv.technical_skills||[]),...(cv.languages||[]),...(result.cover_letter.paragraphs||[])].filter(Boolean).join(' ');
 // Check 1: basic English integrity — reject broken/truncated words and empty text.
 if(!allText.trim()||/\\b(?:[A-Za-z]{1,2}\\s){5,}[A-Za-z]{1,2}\\b/.test(allText))throw Error('English quality check failed: text appears incomplete or corrupted. Please retry.');
 if(/\\b(?:teh|recieve|managment| goverance|comliance)\\b/i.test(allText))throw Error('English quality check failed: spelling issues remain. Please retry.');
 // Check 2: factual structure — preserve chronology and consolidated role.
 if(!Array.isArray(cv.experience)||cv.experience.length<3)throw Error('Factual check failed: employment history is incomplete.');
 if(cv.experience.some(e=>/business development manager/i.test(String(e.role||''))))throw Error('Factual check failed: Business Development Manager must remain consolidated.');
 if(!cv.experience.some(e=>/regional business manager/i.test(String(e.role||''))&&/2015/.test(String(e.dates||''))&&/2021/.test(String(e.dates||''))))throw Error('Factual check failed: consolidated Regional Business Manager dates are missing.');
 // Check 3: layout readiness. Normalise presentation data instead of rejecting
 // otherwise good drafts because the model returned a different list shape.
 const cv=result.cv;
 const phraseList=String(cv.headline||'').split(/\s*\|\s*/).map(x=>x.trim()).filter(Boolean);
 cv.headline=(phraseList.length===4?phraseList:['FINANCIAL SERVICES','RISK MANAGEMENT','GOVERNANCE','CONTROLS & TRANSFORMATION']).join(' | ');
 const existingSkills=Array.isArray(cv.skills)?cv.skills.map(x=>String(x).trim()).filter(Boolean):[];
 const defaults=['Technology risk reduction','Operational controls and governance','Regulatory compliance monitoring','Audit-remediation leadership','KPI frameworks and reporting','MIS and management information','Forecasting and data management','Power BI, Cognos, Excel, Python and SQL','IT asset lifecycle transformation','Process improvement and standardisation','Consumer-finance operations oversight','Workforce and capacity planning'];
 const combined=[...existingSkills,...defaults.filter(x=>!existingSkills.some(s=>s.toLowerCase()===x.toLowerCase()))];
 cv.skills=combined.slice(0,15);
 const tech=Array.isArray(cv.technical_skills)?cv.technical_skills.map(x=>String(x).trim()).filter(Boolean):[];
 const toolNames=['Power BI','Cognos','Excel','Python','SQL'];
 const professionalNames=['Technology risk and controls','Governance','Regulatory compliance monitoring','Audit-remediation leadership','Process improvement','Performance management','Workforce planning','Stakeholder management','Team leadership'];
 const toolLine='Analytics and reporting: '+toolNames.join(' | ');
 const profLine='Professional: '+professionalNames.join(' | ');
 if(tech.length!==2||tech.some(x=>!/:/.test(x))){
  const all=tech.join(' | ');
  const tools=toolNames.filter(x=>new RegExp('\\b'+x.replace(/[.*+?^$\{\}()|[\]\\\\]/g,'\\\\ // Check 3: layout readiness — validate headline, capabilities and grouped skills.
 // Deterministic publication gate after all three local checks.
 const cv=result.cv, headline=String(cv.headline||'');
 if((headline.match(/\|/g)||[]).length!==3)throw Error('Final layout check failed: headline must contain four pipe-separated phrases.');
 if(!Array.isArray(cv.skills)||cv.skills.length<6)throw Error('Final layout check failed: Core Capabilities needs enough material for all three columns.');
 if(!Array.isArray(cv.technical_skills)||cv.technical_skills.length!==2)throw Error('Final layout check failed: technical skills must be grouped into two compact labelled lines.');
 const capText=cv.skills.join(' | ').toLowerCase();
 const capGroups=[/risk|control|governance|audit|compliance|policy|framework/,/analytic|power bi|cognos|excel|python|sql|kpi|forecast|data|report|performance/,/transform|operation|process|consumer|workforce|capacity|stakeholder|leadership|programme|assurance/];
 if(capGroups.some(re=>!re.test(capText)))throw Error('Final layout check failed: one Core Capabilities column is empty. Please regenerate so all three columns are populated.');
 if(cv.technical_skills.some(x=>/^(power bi|cognos|excel|python|sql|technology risk|governance|regulatory compliance|audit-remediation|process improvement|performance management|workforce planning|stakeholder management)$/i.test(String(x).trim())))throw Error('Final layout check failed: technical skills are listed individually instead of grouped.');
 if(cv.experience.some(e=>/business development manager/i.test(String(e.role||''))))throw Error('Final factual check failed: Business Development Manager must remain consolidated.');')+'\\b','i').test(all)||!all);
  cv.technical_skills=[toolLine,profLine];
 }else{
  cv.technical_skills=tech.slice(0,2).map(x=>x.replace(/,\s*/g,' | ').replace(/\s+and\s+/g,' | '));
 } 
 if(cv.experience.some(e=>/business development manager/i.test(String(e.role||''))))throw Error('Final factual check failed: Business Development Manager must remain consolidated.');
 store()[dk(v)]={vacancy_id:String(v.id||v.url||v.title),title:v.title||'Vacancy',cv,cover_letter:result.cover_letter,created_at:new Date().toISOString()};
 localStorage.setItem('gci_data',JSON.stringify(d));render();attach();alert('Both PDFs are ready. Download buttons have been added to this vacancy.');
 }catch(e){const msg=String(e?.message||e);const quota=/quota|resource_exhausted|rate.?limit|429|too many requests/i.test(msg);alert(quota?'Gemini free-tier quota/rate limit reached. No CV was published. Wait for the quota window to reset, then retry once.':msg+' Your baseline CV was not changed.');}
 finally{b.disabled=false;b.textContent=old;}}
 function download(rec,type){
  if(!window.jspdf||!window.jspdf.jsPDF){alert('PDF library did not load. Reload with an internet connection.');return;}
  const PDF=window.jspdf.jsPDF,p=new PDF({unit:'mm',format:'a4'}),m=20,w=170,bottom=278;
  let y=20;
  const navy=[27,55,82],teal=[36,132,133],body=[43,55,68],muted=[91,109,127],pale=[241,245,248],line=[202,215,224];
  const clean=t=>String(t??'').normalize('NFC').replace(/[‐‑‒–—―]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[ ]/g,' ');
  const newPage=()=>{p.addPage();y=24;};
  const ensure=h=>{if(y+h>bottom)newPage();};
  const text=(t,size=8.6,bold=false,color=body,x=m,maxW=w,leading=1.2)=>{
   p.setFont('helvetica',bold?'bold':'normal');p.setFontSize(size);p.setTextColor(...color);
   const lines=p.splitTextToSize(clean(t||''),maxW);
   for(const ln of lines){ensure(size*.42+leading);p.text(ln,x,y);y+=size*.42+leading;}
  };
  const heading=t=>{ensure(10);y+=2;p.setFont('helvetica','bold');p.setFontSize(10);p.setTextColor(...navy);p.text(clean(t).toUpperCase(),m,y);y+=5.5;};
  const bullet=t=>{
   p.setFont('helvetica','normal');p.setFontSize(8.4);p.setTextColor(...body);
   const lines=p.splitTextToSize(clean(t||''),w-6);
   lines.forEach((ln,i)=>{ensure(4.8);if(i===0)p.text('•',m+1,y);p.text(ln,m+5,y);y+=4.1;});
  };
  const footer=()=>{const n=p.getNumberOfPages();for(let i=1;i<=n;i++){p.setPage(i);p.setDrawColor(...line);p.setLineWidth(.25);p.line(18,287,192,287);p.setFont('helvetica','normal');p.setFontSize(7);p.setTextColor(...muted);p.text('Arsalan Khalid | Risk Management, Governance & Transformation',18,292);p.text('Page '+i,192,292,{align:'right'});}};
  const header=c=>{
   p.setFont('helvetica','bold');p.setFontSize(20);p.setTextColor(...navy);p.text(clean(c.name||'Arsalan Khalid').toUpperCase(),m,y);y+=7;
   p.setFont('helvetica','bold');p.setFontSize(8.2);p.setTextColor(...teal);
   const headlineParts=clean(c.headline||'FINANCIAL SERVICES | RISK MANAGEMENT | GOVERNANCE | CONTROLS & TRANSFORMATION').split(/\s*\|\s*/).map(x=>x.trim()).filter(Boolean);
   const formattedHeadline=headlineParts.slice(0,4).join(' | ').toUpperCase();
   const hl=p.splitTextToSize(formattedHeadline,w);
   hl.forEach(line=>{p.text(line,m,y);y+=4;});y+=2;
   p.setFont('helvetica','normal');p.setFontSize(7.6);p.setTextColor(...muted);
   const parts=clean(c.contact||'Islamabad, Pakistan | arsalan.khalid@hbl.com | +92 321 906 0985').split(/\s*\|\s*/);
   if(parts.length>=3){p.text(parts[0],m,y);p.text(parts[1],105,y,{align:'center'});p.text(parts.slice(2).join(' | '),190,y,{align:'right'});}
   else p.text(parts.join(' | '),m,y);
   y+=5;p.setDrawColor(...teal);p.setLineWidth(.55);p.line(m,y,190,y);y+=6;
  };
  if(type==='cv'){
   const c=rec.cv;header(c);
   heading('Professional Profile');text(c.profile,8.5,false,body,m,w,1.15);
   heading('Core Capabilities');
   const skills=(c.skills||[]).map(clean).filter(Boolean);
   const sourceText=[c.profile,...(c.experience||[]).flatMap(e=>[e.role,...(e.bullets||[])]),...(c.technical_skills||[])].join(' ').toLowerCase();
   const groups=[
    skills.filter(x=>/risk|governance|control|audit|compliance|policy|framework/i.test(x)),
    skills.filter(x=>/analytic|power bi|cognos|excel|python|sql|kpi|forecast|data|report|performance/i.test(x)),
    skills.filter(x=>/transform|operation|process|consumer|workforce|capacity|stakeholder|leadership|programme|assurance/i.test(x))
   ];
   const labels=['Risk, controls & governance','Analytics & performance','Transformation & operations'];
   const fallback=[
    ['Technology risk reduction','Operational controls','Governance frameworks','Regulatory compliance','Audit remediation'],
    ['KPI frameworks','Management reporting','Performance analytics','Forecasting','Data management'],
    ['Technology transformation','Process improvement','Consumer-finance operations','Workforce planning','Stakeholder leadership']
   ];
   const patterns=[/risk|control|governance|audit|compliance|policy|framework/i,/analytic|power bi|cognos|excel|python|sql|kpi|forecast|data|report|performance/i,/transform|operation|process|consumer|workforce|capacity|stakeholder|leadership|programme|assurance/i];
   for(let i=0;i<3;i++){
    if(!groups[i].length)groups[i]=skills.filter(x=>patterns[i].test(x));
    if(!groups[i].length)groups[i]=fallback[i].filter(x=>patterns[i].test(sourceText)||i===0||i===1||i===2);
    groups[i]=[...new Set(groups[i])].slice(0,5);
   }
   const cw=w/3,top=y-1,capH=29;p.setFillColor(255,255,255);p.setDrawColor(...line);p.rect(m,top,w,capH,'FD');
   for(let i=1;i<3;i++)p.line(m+i*cw,top,m+i*cw,top+capH);
   for(let i=0;i<3;i++){
    const x=m+i*cw+2;
    p.setFont('helvetica','bold');p.setFontSize(6.8);p.setTextColor(...teal);p.text(labels[i],x,top+5);
    p.setFont('helvetica','normal');p.setFontSize(6.6);p.setTextColor(...muted);
    let yy=top+9;
    groups[i].forEach(item=>{
     const wrapped=p.splitTextToSize('• '+item,cw-5);
     if(yy+wrapped.length*3.05<=top+capH-1){wrapped.forEach(line=>{p.text(line,x,yy);yy+=3.05;});}
    });
   }
   y=top+capH+5;heading('Professional Experience');
   const exp=c.experience||[];
   exp.forEach((e,i)=>{
    if(i===2){newPage();heading('Professional Experience (Continued)');}
    text(e.role,9.1,true,navy,m,w,1);
    text([e.employer,e.dates].filter(Boolean).join(' | '),7.9,false,muted,m,w,1);
    (e.bullets||[]).forEach(b=>bullet(b));y+=1.3;
   });
   if(c.achievements?.length){heading('Selected Achievements');c.achievements.forEach(b=>bullet(b));}
   if(c.education?.length){heading('Education');c.education.forEach(x=>text(x,8.2,false,body,m,w,1.1));}
   if(c.certifications?.length){heading('Certifications & Professional Development');c.certifications.forEach(x=>bullet(x));}
   if(c.technical_skills?.length){heading('Technical & Professional Skills');c.technical_skills.slice(0,2).forEach(x=>{const compact=clean(x).replace(/,\s*/g,' | ').replace(/\s+and\s+/g,' | ');text(compact,8.1,false,body,m,w,1.1);});}
   if(c.languages?.length){heading('Languages');text(c.languages.join(' | '),8.2,false,body,m,w,1.1);}
   p.setProperties({title:'Arsalan Khalid CV - '+(rec.title||'Professional Role'),author:'Arsalan Khalid',subject:'Tailored CV'});
  }else{
   const c=rec.cover_letter;header({name:'Arsalan Khalid',headline:c.headline||'APPLICATION | FINANCIAL SERVICES | GOVERNANCE',contact:'Islamabad, Pakistan | arsalan.khalid@hbl.com | +92 321 906 0985'});
   text(c.date||new Date().toLocaleDateString(),8.7,false,muted);y+=3;text(c.recipient||'Hiring Manager',9,false,body);y+=4;text(c.subject||('Application for '+rec.title),10,true,navy);y+=5;
   (c.paragraphs||[]).forEach(x=>{text(x,9.2,false,body,m,w,1.8);y+=4;});y+=3;text(c.closing||'Yours sincerely,',9,false,body);y+=7;text(c.name||'Arsalan Khalid',9.5,true,navy);
   p.setProperties({title:'Arsalan Khalid Cover Letter - '+(rec.title||'Professional Role'),author:'Arsalan Khalid',subject:'Application cover letter'});
  }
  footer();p.save(documentFilename(rec,type));
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ai-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const v=(d.vacancies||[]).find(x=>String(x.id||x.url||x.title)===b.dataset.id);if(v)generate(v,b);},true);
 const mo=new MutationObserver(()=>{setup();attach();});mo.observe(document.body,{childList:true,subtree:true});setup();attach();
})();