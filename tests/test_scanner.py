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
    def test_html_terms_sections_and_non_obvious_pm_roles(self):
        raw = """## Product Management Internship Roles
<table><tr><th>Company</th><th>Role</th><th>Location</th><th>Terms</th><th>Application</th><th>Age</th></tr>
<tr><td>Example</td><td>Payments Intern</td><td>London | Remote</td><td>Spring 2027</td><td><a href="https://employer.test/pm/1">Apply</a></td><td>2d</td></tr>
<tr><td>↳</td><td>Product Test Engineering Co-op</td><td>Boston</td><td>Winter 2027</td><td><a href="https://employer.test/pm/2">Apply</a></td><td>3d</td></tr>
<tr><td>Closed</td><td>Product Manager Intern</td><td>London</td><td>Spring 2027</td><td>🔒</td><td>5d</td></tr></table>
## Software Engineering Internship Roles
<table><tr><td>Other</td><td>Software Engineer Intern</td><td>NY</td><td><a href="https://employer.test/swe">Apply</a></td><td>1d</td></tr></table>"""
        stats={};rows=scan.markdown_jobs(raw,'Simplify Off-Season','https://example.test',stats)
        self.assertEqual(len(rows),2);self.assertEqual(rows[0]['location'],'London | Remote')
        self.assertEqual(rows[1]['company'],'Example');self.assertIn('Product Management',rows[0]['source_section'])
        self.assertEqual(evaluate(rows[0])['term'],'spring');self.assertEqual(evaluate(rows[1])['excluded'],True)
        self.assertEqual(stats['board_rows'],4);self.assertEqual(stats['skipped']['closed_or_missing_application'],1)
        self.assertEqual(stats['skipped']['outside_target_tracks_or_not_internship'],1)
    def test_markdown_header_mapping_role_links_and_escaped_pipe(self):
        raw=r"""## Data internships
| Location | Company | Role | Age |
| --- | --- | --- | --- |
| Remote \| US | Example | [Data Scientist Intern](https://employer.test/ds/1) | 1d |
| London | ↳ | [Data Analyst Intern](https://employer.test/ds/2) | 2d |
"""
        rows=scan.markdown_jobs(raw,'Data board','https://example.test')
        self.assertEqual(len(rows),2);self.assertEqual(rows[0]['url'],'https://employer.test/ds/1')
        self.assertEqual(rows[1]['company'],'Example');self.assertEqual(rows[0]['location'],'Remote | US')
    def test_feed_keeps_over_3000_and_reports_partial_sources(self):
        import tempfile
        rows=[{'company':'Example','title':f'Data Analyst Intern {i}', 'location':'London','url':f'https://employer.test/jobs/{i}'} for i in range(3005)]
        with tempfile.TemporaryDirectory() as temp:
            out=Path(temp)/'feed.json'
            with patch.object(scan,'OUT',out),patch.object(scan,'SOURCES',[{'name':'Fixture','format':'json','path':'https://example.test','enabled':True}]),patch.object(scan,'fetch',return_value=json.dumps({'listings':rows,'partial':True})):scan.main()
            feed=json.loads(out.read_text());self.assertEqual(feed['total'],3005)
            self.assertFalse(feed['coverage']['truncated']);self.assertTrue(feed['source_status']['Fixture']['partial'])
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
