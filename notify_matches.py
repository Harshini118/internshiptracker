#!/usr/bin/env python3
"""Optional *private* Telegram alerts for newly discovered, high-fit public jobs.

Only public job metadata is sent. Never sends a resume, personal profile,
account email, or application answers. Secrets must be GitHub Actions secrets.
No bot secrets, URLs containing bot secrets, or API payloads are printed.
"""
from __future__ import annotations
from job_policy import evaluate
import datetime as dt
import json
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request

FEED=Path(__file__).resolve().parent/'jobs'/'feed.json'


def fit(title, term=''):
    """Mirror NextOffer's *title-only* heuristic; not an employer ATS score."""
    title=(title or '').lower()
    def has(rx): return re.search(rx,title,re.I) is not None
    if has(r'product analytics|product data analy'): value=91
    elif has(r'business intelligence|\bbi\b'): value=91
    elif has(r'data analy|business analy|analytics intern|insights intern|reporting analy'): value=90
    elif has(r'data science|data scientist'): value=83
    elif has(r'product manag'): value=81
    elif has(r'technical program|tpm'): value=81
    elif has(r'project manag|program manag|product operations'): value=77
    elif has(r'operations|strategy|financial analyst|supply chain'): value=73
    else: value=65
    if term=='Summer':value+=0
    return min(98,value)


def age_hours(job, when):
    try:
        stamp=job.get('posted_at') or ''
        if not stamp:return None
        t=dt.datetime.fromisoformat(stamp.replace('Z','+00:00'))
        if t.tzinfo is None:t=t.replace(tzinfo=dt.timezone.utc)
        delta=(when-t).total_seconds()/3600
        return delta if delta>=-0.5 else None
    except (ValueError,TypeError):return None


def urgency(job, when, profile=None):
    e=evaluate(job,profile)
    if e['excluded'] or e['authorization']=='incompatible' or e['term'] not in ('summer','spring'):return None
    # A public scanner cannot infer private authorization. Unverified paths get discovery notices only.
    if e['authorization']!='compatible':
        return (1,'NEWLY DISCOVERED / ELIGIBILITY NEEDS VERIFICATION',fit(job.get('title',''))) if fit(job.get('title',''))>=90 else None
    score=fit(job.get('title',''),job.get('term',''))
    age=age_hours(job,when)
    precise=job.get('date_precision') in ('instant','hour') and job.get('date_basis')=='employer-posted'
    if precise and age is not None and 0<=age<=1 and score>=80:
        return (4,'EMPLOYER POSTED <1H',score)
    if precise and age is not None and 0<=age<=24 and score>=82:
        return (3,'REPORTED <24H',score)
    if precise and age is not None and 0<=age<=72 and score>=90:
        basis=job.get('date_basis','')
        return (2,'RECENT BOARD DATE' if basis.startswith('board') else 'POSTED <3D',score)
    if (age is None or not precise) and score>=90:
        # No posted date: alert as newly discovered, not newly posted.
        return (1,'DATE UNKNOWN / NEW TO FEED',score)
    return None


def candidates(feed, now=None, profile=None):
    now=now or dt.datetime.now(dt.timezone.utc)
    new=set(feed.get('new_ids',[]))
    if not new:return []
    jobs=[]
    for job in feed.get('jobs',[]):
        if job.get('id') not in new or job.get('stale'):continue
        status=urgency(job,now,profile)
        if status and (job.get('url') or '').startswith('https://'):
            jobs.append((status,job))
    return sorted(jobs,key=lambda pair:(evaluate(pair[1])['term']=='summer',pair[0][0],pair[0][2]),reverse=True)


STATUS=FEED.parent/'notification-status.json'

def send(token,chat,message):
    payload=urllib.parse.urlencode({'chat_id':chat,'text':message,'disable_web_page_preview':'true'}).encode()
    req=urllib.request.Request('https://api.telegram.org/bot'+token+'/sendMessage',data=payload,headers={'User-Agent':'NextOffer-alerts/5','Content-Type':'application/x-www-form-urlencoded'})
    try:
        with urllib.request.urlopen(req,timeout=15) as response:
            body=json.loads(response.read(65536))
            return body.get('ok') is True and isinstance(body.get('result'),dict) and bool(body['result'].get('message_id'))
    except Exception:
        return False  # Exceptions can contain token-bearing URLs. Never print them.

def main():
    stamp=dt.datetime.now(dt.timezone.utc).isoformat()
    try: old=json.loads(STATUS.read_text())
    except (OSError,ValueError): old={}
    token=os.environ.get('NEXTOFFER_TELEGRAM_BOT_TOKEN','').strip()
    chat=os.environ.get('NEXTOFFER_TELEGRAM_CHAT_ID','').strip()
    test=os.environ.get('NEXTOFFER_TEST_NOTIFICATION')=='1'
    try:profile=json.loads(os.environ.get('NEXTOFFER_AUTH_PROFILE','{}'))
    except ValueError:profile={}
    selected=[] if test else candidates(json.loads(FEED.read_text()),profile=profile)
    status={'version':1,'status':'not_configured','checked_at':stamp,'attempted_at':old.get('attempted_at'),'last_success_at':old.get('last_success_at'),'verified':old.get('verified',False),'result':old.get('result','none')}
    if token and chat:
        status['status']='no_matches'
        if test or selected:
            lines=['NextOffer — private notification test' if test else 'NextOffer — Summer first, Spring second', 'Discovery and fit estimates are not verified eligibility or employer ATS scores. Confirm authorization before employment.','']
            for (_,label,score),job in selected[:7]:
                lines.extend([f"{evaluate(job)['term'].upper()} | {label} | {score}/100 | {job.get('company','')} — {job.get('title','')}",str(job.get('url','')),''])
            lines.append('https://harshini118.github.io/internshiptracker/')
            ok=send(token,chat,'\n'.join(lines))
            status.update(status='delivered' if ok else 'failed',attempted_at=stamp,result='api_confirmed' if ok else 'not_confirmed',verified=ok)
            if ok:status['last_success_at']=stamp
            print('Telegram API delivery confirmed.' if ok else 'Telegram delivery not confirmed. No credentials printed.')
    else:
        status['verified']=False
        print('Telegram not configured. Set both repository Actions secrets.')
    STATUS.parent.mkdir(exist_ok=True)
    STATUS.write_text(json.dumps(status,indent=2)+'\n')
    print(f'Eligible discovery candidates: {len(selected)}. Status: {status["status"]}.')
    return 1 if status['status']=='failed' else 0

if __name__=='__main__':raise SystemExit(main())
