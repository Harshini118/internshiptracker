#!/usr/bin/env python3
"""NextOffer public internship feed generator. Standard library only.

Reads openly published job-board JSON/Markdown, keeps source links and dates, and
publishes public job metadata ONLY. Never include applicant records or auth keys.
"""
from __future__ import annotations
import csv
import io
from job_policy import evaluate
import datetime as dt
import hashlib
import html
import json
import os
from pathlib import Path
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'jobs' / 'feed.json'
BASE = 'https://raw.githubusercontent.com/'
USER_AGENT = 'NextOffer-InternshipFinder/2.0 (public GitHub boards; 20-minute schedule)'
SOURCES = json.loads((ROOT/'jobs'/'sources.json').read_text())['sources']
ROLE = re.compile(r'\b(data\s+(?:analytic\w*|analys\w*|science|scientist|insight\w*|engineer\w*|operations)|analytics?|business\s+(?:intelligence|analys\w*|insights?|operations?|strategy)|BI\b|intelligence|insights?|reporting|product\s+(?:analytic\w*|analys\w*|manag\w*|operations?|strateg\w*)|technical\s+program|program\s+manag\w*|project\s+manag\w*|project\s+coordinat\w*|operations?\s+(?:analys\w*|research|strateg\w*|intern)|machine\s+learning|applied\s+(?:ml|ai)|decision\s+science|marketing\s+analytic\w*|growth\s+analys\w*|customer\s+(?:analys\w*|insights?)|supply\s+chain\s+analys\w*|financial\s+analys\w*|research\s+analys\w*|ai\s+product|business\s+systems)\b', re.I)
WRONG = re.compile(r'\b(phd|ph\.d\.?|doctoral|postdoctoral|senior|staff\s+engineer|principal\s+engineer|senior\s+manager)\b', re.I)
INTERNSHIP = re.compile(r'\b(intern\w*|co[\s-]?op|placement|apprentice|working\s+student|werkstudent|stage|stagiaire|practicante)\b', re.I)
SPRING = re.compile(r'\b(spring|winter|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|april|off[\s-]?cycle|co[\s-]?op)\b', re.I)
SUMMER = re.compile(r'\b(summer|jun(?:e)?|jul(?:y)?|aug(?:ust)?)\b', re.I)
MD_LINK = re.compile(r'\[([^\]]+)\]\((https?://[^\s)]+)(?:\s+[^)]*)?\)')
HTML_LINK = re.compile(r'<a\b[^>]*href=["\'](https?://[^"\']+)["\'][^>]*>', re.I)


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z')


def fetch(url: str):
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT, 'Accept': 'application/json,text/plain,*/*'})
    with urllib.request.urlopen(req, timeout=35) as r:
        return r.read(12 * 1024 * 1024).decode('utf-8-sig', errors='replace')


def clean(s):
    s = str(s or '')
    s = re.sub(r'<br\s*/?>', ', ', s, flags=re.I)
    s = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', s)
    s = MD_LINK.sub(lambda m: m.group(1), s)
    s = re.sub(r'<[^>]*>', ' ', s)
    s = s.replace('**', '').replace('__', '').replace('~~', '').replace('`', '').replace('↳', '').replace('🛂', '')
    return re.sub(r'\s+', ' ', html.unescape(s)).strip(' |,')[:240]


def best_link(s):
    # Prefer an employer ATS/apply link, not the GitHub board itself.
    a = [m.group(2) for m in MD_LINK.finditer(s)] + HTML_LINK.findall(s)
    for raw in a:
        url = html.unescape(raw).replace('&amp;', '&')
        if 'shields.io' in url or 'img.shields.io' in url:
            continue
        if urllib.parse.urlparse(url).scheme in ('https', 'http'):
            return url
    return ''


def normalized_url(u):
    if not u: return ''
    p = urllib.parse.urlparse(u)
    if p.scheme not in ('http','https') or not p.hostname: return ''
    qs = [(k,v) for k,v in urllib.parse.parse_qsl(p.query, keep_blank_values=True) if not k.lower().startswith('utm_') and k not in ('ref', 'source')]
    return urllib.parse.urlunparse((p.scheme, p.netloc.lower(),p.path, '', urllib.parse.urlencode(qs),'')).rstrip('/')


