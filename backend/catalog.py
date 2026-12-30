"""Read-only index shared by catalog, search, trending and detail endpoints."""
from unicodedata import normalize


def _fold(value):
    return normalize('NFKC', value or '').casefold().strip()


class Catalog:
    def __init__(self, data):
        self.tools = {}
        self.categories = {}
        self.hot = []
        self.aliases = {}
        by_name = {}
        self.search_text = {}
        for category in data['categories']:
            name = category['name']
            slug = category.get('slug') or name
            for key in (category['id'], slug, name):
                self.categories[str(key)] = category
            for item in category['tools']:
                tool = dict(item, category=name, category_name=name, category_slug=slug)
                key = item['id']
                self.tools[key] = tool
                by_name.setdefault(_fold(item['name']), []).append(tool)
                fields = [item['name'], name, item.get('description'), item.get('full_description')]
                self.search_text[key] = ' '.join(map(_fold, fields + (item.get('tags') or [])))

        # Older trending snapshots may use a different ID for the same tool.
        # Resolve only unambiguous names and preserve the first ranking.
        seen = set()
        for entry in data.get('hot_tools', []):
            key = entry['id']
            tool = self.tools.get(key)
            if tool is None:
                matches = by_name.get(_fold(entry['name']), [])
                if len(matches) != 1:
                    continue
                tool = matches[0]
                self.aliases[key] = tool
            if tool['id'] not in seen:
                seen.add(tool['id'])
                self.hot.append(tool)

    def detail(self, key):
        return self.tools.get(key) or self.aliases.get(key)

    def search(self, keyword='', category='', hot=False):
        terms = _fold(keyword).split()
        selected = self.categories.get(category)
        if category and selected is None:
            return []
        source = self.hot if hot else self.tools.values()
        return [
            tool for tool in source
            if (selected is None or tool['category_name'] == selected['name'])
            and all(term in self.search_text[tool['id']] for term in terms)
        ]
