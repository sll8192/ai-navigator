# -*- coding: utf-8 -*-
"""
动态数据抓取模块
实时获取 GitHub Trending 和 AI 快讯，带缓存机制
"""

import json
import os
import re
import time
from datetime import datetime, timedelta
from urllib.parse import urlparse, parse_qs

import requests
from bs4 import BeautifulSoup

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(BASE_DIR, 'cache')
os.makedirs(CACHE_DIR, exist_ok=True)

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
                  'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
}

# 缓存有效期：GitHub 2小时，新闻 1小时
CACHE_TTL = {
    'github': 2 * 60 * 60,
    'news': 1 * 60 * 60,
}


def _cache_path(key):
    return os.path.join(CACHE_DIR, f'{key}.json')


def _load_cache(key):
    path = _cache_path(key)
    if not os.path.exists(path):
        return None
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        ts = data.get('_timestamp', 0)
        ttl = CACHE_TTL.get(key, 3600)
        if time.time() - ts < ttl:
            return data.get('items')
    except (json.JSONDecodeError, KeyError):
        pass
    return None


def _save_cache(key, items):
    path = _cache_path(key)
    data = {'_timestamp': time.time(), 'items': items}
    try:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False)
    except Exception:
        pass


# ============================================================
# GitHub Trending
# ============================================================

def scrape_github_trending():
    """抓取 GitHub Trending，返回仓库列表（含AI生成的中文摘要）"""
    cached = _load_cache('github')
    if cached:
        return cached

    repos = []
    try:
        resp = requests.get('https://github.com/trending', headers=HEADERS, timeout=20)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        articles = soup.find_all('article', class_='Box-row')

        for article in articles[:25]:
            repo = {}
            h2 = article.find('h2', class_='h3')
            if h2:
                a = h2.find('a')
                full_name = a.get('href', '').strip('/')
                repo['full_name'] = full_name
                parts = full_name.split('/')
                repo['name'] = parts[-1] if len(parts) > 1 else full_name
                repo['author'] = parts[0] if len(parts) > 1 else ''
                repo['url'] = f'https://github.com/{full_name}'

            p = article.find('p')
            repo['description'] = p.get_text(strip=True) if p else ''

            lang_span = article.find('span', itemprop='programmingLanguage')
            repo['language'] = lang_span.get_text(strip=True) if lang_span else None

            # Stars
            for a_tag in article.find_all('a', href=True):
                if '/stargazers' in a_tag['href']:
                    star_text = a_tag.get_text(strip=True).replace(',', '')
                    try:
                        repo['stars'] = int(star_text)
                    except ValueError:
                        repo['stars'] = 0
                    break

            # Forks
            for a_tag in article.find_all('a', href=True):
                if '/forks' in a_tag['href']:
                    fork_text = a_tag.get_text(strip=True).replace(',', '')
                    try:
                        repo['forks'] = int(fork_text)
                    except ValueError:
                        repo['forks'] = 0
                    break

            # Today stars
            today_stars = 0
            for span in article.find_all('span'):
                text = span.get_text(strip=True)
                if 'stars today' in text.lower() or 'today' in text.lower():
                    match = re.search(r'[\d,]+', text)
                    if match:
                        try:
                            today_stars = int(match.group(0).replace(',', ''))
                        except ValueError:
                            pass
                    break
            repo['today_stars'] = today_stars

            # 生成中文摘要
            repo['summary'] = _generate_repo_summary(repo)

            if repo.get('full_name'):
                repos.append(repo)

    except Exception as e:
        print(f'[Scraper] GitHub Trending 抓取失败: {e}')
        # 降级：返回缓存（即使过期）
        fallback = _load_cache('github')
        if fallback:
            return fallback

    _save_cache('github', repos)
    return repos


