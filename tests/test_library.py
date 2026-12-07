import json
import unittest
from pathlib import Path
from urllib.parse import urlsplit

LIB = Path(__file__).resolve().parents[1] / 'public' / 'library.json'


class LibraryTest(unittest.TestCase):
    def test_catalog(self):
        rows = json.loads(LIB.read_text(encoding='utf8'))
        minimum = dict(Board=40, Track=8, Resume=3, Letter=8, Email=20,
                       Application=50, Interview=100, Practice=4, Guide=5)
        for key, count in minimum.items():
            group = [r for r in rows if r['category'] == key]
            self.assertGreaterEqual(len({r['title'].casefold() for r in group}), count, key)
            self.assertGreaterEqual(len({r['body'] for r in group}), count, key)
        urls = set()
        for row in rows:
            self.assertTrue(set(row) <= {'category','title','body','url','zhTitle','zhBody'})
            self.assertTrue(all(isinstance(v, str) and v.strip() for v in row.values()))
            self.assertGreater(len(row['body']), 40)
            if row['category'] == 'Board':
                url = urlsplit(row['url'])
                self.assertEqual(url.scheme, 'https')
                self.assertTrue(url.hostname and not url.username and not url.query)
                self.assertNotIn(url.hostname, urls)
                urls.add(url.hostname)
