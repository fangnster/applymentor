"""Build a small public directory. No user input, job descriptions or accounts."""
import argparse
from html import unescape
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
    ('dbs', 3, 'DBS_Careers', 'locationCountry', HK, 'Credit Analyst', 'Hong Kong'),
    ('manulife', 3, 'MFCJH_Jobs', 'Location_Country', HK, 'Credit', 'Hong Kong'),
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
        # DBS displays office names instead of cities, even with the country filter.
        hk_office = tenant == 'dbs' and city == 'Hong Kong' and location in {
            'One Island East', 'The Center', 'Millennium City 6', 'DBS Bank Tower'}
        if not hk_office and not re.search(r'\b' + city + r'\b', location, re.I):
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


# Published listings only. Match the URL supplied by the employer, including
# the requisition ID. Never manufacture an application link for a new tenant.
GREENHOUSE = {
    'flowtraders': 'https://job-boards.greenhouse.io/flowtraders/jobs/{id}',
    'point72': 'https://boards.greenhouse.io/point72/jobs/{id}?gh_jid={id}',
    'worldquant': 'https://job-boards.greenhouse.io/worldquant/jobs/{id}',
    'mongodb': 'https://www.mongodb.com/careers/job/?gh_jid={id}',
    'flexport': 'https://job-boards.greenhouse.io/flexport/jobs/{id}',
    'okx': 'https://job-boards.greenhouse.io/okx/jobs/{id}',
    'schonfeld': 'https://job-boards.greenhouse.io/schonfeld/jobs/{id}',
    'virtu': 'https://job-boards.greenhouse.io/virtu/jobs/{id}',
    'thetradedesk': 'https://job-boards.greenhouse.io/thetradedesk/jobs/{id}',
    'imc': 'https://job-boards.eu.greenhouse.io/imc/jobs/{id}',
    'janestreet': 'https://www.janestreet.com/join-jane-street/apply/{id}?gh_jid={id}',
    'riotgames': 'https://www.riotgames.com/en/work-with-us/job/{id}?gh_jid={id}',
    'jumptrading': 'https://www.jumptrading.com/hr/job?gh_jid={id}',
}
MARKETS = ('Hong Kong', 'Shanghai', 'Beijing', 'Shenzhen', 'Guangzhou', 'Hangzhou',
           'Nanjing', 'Chengdu', 'Wuhan', 'Suzhou', "Xi'an")


def greenhouse(tenant):
    data = request('https://boards-api.greenhouse.io/v1/boards/' + tenant + '/jobs')
    if not isinstance(data.get('jobs'), list):
        raise ValueError('Invalid board')
    for row in data['jobs']:
        ident = str(row['id'])
        url = row['absolute_url']
        if not re.fullmatch('[0-9]{4,12}', ident) or url != GREENHOUSE[tenant].format(id=ident):
            continue
        # Use one explicit work location per job. Never infer it from the title.
        offices = re.split(r'[,;]|\s+[Oo][Rr]\s+', row['location']['name'])
        city = next((s.strip() for s in offices if s.strip() in MARKETS), None)
        if city:
            yield dict(title=row['title'].strip(), city=city, url=url)


def rss_jobs(root, keywords, locale='en_GB'):
    import xml.etree.ElementTree as ET
    rss = f'{root}/services/rss/job/?locale={locale}&keywords={keywords}'
    content = subprocess.check_output(['curl', '-fsS', '--max-time', '16', '--max-filesize', '1000000', rss], timeout=20)
    if b'<!DOCTYPE' in content.upper():
        raise ValueError('Unexpected XML')
    try:
        feed = ET.fromstring(content)
    except ET.ParseError as e:
        raise ValueError('Invalid feed') from e
    if feed.find('channel') is None:
        raise ValueError('Invalid job channel')
    for item in feed.findall('.//item'):
        url = item.findtext('link', '').split('?')[0]
        title = item.findtext('title', '')
        if (re.fullmatch(re.escape(root) + r'/job/[\w.,%&()+-]+/\d+/', url) and re.search(r'\((?:[^()]*, )?HK\)$', title)):
            yield dict(title=title.rsplit(' (', 1)[0], city='Hong Kong', url=url)


