"""Check the generated public file after running python3 static/build.py."""
import json
import re
import unittest
import zipfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.assets = []

    def handle_starttag(self, tag, attrs):
        self.tags.append(tag)
        fields = dict(attrs)
        if tag in ('script', 'img') and fields.get('src'):
            self.assets.append(fields['src'])
        if tag == 'link' and fields.get('rel') == 'stylesheet':
            self.assets.append(fields['href'])


class StaticRelease(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / 'release/navigator.html').read_text(encoding='utf-8')
        js = (ROOT / 'build/src/snapshot.ts').read_text(encoding='utf-8')
        cls.snapshot = json.loads(js[len('export default '):].strip().rstrip(';'))

    def test_public_file(self):
        page = Page()
        page.feed(self.html)
        self.assertEqual(page.assets, [])
        self.assertEqual(page.tags.count('script'), 1)
        self.assertIn('style', page.tags)
        self.assertIn('AI 导航站', self.html)
        self.assertIn('工具对比', self.html)
        self.assertNotRegex(self.html, re.compile(
            r'AI\s*工具集|ai-bot\.cn|目录来源|返回实验室|<footer|/api/|navigator_session|/Users/', re.I))

    def test_complete_catalog(self):
        source = json.loads((ROOT.parent / 'backend/data.json').read_text(encoding='utf-8'))
        def ids(categories):
            return [(c['id'], [t['id'] for t in c['tools']]) for c in categories]
        self.assertEqual(ids(source['categories']), ids(self.snapshot['categories']))
        all_ids = {i for _, tools in ids(source['categories']) for i in tools}
        self.assertTrue(set(self.snapshot['hotIds']) <= all_ids)
        self.assertTrue(set(self.snapshot['aliases'].values()) <= all_ids)

    def test_news(self):
        news = self.snapshot['news']
        digest = json.loads((ROOT / 'news.json').read_text(encoding='utf-8'))
        self.assertEqual(news[:len(digest)], digest)
        self.assertIn(digest[0]['date'], self.html)
        self.assertTrue(all(item['url'].startswith(('http://','https://')) for item in news))

    def test_archive(self):
        with zipfile.ZipFile(ROOT / 'navigator-only.zip') as archive:
            self.assertEqual(archive.namelist(), ['public/navigator.html'])
            self.assertEqual(archive.read('public/navigator.html'), self.html.encode())


if __name__ == '__main__':
    unittest.main()
