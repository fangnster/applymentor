"""Build a small public directory. No user input, job descriptions or accounts."""
import argparse
import threading
import time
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
    ('htisec', 3, 'hti_careers', None, None, '', 'Hong Kong'),
    ('fubonbank', 102, 'Fubon_HK_CAREER', None, None, 'credit', 'Hong Kong'),
    ('htsc', 102, 'huatai_careers', None, None, 'credit', 'Hong Kong'),
    ('mizuhogroup', 102, 'External', None, None, 'credit', 'Hong Kong'),
    ('smithweb', 108, 'SMITH2', None, None, 'credit', 'Hong Kong'),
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
        'appliedFacets': {facet: [code]} if facet else {}, 'limit': 20, 'offset': 0, 'searchText': term})
    for item in data['jobPostings']:
        path = item['externalPath']
        location = ' '.join(item['locationsText'].split())
        # DBS displays office names instead of cities, even with the country filter.
        hk_office = tenant == 'dbs' and city == 'Hong Kong' and location in {
            'One Island East', 'The Center', 'Millennium City 6', 'DBS Bank Tower', 'Two Harbour Square', 'Mira Place Tower A'}
        if not hk_office and not re.search(r'\b' + city + r'\b', location, re.I):
            continue
        if tenant == 'fubonbank' and not hk_credit(item['title']):
            continue
        if tenant in ('htisec', 'htsc', 'mizuhogroup', 'fubonbank') and not re.fullmatch(
                r'/job/(?:Hong-Kong|Kowloon|Central-HK|HK)(?:-[\w,-]*)?/[\w.,&()+-]+_[\w-]*', path):
            continue
        if re.fullmatch(r'/job/[a-zA-Z0-9_.,%&()/+-]+', path) and '..' not in path:
            yield dict(title=item['title'], city=city, url=f'{root}/en-US/{site}{path}')


MAINLAND = ('上海', '北京', '深圳', '广州', '杭州', '南京', '成都', '武汉', '苏州', '西安')
# Each additional topic gets a source key so a failed query cannot wipe out
# a different topic, or renew a carried-over posting's timestamp.
TOPICS = {
    'llm': ('大模型', r'大模型|多模态|\bLLM\b'),
    'algorithm': ('算法', '算法|机器学习|深度学习'),
    'backend': ('后台开发', '后[端台]|服务端'),
    'java': ('Java', r'(?<![a-z])java(?![a-z])'),
    'frontend': ('前端开发', '前端'),
    'finance': ('金融科技', '金融|支付|信贷'),
    'risk': ('风控', '证券|量化|金融|信贷|支付风控|反洗钱'),
}