def bochk():
    root = 'https://careers.pageuppeople.com'
    url = root + '/798/cw/en/filter/?search-keyword=credit%20analyst&page-items=50'
    page = subprocess.check_output(['curl', '-fsS', '--max-time', '16', '--max-filesize', '1500000',
                                    url], timeout=20).decode()
    if 'Bank of China (Hong Kong)' not in page or 'search-keyword' not in page:
        raise ValueError('Invalid job board')
    # The HK board also lists Macau branches. Keep only corporate credit functions.
    links = re.findall(r'<a\s+class="job-link"\s+href="(/798/cw/en/job/\d+/[a-z0-9-]+)">([^<]+)</a>', page)
    for path, text in dict(links).items():
        title = ' '.join(unescape(text).split())
        if (re.search(r'credit analyst|(?:large )?corporate credit|credit approval|credit risk manager \(portfolio', title, re.I)
                and not re.search(r'Maca[ou]|Mainland|Taiwan|Singapore|branch|execution|credit card', title, re.I)):
            yield dict(title=title, city='Hong Kong', url=root + path)


def xiaohongshu():
    root = 'https://job.xiaohongshu.com'
    data = request(root + '/websiterecruit/position/pageQueryPosition',
                   dict(positionName='数据分析', pageNum=1, pageSize=30, recruitType='social'))
    if data['statusCode'] != 200:
        raise ValueError('Unavailable public job list')
    for row in data['data']['list']:
        job_id = str(row['positionId'])
        if (row['recruitStatus'] == 'in_recruitment' and '数据分析' in row['positionName']
                and '上海市' in re.split('[,，]', row['workplace']) and re.fullmatch(r'\d+', job_id)):
            yield dict(title=row['positionName'], city='上海', url=root + '/social/position/' + job_id)


def mihoyo():
    data = request('https://ats.openout.mihoyo.com/ats-portal/v1/job/list',
                   dict(jobName='数据分析', pageNo=1, pageSize=20, channelDetailIds=[1], hireType=0))
    if data['code'] != 0:
        raise ValueError('Unavailable public job list')
    for row in data['data']['list']:
        job_id = str(row['id'])
        if (row['jobNature'] == '全职' and '数据分析' in row['title'] and re.fullmatch(r'\d+', job_id)
                and any(a['addressDetail'] == '上海' for a in row['addressDetailList'])):
            yield dict(title=row['title'], city='上海', url='https://jobs.mihoyo.com/#/position/' + job_id)


def public_page(url):
    return subprocess.check_output(['curl', '-fsS', '--max-time', '16', '--max-filesize', '1500000',
                                    url], timeout=20).decode()


def ccb():
    root = 'https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/'
    page = public_page(root + 'webForm/actShowList.do')
    rows = re.findall(r'<tr\b[^>]*>(.*?)</tr>', page, re.I | re.S)
    if not any("OpenDetailWindow('" in row for row in rows):
        raise ValueError('Invalid CCB vacancy list')
    for row in rows:
        m = re.search(r"OpenDetailWindow\('([A-Z0-9/-]+)'\)[^>]*>([^<]+)</a>", row)
        if not m or 'DisplayValue("Hong Kong")' not in row:
            continue
        title = ' '.join(unescape(m[2]).split())
        if re.search(r'credit (?:analyst|risk|approval|analysis)', title, re.I):
            yield dict(title=title, city='Hong Kong', url=root +
                       'actGetCareerJobList.do?lang=english&posno=' + quote(m[1], safe=''))


def bocom():
    url = 'https://www.bankcomm.com.hk/hk/shtml/bhk/en/2012886/2012940/2500146/2500163/list.shtml?channelId=2012886'
    page = public_page(url)
    links = re.findall(r'<a href="#(J[0-9]+)"[^>]*><span[^>]*>([^<]+)</span></a>', page)
    if not links:
        raise ValueError('Unexpected BOCOM vacancies')
    for anchor, text in links:
        title = ' '.join(unescape(text).split())
        if f'id="{anchor}"' in page and re.search('credit analysis|credit analyst', title, re.I):
            yield dict(title=title, city='Hong Kong', url=url + '#' + anchor)


