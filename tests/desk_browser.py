"""Exercise local Netlify rewrites and mock every external request."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
routes = dict(line.split()[:2] for line in (root / '_redirects').read_text().splitlines())
rows = []


def serve(route):
    request = route.request
    url = urlsplit(request.url)
    if url.hostname == 'fixture.invalid' and url.path in routes:
        return route.fulfill(path=root / routes[url.path].lstrip('/'))
    if not url.hostname.endswith('.supabase.co'):
        return route.abort()
    body = request.post_data_json or {}
    action = body.get('action', url.path.split('/')[-1])
    admin = request.headers.get('authorization') == 'Bearer aaa.mfa.ccc'
    data = {
        'me': {'admin': admin, 'account': {'business_name': 'Example'}, 'requests': [], 'activity': []},
        'user': {'factors': [{'id':'example','factor_type':'totp','status':'verified'}]},
        'challenge': {'id': 'challenge'},
        'verify': {'access_token':'aaa.mfa.ccc','refresh_token':'fixture'},
        'admin_list': {'accounts':[{'business_name':'Example', 'user_id':'client'}]},
        'desk': {'rows':rows, 'revision':len(rows)+1, 'next':'baseline' if rows else 'scope'},
        'milestones': {'items':[{'summary':'Approved example', 'created_at':'2027-01-01'}]}
    }
    if action in ('admin_list','desk','record'):
        assert admin
    if action == 'record':
        rows.append(dict(body, created_at='2027-01-01'))
    route.fulfill(json=data.get(action, {'ok':True}))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'))
    page = browser.new_page(viewport={'width':375,'height':812})
    page.set_default_timeout(4000)
    page.route('**/*', serve)
    page.add_init_script("sessionStorage.setItem('visible365:sandbox:access:v1','aaa.bbb.ccc')")
    page.goto('https://fixture.invalid/admin/')
    page.fill('#desk input','123456')
    page.click('#step')
    page.select_option('#client','client')
    page.fill('#note','Internal evidence')
    page.fill('#task','Review baseline')
    page.fill('#due','2027-02-01')
    page.click('#save-record')
    page.wait_for_selector('h2:text("baseline")')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.goto('https://fixture.invalid/waas/')
    page.click('[data-tab=activity]')
    page.get_by_text('Approved example').wait_for()
    assert 'Internal evidence' not in page.inner_text('body')
    browser.close()

