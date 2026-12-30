"""HTTP contract tests for the directory. No model credentials or scraping needed."""
import json
import unittest
from http.client import HTTPConnection
from http.server import HTTPServer
from threading import Thread
from unittest.mock import patch
from urllib.parse import urlencode

import server


class DirectoryAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = HTTPServer(('127.0.0.1', 0), server.RequestHandler)
        cls.thread = Thread(target=cls.http.serve_forever, kwargs={'poll_interval': 0.02})
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.thread.join()
        cls.http.server_close()

    def get(self, path, status=200, **params):
        client = HTTPConnection(*self.http.server_address, timeout=5)
        try:
            client.request('GET', '/api/' + path + '?' + urlencode(params))
            response = client.getresponse()
            body = json.loads(response.read())
            self.assertEqual(response.status, status)
            self.assertEqual(body['success'], status == 200)
            return body.get('data')
        finally:
            client.close()

    def test_home_snapshot_and_hot_list_agree(self):
        with patch.object(server, '_get_github_data') as repos, patch.object(server, '_get_news_data') as news:
            home = self.get('home', snapshot=1)
            repos.assert_not_called()
            news.assert_not_called()
        self.assertEqual(home['stats']['total_tools'], len(self.get('tools')))
        self.assertEqual(home['hot_tools'], self.get('tools', filter='hot'))
        self.assertEqual(home['hot_tools'], self.get('hot-tools'))

    def test_live_home_counts_do_not_refetch(self):
        with patch.object(server, '_get_github_data', return_value=[{}]) as repos, \
             patch.object(server, '_get_news_data', return_value=[]) as news:
            home = self.get('home')
            self.assertEqual(home['stats']['total_github'], 1)
            self.assertEqual(home['stats']['total_news'], 0)
            repos.assert_called_once()
            news.assert_called_once()

    def test_category_search_and_blank_search(self):
        self.assertEqual(self.get('search', keyword='   '), [])
        args = dict(category='7', keyword='蛙蛙 写作', filter='hot')
        tools = self.get('tools', **args)
        self.assertEqual([t['id'] for t in tools], ['8204'])
        self.assertEqual(tools, self.get('search', **args))
        self.assertEqual(self.get('tools', category='2', keyword='蛙蛙 写作'), [])

    def test_legacy_bookmark_and_missing_detail(self):
        tool = self.get('tool', id='71024')
        self.assertEqual(tool['id'], '65909')
        category = self.get('category', slug=tool['category_slug'])
        self.assertIn(tool['id'], [t['id'] for t in category['tools']])
        self.get('tool', id='not-a-tool', status=404)