def kering():
    # Re-check the named vacancy against the publisher's structured data on each build.
    url = 'https://www.kering.com/en/talent/job-offers/asia/kering-procurement-systems-data-analyst/'
    page = public_page(url)
    for raw in re.findall(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', page, re.S):
        row = json.loads(raw)
        if not isinstance(row, dict) or row.get('@type') != 'JobPosting':
            continue
        expires = row.get('validThrough')
        if expires and expires[:10] < datetime.now(timezone.utc).date().isoformat():
            return
        ref = row['identifier']['value']
        if (row['jobLocation']['address']['addressLocality'] == 'Shanghai'
                and row['hiringOrganization']['name'] == 'Kering'
                and re.fullmatch(r'R[0-9]+', ref)
                and 'href="https://careers.kering.com/careers/' + ref + '?' in page):
            yield dict(title=row['title'], city='Shanghai', url=url)
        return
    if 'JobPosting' in page:
        raise ValueError('Unexpected Kering job markup')


PORTALS = {'nio': 'nio.jobs.feishu.cn', 'dewu': 'careers.dewu.com', 'moonton': 'moonton.jobs.feishu.cn'}


def rendered(source):
    script = Path(__file__).with_name('job-pages.mjs')
    data = subprocess.check_output(['node', str(script), source], timeout=45)
    for job in json.loads(data):
        ident = job['id']
        if re.fullmatch(r'\d{4,22}', ident):
            url = ('https://jobs.bilibili.com/social/positions/' + ident if source == 'bilibili' else
                   'https://jobs.bytedance.com/experienced/position/' + ident + '/detail')
            if source in PORTALS:
                url = f'https://{PORTALS[source]}/index/position/{ident}/detail'
            yield dict(title=job['title'], city='上海', url=url)


HK_CREDIT = '(credit)%20AND%20locationSearch:(Hong%20Kong)'
EXTRA = {
    'tencent': tencent,
    **{tenant: (lambda name=tenant: greenhouse(name)) for tenant in GREENHOUSE},
    'standard': lambda: rss_jobs('https://jobs.standardchartered.com', HK_CREDIT),
    'standard-title': lambda: rss_jobs('https://jobs.standardchartered.com', '(title:credit)%20AND%20locationSearch:(Hong%20Kong)'),
    'bochk': bochk, 'ccb': ccb, 'kering': kering, 'bocom': bocom,
    **{source: (lambda name=source: rendered(name)) for source in PORTALS},
    'hsbc': lambda: rss_jobs('https://apply.careers.hsbc.com', HK_CREDIT),
    'fitch': lambda: rss_jobs('https://careers.fitch.group', 'Hong%20Kong', 'en_US'),
    'xiaohongshu': xiaohongshu, 'mihoyo': mihoyo,
    'bilibili': lambda: rendered('bilibili'), 'bytedance': lambda: rendered('bytedance'),
}


def location_consistent(city, title):
    # A regional board sometimes returns postings for another office.
    if city == 'Hong Kong':
        return not re.search(r'(?:, | - )(?:Tokyo|Singapore|London|New York|Macau)$', title, re.I)
    if city == '上海':
        other = re.search(r'[(（]((?:北京|深圳|广州|杭州|成都|南京)(?:[/、](?:北京|深圳|广州|杭州|成都|南京))*)[）)]$', title)
        return not other or '上海' in title
    return True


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
                if j.get('checked') and j.get('url') in jobs:
                    continue  # An older overlapping feed must not replace a live row.
                if (location_consistent(j['city'], j['title']) and 0 < len(j['title']) <= 250 and 0 < len(j['city']) <= 100
                        and not re.search(r'@|\d{10}|[<>\x00-\x1f]', j['title'] + j['city'])
                        and j['url'].startswith('https://') and len(j['url']) < 2048):
                    jobs[j['url']] = dict(title=j['title'], city=j['city'], url=j['url'],
                                          source=source, checked=j.get("checked", now.isoformat()))
    if not jobs:
        raise SystemExit('No employer responded')
    # Prefer fresh public pages over carried-over results and rate-limited Workday links.
    ordered = sorted(jobs.values(), key=lambda j: (j['checked'] != now.isoformat(),
                                                   '.myworkdayjobs.com/' in j['url']))
    payload = dict(checked=now.isoformat(), jobs=ordered)
    file.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    print(len(jobs), 'public listings')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out', type=Path, nargs='?', default=Path('public/employer-jobs.json'))
    build(parser.parse_args().out)
