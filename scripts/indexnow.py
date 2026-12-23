"""Compare built canonical pages. Local dry run: python scripts/indexnow.py OLD_DIST dist"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener

HOST = 'www.papelesdelbebe.es'
ROOT = 'https://' + HOST
KEY = '8e3dfd6eafcc25b4f058f9143e747ad0'
BASE = 'a4d369273eb505590194af81fbd98b10ba1c8174'
INITIAL = '2899f6a484419d2e9e54aa182666d8f87be5b614'
BOT = 'vercel[bot]'


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.content = []
        self.skip = False
        self.blocked = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('style', 'script', 'footer'):
            self.skip = True
        if tag == 'link' and 'canonical' in (a.get('rel') or '').lower().split():
            self.canonical.append(a.get('href'))
        if tag == 'meta':
            name = (a.get('name') or '').lower()
            value = a.get('content') or ''
            if name == 'description':
                self.content.append(value)
            if name in ('robots', 'bingbot', 'googlebot') and blocked(value):
                self.blocked = True
        if tag == 'a' and not self.skip:
            self.content.append(a.get('href') or '')

    def handle_endtag(self, tag):
        if tag in ('style', 'script', 'footer'):
            self.skip = False

    def handle_data(self, data):
        if not self.skip:
            self.content.append(data)


def blocked(value):
    return bool(re.search(r'\b(noindex|none)\b', value, re.I))


def manifest(folder):
    folder = Path(folder)
    result = {}
    for loc in ET.parse(folder / 'sitemap.xml').iterfind('.//{*}loc'):
        url = loc.text or ''
        if not re.fullmatch(re.escape(ROOT) + r'/(?:[a-z0-9-]+/)*', url):
            continue
        path = url[len(ROOT)+1:]
        if path.split('/')[0] in {'premium', 'mi-panel', 'mi-plan', 'checklist', 'gestoria', 'api', 'admin', 'privado'}:
            continue
        body = (folder / path / 'index.html').read_bytes()
        page = Page()
        page.feed(body.decode())
        if page.blocked or page.canonical != [url]:
            continue
        content = ' '.join(' '.join(page.content).split())
        # Ignore revision dates, not legal dates or deadlines.
        content = re.sub(r'((?:revisión|revisado|revisió|actualización|actualització)(?: editorial)?(?: el| del)?[ :·]+)(?:\d{2}/\d{2}/\d{4}|\d+ de \w+ de \d{4})', r'\1', content, flags=re.I)
        result[url] = (hashlib.sha256(content.encode()).hexdigest(), body)
    if not result:
        raise ValueError('Empty public manifest')
    return result


def delta(old, new):
    return sorted(u for u in new if u not in old or old[u][0] != new[u][0])


class Direct(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(url, data=None, headers=None):
    req = Request(url, data=data, headers=headers or {})
    with build_opener(Direct).open(req, timeout=25) as response:
        if response.status != 200 or blocked(','.join(response.headers.get_all('X-Robots-Tag', []))):
            raise ValueError(url)
        return response.read()


def github(path):
    url = 'https://api.github.com/repos/' + os.environ['GITHUB_REPOSITORY'] + '/' + path
    return json.loads(request(url, headers={'Authorization': 'Bearer ' + os.environ['GH_TOKEN']}))


def production(sha):
    if github('commits/main')['sha'] != sha:
        raise ValueError('Not current main')
    deployments = github('deployments?environment=Production&per_page=1')
    d = deployments[0]
    status = github('deployments/' + str(d['id']) + '/statuses')[0]
    if not (d['sha'] == sha and d['environment'] == status['environment'] == 'Production'
            and d['creator']['login'] == status['creator']['login'] == BOT and status['state'] == 'success'):
        raise ValueError('Unconfirmed production')
    print('Production verified', sha, d['id'], flush=True)


def cursor(sha):
    # Only completed, successful notifications advance the cursor. Stop on uncertainty.
    current = int(os.environ['GITHUB_RUN_ID'])
    for n in range(1, 11):
        runs = github(f'actions/workflows/indexnow.yml/runs?per_page=100&page={n}')['workflow_runs']
        for run in runs:
            if run['id'] == current or run['conclusion'] == 'skipped':
                continue
            if run['conclusion'] == 'failure' and run['run_attempt'] == 1:
                # A failed preflight cannot have issued a POST. Never assume this for a failed send.
                jobs = github('actions/runs/' + str(run['id']) + '/jobs')['jobs']
                if len(jobs) == 1 and any(s['name'] == 'Submit' and s['conclusion'] == 'skipped'
                                          for s in jobs[0].get('steps', [])):
                    continue
            if run['id'] > current or run['conclusion'] != 'success':
                raise ValueError('Inspect previous run before proceeding: ' + run['html_url'])
            return run['head_sha']
        if len(runs) < 100:
            break
    if subprocess.check_output(['git', 'rev-parse', sha+'^'], text=True).strip() != INITIAL:
        raise ValueError('Missing cursor, refusing bootstrap')
    return BASE


def submit(urls):
    if not urls:
        return
    payload = json.dumps(dict(host=HOST, key=KEY, urlList=urls)).encode()
    try:
        req = Request('https://api.indexnow.org/indexnow', payload, {'Content-Type': 'application/json; charset=utf-8'})
        with build_opener(Direct).open(req, timeout=30) as response:
            code = response.status
    except HTTPError as exc:
        code = exc.code
    print('IndexNow HTTP', code, 'URLs', len(urls), 'batch', hashlib.sha256(payload).hexdigest(), flush=True)
    if code not in (200, 202):
        raise ValueError('Do not retry automatically. Inspect HTTP ' + str(code))
    print('Accepted, key validation pending' if code == 202 else 'Accepted')


def plan(old, new):
    urls = delta(old, new)
    print('Dry run:', len(urls), 'URLs', *urls, sep='\n', flush=True)
    return urls


def main():
    if sys.argv[1:] == ['--submit']:
        if os.environ['GITHUB_RUN_ATTEMPT'] != '1':
            raise ValueError('No reruns')
        production(os.environ['GITHUB_SHA'])
        urls = json.loads(Path(os.environ['RUNNER_TEMP'], 'indexnow.json').read_text())
        if not set(urls) <= manifest('dist').keys():
            raise ValueError('Noncanonical URL')
        if request(ROOT + '/' + KEY + '.txt') != KEY.encode():
            raise ValueError('Invalid public key')
        submit(sorted(set(urls)))
        return
    if sys.argv[1:] != ['--production']:
        plan(manifest(sys.argv[1]), manifest(sys.argv[2]))
        return
    sha = os.environ['GITHUB_SHA']
    if os.environ['GITHUB_RUN_ATTEMPT'] != '1':
        raise ValueError('No reruns')
    production(sha)
    old = cursor(sha)
    print('Cursor', old, '->', sha)
    if old == sha:
        print('Already processed')
        return
    subprocess.run(['git', 'merge-base', '--is-ancestor', old, sha], check=True)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['git', 'worktree', 'add', '--detach', tmp, old], check=True)
        subprocess.run(['node', 'scripts/build-static.cjs'], cwd=tmp, check=True)
        before = manifest(Path(tmp) / 'dist')
    subprocess.run(['node', 'scripts/build-static.cjs'], check=True)
    after = manifest('dist')
    urls = plan(before, after)
    if len(urls) > 10000:
        raise ValueError('Protocol limit')
    for url in urls:
        if request(url) != after[url][1]:
            raise ValueError('Production mismatch: ' + url)
    production(sha)
    if request(ROOT + '/' + KEY + '.txt') != KEY.encode():
        raise ValueError('Invalid public key')
    print('Key and public content verified', flush=True)
    if urls:
        Path(os.environ['RUNNER_TEMP'], 'indexnow.json').write_text(json.dumps(urls))
        with open(os.environ['GITHUB_OUTPUT'], 'a') as out:
            print('ready=yes', file=out)


if __name__ == '__main__':
    main()
