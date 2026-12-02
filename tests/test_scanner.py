import datetime as dt
import json
import unittest
from pathlib import Path
from unittest.mock import patch
import scan_jobs as scan
import notify_matches as notify
from job_policy import evaluate

class PolicyTests(unittest.TestCase):
    def test_shared_cases(self):
        for c in json.loads(Path('tests/policy-cases.json').read_text()):
            with self.subTest(c['name']):
                v=evaluate(c['job'],c.get('profile'))
                for k,x in c['expect'].items():self.assertEqual(v[k],x,k)
    def test_simplify_html_and_markdown_duplicates(self):
        raw='<table><tr><td>Example</td><td>Data Analyst Intern Summer 2027</td><td>London</td><td><a href="https://employer.test/jobs/1">Apply</a></td><td>1d</td></tr></table>'
        rows=scan.markdown_jobs(raw,'Summer board','https://github.com/example/repo')
        self.assertEqual(len(rows),1);self.assertEqual(rows[0]['url'],'https://employer.test/jobs/1')
        other=rows[0].copy();other['url']='https://simplify.jobs/job/1'
        self.assertEqual(scan.prefer(rows[0],other)['url'],rows[0]['url'])
    def test_csv_adapter(self):
        raw='company,title,location,url,season\nExample,Data Analyst Intern,London,https://employer.test/jobs/2,Summer 2027\n'
        self.assertEqual(len(scan.csv_jobs(raw,'CSV test','https://example.test')),1)
    def test_dedupe_and_source_errors_visible(self):
        source=[{'name':'A','format':'json','path':'https://example.test/a','enabled':True},{'name':'B','format':'json','path':'https://example.test/b','enabled':True},{'name':'C','format':'json','path':'https://example.test/c','enabled':True}]
        import tempfile
        with tempfile.TemporaryDirectory() as temp:
            out=Path(temp)/'feed.json';good=json.dumps([{'company':'Example','title':'Data Analyst Intern Summer 2027','location':'London','url':'https://employer.test/jobs/1'}])
            with patch.object(scan,'OUT',out),patch.object(scan,'SOURCES',source),patch.object(scan,'fetch',side_effect=[good,good,ValueError('format changed')]):scan.main()
            d=json.loads(out.read_text());self.assertEqual(d['total'],1);self.assertEqual(d['source_status']['B']['duplicates'],1);self.assertEqual(d['source_status']['C']['status'],'error')
    def test_ineligible_never_alerted_and_future_permission_not_current(self):
        when=dt.datetime.now(dt.timezone.utc)
        j={'id':'1','title':'Summer 2027 Data Analyst Intern','country_code':'US','date_basis':'employer-posted','posted_at':when.isoformat(),'date_precision':'instant','official_evidence':'https://employer.test','description':'Unrestricted work authorization required'}
        p={'jobCountry':'US','currentAuthorization':'none','futurePath':'possible future approval'}
        self.assertIsNone(notify.urgency(j,when,p))
        j['description']="Master's students only";self.assertIsNone(notify.urgency(j,when))
    def test_board_date_never_employer_hour(self):
        when=dt.datetime.now(dt.timezone.utc)
        j={'id':'1','title':'Summer 2027 Data Analyst Intern','date_basis':'board-added','posted_at':when.isoformat(),'date_precision':'instant'}
        self.assertEqual(notify.urgency(j,when)[0],1)
    def test_notification_requires_confirmed_api_response(self):
        class Response:
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def read(self,n):return b'{"ok":false}'
        with patch.object(notify.urllib.request,'urlopen',return_value=Response()):self.assertFalse(notify.send('fixture','fixture','test'))
        Response.read=lambda self,n:b'{"ok":true}'
        with patch.object(notify.urllib.request,'urlopen',return_value=Response()):self.assertFalse(notify.send('fixture','fixture','test'))
        Response.read=lambda self,n:b'{"ok":true,"result":{"message_id":1}}'
        with patch.object(notify.urllib.request,'urlopen',return_value=Response()):self.assertTrue(notify.send('fixture','fixture','test'))
        with patch.object(notify.urllib.request,'urlopen',side_effect=Exception('secret url')):self.assertFalse(notify.send('fixture','fixture','test'))

if __name__=='__main__':unittest.main()
