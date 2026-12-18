import json
import unittest
from pathlib import Path
from urllib.parse import urlsplit

LIB = Path(__file__).resolve().parents[1] / 'public' / 'library.json'


class LibraryTest(unittest.TestCase):
    def test_catalog(self):
        rows = json.loads(LIB.read_text(encoding='utf8'))
        minimum = dict(Board=8, Research=7, Sourcing=6, Resume=3,
                       Email=6, Interview=5, Practice=2, Guide=2)
        self.assertEqual({r["category"] for r in rows},set(minimum))
        for key, count in minimum.items():
            group = [r for r in rows if r['category'] == key]
            self.assertGreaterEqual(len(group), count, key)
            for field in ("title","zhTitle","body","zhBody"):
                self.assertEqual(len({r[field].casefold() for r in group}), len(group), key)
        urls = set()
        for row in rows:
            self.assertTrue(set(row) <= {'category','title','body','url','zhTitle','zhBody'})
            self.assertTrue(all(isinstance(v, str) and v.strip() for v in row.values()))
            self.assertGreater(len(row['body']), 40)
            if row['category'] == 'Board':
                self.assertIn('url',row)
            if 'url' in row:
                url = urlsplit(row['url'])
                self.assertEqual(url.scheme, 'https')
                self.assertTrue(url.hostname and not url.username and not url.query)
                self.assertNotIn(url.hostname, urls)
                self.assertFalse(url.fragment or url.password)
                self.assertNotIn('github.io',url.hostname)
                urls.add(url.hostname)
        self.assertGreaterEqual(len(urls),17)
