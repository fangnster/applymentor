"""Build a small public directory. No user input, job descriptions or accounts."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote

HK = 'd4afdeb461d446e4babd204bd102dba8'
SH = '12022932d53e4131959783deec185438'
# Public careers pages, location filters and fixed editorial topics only.
BOARDS = [
    ('citi', 5, '2', 'Country_and_Jurisdiction', HK, 'Credit Analyst', 'Hong Kong'),
    ('citi', 5, '2', 'State_or_Province', SH, 'Data Analyst', 'Shanghai'),
    ('mufgub', 3, 'MUFG-Careers', 'Country', HK, 'Credit Analyst', 'Hong Kong'),
    ('spgi', 5, 'SPGI_Careers', 'Location_Country', HK, 'Credit Analyst', 'Hong Kong'),
    ('kone', 3, 'Careers', 'locations', 'c44b225df5b901ec7306122ec6148225', 'Data Analyst', 'Shanghai'),
    ('springernature', 3, 'SpringerNatureCareers', 'locations', '0806a7ddaace1000693b2cbdde3f0000', 'Data Analyst', 'Shanghai'),
]


def request(url, body=None):
    args = ['curl', '-fsS', '--max-time', '16', '--max-filesize', '3000000',
            '-H', 'Accept: application/json', '-H', 'Accept-Language: en-US']
    if body:
        args.extend(['-H', 'Content-Type: application/json', '--data', json.dumps(body)])
    return json.loads(subprocess.check_output([*args, url], timeout=20))


def workday(board):
    tenant, n, site, facet, code, term, city = board
    root = f'https://{tenant}.wd{n}.myworkdayjobs.com'
    data = request(f'{root}/wday/cxs/{tenant}/{site}/jobs', {
        'appliedFacets': {facet: [code]}, 'limit': 20, 'offset': 0, 'searchText': term})
    for item in data['jobPostings']:
        path = item['externalPath']
        location = ' '.join(item['locationsText'].split())
        if not re.search(r'\b' + city + r'\b', location, re.I):
            continue
        if re.fullmatch(r'/job/[a-zA-Z0-9_.,%&()/+-]+', path) and '..' not in path:
            yield dict(title=item['title'], city=city, url=f'{root}/en-US/{site}{path}')


def tencent():
    root = 'https://careers.tencent.com'
    data = request(root + '/tencentcareer/api/post/Query?keyword=' + quote('数据分析') +
                   '&pageIndex=1&pageSize=250&language=zh-cn')
    for job in data['Data']['Posts']:
        if job['IsValid'] and re.fullmatch(r'\d{10,22}', job['PostId']):
            yield dict(title=job['RecruitPostName'], city=job['LocationName'],
                       url=root + '/jobdesc.html?postId=' + job['PostId'])


def flexport():
    data = request('https://boards-api.greenhouse.io/v1/boards/flexport/jobs')
    for j in data['jobs']:
        location = j['location']['name'].split(',')[0].strip()
        if location in ('Shanghai', 'Hong Kong') and re.fullmatch(
                r'https://job-boards.greenhouse.io/flexport/jobs/\d+', j['absolute_url']):
            yield dict(title=j['title'].strip(), city=location, url=j['absolute_url'])


def standard_chartered():
    import xml.etree.ElementTree as ET
    root = 'https://jobs.standardchartered.com'
    rss = root + '/services/rss/job/?locale=en_GB&keywords=(credit)%20AND%20locationSearch:(Hong%20Kong)'
    content = subprocess.check_output(['curl', '-fsS', '--max-time', '16', '--max-filesize', '1000000', rss], timeout=20)
    if b'<!DOCTYPE' in content.upper():
        raise ValueError('Unexpected XML')
    try:
        feed = ET.fromstring(content)
    except ET.ParseError as e:
        raise ValueError('Invalid feed') from e
    for item in feed.findall('.//item'):
        url = item.findtext('link', '').split('?')[0]
        title = item.findtext('title', '')
        if (url.startswith(root + '/job/') and re.search(r'\((?:[^()]*, )?HK\)$', title)):
            yield dict(title=title.rsplit(' (', 1)[0], city='Hong Kong', url=url)


EXTRA = {'tencent': tencent, 'flexport': flexport, 'standard': standard_chartered}


def collect(board):
    name = board if isinstance(board, str) else board[0]
    try:
        rows = list(EXTRA[name]() if name in EXTRA else workday(board))
        print(name, len(rows))
        return rows
    except (ValueError, KeyError, TypeError, subprocess.SubprocessError, OSError) as error:
        print('Unavailable:', name, type(error).__name__)
        return None


def build(file):
    now = datetime.now(timezone.utc)
    previous = {}
    if file.exists():
        for row in json.loads(file.read_text(encoding='utf8')).get("jobs", []):
            previous.setdefault(row.get("source"), []).append(row)
    jobs = {}
    boards = [*BOARDS, *EXTRA]
    with ThreadPoolExecutor(3) as pool:
        for board, rows in zip(boards, pool.map(collect, boards)):
            source = board if isinstance(board, str) else board[0] + '-' + board[-1]
            if rows is None:
                # Reuse only a failed source, never a successful empty list.
                rows = [j for j in previous.get(source, [])
                        if (now - timedelta(days=7)).isoformat() <= j["checked"] <= now.isoformat()]
            for j in rows:
                if (0 < len(j['title']) <= 250 and 0 < len(j['city']) <= 100
                        and not re.search(r'@|\d{10}|[<>\x00-\x1f]', j['title'] + j['city'])
                        and j['url'].startswith('https://') and len(j['url']) < 2048):
                    jobs[j['url']] = dict(title=j['title'], city=j['city'], url=j['url'],
                                          source=source, checked=j.get("checked", now.isoformat()))
    if not jobs:
        raise SystemExit('No employer responded')
    payload = dict(checked=now.isoformat(), jobs=list(jobs.values()))
    file.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(len(jobs), 'public listings')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out', type=Path, nargs='?', default=Path('public/employer-jobs.json'))
    build(parser.parse_args().out)
