import unittest
from catalog import Catalog
from server import CATALOG, ALL_DATA


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.item = dict(id='one', name='Foo', description='短片', tags=['动画'],
                         full_description='分镜制作')
        self.cat = dict(id='7', name='视频', slug='video', tools=[self.item])
        self.data = dict(categories=[self.cat], hot_tools=[dict(id='old', name='Foo'), self.item])
        self.catalog = Catalog(self.data)

    def test_normalized_words_across_fields(self):
        for category in ('7', '视频', 'video'):
            result = self.catalog.search('  ＦＯＯ  动画 分镜 ', category, hot=True)
            self.assertEqual([t['id'] for t in result], ['one'])
            self.assertEqual(result[0]['category_slug'], 'video')
        self.assertFalse(self.catalog.search('foo 缺失'))
        self.assertFalse(self.catalog.search(category='missing'))

    def test_legacy_ids_and_duplicate_rankings(self):
        self.assertEqual(self.catalog.detail('old'), self.catalog.detail('one'))
        self.assertEqual(len(self.catalog.hot), 1)
        self.assertIsNone(self.catalog.detail('unknown'))
        self.assertNotIn('category', self.item)

    def test_ambiguous_name_is_not_guessed(self):
        self.cat['tools'].append(dict(self.item, id='two'))
        self.assertIsNone(Catalog(self.data).detail('old'))

    def test_bundled_rankings_and_categories_resolve(self):
        ids = [tool['id'] for tool in CATALOG.hot]
        self.assertTrue(ids)
        self.assertEqual(len(ids), len(set(ids)))
        for entry in ALL_DATA['hot_tools']:
            tool = CATALOG.detail(entry['id'])
            self.assertEqual(tool['name'], entry['name'])
            self.assertIn(tool['id'], ids)
        for tool in CATALOG.tools.values():
            self.assertIn(tool['category_slug'], CATALOG.categories)
