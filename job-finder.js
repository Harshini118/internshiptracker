/* NextOffer Internship Finder 1.0 — public job feed, private per-user reviews.
   No paid API, browser automation, secret keys, or implied submissions. */
(()=>{
  'use strict';
  const FEED='./jobs/feed.json';
  const LOCAL='https://raw.githubusercontent.com/Harshini118/internshiptracker/main/jobs/feed.json';
  const FILTERS=['summer','spring','saved','verification','all'];
  const AGES=[['any','Any posting age'],['1h','Posted <1 hour'],['new1h','Found <1 hour'],['24h','Last 24 hours'],['3d','Last 3 days'],['7d','Last 7 days'],['14d','Last 14 days'],['unknown','Unknown posting date']];
  const CATS=[['all','All relevant roles'],['analytics','Data / Business Analytics'],['bi','Business Intelligence'],['ds','Data Science / ML'],['product','Product / PM'],['tpm','TPM / Project'],['ops','Operations / Strategy']];
  const SKILLS=[
    ['SQL',/\bsql\b|postgres|bigquery|snowflake|redshift|sql server/i],
    ['Python',/\bpython\b|\bpandas\b|numpy/i],['Excel',/\bexcel\b|spreadsheets?/i],
    ['Power BI',/power\s*bi|\bdax\b/i],['Tableau',/\btableau\b/i],
    ['BigQuery',/bigquery|google cloud data warehouse/i],['A/B Testing',/a\/b testing|experimentation|randomized experiment/i],
    ['Statistics',/statistics?|hypothesis testing|confidence interval|significance/i],
    ['Forecasting',/forecasting|predictive model|time series/i],
    ['ETL',/\betl\b|data pipelines?|data engineering/i],
    ['Data Visualization',/visuali[sz]ation|dashboards?|reporting/i],
    ['Product Analytics',/product analytics?|cohort|funnel|retention/i],
    ['PRD',/\bprd\b|product requirements?|requirements document/i],
    ['Stakeholder Management',/stakeholders?|cross.functional collaboration/i],
    ['Project Management',/project management|program management|project milestones?|critical path/i],
    ['Notion',/\bnotion\b/i],['Jira',/\bjira\b/i],['Figma',/\bfigma\b/i],
    ['React',/\breact\b/i],['TypeScript',/typescript/i],['REST APIs',/rest\s*api|\bapi\s+integration/i],
    ['Machine Learning',/machine learning|\bml\b|scikit.learn/i],
    ['Customer Research',/user research|customer research|user interviews?/i],
    ['Financial Analysis',/financial analy|budgeting|capital expenditure|cash flow/i],
    ['Communication',/communication|executive presentation|presentations?/i]
  ];
  let feed={jobs:[],generated_at:null,source_status:{}},loading=false,error='',syncedAt='';
  let pageLimit=24;
  let search='',selected=null,showOnlyFresh=false,showOnlySaved=false,terms='summer',category='all',minScore=0,postedAge='any',sourceFilter='all';
  const query=new URLSearchParams(window.location?.search||'');
  if(FILTERS.includes(query.get('term')))terms=query.get('term');
  if(CATS.some(([v])=>v===query.get('track')))category=query.get('track');
  if(query.get('source'))sourceFilter=query.get('source').slice(0,150);
  if(query.has('source')||query.has('track')||query.has('term'))page='finder';
  let lastFeedSignature='',requestBusy=false;
  const local=new Set();
  function E(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function jobState(){if(!state.jobFinder || typeof state.jobFinder!=='object')state.jobFinder={};
    const j=state.jobFinder;
    if(!j.snapshots)j.snapshots={};if(!j.status)j.status={};if(!j.evidence)j.evidence={}; if(!j.jd)j.jd={}; if(!j.profile)j.profile=null;
    if(!j.settings)j.settings={notify:false,notifyScore:82,profileImported:false};
    if(!Array.isArray(j.seenIds))j.seenIds=[]; if(!Array.isArray(j.readIds))j.readIds=[];
    return j;
  }
  function persistReview(){const j=jobState(); if(j.seenIds.length>50000)j.seenIds=j.seenIds.slice(-50000); if(j.readIds.length>50000)j.readIds=j.readIds.slice(-50000); save();}
  function isoTime(s){if(!s)return 'Not provided';try{let d=new Date(s);return isNaN(d)?'Not provided':d.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch{return 'Unknown'}}
  function ageInfo(j){
    const d=new Date(j.posted_at||'');
    if(!j.posted_at||Number.isNaN(d.getTime()))return {hours:null,label:'Posting date unknown',precise:false};
    const h=(Date.now()-d.getTime())/3600000;
    if(h< -0.5)return {hours:null,label:'Posting date unverified',precise:false};
    const precise=['instant','hour'].includes(j.date_precision);
    const when=h<1?'Under 1 hour':h<24?`${Math.max(1,Math.floor(h))}h ago`: `${Math.floor(h/24)}d ago`;
    const prefix=j.date_basis==='employer-posted'?'Employer posted':j.date_basis==='board-added'?'Board added':j.date_basis==='board-indexed'?'Board indexed':String(j.date_basis||'').startsWith('board')?'Board listed':'Source date (unverified)';
    return {hours:h,label:`${prefix}: ${when}${precise?'':' (day-level)'}`,precise};
  }
  function assessment(j){const u=jobState();return NextOfferPolicy.evaluate({...j,private_jd:u.jd[j.id]||'',official_evidence:u.evidence[j.id]||j.official_evidence||''},window.NextOfferPrep?.profile()||{});}
  function evaluated(j){const u=jobState();return {...j,private_jd:u.jd[j.id]||'',official_evidence:u.evidence[j.id]||j.official_evidence||''};}
  function urgency(j){
    if(!NextOfferPolicy.urgentAllowed(evaluated(j),window.NextOfferPrep?.profile()||{}))return '';
    const a=ageInfo(j),fit=score(j).value;
    const discovered=(Date.now()-new Date(j.first_seen||'').getTime())/3600000;
    if(assessment(j).authorization!=='compatible')return discovered>=0&&discovered<=1&&fit>=90?'NEWLY DISCOVERED':'';
    if(j.date_basis==='employer-posted'&&a.precise && a.hours>=0 && a.hours<=1 && fit>=80)return j.date_basis==='employer-posted'?'FIRST HOUR':'JUST LISTED';
    if(j.date_basis==='employer-posted'&&a.precise && a.hours>=0 && a.hours<=24 && fit>=82)return 'APPLY TODAY';
    if(j.date_basis==='employer-posted'&&a.precise&&a.hours!==null && a.hours<=72 && fit>=90)return 'HIGH MATCH';
    const seenAge=(Date.now()-new Date(j.first_seen||'').getTime())/3600000;
    if((a.hours===null||!a.precise) && seenAge>=0 && seenAge<=1 && fit>=90)return 'NEWLY DISCOVERED';
    return '';
  }
  function matchesPostedAge(j){
    const a=ageInfo(j),max={'1h':1,'24h':24,'3d':72,'7d':168,'14d':336};
    if(postedAge==='any')return true;
    if(postedAge==='unknown')return a.hours===null;
    if(postedAge==='new1h'){const first=new Date(j.first_seen||'');const h=(Date.now()-first.getTime())/3600000;return !Number.isNaN(h)&&h>=0&&h<=1;}
    if(a.hours===null)return false;
    // A day-only date cannot prove the listing is less than an hour old.
    if(postedAge==='1h'&&(!a.precise||j.date_basis!=='employer-posted'))return false;
    return a.hours>=0 && a.hours<=max[postedAge];
  }
  function catFor(j){let t=j.title.toLowerCase();
    if(/technical program|tpm|project manag|program manag|project coordina/.test(t))return 'tpm';
    if(/product manag|product owner|product strategy|product operations/.test(t)||/product management/i.test([j.source_section,...(j.source_sections||[])].join(' ')))return 'product';
    if(/business intelligence|\bbi\b/.test(t))return 'bi';
    if(/data scientist|data science|machine learning|\bml\b/.test(t))return 'ds';
    if(/operations|strategy|supply chain|financial analyst|planning/.test(t))return 'ops';
    return 'analytics';
  }
  function roleFit(j){let t=j.title.toLowerCase();
    if(/product analytics|product data analy/.test(t))return 91;
    if(/business intelligence|\bbi\b/.test(t))return 91;
    if(/data analy|business analy|analytics intern|insights intern|reporting analy/.test(t))return 90;
    if(/data science|data scientist/.test(t))return 83;
    if(/product manag/.test(t)||catFor(j)==='product')return 81;
    if(/technical program|tpm/.test(t))return 81;
    if(/project manag|program manag|product operations/.test(t))return 77;
    if(/operations|strategy|financial analyst|supply chain/.test(t))return 73;
    return 65;
  }
  function kw(text){return SKILLS.filter(([,rx])=>rx.test(text)).map(([n])=>n)}
  function score(j){
    const usr=jobState(), jd=usr.jd?.[j.id]||'', profile=usr.profile;
    const titleScore=roleFit(j),baseText=window.NextOfferResumes?.baseText?.()||'',hasProfile=!!profile||!!baseText;
    const terms=kw(jd), known=[...(profile?.skills||[]),...kw(baseText)].map(x=>String(x).toLowerCase());
    const matches=terms.filter(x=>known.includes(x.toLowerCase()));
    const gaps=terms.filter(x=>!known.includes(x.toLowerCase()));
    // Full-JD compatibility is a transparent heuristic, not an ATS prediction.
    let v=titleScore;
    if(jd.trim().length>150 && hasProfile && terms.length){v=Math.round(0.60*titleScore+0.40*(100*matches.length/terms.length));}
    if(/\bphd|ph\.d|doctoral|masters only|master.s degree required/i.test(j.title+' '+jd))v-=18;
    if(/\b20(29|30|31)\b/.test(j.title))v-=12;

    return {value:Math.min(98,Math.max(20,Math.round(v))),matches,gaps,level:hasProfile?(jd.length>150?'JD + supplied resume keyword estimate':'Title-only estimate (resume supplied)'):'Title-based estimate only',hasJD:jd.length>150,hasProfile};
  }
  function roleAdvice(j){return 'Emphasize only skills, contributions and outcomes supported by your private verified profile and authorized project evidence. Explain validation and limitations; do not invent metrics or releases.';}
  function link(url,label,extra=''){let u=String(url||'');if(!/^https?:\/\//i.test(u))return E(label);return `<a href="${E(u)}" target="_blank" rel="noopener noreferrer" ${extra}>${E(label)}</a>`;}
  function normalizeJob(j){return j&&j.id&&j.title&&j.company&&/^https?:\/\//.test(j.url||'')}
  function isNew(j){let s=jobState();return !s.readIds.includes(j.id)}
  function status(j){const s=jobState().status;return s[j.id]||(j.aliases||[]).map(id=>s[id]).find(Boolean)||'new'}
  function rows(){let a=(feed.jobs||[]).filter(normalizeJob).map(j=>({...j,fit:score(j),cat:catFor(j)}));
    return a.filter(j=>{
      const e=assessment(j);if(e.excluded&&!['saved','all'].includes(terms))return false;
      if(terms==='spring'&&e.term!=='spring')return false;
      if(terms==='summer'&&e.term!=='summer')return false;
      if(terms==='saved'&&!['saved','approved','started','submitted'].includes(status(j)))return false;
      if(terms==='verification'&&e.education==='eligible'&&e.authorization==='compatible'&&e.termConfirmed)return false;
      if(sourceFilter!=='all'&&![j.source,...(j.sources||[])].includes(sourceFilter))return false;
      if(category!=='all' && j.cat!==category)return false;
      if(j.fit.value<minScore || !matchesPostedAge(j))return false;
      if(showOnlyFresh&&!isNew(j))return false;
      if(showOnlySaved&&!['saved','approved','started','submitted'].includes(status(j)))return false;
      if(status(j)==='dismissed')return false;
      if(search && !`${j.title} ${j.company} ${j.location} ${j.source} ${(j.sources||[]).join(' ')} ${j.source_section||''}`.toLowerCase().includes(search.toLowerCase()))return false;
      return true;
    }).sort((a,b)=>{const x=NextOfferPolicy.rank(evaluated(a),window.NextOfferPrep?.profile()||{}),y=NextOfferPolicy.rank(evaluated(b),window.NextOfferPrep?.profile()||{});return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]||roleFit(b)-roleFit(a)||(b.date_basis==='employer-posted'?b.posted_at:'').localeCompare(a.date_basis==='employer-posted'?a.posted_at:'')||b.fit.value-a.fit.value||(b.first_seen||'').localeCompare(a.first_seen||'')||Number(!/dreamworkhq|simplify.jobs|github.com/.test(b.url))-Number(!/dreamworkhq|simplify.jobs|github.com/.test(a.url));});
  }
  function stateBadge(j){const s=status(j);return {new:'New',saved:'Saved',approved:'Approved',started:'Opened • verify',submitted:'Marked submitted',dismissed:'Hidden'}[s]||s;}
  function eligibilityNotice(j){const e=assessment(j);return `${e.excluded?'Excluded from recommended queues: '+(e.term==='ineligible'?'stated season/start date is outside your availability. ':'')+(e.education==='ineligible'?'stated degree/graduation requirements do not match. ':''):''}${e.reason} ${e.termConfirmed?'Dates compatible.':'Exact dates and duration need verification.'} ${e.authReason} ${e.country==='US'?'':'Country-specific work rights require independent review.'}`;}
  function authorizationView(j){const e=assessment(j);return `<p><strong>Authorization:</strong> ${E(({compatible:'Confirmed compatible authorization path',potential:'Potentially compatible — employer verification needed',incompatible:'Confirmed incompatible with current circumstances',unknown:'Unknown — Needs verification'})[e.authorization])}</p><p>${E(e.authReason)} · Employer sponsorship: ${E(e.sponsorship)} · Independently authorized CPT/OPT: ${E(e.independent)}</p>${e.evidence?link(e.evidence,'Supplied official employer evidence'):''}`;}
  function cards(list){return list.map(j=>`<article class="nf-job"><div class="nf-top"><div><strong>${E(j.title)}</strong><p>${E(j.company)} · ${E(j.location)}</p></div><div class="nf-fit"><b>${j.fit.value}</b><small>fit estimate</small></div></div><div class="nf-chips"><span class="nf-chip">${E(j.term)}</span><span class="nf-chip">${E(ageInfo(j).label)}</span><span class="nf-chip">First discovered: ${E(isoTime(j.first_seen))}</span><span class="nf-chip">${E(stateBadge(j))}</span><span class="nf-chip">${E((j.sources||[j.source]).join(' · '))}</span>${j.board_terms?`<span class="nf-chip">Board terms: ${E(j.board_terms)}</span>`:''}${urgency(j)?`<span class="nf-chip nf-urgent">${E(urgency(j))}</span>`:''}${isNew(j)?'<span class="nf-chip nf-new">NEW</span>':''}${j.stale?'<span class="nf-chip">Archived or source unavailable — recheck posting</span>':''}</div><p class="nf-note">${E(j.fit.level)} · ${E(eligibilityNotice(j))}</p>${authorizationView(j)}<div class="nf-actions"><button class="btn secondary" data-nf="review" data-id="${E(j.id)}">Review fit + resume</button><button class="btn secondary" data-nf="prompt" data-id="${E(j.id)}">Copy resume prompt</button><button class="btn secondary" data-nf="save" data-id="${E(j.id)}">${status(j)==='saved'?'Saved ✓':'Save'}</button>${link(j.url,'View job posting','class="nf-link"')}</div></article>`).join('');}
  function detail(j){const o=score(j), s=jobState(), note=s.jd[j.id]||'', record=s.status[j.id]||'new';
    const skills=o.hasJD ? `<div class="nf-split"><div><h4>JD keywords found in your supplied resume/profile</h4><p>${o.matches.length?o.matches.map(E).join(', '):'None detected or verified yet.'}</p></div><div><h4>Not yet evidenced in your profile</h4><p>${o.gaps.length?o.gaps.map(E).join(', '):'No keyword gaps detected from the available JD text.'}</p><small>Not evidenced does not mean you lack the skill. Add proof only when accurate.</small></div></div>` : '<p class="nf-note">Paste the complete job description below for a more useful gap analysis. GitHub lists usually include only job titles, not requirements.</p>';
    return `<section class="nf-panel"><div class="nf-top"><div><h3>${E(j.title)}</h3><p>${E(j.company)} · ${E(j.location)} · ${E(j.term)}</p></div><button class="btn secondary" data-nf="close">Close</button></div><div class="nf-chips"><span class="nf-chip">${o.value}/100 heuristic fit</span><span class="nf-chip">${E(o.level)}</span><span class="nf-chip">${E(stateBadge(j))}</span></div><p class="nf-note"><strong>Eligibility:</strong> ${E(eligibilityNotice(j))}</p>${authorizationView(j)}<details><summary>Source records and board terms</summary>${(j.source_records||[{source:j.source,url:j.source_url,section:j.source_section,terms:j.board_terms}]).map(r=>`<p>${E(r.source)} · ${E(r.section||'')} · ${E(r.terms||'Terms not supplied')} · ${link(r.url,'Original listing')}</p>`).join('')}<p>Board classifications can disagree. The official employer posting determines requirements and dates.</p></details><h4>Recommended resume emphasis</h4><p>${E(roleAdvice(j))}</p>${!o.hasProfile?'<div class="nf-warning"><strong>Import your private verified resume profile</strong> to compare job requirements against your real experience; until then, scores are title-based only.</div>':''}<div class="nf-field"><label for="nf-jd">Paste the FULL job description (private to your NextOffer progress)</label><textarea id="nf-jd" rows="5" maxlength="20000" placeholder="Paste requirements, graduation window, authorization, responsibilities ...">${E(note)}</textarea><label>Official employer evidence URL (confirm this is the source of the pasted requirements)<input id="nf-evidence" type="url" value="${E(s.evidence[j.id]||j.official_evidence||'')}" placeholder="https://employer.example/careers/job"></label><button class="btn secondary" data-nf="savejd" data-id="${E(j.id)}">Save JD + recalculate fit</button></div>${skills}${window.NextOfferResumes?.panel(j,note,s.profile)||''}${window.NextOfferPrep?.jobPlan(j,note)||''}<div class="nf-actions"><button class="btn secondary" data-nf="approve" data-id="${E(j.id)}">${record==='approved'?'Approved ✓':'Approve to apply'}</button></div><div class="nf-actions">${record==='approved'||record==='started'||record==='submitted'?`<button class="btn primary" data-nf="open" data-id="${E(j.id)}">Open employer application ↗</button>`:'<button class="btn secondary" disabled title="Approve the job first">Approve before opening</button>'}<button class="btn secondary" data-nf="submitted" data-id="${E(j.id)}" ${record==='started'||record==='submitted'?'':'disabled'}>Mark submitted (after confirmation)</button>${link(j.url,'Source link')}</div><p class="nf-note"><strong>OpenApply / Simplify:</strong> OpenApply can fill supported forms in its local browser; Simplify's free extension can autofill in your browser. Neither is directly invoked by NextOffer yet. Opening a link is never counted as a submission.</p></section>`;
  }
  function view(){let j=jobState(),list=rows(),newHigh=(feed.jobs||[]).filter(k=>normalizeJob(k)&&isNew(k)&&urgency(k)).length;
    return `<div class="nf-wrap"><div class="nf-hero"><div><div class="eyebrow">NEXT OFFER / LIVE DISCOVERY</div><h1>${terms==='summer'?'Summer 2027':terms==='spring'?'Spring 2027 / Off-Cycle':terms==='saved'?'Saved / Applied':terms==='all'?'All indexed jobs':'Eligibility Verification'}</h1><h2>Relevant undergraduate internships</h2><p>Free GitHub-board scanner · estimated fit and resume gap review · explicit application approval.</p></div><div class="nf-refresh"><strong>${feed.total||0}</strong><small>indexed matches</small><button class="btn secondary" data-nf="refresh" ${loading?'disabled':''}>${loading?'Checking…':'Refresh feed'}</button></div></div><div class="nf-statrow"><div class="nf-stat"><small>Last cloud scan</small><b>${E(isoTime(feed.generated_at))}</b></div><div class="nf-stat"><small>Unreviewed high matches</small><b>${newHigh}</b></div><div class="nf-stat"><small>Approval queue</small><b>${Object.values(j.status).filter(v=>v==='approved').length}</b></div></div>${error?`<div class="nf-warning">${E(error)}</div>`:''}${!feed.jobs.length?'<div class="nf-warning"><strong>No live jobs in the feed yet.</strong> Upload the files and run the “NextOffer internship scan” GitHub Action once. This dashboard deliberately does not invent placeholder jobs.</div>':''}<div class="nf-tabs" role="tablist" aria-label="Internship term">${[['summer','Summer 2027 — Primary'],['spring','Spring 2027 / Off-Cycle — Secondary'],['saved','Saved / Applied'],['verification','Requires Eligibility Verification'],['all','All indexed / Source audit']].map(([k,l])=>`<button role="tab" aria-selected="${terms===k}" data-nf="tab" data-id="${k}">${l}</button>`).join('')}</div><div class="nf-toolbar"><label>Date shown <select id="nf-age">${AGES.map(([v,l])=>`<option value="${v}" ${postedAge===v?'selected':''}>${E(l)}</option>`).join('')}</select></label><label>Track <select id="nf-cat">${CATS.map(([v,l])=>`<option value="${v}" ${category===v?'selected':''}>${E(l)}</option>`).join('')}</select></label><label>Source <select id="nf-source"><option value="all">All enabled sources</option>${Object.entries(feed.source_status||{}).filter(([,v])=>v.status!=='not_ingested').map(([name])=>`<option value="${E(name)}" ${sourceFilter===name?'selected':''}>${E(name)}</option>`).join('')}</select></label><label>Minimum fit <select id="nf-min">${[0,55,65,70,75,80,85,90].map(x=>`<option value="${x}" ${minScore===x?'selected':''}>${x===0?'No minimum':x+'+'}</option>`).join('')}</select></label><form id="nf-search-form"><label>Find company/role <input id="nf-search" placeholder="SQL, co-op, company..." value="${E(search)}"></label><button class="btn secondary" type="submit">Search</button></form></div><div class="nf-actions"><label class="nf-checkbox"><input type="checkbox" id="nf-fresh" ${showOnlyFresh?'checked':''}> Unreviewed jobs</label><label class="nf-checkbox"><input type="checkbox" id="nf-saved" ${showOnlySaved?'checked':''}> Saved / approved only</label><button class="btn secondary" data-nf="resetfilters">Reset filters</button><button class="btn secondary" data-nf="markreadall">Mark all seen</button></div>${coverageView(list.length)}<div class="nf-split"><div><h3>Matched jobs (${list.length})</h3><p class="nf-note">Fit values are transparent heuristics, <strong>not ATS scores</strong>. Open employer listings to check dates and eligibility.</p></div><div class="nf-side"><h3>Notifications</h3><button class="btn secondary" data-go="status">Scan and delivery status</button><p class="nf-note">Desktop discovery notices stay unverified. Urgent alerts require a confirmed authorization path and precise employer posting time (80+ in 1h; 82+ in 24h; 90+ in 72h) while this tab/browser runs. Optional Telegram alerts work with your browser closed after setup.</p><button class="btn secondary" data-nf="notify">${j.settings.notify?'Notifications enabled ✓':'Enable desktop alerts'}</button><button class="btn secondary" data-nf="test-notify">Test alert</button><h3>Base resume for all jobs</h3><p class="nf-note">${window.NextOfferResumes?.readiness('').hasResume?'Base resume saved; every job prompt reuses it.':'Add your base resume once; every job prompt will include it.'}</p><button class="btn secondary" data-go="settings">Set base resume / prompt template</button><h3>Private verified skills profile</h3><p class="nf-note">${j.profile?'Verified profile imported ✓':'Import PRIVATE_PROFILE_IMPORT.json locally; do not upload it to a public GitHub repo.'}</p><input type="file" accept="application/json,.json" id="nf-profile" aria-label="Import verified resume profile"><small>Your imported profile and saved JDs are kept in your NextOffer account state when cloud sync is enabled.</small></div></div>${selected&&feed.jobs.find(k=>k.id===selected)?detail(feed.jobs.find(k=>k.id===selected)) : ''}<div class="nf-grid">${cards(list.slice(0,pageLimit))||'<div class="nf-warning">No matches for these filters. Try lowering the minimum score or selecting all tracks.</div>'}</div>${list.length>pageLimit?`<p class="nf-note">Displaying the top ${pageLimit} of ${list.length} matches. Narrow filters or <button class="btn secondary" data-nf="more">Show 24 more</button>.</p>`:''}<p class="nf-note">Coverage is limited to these registered sources. Sources: ${Object.entries(feed.source_status||{}).map(([k,v])=>`${E(k)} (${v.status==='ok'?'OK':v.status==='not_ingested'?'evaluated; not ingested':'error'})`).join(' · ')}. The scanner aims to run every 20 minutes. Exact employer posting times are often unavailable; GitHub schedule delays are possible.</p></div>`;
  }
  async function copy(text){try{await navigator.clipboard.writeText(text); showToast('Copied to clipboard.');}catch{window.prompt('Copy the following:',text)}}
  function makePrompt(j){const s=jobState();return window.NextOfferResumes?.prompt(j,s.jd[j.id]||'',s.profile)||'Reload NextOffer to load the resume prompt generator.';}
  function alerts(jobs){const s=jobState(),all=jobs.filter(normalizeJob),seen=new Set(s.seenIds), fresh=all.filter(x=>!seen.has(x.id));
    if(!s.seenIds.length){s.seenIds=all.map(x=>x.id).slice(-50000);s.readIds=Array.from(new Set([...s.readIds,...s.seenIds])).slice(-50000);persist();return;}
    s.seenIds=Array.from(new Set([...s.seenIds,...all.map(x=>x.id)])).slice(-50000);
    if(fresh.length)persist();
    if(!s.settings.notify || !('Notification' in window) || Notification.permission!=='granted' || !fresh.length)return;
    const hit=fresh.filter(x=>['FIRST HOUR','JUST LISTED','APPLY TODAY','HIGH MATCH','NEWLY DISCOVERED'].includes(urgency(x)));
    if(!hit.length)return;
    try{const n=new Notification(`NextOffer: ${hit.length} new internship match${hit.length>1?'es':''}`,{body:hit.slice(0,2).map(x=>`${x.company} — ${x.title}`).join(' | '),tag:'nextoffer-matches'});n.onclick=()=>{window.focus();go('finder')}}catch(e){console.warn('Notification unavailable',e)}
  }
  async function fetchFeed(force=false){if(requestBusy)return;
    requestBusy=true;loading=true;
    let data=null;error='';
    const stamp=Math.floor(Date.now()/60000);
    for(const url of [`${FEED}?v=${stamp}`,`${LOCAL}?v=${stamp}`]){
      try{const response=await fetch(url,{cache:'no-store',mode:'cors'});if(!response.ok)throw new Error('HTTP '+response.status);
        const json=await response.json();if(!Array.isArray(json.jobs))throw new Error('Missing jobs array');data=json;break;
      }catch(e){error='Feed not reachable yet. Upload files and run the GitHub Action once.';}
    }
    if(data){
      feed=data;const snap=jobState().snapshots;for(const j of feed.jobs){const ids=[j.id,...(j.aliases||[])];for(const id of ids){if(jobState().status[id]||jobState().jd[id]){snap[j.id]={...j};if(!jobState().jd[j.id]&&jobState().jd[id])jobState().jd[j.id]=jobState().jd[id];if(!jobState().evidence[j.id]&&jobState().evidence[id])jobState().evidence[j.id]=jobState().evidence[id];}}}for(const j of Object.values(snap)){if(!feed.jobs.some(x=>x.id===j.id||(x.aliases||[]).includes(j.id)))feed.jobs.push({...j,stale:true,archived:true});}error='';const sig=(feed.generated_at||'')+'|'+(feed.total||0);
      if(sig!==lastFeedSignature){alerts(feed.jobs);lastFeedSignature=sig;}
      syncedAt=new Date().toISOString();
    }
    requestBusy=false;loading=false;
    if(typeof page!=='undefined'&&['finder','status','today'].includes(page))render();
  }
  async function eventAction(action,id){const s=jobState(),j=(feed.jobs||[]).find(x=>x.id===id);
    if(action==='resetfilters'){pageLimit=24;category='all';sourceFilter='all';minScore=0;postedAge='any';search='';showOnlyFresh=false;showOnlySaved=false;render();return}
    if(action==='sourceaudit'){pageLimit=24;terms='all';category='all';sourceFilter=id||'all';minScore=0;postedAge='any';search='';showOnlyFresh=false;showOnlySaved=false;selected=null;page='finder';render();return}
    if(action==='more'){pageLimit+=24;render();return}
    if(action==='tab'){pageLimit=24;terms=FILTERS.includes(id)?id:'summer';selected=null;render();return}
    if(action==='refresh'){void fetchFeed(true);return}
    if(action==='markreadall'){s.readIds=Array.from(new Set([...(s.readIds||[]),...(feed.jobs||[]).map(x=>x.id)])).slice(-50000);persistReview();return}
    if(action==='close'){selected=null;render();return}
    if(action==='notify'){
      if(!('Notification' in window)){alert('Desktop notifications are not supported in this browser.');return}
      if(Notification.permission!=='granted'){
        const perm=await Notification.requestPermission();if(perm!=='granted'){alert('Allow notifications in browser settings to enable alerts.');return}
      }
      s.settings.notify=!s.settings.notify;persistReview();return;
    }
    if(action==='test-notify'){
      if(!('Notification' in window)||Notification.permission!=='granted'){alert('Enable notifications first.');return}
      new Notification('NextOffer notification test',{body:'You will see alerts for new matching jobs while NextOffer remains open.'});return;
    }
    if(!j)return;
    if(action==='review'){s.snapshots[id]={...j};selected=id;if(!s.readIds.includes(id)){s.readIds.push(id);persistReview()}else render();document.querySelector('.nf-panel')?.scrollIntoView({behavior:'smooth',block:'start'});return}
    if(action==='save'){s.snapshots[id]={...j};s.status[id]=s.status[id]==='saved'?'new':'saved';persistReview();return}
    if(action==='savejd'){const jd=document.querySelector('#nf-jd')?.value||'';s.jd[id]=jd.trim().slice(0,20000);const evidence=document.querySelector('#nf-evidence')?.value||'';s.evidence[id]=/^https:\/\//.test(evidence)?evidence:'';persistReview();return}
    if(action==='prompt'){void copy(makePrompt(j));return}
    if(action==='approve'){s.status[id]='approved';persistReview();return}
    if(action==='open'){
      if(!['approved','started','submitted'].includes(s.status[id])){alert('Approve the role first.');return}
      const u=j.url;if(!/^https?:\/\//.test(u))return;
      const win=window.open(u,'_blank');
      if(win===null){alert('Pop-up blocked. Use the original posting link above, then return to this review.');return}
      try{win.opener=null}catch(e){}
      if(s.status[id]!=='submitted')s.status[id]='started';persistReview();return;
    }
    if(action==='submitted'){
      if(!['started','submitted'].includes(s.status[id]))return;
      if(!confirm('Only mark as submitted if you received an employer confirmation or verified the submission. Did you submit it?'))return;
      s.status[id]='submitted';persistReview();return;
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-nf]');if(!b)return;
    e.preventDefault();void eventAction(b.dataset.nf,b.dataset.id);
  });
  document.addEventListener('change',e=>{
    const x=e.target;
    if(x.id==='nf-age'){postedAge=AGES.some(o=>o[0]===x.value)?x.value:'any';render()}
    if(x.id==='nf-term'){terms=FILTERS.includes(x.value)?x.value:'summer';render()}
    if(x.id==='nf-cat'){category=CATS.some(y=>y[0]===x.value)?x.value:'all';render()}
    if(x.id==='nf-source'){sourceFilter=x.value;pageLimit=24;render()}
    if(x.id==='nf-min'){minScore=Number(x.value)||0;render()}
    if(x.id==='nf-fresh'){showOnlyFresh=x.checked;render()}
    if(x.id==='nf-saved'){showOnlySaved=x.checked;render()}
    if(x.id==='nf-profile'){
      const f=x.files?.[0];if(!f)return;
      if(f.size>100000){alert('Profile must be below 100KB.');return}
      f.text().then(t=>{
        let x=JSON.parse(t);
        if(!Array.isArray(x.skills)||!Array.isArray(x.experience)||x.skills.length<2)throw Error('Profile must contain skills[] and experience[]');
        const safe={version:1,skills:x.skills.map(z=>String(z).slice(0,70)).slice(0,100),experience:x.experience.slice(0,30).map(z=>({label:String(z.label||'').slice(0,200),statement:String(z.statement||'').slice(0,1200),tags:(z.tags||[]).map(String).slice(0,40)})),graduation:String(x.graduation||'').slice(0,100),notes:String(x.notes||'').slice(0,1000)};
        jobState().profile=safe;persistReview();showToast('Private verified resume profile imported.');
      }).catch(err=>alert('Could not import: '+err.message));
    }
  });
  document.addEventListener('submit',e=>{if(e.target.id!=='nf-search-form')return;e.preventDefault();search=document.getElementById('nf-search')?.value.trim()||'';render()});
  const css=document.createElement('style');css.textContent=`
    .nf-wrap{max-width:1100px}.nf-hero{background:#172b3c;color:#fff;border-radius:20px;padding:25px;display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:16px}.nf-hero h1{font:700 30px 'Space Grotesk';margin:4px 0 8px}.nf-hero p{font-size:13px;color:#c5d6df;max-width:590px}.nf-refresh{text-align:right;display:flex;align-items:center;flex-direction:column;gap:4px}.nf-refresh strong{font:700 32px 'Space Grotesk'}.nf-refresh small{font-size:11px;color:#c5d6df}.nf-statrow{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;margin-bottom:15px}.nf-stat{background:#fff;border:1px solid #e3e9e6;padding:14px;border-radius:13px}.nf-stat small{color:#677986;display:block;font-size:10px;text-transform:uppercase;letter-spacing:.04em}.nf-stat b{font-size:18px}.nf-toolbar{display:flex;flex-wrap:wrap;gap:8px;background:#fff;padding:12px;border:1px solid #e3e9e6;border-radius:13px;align-items:end}.nf-toolbar label,.nf-field label{font-size:11px;font-weight:700;color:#3c4e5b;display:grid;gap:3px}.nf-toolbar input,.nf-toolbar select,.nf-field textarea{padding:9px;border:1px solid #d5dedb;border-radius:8px;background:#fff;font-size:12px;max-width:100%}.nf-toolbar form{display:flex;align-items:end;gap:8px;flex:1}.nf-toolbar form label{flex:1}.nf-checkbox{display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer}.nf-wrap .nf-actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin:10px 0}.nf-wrap .nf-actions .btn{font-size:12px}.nf-wrap .nf-link{font-size:12px;color:#2a6279;font-weight:700}.nf-wrap h3{font:700 17px 'Space Grotesk';margin:12px 0 4px}.nf-wrap h4{font-size:12px;margin:10px 0 3px}.nf-note{font-size:11px!important;color:#71818e;line-height:1.5}.nf-split{display:grid;grid-template-columns:2fr 1fr;gap:14px;align-items:start;margin-top:16px}.nf-side,.nf-panel{background:white;padding:16px;border:1px solid #e3e9e6;border-radius:14px}.nf-side p{margin-top:5px}.nf-side input[type=file]{font-size:11px;width:100%}.nf-side small{font-size:10px;color:#687d8c;line-height:1.4}.nf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}.nf-job{background:white;border:1px solid #e3e9e6;border-radius:14px;padding:16px;min-width:0}.nf-job p{margin:5px 0}.nf-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.nf-top strong{font-size:14px}.nf-top p{font-size:12px;color:#6e808c}.nf-fit{text-align:center;border-radius:10px;background:#eff9df;color:#284927;padding:5px 9px;min-width:66px}.nf-fit b{font-size:20px;display:block}.nf-fit small{font-size:9px;line-height:1}.nf-chips{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0}.nf-chip{font-size:10px;color:#405666;background:#f0f4f5;padding:4px 7px;border-radius:30px}.nf-new{background:#e7f5cc;color:#345319}.nf-urgent{background:#fff0d6;color:#854000;font-weight:800}.nf-panel{margin-top:16px;border:2px solid #b8d99a}.nf-panel p{font-size:13px}.nf-field{margin:12px 0}.nf-field textarea{display:block;width:100%;margin:5px 0 8px;min-height:115px}.nf-warning{border:1px solid #e2d3a6;background:#fff9e5;padding:13px;border-radius:10px;font-size:12px;line-height:1.5;margin:12px 0}.nf-panel .nf-split{grid-template-columns:1fr 1fr}.nf-panel .nf-split p{font-size:12px}.nf-panel .nf-split small{font-size:10px;color:#667}.nf-wrap .btn:disabled{opacity:.4;cursor:not-allowed}@media(max-width:850px){.nf-grid,.nf-split,.nf-panel .nf-split{grid-template-columns:1fr}.nf-hero{flex-direction:column;align-items:stretch}.nf-refresh{flex-direction:row;align-items:center;justify-content:space-between}.nf-statrow{grid-template-columns:1fr 1fr}.nf-toolbar form{min-width:100%}}`;
  document.head.appendChild(css);
  let delivery={status:'unknown',verified:false};
  fetch('jobs/notification-status.json').then(r=>r.ok?r.json():{}).then(d=>{delivery=d;if(page==='status')render()}).catch(()=>{});
  function summary(){return `${feed.total||0} indexed; scan ${isoTime(feed.generated_at)}. Telegram: ${delivery.verified?'API delivery confirmed':'not verified'}.`;}
  function coverageView(visible){
    const indexed=(feed.jobs||[]).filter(j=>sourceFilter==='all'||[j.source,...(j.sources||[])].includes(sourceFilter));
    const assessed=indexed.map(assessment);
    const summer=assessed.filter(e=>!e.excluded&&e.term==='summer').length;
    const spring=assessed.filter(e=>!e.excluded&&e.term==='spring').length;
    const excluded=assessed.filter(e=>e.excluded).length;
    return `<div class="nf-warning"><strong>${indexed.length} indexed from ${sourceFilter==='all'?'all enabled sources':E(sourceFilter)}; ${visible} shown with current filters.</strong><p>Before filters: ${summer} summer · ${spring} spring/off-cycle · ${excluded} excluded by degree or availability. Other listings need term verification. Closed listings without an application link are counted in the source audit.</p><button class="btn secondary" data-nf="sourceaudit" data-id="${E(sourceFilter)}">Browse every indexed job from this source</button><button class="btn secondary" data-go="status">View source coverage</button>${terms==='all'?'<p>Audit view includes listings outside your eligibility or availability. Read each warning before applying. Employer availability still needs checking.</p>':''}</div>`;
  }
  function sourceCoverage(){return `<h3>Actual source coverage</h3><p>${feed.coverage?.enabled_sources||Object.values(feed.source_status||{}).filter(v=>v.status!=='not_ingested').length} enabled feeds. Every indexed match is retained; the page displays 24 at a time. Coverage is limited to the registered repositories and their published snapshots.</p>${Object.entries(feed.source_status||{}).map(([name,v])=>`<details><summary><strong>${E(name)}</strong>: ${E(v.status)} · ${v.matched||0} imported · ${v.duplicates||0} duplicates</summary><p>Last success: ${E(isoTime(v.last_success))}. ${v.board_rows!==undefined?v.board_rows+' source rows examined. ':''}${v.partial?'Upstream snapshot is partial. ':''}${E(v.reason||'')}${v.skipped?' Skipped: '+Object.entries(v.skipped).map(([k,n])=>E(k.replaceAll('_',' '))+': '+n).join(' · '):''}</p>${link(v.url||v.homepage,'Open original source')}${v.status!=='not_ingested'?` <button class="btn secondary" data-nf="sourceaudit" data-id="${E(name)}">Browse indexed jobs</button>`:''}${Object.entries(v.sections||{}).map(([section,c])=>`<p>${E(section)}: ${c.imported} imported / ${c.board_rows} source rows (includes archives)</p>`).join('')}</details>`).join('')}`;}
  function statusView(){const count=t=>(feed.jobs||[]).filter(j=>!assessment(j).excluded&&assessment(j).term===t).length;return `<section class="card"><h2>Latest scanner results</h2><p>Last successful scan: ${E(isoTime(feed.generated_at))}. New jobs: ${feed.new_count||0}.</p><p>Summer queue: ${count('summer')} · Spring queue: ${count('spring')} (before track/fit filters; eligibility warnings remain).</p><p>Target schedule: every 20 minutes. GitHub Actions and upstream boards can be delayed.</p><h3>Telegram delivery</h3><p>Status: ${E(delivery.status||'unknown')}. Last attempt: ${E(isoTime(delivery.attempted_at))}. Last API-confirmed delivery: ${E(isoTime(delivery.last_success_at))}.</p><p>Recent workflow-log verification: ${delivery.verified&&Date.now()-new Date(delivery.last_success_at).getTime()<7*86400000?'API success recorded by notifier in the last 7 days; inspect linked workflow log':'not verified recently'}. API acceptance is not proof you read a message.</p><p><a href="https://github.com/Harshini118/internshiptracker/actions/workflows/job-scan.yml" target="_blank" rel="noopener">Scanner workflow logs</a> · <a href="https://github.com/Harshini118/internshiptracker/actions/workflows/telegram-test.yml" target="_blank" rel="noopener">Private Telegram test workflow</a></p><ol><li>Configure the existing bot token and chat destination in repository Actions secrets; start the bot privately.</li><li>Run the Telegram test workflow manually, then inspect its result and your private chat.</li><li>A scan without a successful Telegram API response does not confirm delivery.</li></ol>${sourceCoverage()}</section>`;}
  function preview(){const list=(feed.jobs||[]).filter(j=>!assessment(j).excluded&&assessment(j).term==='summer').sort((a,b)=>{const x=assessment(a),y=assessment(b);return Number(y.termConfirmed)-Number(x.termConfirmed)||Number(y.education==='eligible')-Number(x.education==='eligible')||roleFit(b)-roleFit(a);}).slice(0,3);return list.map(j=>`<p><strong>${E(j.company)} · ${E(j.title)}</strong><br>${E(assessment(j).reason)} ${E(assessment(j).authReason)}</p>`).join('')||'<p>Loading the public feed. Check dates and eligibility before applying.</p>';}
  window.NextOfferJobs={view,refresh:fetchFeed,score,summary,statusView,preview,savedJD:id=>jobState().jd[id]||''};
  void fetchFeed();
  setInterval(()=>void fetchFeed(),3*60*1000);
  window.addEventListener('focus',()=>void fetchFeed());
})();