def term_for(title, text='', source=''):
    x = ' '.join((title, text))
    # 'spring' and 'summer' are less ambiguous than the source filename.
    if re.search(r'\b(spring|winter|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|april|off[\s-]?cycle)\b', x, re.I): return 'Spring / off-cycle'
    if SUMMER.search(x): return 'Summer'
    if SPRING.search(x): return 'Spring / off-cycle'
    if 'off-cycle' in source.lower() or 'off-season' in source.lower(): return 'Spring / off-cycle'
    if 'summer' in source.lower(): return 'Summer'
    return 'Unspecified'


def included(title, context=''):
    if not ROLE.search(title): return False
    # Degree filtering is evidence-based in the policy; keep public metadata for audit.
    if re.search(r'\b(senior|principal|postdoctoral)\b',title,re.I): return False
    # GitHub lists include some full-time roles; require internship / placement evidence.
    if not INTERNSHIP.search(title) and not INTERNSHIP.search(context): return False
    return True


def key_for(company, title, location):
    def norm(x): return re.sub(r'[^a-z0-9]+','', (x or '').lower())
    return hashlib.sha1(f'{norm(company)}|{norm(title)}|{norm(location)}'.encode()).hexdigest()[:18]


def parse_board_date(raw, origin='board-reported'):
    """Best-effort UTC timestamp + date precision. Never pass a date-added field as an exact posting time.

    Precision is instant, hour, day or unknown. Relative dates are board estimates.
    For board-added dates the timestamp means board entry date, not employer publication.
    """
    original = clean(raw)[:60]
    if not original: return '', 'unknown', 'unknown'
    t = dt.datetime.now(dt.timezone.utc)
    # Full timezone-aware timestamp. Raw ISO strings without timezones are treated as UTC.
    try:
        if re.match(r'^\d{4}-\d\d-\d\d[Tt ]\d\d:', original):
            obj = dt.datetime.fromisoformat(original.replace('Z', '+00:00'))
            if obj.tzinfo is None: obj = obj.replace(tzinfo=dt.timezone.utc)
            return obj.astimezone(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z'), 'instant', origin
    except (ValueError, OverflowError): pass
    # Relative ages on GitHub boards: e.g. 20m, 2h, 3d, 2w. Only hour/minute has hourly precision.
    match = re.fullmatch(r'(\d{1,3})\s*(m|min|h|hr|d|day|w|wk)s?', original, re.I)
    if match:
        amount=int(match.group(1));unit=match.group(2).lower()[0]
        if unit=='m': delta=dt.timedelta(minutes=amount)
        elif unit=='h': delta=dt.timedelta(hours=amount)
        elif unit=='d': delta=dt.timedelta(days=amount)
        else: delta=dt.timedelta(weeks=amount)
        stamp=(t-delta).isoformat(timespec='seconds').replace('+00:00','Z')
        return stamp, ('hour' if unit in ('m','h') else 'day'), origin+'-relative'
    if re.fullmatch(r'\d{4}-\d\d-\d\d', original):
        try:
            d=dt.date.fromisoformat(original)
            # Midnight is a placeholder; NEVER treat day-only precision as under one hour.
            return d.isoformat()+'T00:00:00Z','day',origin
        except ValueError: pass
    # e.g. Nov 23, Nov 23 2026. GitHub uses "Date Added" not employer posted.
    match=re.fullmatch(r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?',original,re.I)
    if match:
        mo={k:i for i,k in enumerate(('jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'),1)}[match.group(1)[:3].lower()]
        year=int(match.group(3) or t.year)
        try:
            d=dt.date(year,mo,int(match.group(2)))
            if not match.group(3) and d>t.date()+dt.timedelta(days=2):d=d.replace(year=year-1)
            return d.isoformat()+'T00:00:00Z','day',origin
        except ValueError:pass
    return '', 'unknown', 'unknown'


def make_job(title, company, location, url, source, source_url, posted_at='', context='', education='', description='', code='', date_basis='board-reported', category_context=''):
    title, company, location = clean(title), clean(company), clean(location)
    url = normalized_url(url)
    if not title or not company or not url or not (included(title,context) or category_context and INTERNSHIP.search(title+' '+category_context)): return None
    if not location: location = 'Location not listed'
    stamp,precision,basis=parse_board_date(posted_at,date_basis)
    return {
        'id': key_for(company,title,location),
        'title': title, 'company': company, 'location': location,
        'term': term_for(title, context, source),
        'url': url, 'source': source, 'source_url': source_url,
        'posted_at': stamp,
        'posted_at_raw': clean(posted_at)[:60],
        'date_precision': precision, 'date_basis': basis,
        'education': clean(education),
        'description': re.sub(r'<[^>]*>', ' ', str(description or ''))[:20000],
        'country_code': code or '',
        'full_jd_available': bool(description and len(description)>200),
        'requirements_provenance':'board metadata; verify on employer site',
    }


def json_jobs(text, source, source_url, stats=None):
    parsed = json.loads(text)
    listings = (parsed.get('listings') if parsed.get('listings') is not None else parsed.get('jobs',[])) if isinstance(parsed, dict) else parsed
    if not isinstance(listings, list): raise ValueError('JSON has no listings array')
    stats=stats if stats is not None else {}
    stats.update(board_rows=len(listings), skipped={})
    jobs = []
    for row in listings:
        if not isinstance(row, dict): continue
        if str(row.get('employment_type','')).lower()=='new-grad' or row.get('is_active') is False or row.get('closed') is True:
            stats['skipped']['closed_or_new_grad']=stats['skipped'].get('closed_or_new_grad',0)+1
            continue
        job = make_job(
            row.get('title') or row.get('role') or row.get('position'),
            row.get('company') or row.get('companyName'),
            row.get('location') or row.get('locations'),
            row.get('listingUrl') or row.get('url') or row.get('link') or row.get('apply_url') or row.get('application_url'),
            source,source_url,
            row.get('postedAt') or row.get('posted_at') or row.get('posted') or row.get('firstIndexedAt') or row.get('first_seen_at') or '',
            row.get('term') or row.get('season') or row.get('season_inferred') or row.get('start_date') or row.get('employment_type') or 'internship',
            row.get('education') or '',
            row.get('description') or '',
            row.get('locationCountryCode') or '',
            ('board-reported' if row.get('postedAt') or row.get('posted_at') or row.get('posted') else 'board-indexed'),
        )
        if job:
            job['full_jd_available']=row.get('full_jd_available') is True
            for key in ('official_evidence','country_code','start_date','end_date','graduation_min','graduation_max'):
                if row.get(key):job[key]=row[key]
            job['board_terms']=clean(row.get('term') or row.get('season') or row.get('season_inferred') or '')
            jobs.append(job)
        else: stats['skipped']['outside_target_tracks_or_invalid']=stats['skipped'].get('outside_target_tracks_or_invalid',0)+1
    stats['imported']=len(jobs)
    return jobs


def markdown_jobs(text, source, source_url, stats=None):
    """Read tables in document order, preserving headings, terms and column schemas."""
    stats = stats if stats is not None else {}
    stats.update(board_rows=0, skipped={}, sections={})
    out, headings, prev_company, headers = [], '', '', []
    def skip(reason):
        stats['skipped'][reason] = stats['skipped'].get(reason, 0) + 1
    # Treat an HTML table as a unit: a literal pipe inside a cell is not a delimiter.
    tokens = re.finditer(r'^#{1,6}[^\n]*|<table\b[^>]*>[\s\S]*?</table>|^\s*\|[^\n]+', text, re.I | re.M)
    for token in tokens:
        block = token.group().strip()
        if block.startswith('#'):
            headings = clean(block.lstrip('#'))[:100]
            headers, prev_company = [], ''
            continue
        is_html = block.lower().startswith('<table')
        if is_html:
            headers, prev_company = [], ''
            raw_rows = [re.findall(r'<t[dh]\b[^>]*>([\s\S]*?)</t[dh]>', row, re.I)
                        for row in re.findall(r'<tr\b[^>]*>([\s\S]*?)</tr>', block, re.I)]
        else:
            raw_rows = [re.split(r'(?<!\\)\|', block.strip('|'))]
        for cells in raw_rows:
            cells = [c.strip().replace('\\|', '|') for c in cells]
            if len(cells) < 3 or all(re.fullmatch(r':?-+:?', c.replace(' ','')) for c in cells[:3]): continue
            names = [clean(c).lower() for c in cells]
            if any(n in ('company','employer','organization') for n in names) and any(n in ('role','title','position','job title') for n in names):
                headers, prev_company = names, ''
                continue
            def field(names, fallback=None):
                idx = next((i for i,h in enumerate(headers) if h in names), fallback)
                return cells[idx] if idx is not None and idx < len(cells) else ''
            stats['board_rows'] += 1
            section = stats['sections'].setdefault(headings or 'Uncategorized', {'board_rows':0,'imported':0})
            section['board_rows'] += 1
            first = clean(field(('company','employer','organization','name'), 0))
            role = clean(field(('role','title','position','job title'), 1))
            loc = clean(field(('location','locations'), 2))
            if first not in ('','↳','same','—','-'): prev_company = first
            company = prev_company
            apply = field(('application','application/link','apply','link','apply link'))
            url = best_link(apply) if apply else ''
            if not url:
                # No application link means closed/archive, never substitute a company homepage.
                if headers and any(h in ('application','application/link','apply','link','apply link') for h in headers):
                    skip('closed_or_missing_application'); continue
                url = next((best_link(c) for c in cells[3:] if best_link(c)), '') or best_link(field(('role','title','position'),1))
            board_terms = clean(field(('terms','term','season','seasons')))
            context = board_terms or headings + ' internship'
            # PM boards include titles such as Payments Intern and Product Test Engineering.
            # Use the curator's category rather than silently losing these rows.
            category_context = headings if re.search(r'product management|data science|data analytics|business intelligence|technical program', headings, re.I) else ''
            if not included(role, context) and not (category_context and INTERNSHIP.search(role+' '+headings) and not re.search(r'\b(senior|principal|postdoctoral)\b',role,re.I)):
                skip('outside_target_tracks_or_not_internship'); continue
            education = clean(field(('education','degree','requirements')))
            if not education: education = next((clean(c) for c in cells[3:] if re.search(r'undergrad|bachelor|master|phd|degree',c,re.I)), '')
            date = clean(field(('age','date','date added','posted','posted at','date posted')))
            if not date: date = next((clean(c) for c in reversed(cells[3:]) if re.fullmatch(r'\d+\s*[dwhm]|\d{4}-\d\d-\d\d|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* \d{1,2}(?:,? \d{4})?',clean(c),re.I)), '')
            job = make_job(role,company,loc,url,source,source_url,date,context,education,date_basis='board-added',category_context=category_context)
            if job:
                job['board_terms'], job['source_section'] = board_terms, headings
                out.append(job); section['imported'] += 1
            else: skip('invalid_or_missing_fields')
    stats['imported'] = len(out)
    return out


def csv_jobs(text, source, source_url, stats=None):
    rows=list(csv.DictReader(io.StringIO(text)))
    return json_jobs(json.dumps(rows),source,source_url,stats)


def prefer(a,b):
    # Prefer ATS links, source metadata and richer descriptions.
    def rank(j):
        u=j.get('url','')
        direct = not any(x in u for x in ('dreamworkhq.com/job/', 'simplify.jobs/job/', 'github.com/'))
        return (int(bool(j.get('official_evidence')))*20 + int(direct)*5 + int(bool(j.get('posted_at'))) + int(bool(j.get('education'))) + len(j.get('description',''))/100)
    return a if rank(a)>=rank(b) else b


def main():
    old={}
    if OUT.exists():
        try: old = json.loads(OUT.read_text())
        except (ValueError, OSError): old={}
    old_by_id = {j.get('id'):j for j in old.get('jobs',[]) if j.get('id')}
    found, source_status, failures = {}, {}, []
    by_url={}
    current = now()
    for entry in SOURCES:
        label,kind,path=entry['name'],entry['format'],entry['path']
        previous=old.get('source_status',{}).get(label,{})
        if not entry.get('enabled'):
            source_status[label]={'status':'not_ingested','reason':entry.get('reason'),'matched':0,'homepage':entry.get('homepage','https://github.com/'+('/'.join(path.split('/')[:2])))}
            continue
        url = 'https://github.com/Harshini118/internshiptracker/blob/main/'+path[6:] if path.startswith('local:') else path if path.startswith('https://') else BASE + path
        try:
            raw = (ROOT/path[6:]).read_text() if path.startswith('local:') else fetch(url)
            stats={}
            rows = json_jobs(raw,label,url,stats) if kind == 'json' else csv_jobs(raw,label,url,stats) if kind=='csv' else markdown_jobs(raw,label,url,stats)
            if not rows: raise ValueError('No relevant rows; source may have changed formatting')
            source_status[label] = {'status':'ok','matched':len(rows),'last_success':current,'last_retrieval':current,'last_update':json.loads(raw).get('updatedAt') or json.loads(raw).get('generatedAt') if kind=='json' and isinstance(json.loads(raw),dict) else None,'duplicates':0,'date_accuracy':'Board dates, not verified employer posting time','url':url,'attribution':entry.get('attribution',label)}
            source_status[label].update(stats)
            parsed_meta=json.loads(raw) if kind=='json' else {}
            if isinstance(parsed_meta,dict):source_status[label]['partial']=bool(parsed_meta.get('partial'))
            source_status[label]['unique_added']=0
            for job in rows:
                job['source_records']=[{'source':label,'url':job['url'],'section':job.get('source_section',''),'terms':job.get('board_terms','')}]
                url_parts=urllib.parse.urlparse(job['url']);url_key=job['url'] if url_parts.path.strip('/').lower() not in ('','careers','jobs','search') or url_parts.query else ''
                existing=(by_url.get(url_key) if url_key else None) or (job['id'] if job['id'] in found else None)
                prev=found.get(existing)
                if prev:
                    source_status[label]['duplicates']+=1
                    sources=list(dict.fromkeys(prev.get('sources',[prev['source']])+[label]))
                    aliases=list(dict.fromkeys(prev.get('aliases',[])+[job['id']]))
                    records=prev.get('source_records',[])+job['source_records']
                    records=list({json.dumps(r,sort_keys=True):r for r in records}.values())
                    sections=list(dict.fromkeys(prev.get('source_sections',[prev.get('source_section','')])+[job.get('source_section','')]))
                    job=prefer(prev,job).copy();job['source_sections']=[x for x in sections if x];job['id']=existing;job['sources']=sources;job['aliases']=aliases;job['source_records']=records
                else: source_status[label]['unique_added']+=1
                if url_key:by_url[url_key]=job['id']
                older=old_by_id.get(job['id']) or next((old_by_id[a] for a in job.get('aliases',[]) if a in old_by_id),{})
                job['first_seen']=older.get('first_seen',current)
                job['last_seen']=current
                job['stale']=False
                found[job['id']]=job
        except Exception as exc:
            failures.append(label)
            source_status[label]={'status':'error','reason':str(exc)[:180],'last_retrieval':current,'last_success':previous.get('last_success'),'matched':0}
            print(f'ERROR {label}: {exc}',file=sys.stderr)
    if not found:
        raise RuntimeError('No sources succeeded: refusing to publish an empty feed')
    # Keep items from failed sources for at most 72 hours and mark stale.
    for job_id, job in old_by_id.items():
        if job_id in found or job.get('source') not in failures: continue
        try:
            last = dt.datetime.fromisoformat(job['last_seen'].replace('Z','+00:00'))
            age = (dt.datetime.now(dt.timezone.utc)-last).total_seconds()
        except (ValueError,KeyError,TypeError): age=10**10
        if age<=72*3600:
            found[job_id] = dict(job, stale=True)
    jobs=list(found.values())
    # Prioritize newly indexed and recent source-reported postings, keeping Spring prominent.
    jobs.sort(key=lambda j:(j.get('first_seen',''),j.get('posted_at',''),j.get('term')=='Summer'),reverse=True)
    # Keep every indexed match. Pagination belongs in the UI, never a silent feed cap.
    new_ids=[j['id'] for j in jobs if j['id'] not in old_by_id and not any(a in old_by_id for a in j.get('aliases',[]))]
    feed={'version':5,'generated_at':current,'scan_every_minutes':20,'total':len(jobs),
          'new_count':len(new_ids), 'new_ids':new_ids,
          'coverage':{'truncated':False,'enabled_sources':sum(bool(s.get('enabled')) for s in SOURCES)},'source_status':source_status,'jobs':jobs, 'summer_count':sum(evaluate(j)['term']=='summer' and not evaluate(j)['excluded'] for j in jobs),'spring_count':sum(evaluate(j)['term']=='spring' and not evaluate(j)['excluded'] for j in jobs)}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(feed,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(f'Wrote {OUT}: {len(jobs)} roles, {feed["new_count"]} new, {len(failures)} source warnings')
    if failures: print('Failed: '+', '.join(failures),file=sys.stderr)
    return 0

if __name__=='__main__':
    sys.exit(main())