def _generate_repo_summary(repo):
    """基于仓库信息生成中文摘要"""
    desc = repo.get('description', '')
    name = repo.get('name', '')
    lang = repo.get('language', '')
    stars = repo.get('stars', 0)
    today = repo.get('today_stars', 0)

    # 关键词匹配生成摘要
    keywords_map = {
        'agent': ('AI Agent', 'AI智能体框架，支持任务规划和工具调用'),
        'llm': ('大语言模型', '大语言模型（LLM）相关项目'),
        'gpt': ('GPT', '基于GPT大模型的应用或工具'),
        'diffusion': ('图像生成', '扩散模型，用于AI图像生成'),
        'stable': ('图像生成', 'Stable Diffusion相关，AI图像生成模型'),
        'langchain': ('LangChain', 'LangChain框架，构建LLM应用的工具链'),
        'rag': ('RAG', '检索增强生成（RAG），提升大模型的准确性'),
        'voice': ('语音', 'AI语音相关项目，支持语音合成或识别'),
        'audio': ('音频', 'AI音频处理项目'),
        'video': ('视频', 'AI视频生成或编辑工具'),
        'image': ('图像', 'AI图像处理或生成工具'),
        'chat': ('对话', 'AI对话/聊天应用'),
        'code': ('代码', 'AI代码生成或编程辅助工具'),
        'browser': ('浏览器', '浏览器自动化或扩展工具'),
        'memory': ('记忆', 'AI记忆系统，为Agent提供持久化记忆'),
        'server': ('服务端', '服务端框架或中间件'),
        'api': ('API', 'API框架或接口工具'),
        'tool': ('工具', '开发者工具'),
        'framework': ('框架', '开发框架'),
        'model': ('模型', 'AI模型训练或推理项目'),
        'training': ('训练', '模型训练相关'),
        'inference': ('推理', '模型推理优化'),
        'deploy': ('部署', '模型部署工具'),
        'monitor': ('监控', '系统监控工具'),
        'security': ('安全', '网络安全相关工具'),
        'editor': ('编辑器', '代码编辑器增强'),
        'cli': ('命令行', '命令行工具'),
        'ui': ('界面', 'UI/前端框架或组件库'),
        'design': ('设计', '设计工具或系统'),
        'robot': ('机器人', '机器人控制相关'),
        'game': ('游戏', '游戏开发相关'),
        'search': ('搜索', '搜索引擎相关'),
        'data': ('数据', '数据处理或分析工具'),
        'database': ('数据库', '数据库相关工具'),
        'network': ('网络', '网络工具或框架'),
        'crypto': ('加密', '加密或区块链相关'),
        'operating': ('操作系统', '操作系统相关'),
        'kernel': ('内核', '系统内核相关'),
        'cloud': ('云服务', '云计算相关工具'),
        'container': ('容器', '容器化工具'),
        'kubernetes': ('K8s', 'Kubernetes容器编排'),
        'devops': ('DevOps', 'DevOps工具链'),
        'test': ('测试', '测试框架或工具'),
        'document': ('文档', '文档处理工具'),
        'markdown': ('Markdown', 'Markdown处理工具'),
        'pdf': ('PDF', 'PDF处理工具'),
        'translate': ('翻译', '翻译工具'),
        'summarize': ('摘要', '文本摘要工具'),
        'embed': ('嵌入', '向量嵌入模型'),
        'vector': ('向量', '向量数据库或检索'),
    }

    name_lower = name.lower()
    desc_lower = desc.lower()
    matched = []

    for kw, (category, summary) in keywords_map.items():
        if kw in name_lower or kw in desc_lower:
            matched.append((category, summary))

    # 构建摘要
    parts = []
    if matched:
        seen = set()
        for cat, summ in matched[:3]:
            if cat not in seen:
                parts.append(summ)
                seen.add(cat)
        summary_text = '；'.join(parts) + '。'
    elif desc:
        summary_text = desc
    else:
        summary_text = '热门开源项目'

    # 添加热度描述
    if today >= 1000:
        summary_text += f'今日新增 {today} Star，热度极高。'
    elif today >= 100:
        summary_text += f'今日新增 {today} Star，关注度快速上升。'

    return summary_text


# ============================================================
# AI 快讯
# ============================================================

