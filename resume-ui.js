/* Applicant documents use private account state and scoped browser backups, never public feeds. */
(()=>{'use strict';
const E=esc,API=window.NextOfferResumePrompt,STORE=window.NextOfferResumeStore;
const account=()=>window.NextOfferAccountId||'local';
const storageKey=()=>`nextoffer_resume_private_v1:${account()}`;
function readDevice(key=storageKey()){try{const o=JSON.parse(localStorage.getItem(key)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?{...o,drafts:o.drafts&&typeof o.drafts==='object'&&!Array.isArray(o.drafts)?o.drafts:{}}:{drafts:{}};}catch{return {drafts:{}};}}
function accountReady(){return account()!=='local'&&window.NextOfferAccountReady===true&&window.NextOfferAccountLoaded===true;}
function read(key=storageKey()){
 const device=readDevice(key);
 if(key===storageKey()&&accountReady()){
  const base=STORE.normalizeBase(state.resumeBase);if(base)return {...device,base};
 }
 return device;
}
function write(value){
 let cached=true;
 const base=STORE.normalizeBase(value.base),sync=accountReady();
 value={...value,needsAccountSave:!sync&&account()!=='local'&&!!base};
 try{localStorage.setItem(storageKey(),JSON.stringify(value));}catch{cached=false;}
 if(sync&&base){
  if(JSON.stringify(STORE.normalizeBase(state.resumeBase))!==JSON.stringify(base)){state.resumeBase=base;persist();}
 }
 if(!cached){showToast('Device backup unavailable. Check account sync and download a private backup before closing.');return false;}
 return true;
}
function reconcileAccount(){
 if(!accountReady())return;
 const id=account(),device=readDevice(),anonymous=readDevice('nextoffer_resume_private_v1:local');
 // Bind a pre-sign-in copy once, so another account on a shared device never
 // silently adopts it. Existing account resumes are never overwritten here.
 if(anonymous.base&&!anonymous.adoptedBy){
  try{anonymous.adoptedBy=id;localStorage.setItem('nextoffer_resume_private_v1:local',JSON.stringify(anonymous));}catch{return;}
 }
 const selected=STORE.chooseBase(state.resumeBase,device.base,anonymous,id),base=selected.base;
 if(!base)return;
 const cloud=STORE.normalizeBase(state.resumeBase),pendingConflict=device.needsAccountSave&&cloud&&device.base?.text!==cloud.text;
 if(!pendingConflict){
  if(device.base?.text&&device.base.text!==base.text){try{localStorage.setItem(storageKey()+':before-account-merge:'+Date.now(),JSON.stringify(device));}catch{}}
  const next={...device,base,needsAccountSave:false};
  if(selected.source==='before-sign-in'&&!next.template&&anonymous.template)next.template=anonymous.template;
  try{localStorage.setItem(storageKey(),JSON.stringify(next));}catch{}
 }
 if(!cloud){state.resumeBase=base;persist();}
}
function syncNotice(){
 if(account()==='local')return 'Saved on this browser. Sign in to NextOffer once to save your base resume privately to your account and reuse it across browsers.';
 if(!accountReady())return 'Device backup retained. Your account is loading or unavailable; reconnect before account sync.';
 return 'Private account sync: '+(window.NextOfferAccountStatus||'loaded')+'. Your base resume follows this account across browsers.';
}
function prompt(job,jd,profile){const c=read();return API.build({job,jd,baseResume:c.base?.text||'',template:c.template||API.DEFAULT_TEMPLATE,verifiedProfile:profile});}
function readiness(jd){return API.readiness(read().base?.text,jd);}
function settings(){const c=read(),device=readDevice(),canImport=account()!=='local'&&readDevice('nextoffer_resume_private_v1:local').base?.text,pendingConflict=accountReady()&&device.needsAccountSave&&device.base?.text!==state.resumeBase?.text;return `<section class="card" id="resume-private-settings"><h2>Your base resume and tailoring prompt</h2><p>Save your resume once. Every job's copy button inserts it with that job's saved full JD, using your three-step template. No AI subscription or API key is required.</p><p id="resume-save-status"><strong>${E(syncNotice())}</strong></p><p>The base resume syncs through your existing private NextOffer account when signed in. Your prompt template and tailored drafts are saved on this device only. No resume is added to GitHub, public feeds or telemetry. Account progress backups may include your base resume; keep them private.</p>${account()==='local'?'<button class="btn white" data-resume-action="sign-in">Sign in once to sync my base resume</button>':''}${pendingConflict?'<p>A different base resume is saved to your account. Your device edit is retained.</p><button class="btn white" data-resume-action="use-device-base">Use my retained device version</button>':''}<form id="resume-settings"><div class="field"><label for="resume-base-text">Base resume text or Overleaf LaTeX source<textarea id="resume-base-text" name="base" rows="10" maxlength="100000" placeholder="Paste your full base resume or original .tex source once">${E(c.base?.text||'')}</textarea></label></div><div class="field"><label for="resume-source-label">Source label (no signed download links or passwords)<input id="resume-source-label" name="source" maxlength="200" value="${E(c.base?.source||'')}"></label></div><label>Import a text file, Overleaf source or private resume backup<input type="file" id="resume-source-file" accept=".txt,.tex,.md,.json,text/plain,application/json"></label><details><summary>Your editable prompt template</summary><p>The supplied format is the default. Scores are estimates, not actual employer ATS scores.</p><div class="field"><label for="resume-template-text">Prompt template<textarea id="resume-template-text" name="template" rows="14" maxlength="25000">${E(c.template||API.DEFAULT_TEMPLATE)}</textarea></label></div></details><div class="small-actions"><button class="btn">Save private base resume and template</button><button type="button" class="btn white" data-resume-action="download">Download private resume backup</button>${canImport?'<button type="button" class="btn white" data-resume-action="import-local">Use the resume saved before sign-in in this account</button>':''}</div></form><p>${c.base?.text?'Base resume saved'+(c.base.updatedAt?' · '+E(new Date(c.base.updatedAt).toLocaleString()):''):'No base resume has been added yet.'}</p><p>Copy prompt, paste into ChatGPT or Claude, review the result, and paste the tailored draft back into the job review. You can approve that exact resume separately. Approval does not submit an application.</p></section>`;}
function contextFor(id,c=read()){return JSON.stringify({baseRevision:c.base?.updatedAt||'',jd:window.NextOfferJobs?.savedJD?.(id)||''});}
function panel(job,jd,profile){const c=read(),r=readiness(jd),d=c.drafts[job.id]||(job.aliases||[]).map(id=>c.drafts[id]).find(Boolean)||{};return `<section class="card resume-job"><h3>Your resume prompt for this job</h3><p>${r.hasResume?'Base resume saved privately.':'Add your private base resume in Settings.'} ${r.hasJD?'Saved full JD included.':'Full JD not saved. The prompt asks your assistant to open the employer link if browsing is available; otherwise paste the full JD here.'}</p><div class="small-actions"><button class="btn" data-nf="prompt" data-id="${E(job.id)}">Copy resume tailoring prompt</button><button class="btn white" data-go="settings">Edit base resume / template</button></div><details><summary>Preview the complete copy-and-paste prompt</summary><label for="resume-prompt-preview">Generated prompt (includes your private resume)<textarea id="resume-prompt-preview" class="review-input" rows="12" readonly>${E(prompt(job,jd,profile))}</textarea></label></details><h3>Review the tailored resume</h3><p>Paste the revised text or LaTeX returned by your chosen assistant. Saving an edited version clears its prior approval.</p><label for="resume-job-draft">Tailored resume for ${E(job.company)}<textarea id="resume-job-draft" class="review-input" rows="7" maxlength="100000">${E(d.text||'')}</textarea></label><div class="small-actions"><button class="btn white" data-resume-action="save-draft" data-id="${E(job.id)}">Save tailored draft</button><button class="btn" data-resume-action="approve" data-id="${E(job.id)}" ${d.text?'':'disabled'}>Approve this resume</button></div><p>${d.approvedAt&&d.approvedText===d.text&&d.context===contextFor(job.id,c)?'This exact resume version is approved. The application has not been submitted.':d.text?'Draft saved; review before approval.':'No tailored resume saved for this job.'}</p><p><strong>Free application workflow:</strong> select the approved document in Simplify Copilot, autofill supported fields, review every answer and submit on the employer site. NextOffer does not control the extension or submit applications.</p><a href="https://help.simplify.jobs/en/articles/2415391-use-copilot-to-autofill-applications" target="_blank" rel="noopener">Official Simplify autofill and final-review instructions</a></section>`;}
document.addEventListener('submit',e=>{if(e.target.id!=='resume-settings')return;e.preventDefault();const form=new FormData(e.target),c=read();const text=String(form.get('base')||'').trim().slice(0,100000),source=String(form.get('source')||'').slice(0,200);if(!text&&c.base?.text){showToast('Your saved base resume was kept. Enter replacement text before saving.');return;}c.base={text,source,updatedAt:text===c.base?.text&&source===c.base?.source?c.base.updatedAt:new Date().toISOString()};c.template=String(form.get('template')||API.DEFAULT_TEMPLATE).slice(0,25000);if(write(c)){render();showToast('Base resume saved. Every job prompt will reuse it; signed-in account changes sync automatically.');}});
document.addEventListener('change',e=>{if(e.target.id!=='resume-source-file')return;const file=e.target.files?.[0];if(!file)return;if(file.size>150000){showToast('Use a text or .tex file below 150 KB.');return;}file.text().then(text=>{if(/\.json$/i.test(file.name)){const imported=JSON.parse(text);if(imported.kind!=='NextOffer private resume backup'||typeof imported.base?.text!=='string'||typeof imported.template!=='string'||!imported.drafts||Array.isArray(imported.drafts))throw Error('Not a private resume backup.');if(!confirm('Restore this private resume backup? A recovery copy of current resume settings will remain on this device.'))return;localStorage.setItem(storageKey()+':before-import:'+Date.now(),JSON.stringify(read()));const drafts={};for(const [id,d] of Object.entries(imported.drafts)){if(d&&typeof d.text==='string')drafts[id]={text:d.text.slice(0,100000),savedAt:String(d.savedAt||''),approvedAt:null,approvedText:null,context:String(d.context||'')};}if(write({base:{text:imported.base.text.slice(0,100000),source:String(imported.base.source||'').slice(0,200),updatedAt:new Date().toISOString()},template:imported.template.slice(0,25000),drafts})){render();showToast('Private resume backup restored. Review tailored drafts before approving them again.');}return;}document.querySelector('#resume-base-text').value=text.slice(0,100000);document.querySelector('#resume-source-label').value=file.name;showToast('File loaded into the form. Save to use it in prompts.');}).catch(()=>showToast('Could not read the file. Paste the text instead.'));});
document.addEventListener('click',e=>{const b=e.target.closest('[data-resume-action]');if(!b)return;e.preventDefault();const c=read(),action=b.dataset.resumeAction,id=b.dataset.id;
 if(action==='sign-in'){document.querySelector('#cloud-login')?.click();return;}
 if(action==='use-device-base'){const device=readDevice();if(device.base?.text){c.base={...device.base,updatedAt:new Date().toISOString()};if(write(c)){render();showToast('Retained device version queued for private account sync.');}}return;}
 if(action==='download'){const blob=new Blob([JSON.stringify({kind:'NextOffer private resume backup',version:1,exportedAt:new Date().toISOString(),...c},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=`nextoffer-private-resume-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);return;}
 if(action==='import-local'){const local=read('nextoffer_resume_private_v1:local');if(!local.base?.text)return;c.base={...local.base};if(!c.template&&local.template)c.template=local.template;if(write(c)){render();showToast('Device resume saved to this private account; other application progress was preserved.');}return;}
 try{const value=document.querySelector('#resume-job-draft')?.value||'';if(action==='save-draft')c.drafts[id]=API.saveDraft(c.drafts[id],value,new Date().toISOString(),contextFor(id,c));if(action==='approve'){const displayedJD=document.querySelector('#nf-jd');if(displayedJD&&displayedJD.value!==(window.NextOfferJobs?.savedJD?.(id)||''))throw Error('Save the edited job description before approving the resume.');c.drafts[id]=API.approveDraft(c.drafts[id],value,new Date().toISOString(),contextFor(id,c));}if(write(c)){render();showToast(action==='approve'?'Resume version approved. No application was submitted.':'Tailored draft saved; approval required.');}}catch(err){showToast(err.message);}
});
window.NextOfferResumes={settings,panel,prompt,readiness,reconcileAccount,baseText:()=>read().base?.text||''};
reconcileAccount();
})();
