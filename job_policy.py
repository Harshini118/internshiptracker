"""Conservative public requirements policy; private notifier profile is never persisted."""
import re

def evaluate(j, profile=None):
    profile=profile or {}
    text=' '.join(str(j.get(k) or '') for k in ('title','education','description','private_jd'))
    has=lambda rx: bool(re.search(rx,text,re.I))
    bachelor=has(r'bachelor|undergrad|b\.s\.|bsc')
    graduate=has(r'master|ph\.?d|doctoral|\bmba\b')
    education='unknown'
    if has(r'master[^.;]{0,25}only|ph\.?d[^.;]{0,25}only|must be (?:currently )?enrolled in (?:a )?master') or graduate and not bachelor and (has(r'only|required|must|\bmba\b|ph\.?d|doctoral') or re.search(r'master',j.get('title','')+' '+j.get('education',''),re.I)):
        education='ineligible'
    elif bachelor: education='plausible'
    if has(r'completed (?:bachelor|undergraduate)|bachelor.{0,30}(?:completed|before (?:the )?(?:internship|start))'):education='ineligible'
    clause=re.search(r'(?:graduat\w*|degree completion)[^.\n;]{0,130}',text,re.I)
    if clause:
        years=[int(y) for y in re.findall(r'20\d\d',clause[0])]
        months={'jan':'01','feb':'02','mar':'03','apr':'04','may':'05','jun':'06','jul':'07','aug':'08','sep':'09','oct':'10','nov':'11','dec':'12'}
        dates=[y+'-'+months[m[:3].lower()]+'-01' for m,y in re.findall(r'(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s+(20\d\d)',clause[0],re.I)]
        if years and (not min(years)<=2028<=max(years) or len(dates)>=2 and not dates[0]<='2028-06-01'<=dates[-1]):education='ineligible'
        elif years and bachelor and education!='ineligible':education='eligible'
    if (j.get('graduation_min') and j['graduation_min']>'2028-06-01') or (j.get('graduation_max') and j['graduation_max']<'2028-06-01'):education='ineligible'
    term='verification';confirmed=False
    schedule=re.sub(r'(?:graduat\w*|degree completion)[^.\n;]{0,130}', '', ' '.join(str(j.get(k) or '') for k in ('title','board_terms','description','private_jd')), flags=re.I)
    timing=lambda rx: bool(re.search(rx,schedule,re.I))
    january=timing(r'\b(?:jan(?:uary)?|feb(?:ruary)?|winter)\b') and not timing(r'spring|flexible|march|april|mar\s+2027|apr\s+2027')
    if j.get('closed') or (timing(r'(?:summer|spring|winter|fall|autumn)\s+20\d\d') and not timing(r'(?:summer|spring|winter|fall|autumn)\s+2027')) or (has(r'new[ -]?grad|permanent|full[ -]?time employee') and not re.search(r'intern|co[ -]?op|placement',j.get('title',''),re.I)) or j.get('employment_type')=='permanent':term='ineligible'
    elif j.get('start_date'):
        if '2027-06-14'<=j['start_date']<='2027-07-31':term='summer';confirmed=True
        elif '2027-03-22'<=j['start_date']<='2027-04-15' and (not j.get('end_date') or j['end_date']<='2027-08-31'):term='spring';confirmed=True
    elif january:term='ineligible'
    elif timing(r'spring|off[ -]?cycle'):term='spring'
    elif timing(r'summer\s*2027|2027.{0,15}summer') or j.get('term')=='Summer':term='summer'
    elif j.get('term')=='Spring / off-cycle':term='spring'
    if timing(r'\bfall\b|\bautumn\b') and not timing(r'spring|summer|flexible'):term='ineligible'
    country=j.get('country_code') or 'unknown'
    current=profile.get('countries',{}).get(country) or (profile.get('currentAuthorization','unknown') if profile.get('jobCountry')==country else 'unknown')
    auth='unknown'
    if str(j.get('official_evidence','')).startswith('https://'):
        citizenship=has(r'(?:u\.?s\.?|united states) citizen|citizenship required|security clearance')
        restricted=has(r'unrestricted (?:work|employment) authorization|without (?:current or future |now or in the future )?sponsorship')
        if (citizenship and profile.get('usCitizen')=='no') or ((citizenship or restricted) and current=='none'):auth='incompatible'
        elif current=='confirmed' and profile.get('confirmedUntil','')>='2027-08-31' and profile.get('employerVerified')==j.get('id'):auth='compatible'
        elif has(r'cpt|opt|sponsor|right to work|work authori[sz]ation'):auth='potential'
    return {'education':education,'term':term,'termConfirmed':confirmed,'authorization':auth,'excluded':education=='ineligible' or term=='ineligible'}