def tencent(topic=None):
    root = 'https://careers.tencent.com'
    term, pattern = TOPICS[topic] if topic else ('数据分析', '')
    data = request(root + '/tencentcareer/api/post/Query?keyword=' + quote(term) +
                   '&pageIndex=1&pageSize=250&language=zh-cn')
    for job in data['Data']['Posts']:
        if (job['LocationName'] in MAINLAND and re.search(pattern, job['RecruitPostName'], re.I)
                and job['IsValid'] and re.fullmatch(r'\d{10,22}', job['PostId'])):
            yield dict(title=job['RecruitPostName'].strip(), city=job['LocationName'],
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


BOSCH_CITIES = ('Suzhou', 'Shanghai', 'Hangzhou', 'Beijing', 'Nanjing', 'Chengdu', 'Wuhan')


def bosch(city):
    root = 'https://api.smartrecruiters.com/v1/companies/BoschGroup/postings'
    data = request(root + '?country=cn&city=' + quote(city) + '&limit=100')
    for item in data['content']:
        ident, loc = item['id'], item['location']
        if (item['visibility'] == 'PUBLIC' and item['company']['identifier'] == 'BoschGroup'
                and loc['country'] == 'cn' and loc['city'] == city and not loc.get('remote')
                and re.fullmatch(r'\d{15}', ident) and item['ref'] == root + '/' + ident
                and re.search(r'软件|算法|人工智能|大模型|数据|开发|金融|财务|\bAI|software|data |financ|analyst|machine learning',
                              item['name'], re.I)):
            yield dict(title=item['name'].strip(), city=city, url='https://jobs.smartrecruiters.com/BoschGroup/' + ident)


def rss_jobs(root, keywords, locale='en_GB', mainland=False):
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
        if not re.fullmatch(re.escape(root) + r"/job/[\w.,%&()'+-]+/\d+/", url):
            continue
        if mainland:
            place = re.search(r" \(([A-Za-z' ]+), [A-Z]{2}, CN, (?:\d{5,6}|-)\)$", title)
            if place and place[1] in MARKETS[1:] and keywords in ('China', place[1]):
                yield dict(title=title[:place.start()], city=place[1], url=url)
        elif (re.search(r'\((?:[^()]*, )?HK\)$', title)):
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


# Hong Kong finance catalogues are refreshed off the search path. Only
# follow bounded, employer-specific links found in a current directory.
def plain(text):
    return ' '.join(unescape(re.sub('<[^>]+>', ' ', text)).split())


def hk_credit(title):
    return (re.search(r'credit (?:analys|research|ratings?|risk)|(?:analyst|research).{0,12}credit|'
                      r'fixed income (?:research|analyst)|信用分析|信[貸贷]分析|信用研究', title, re.I)
            and not re.search(r'\bsales\b|\baudit\b|business development|credit card', title, re.I))


def chiyu():
    domain = 'chiyubank.com'
    root = 'https://www.' + domain
    base = '/cyben/index/fxwl/gzjh/'
    home = public_page(root + base + 'index.shtml')
    section = base + 'credit_approval/'
    # This directory is also the official application instructions page.
    if (f'href="{section}index.shtml"' not in home or 'Hong Kong' not in home
            or 'Please send your full resume' not in home
            or f'href="mailto:recruitment@{domain}"' not in home.lower()):
        raise ValueError('Missing Chiyu application instructions')
    listing = public_page(root + section + 'index.shtml')
    links = re.findall(r'<a href="(' + section + r'\d{19}/index\.shtml)"[^>]*>([^<]+)</a>', listing)
    if not links and 'Credit Approval' not in listing:
        raise ValueError('Invalid Chiyu directory')
    for path, name in links[:12]:
        title = plain(name)
        if not hk_credit(title):
            continue
        page = public_page(root + path)
        actual = re.search(r'id="eprotalCurrentArticleTitle"\s+value="([^"]+)"', page)
        if (actual and plain(actual[1]) == title
                and re.search(r'credit proposals|credit applications|credit assessment', plain(page), re.I)
                and not re.search(r'no longer accepting|position (?:is )?closed', plain(page), re.I)):
            yield dict(title=title, city='Hong Kong', url=root + path)


def cmbi():
    root = 'https://www.cmbi.com.hk'
    data = request(root + '/api/job/search?lang=tc&job_type=society')['data']
    for row in data['list'][:20]:
        title = plain(row['job_name_en'] or row['job_name_tc'])
        if (row['job_location'] == 'HK' and str(row['status']) == '1' and row['job_type'] == 'society'
                and re.fullmatch(r'\d{1,9}', str(row['id'])) and hk_credit(title)
                and row['job_responsibilities_en'] and row['job_requirements_en']):
            yield dict(title=title, city='Hong Kong', url=root + '/zh-HK/jobdetails?id=' + str(row['id']))


def taikang():
    root = 'https://hk.taikangasset.cn'
    api = root + '/api/JoinUs2/'
    # The public careers page uses an empty POST for its vacancy list.
    feed = json.loads(subprocess.check_output([
        'curl', '-fsS', '--max-time', '12', '--max-filesize', '1500000', '-X', 'POST',
        api + 'JobList'], timeout=16))
    if feed['code'] != 0 or not isinstance(feed['data'], list):
        raise ValueError('Invalid Taikang directory')
    now = datetime.now(timezone.utc)
    for item in feed['data'][:30]:
        ref = item['jobAdId']
        if not re.fullmatch(r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', ref) or not hk_credit(item['jobTitle']):
            continue
        row = request(api + 'queryJobDetail?jobAdId=' + ref)['data']
        if (row['jobAdId'] == ref and row['locId'] == '8101' and row['jobTitle'] == item['jobTitle']
                and datetime.fromisoformat(row['postDate']) <= now < datetime.fromisoformat(row['endTime'])):
            english = (row.get('customProperties') or {}).get('extzhiweimingchengyingwen_110033_584457899')
            title = english if english and hk_credit(english) else row['jobTitle']
            yield dict(title=title, city='Hong Kong', url=root + '/en/job_detail/job_detail.html?jobAdId=' + ref)


def lianhe():
    root = 'https://lhratingsglobal.com/'
    listing = public_page(root + 'careers-3/')
    if 'Careers' not in listing:
        raise ValueError('Invalid Lianhe directory')
    paths = re.findall(r'href="https://lhratingsglobal\.com/([a-z0-9-]*analyst[a-z0-9-]*)/?"', listing)
    for slug in list(dict.fromkeys(paths))[:4]:
        page = public_page(root + slug + '/')
        title = slug.replace('-', ' ').title()
        text = plain(page)
        if (title.lower() in text.lower() and 'Hong Kong' in text
                and re.search(r'credit (?:analysis|ratings?|research)', text, re.I)
                and re.search(r'financial (?:analysis|statements|strength)|rating reports', text, re.I)):
            yield dict(title=title, city='Hong Kong', url=root + slug + '/')


def moodys_hk():
    root = 'https://careers.moodys.com'
    listing = public_page(root + '/en/employment/hong-kong-sar-ratings-credit-and-esg-research-jobs/49841/9436800/1819730/2')
    links = re.findall(r'href="(/en/job/hong-kong-sar/[a-z0-9-]+/49841/\d+)" data-job-id="\d+"[^>]*>([^<]+)</a>', listing)
    if not links and 'search-results' not in listing:
        raise ValueError('Invalid ratings list')
    for path, name in links[:15]:
        title = plain(name)
        if not (hk_credit(title) or re.fullmatch(r'(Senior )?Credit Associate', title, re.I)):
            continue
        page = public_page(root + path)
        if title in plain(page) and re.search(
                r'name="search-job-apply-url" content="https://career8\.successfactors\.com/sfcareer/jobreqcareer\?jobId=\d+&amp;company=MoodysProd"', page):
            yield dict(title=title, city='Hong Kong', url=root + path)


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
    **{'tencent-' + key: (lambda topic=key: tencent(topic)) for key in TOPICS},
    **{'bosch-' + city: (lambda city=city: bosch(city)) for city in BOSCH_CITIES},
    'hsbc-nanjing': lambda: rss_jobs('https://apply.careers.hsbc.com', 'Nanjing', mainland=True),
    'hsbc-cn': lambda: rss_jobs('https://apply.careers.hsbc.com', 'China', mainland=True),
    **{tenant: (lambda name=tenant: greenhouse(name)) for tenant in GREENHOUSE},
    'standard': lambda: rss_jobs('https://jobs.standardchartered.com', HK_CREDIT),
    'standard-title': lambda: rss_jobs('https://jobs.standardchartered.com', '(title:credit)%20AND%20locationSearch:(Hong%20Kong)'),
    'chiyu': chiyu, 'cmbi': cmbi, 'taikang': taikang, 'lianhe': lianhe, 'moodys-hk': moodys_hk,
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
    if city in MAINLAND:
        for locations in re.findall(r'[(（]([\u4e00-\u9fff/、,，]+)[）)]', title):
            offices = re.split('[/、,，]', locations)
            if all(o in MAINLAND for o in offices) and city not in offices:
                return False
        base = re.search(r'(?:base|工作地点|常驻|驻场)\s*[:：]?\s*([\u4e00-\u9fff]{2})', title, re.I)
        return not base or base[1] == city
    return True


def collect(board):
    name = board if isinstance(board, str) else board[0]
    # Keep retries off browser-based sources. HTTP errors and invalid
    # responses must never cause additional requests.
    attempts = 2 if isinstance(board, tuple) or name == 'lianhe' else 1
    for attempt in range(attempts):
        try:
            rows = list(EXTRA[name]() if name in EXTRA else workday(board))
        except (OSError, ValueError, TypeError, KeyError, AttributeError, subprocess.SubprocessError) as error:
            status = getattr(error, 'returncode', None)
            temporary = isinstance(error, (ConnectionError, TimeoutError, subprocess.TimeoutExpired))
            if attempt + 1 < attempts and (temporary or status in (6, 7, 18, 28, 52, 56)):
                time.sleep(1)
                continue
            print('Unavailable:', name, type(error).__name__, status)
            return None
        print(name, len(rows), 'attempt', attempt + 1)
        return rows


def recent(row, now):
    try:
        age = now - datetime.fromisoformat(row['checked'])
        return timedelta(0) <= age <= timedelta(days=7)
    except (KeyError, TypeError, ValueError, OverflowError):
        return False


def build(file):
    now = datetime.now(timezone.utc)
    previous = {}
    if file.exists():
        for row in json.loads(file.read_text(encoding='utf8')).get("jobs", []):
            previous.setdefault(row.get("source"), []).append(row)
    jobs = {}
    boards = [*BOARDS, *EXTRA]
    reached = False
    # Keep concurrent traffic to the same careers host at one request.
    locks = {key: threading.Lock() for key in ('tencent', 'hsbc', 'bosch', 'citi')}

    def refresh(board):
        lock = locks.get(board.split('-')[0] if isinstance(board, str) else board[0])
        if lock:
            with lock:
                return collect(board)
        return collect(board)

    with ThreadPoolExecutor(3) as pool:
        for board, rows in zip(boards, pool.map(refresh, boards)):
            source = board if isinstance(board, str) else board[0] + '-' + board[-1]
            if rows is None:
                # Reuse only a failed source, never a successful empty list.
                rows = [j for j in previous.get(source, []) if recent(j, now)]
                print(f"::warning::{source} unavailable, retaining {len(rows)} dated listings")
            else:
                reached = True
                if not rows:
                    print(source, 'no open positions matched')
            for j in rows:
                if j.get('checked') and j.get('url') in jobs:
                    continue  # An older overlapping feed must not replace a live row.
                if (location_consistent(j['city'], j['title']) and 0 < len(j['title']) <= 250 and 0 < len(j['city']) <= 100
                        and not re.search(r'@|\d{10}|[<>\x00-\x1f]', j['title'] + j['city'])
                        and j['url'].startswith('https://') and len(j['url']) < 2048):
                    jobs[j['url']] = dict(title=j['title'], city=j['city'], url=j['url'],
                                          source=source, checked=j.get("checked", now.isoformat()))
    if not reached or not jobs:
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
