/* Public policy only. Personal authorization values are entered privately at runtime. */
(function(root){
'use strict';
const matches=(s,r)=>r.test(String(s||''));
function evaluate(j,profile={}){
 const text=[j.title,j.education,j.description,j.private_jd].filter(Boolean).join(' '),low=text.toLowerCase();
 let education='unknown',reason='Graduation eligibility not verified.';
 const bachelor=matches(text,/bachelor|undergrad|b\.s\.|bsc/i),graduate=matches(text,/master|ph\.?d|doctoral|\bmba\b/i);
 if(matches(text,/master[^.;]{0,25}only|ph\.?d[^.;]{0,25}only|must be (?:currently )?enrolled in (?:a )?master/i)||(graduate&&!bachelor&&(matches(text,/only|required|must|\bmba\b|ph\.?d|doctoral/i)||matches(j.education+' '+j.title,/master/i)))||matches(text,/completed (?:bachelor|undergraduate)|bachelor.{0,30}(?:completed|before (?:the )?(?:internship|start))/i)){education='ineligible';reason='Required degree level excludes a current undergraduate.';}
 else if(bachelor){education='plausible';reason='Undergraduates accepted; graduation window not verified.';}
 const years=[...text.matchAll(/20(?:2[6-9]|3[0-2])/g)].map(x=>Number(x[0]));
 const gradClause=text.match(/(?:graduat\w*|degree completion)[^.\n;]{0,130}/i)?.[0]||'';
 const gradYears=[...gradClause.matchAll(/20\d\d/g)].map(x=>Number(x[0]));
 if(gradYears.length){
  let lo=Math.min(...gradYears),hi=Math.max(...gradYears),target='2028-06-01';
  const months={jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'};
  const dated=[...gradClause.matchAll(/(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s+(20\d\d)/ig)].map(m=>`${m[2]}-${months[m[1].slice(0,3).toLowerCase()]}-01`);
  const outside=2028<lo||2028>hi||(dated.length>=2&&(target<dated[0]||target>dated[dated.length-1]));
  if(outside){education='ineligible';reason='Mandatory graduation window excludes June 2028.';}
  else if(bachelor&&education!=='ineligible'){education='eligible';reason='Undergraduate and June 2028 graduation match stated requirements; verify the official posting.';}
 }
 if(j.graduation_min||j.graduation_max){if((j.graduation_min&&'2028-06-01'<j.graduation_min)||(j.graduation_max&&'2028-06-01'>j.graduation_max)){education='ineligible';reason='Mandatory graduation window excludes June 2028.';}}
 let term='verification',termConfirmed=false;
 const schedule=[j.title,j.board_terms,j.description,j.private_jd].filter(Boolean).join(' ').replace(/(?:graduat\w*|degree completion)[^.\n;]{0,130}/ig,'');
 const fixedYear=matches(schedule,/(?:summer|spring|winter|fall|autumn)\s+20\d\d/i)&&!matches(schedule,/(?:summer|spring|winter|fall|autumn)\s+2027/i);
 const nonIntern=matches(text,/new[ -]?grad|permanent|full[ -]?time employee/i)&&!matches(j.title,/intern|co[ -]?op|placement/i);
 const january=matches(schedule,/\b(?:jan(?:uary)?|feb(?:ruary)?|winter)\b/i)&&!matches(schedule,/spring|flexible|march|april|mar\s+2027|apr\s+2027/i);
 if(j.closed||fixedYear||nonIntern||j.employment_type==='permanent')term='ineligible';
 else if(j.start_date){
  if(j.start_date>='2027-06-14'&&j.start_date<='2027-07-31'){term='summer';termConfirmed=true;}
  else if(j.start_date>='2027-03-22'&&j.start_date<='2027-04-15'&&(!j.end_date||j.end_date<='2027-08-31')){term='spring';termConfirmed=true;}
 }else if(january)term='ineligible';
 else if(matches(schedule,/spring[\s/&–-]+summer|spring|off[ -]?cycle/i)){term='spring';}
 else if(matches(schedule,/summer\s*2027|2027.{0,15}summer/i)){term='summer';}
 else if(j.term==='Summer')term='summer';
 else if(j.term==='Spring / off-cycle')term='spring';
 if(matches(schedule,/\bfall\b|\bautumn\b/i)&&!matches(schedule,/spring|summer|flexible/i))term='ineligible';
 const evidence=/^https:\/\//.test(j.official_evidence||'')?j.official_evidence:'';
 let authorization='unknown',authReason="Needs verification. Official posting does not establish a compatible authorization path.";
 const country=j.country_code||'unknown',current=(profile.countries||{})[country]||(profile.jobCountry===country?profile.currentAuthorization:'unknown')||'unknown';
 const citizenship=matches(text,/(?:u\.?s\.?|united states) citizen|citizenship required|security clearance/i);
 const unrestricted=matches(text,/unrestricted (?:work|employment) authorization|without (?:current or future |now or in the future )?sponsorship/i);
 const noSponsor=matches(text,/no (?:visa )?sponsorship|(?:cannot|do not|does not|will not|unable to) (?:provide |offer )?sponsor/i);
 const cpt=matches(text,/(?:accept|eligible|welcome|consider)[^.]{0,35}\b(?:cpt|opt)\b|(?:cpt|opt)[^.]{0,30}(?:accepted|eligible|welcome)/i);
 if(evidence){
  if((citizenship&&profile.usCitizen==='no')||((citizenship||unrestricted)&&current==='none')){authorization='incompatible';authReason='Confirmed incompatible with current confirmed circumstances; review if circumstances change.';}
  else if(current==='confirmed'&&profile.confirmedUntil>='2027-08-31'&&profile.employerVerified===j.id){authorization='compatible';authReason='Confirmed compatible authorization path recorded privately for this employer and term.';}
  else if(cpt||noSponsor||matches(text,/visa sponsorship|right to work|work authori[sz]ation/i)){authorization='potential';authReason='Potentially compatible — employer verification needed. Future authorization is not approved authorization.';}
 }
 return {education,reason,term,termConfirmed,authorization,authReason,evidence,country,sponsorship:noSponsor?'Not offered per supplied official evidence':matches(text,/sponsor/i)?'Verify employer sponsorship policy':'Unknown',independent:cpt?'Acceptance stated; individual approval still required':'CPT/OPT acceptance not established',excluded:education==='ineligible'||term==='ineligible'};
}
function urgentAllowed(j,p={}){const e=evaluate(j,p);return !e.excluded&&e.authorization!=='incompatible'&&!j.stale&&['summer','spring'].includes(e.term);}
function rank(j,p={}){const e=evaluate(j,p);return [e.termConfirmed?2:e.term==='verification'?0:1,e.education==='eligible'?2:e.education==='plausible'?1:0,({compatible:3,potential:2,unknown:1,incompatible:0})[e.authorization]];}
const api={evaluate,urgentAllowed,rank};if(typeof module!=='undefined')module.exports=api;root.NextOfferPolicy=api;
})(typeof window!=='undefined'?window:globalThis);
