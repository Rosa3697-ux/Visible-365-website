"""Exercise local Netlify rewrites and mock every external request."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
routes = dict(line.split()[:2] for line in (root / '_redirects').read_text().splitlines())
csp = next(l.split(': ', 1)[1] for l in (root / '_headers').read_text().splitlines() if 'Content-Security-Policy' in l)
shots = os.environ.get('SHOTS')


def scenario(browser, enrolled, lang, width):
    rows, calls, errors, factors = [], [], [], []
    if enrolled:
        factors.append({'id': 'example', 'factor_type': 'totp', 'status': 'verified'})
    else:
        factors.append({'id': 'stale', 'factor_type': 'totp', 'status': 'unverified'})
    accounts = [
        {'user_id': 'client', 'business_name': 'Example Painting', 'industry': 'Painting', 'intake_state': 'submitted', 'website': '',
         'waas_projects': {'stage': 'design', 'preview_url': 'https://example.com/p', 'live_url': 'javascript:alert(1)'},
         'waas_delivery': [], 'waas_requests': [{'id': 'r'}]},
        {'user_id': 'late', 'business_name': '<img src=x onerror=alert(1)>', 'industry': 'Roofing', 'intake_state': 'draft', 'website': '',
         'waas_projects': {'stage': 'design'}, 'waas_requests': [],
         'waas_delivery': [{'stage': 'blocked', 'next_stage': 'audit', 'task': 'Get photos from owner', 'due': '2026-01-01'}]}]

    def serve(route):
        request = route.request
        url = urlsplit(request.url)
        if url.hostname == 'fixture.invalid':
            if url.path in routes:
                kind = {'.js': 'text/javascript', '.svg': 'image/svg+xml'}.get(Path(url.path).suffix, 'text/html')
                return route.fulfill(body=(root / routes[url.path].lstrip('/')).read_text(), content_type=kind, headers={'content-security-policy': csp})
            if (root / url.path.lstrip('/')).is_file():
                return route.fulfill(path=root / url.path.lstrip('/'))
            return route.fulfill(status=404)
        if not url.hostname.endswith('.supabase.co'):
            return route.abort()
        body = request.post_data_json or {}
        action = body.get('action', url.path.split('/')[-1])
        admin = request.headers.get('authorization') == 'Bearer aaa.mfa.ccc'
        calls.append((request.method, action, body))
        if action.startswith('admin_') or action in ('desk', 'record'):
            assert admin
        if action == 'record':
            rows.insert(0, dict(body, next_stage='baseline', created_at='2027-01-01'))
        data = {
            'me': {'staff': True, 'admin': admin, 'account': {'business_name': 'Example'}, 'requests': [], 'activity': []},
            'user': {'factors': factors},
            'factors': {'id': 'new', 'totp': {'qr_code': '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9"/></svg>', 'secret': 'FIXTUREKEY'}},
            'challenge': {'id': 'challenge'},
            'verify': {'access_token': 'aaa.mfa.ccc', 'refresh_token': 'fixture'},
            'admin_board': {'accounts': accounts},
            'admin_requests': {'requests': [{'id': 'r', 'category': 'content', 'details': 'Change hours', 'status': 'new', 'reply': '', 'minutes': 0, 'created_at': '2026-12-20'}]},
            'desk': {'rows': rows, 'revision': len(rows) + 1, 'next': 'baseline' if rows else 'scope'},
            'milestones': {'items': [{'summary': 'Approved example', 'created_at': '2027-01-01'}]}}
        route.fulfill(json=data.get(action, {'ok': True}))

    context = browser.new_context(viewport={'width': width, 'height': 812})
    page = context.new_page()
    page.set_default_timeout(4000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if 'Content Security Policy' in m.text else None)
    page.route('**/*', serve)
    page.add_init_script("if(!sessionStorage.getItem('visible365:sandbox:access:v1'))sessionStorage.setItem('visible365:sandbox:access:v1','aaa.bbb.ccc');sessionStorage.setItem('visible365:language','%s')" % lang)
    fits = lambda: page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    shot = lambda name: shots and page.screenshot(path=f'{shots}/{name}-{lang}-{width}.png', full_page=True)
    page.goto('https://fixture.invalid/admin/')
    if not enrolled:
        page.click('#enroll')
        page.wait_for_selector('.desk-qr')
        assert page.evaluate("document.querySelector('.desk-qr').naturalWidth") > 0
        assert ('DELETE', 'stale', {}) in calls
        shot('setup')
    page.fill('#mfa-code', '123456')
    page.click('#step')
    page.wait_for_selector('.desk-card')
    cards = page.locator('.desk-card')
    expect(cards).to_have_count(2)
    assert '<img' in cards.nth(0).inner_text()  # Overdue first, hostile name shown as text.
    assert page.locator('.desk-card img, a[href^=javascript]').count() == 0
    assert fits()
    assert page.evaluate("document.querySelector('header img').naturalWidth") > 0
    shot('board')
    page.click('[data-filter=blocked]')
    expect(cards).to_have_count(1)
    page.click('[data-filter=all]')
    page.fill('#board-search', 'painting')
    expect(cards).to_have_count(1)
    page.click('[data-open=client]')
    page.fill('#note', 'Internal evidence')
    page.fill('#task', 'Review baseline')
    page.fill('#due', '2027-02-01')
    assert fits()
    shot('project')
    page.click('#save-record')
    expect(page.locator('#delivery h2')).to_have_text('Baseline' if lang == 'en' else 'Punto de partida')
    page.fill('[data-request] textarea', 'Hours updated')
    page.select_option('[data-request] select', 'done')
    page.click('[data-request] button')
    expect(page.locator('[data-request] [role=status]')).to_have_text('Saved.' if lang == 'en' else 'Guardado.')
    page.fill('#link-live', 'https://example.com')
    page.click('#link-save')
    expect(page.locator('#link-status')).to_have_text('Saved.' if lang == 'en' else 'Guardado.')
    sent = {a: b for _, a, b in calls}
    assert sent['record']['stage'] == 'scope' and sent['admin_reply']['status'] == 'done'
    assert sent['admin_links']['live_url'] == 'https://example.com' and sent['admin_links']['user_id'] == 'client'
    page.click('#back')
    page.wait_for_selector('.desk-card')
    page.goto('https://fixture.invalid/waas/')
    page.click('[data-tab=activity]')
    page.get_by_text('Approved example').wait_for()
    assert 'Internal evidence' not in page.inner_text('body')
    assert not errors, errors
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'))
    for args in ((True, 'en', 375), (False, 'en', 1200), (False, 'es', 375)):
        scenario(browser, *args)
    browser.close()
print('desk ok')