def scrape_ai_news():
    """抓取多个来源的AI新闻，返回新闻列表"""
    cached = _load_cache('news')
    if cached:
        return cached

    all_news = []
    seen_titles = set()
    today = datetime.now()

    def add_news(title, url, source, date_str=None):
        if not title or title in seen_titles or len(title) < 10:
            return
        seen_titles.add(title)
        if not date_str:
            date_str = today.strftime('%m月%d日')
        all_news.append({
            'title': title,
            'url': url,
            'date': date_str,
            'source': source,
        })

    # 来源1: 量子位
    try:
        resp = requests.get('https://www.qbitai.com/', headers=HEADERS, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        count = 0
        for a in soup.find_all('a', href=True):
            href = a['href']
            text = a.get_text(strip=True)
            if text and 15 < len(text) < 100 and '/20' in href:
                full_url = href if href.startswith('http') else f'https://www.qbitai.com{href}'
                # 提取日期
                date_match = re.search(r'/(\d{4})/(\d{2})/(\d+)', href)
                date_str = None
                if date_match:
                    month = int(date_match.group(2))
                    day = int(today.strftime('%d'))
                    date_str = f'{month}月{day}日'
                add_news(text, full_url, '量子位', date_str)
                count += 1
                if count >= 25:
                    break
        print(f'[Scraper] 量子位: {count} 条')
    except Exception as e:
        print(f'[Scraper] 量子位 抓取失败: {e}')

    # 来源2: 新智元
    try:
        resp = requests.get('https://www.smart-alliance.com/', headers=HEADERS, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        count = 0
        for a in soup.find_all('a', href=True):
            href = a['href']
            text = a.get_text(strip=True)
            if text and 15 < len(text) < 100 and re.search(r'/\d{4}/\d+/', href):
                full_url = href if href.startswith('http') else f'https://www.smart-alliance.com{href}'
                add_news(text, full_url, '新智元')
                count += 1
                if count >= 20:
                    break
        print(f'[Scraper] 新智元: {count} 条')
    except Exception as e:
        print(f'[Scraper] 新智元 抓取失败: {e}')

    # 来源3: IT之家
    try:
        resp = requests.get('https://www.ithome.com/list/', headers=HEADERS, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        count = 0
        for a in soup.find_all('a', href=True):
            href = a['href']
            text = a.get_text(strip=True)
            if (text and 15 < len(text) < 100
                and '/0/' in href
                and any(kw in text for kw in ['AI', '人工智能', '大模型', 'GPT', 'OpenAI', '模型', '智能'])):
                full_url = href if href.startswith('http') else f'https://www.ithome.com{href}'
                add_news(text, full_url, 'IT之家')
                count += 1
                if count >= 10:
                    break
        print(f'[Scraper] IT之家: {count} 条')
    except Exception as e:
        print(f'[Scraper] IT之家 抓取失败: {e}')

    # 来源4: 36kr
    try:
        resp = requests.get('https://36kr.com/information/AI/', headers=HEADERS, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        count = 0
        for a in soup.find_all('a', href=True):
            href = a['href']
            text = a.get_text(strip=True)
            if text and 15 < len(text) < 100 and re.match(r'^https://36kr\.com/p/', href):
                add_news(text, href, '36氪')
                count += 1
                if count >= 10:
                    break
        print(f'[Scraper] 36氪: {count} 条')
    except Exception as e:
        print(f'[Scraper] 36氪 抓取失败: {e}')

    # 去重并限制数量
    final_news = []
    seen = set()
    for item in all_news:
        key = item['title']
        if key not in seen:
            seen.add(key)
            final_news.append(item)

    final_news = final_news[:50]

    print(f'[Scraper] AI快讯总计: {len(final_news)} 条')

    # 如果没有获取到任何新闻，返回降级数据
    if not final_news:
        fallback = _load_cache('news')
        if fallback:
            return fallback
        final_news = [{
            'title': 'AI快讯获取中，请稍后刷新...',
            'url': '#',
            'date': today.strftime('%m月%d日'),
            'source': '系统',
        }]

    _save_cache('news', final_news)
    return final_news


if __name__ == '__main__':
    print('=== 测试 GitHub Trending ===')
    repos = scrape_github_trending()
    for r in repos[:5]:
        print(f"  {r['full_name']} ⭐{r['stars']} +{r['today_stars']}")
        print(f"    摘要: {r['summary'][:80]}")

    print('\n=== 测试 AI 快讯 ===')
    news = scrape_ai_news()
    for n in news[:10]:
        print(f"  [{n['source']}] {n['title'][:50]}")
