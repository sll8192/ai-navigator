from pathlib import Path
import sys, json, re, shutil, subprocess, zipfile
root=Path(__file__).resolve().parent
repo=root.parent
front=repo/'frontend'
out=root/'build'
out.mkdir(exist_ok=True)
(root/'release').mkdir(exist_ok=True)
if not (front/'node_modules').is_dir():
    raise SystemExit('Run npm ci --prefix frontend from the repository root first.')
if not (out/'node_modules').exists():
    (out/'node_modules').symlink_to(front/'node_modules',target_is_directory=True)
sys.path.insert(0,str(repo/'backend'))
from catalog import Catalog
data=json.loads((repo/'backend/data.json').read_text())
# Keep the public file self-contained and send readers straight to the relevant source.
for cat in data['categories']:
    for tool in cat['tools']:
        tool.pop('image', None)
direct={
    'sites/56948.html':'https://code.claude.com/docs/en/agent-view',
    'minicpm-v-4-6':'https://huggingface.co/openbmb/MiniCPM-V-4.6',
    'agents-cli':'https://github.com/google/agents-cli',
    'meyo':'https://www.yicai.com/news/103171201.html',
    'ultrappt':'https://ultrappt.cn/',
    'sites/53.html':'https://developers.openai.com/docs/chrome-extension',
    'mamoda2-5':'https://github.com/bytedance/mammothmoda',
    'hogee':'https://cloud.baidu.com/discover/portal-hogee-drama-official.html',
    'openai-privacy-filter':'https://huggingface.co/openai/privacy-filter',
}
for article in data['ai_news']:
    if article['url'].startswith('https://ai-bot.cn/'):
        article['url']=direct[article['url'].split('/',3)[-1].strip('/')]
catalog=Catalog(data)
digest=json.loads((root/'news.json').read_text())
snap={'categories':data['categories'], 'hotIds':[t['id'] for t in catalog.hot],
      'aliases':{k:v['id'] for k,v in catalog.aliases.items()}, 'news':digest + data['ai_news'], 'github':data['github_trending']}
for item in [*catalog.tools.values(), *snap['news'], *snap['github']]:
    if not item['url'].startswith(('https://','http://')):
        raise ValueError('Invalid link in static catalog')
if not digest or any(not item.get('title') or not item.get('date') for item in digest):
    raise ValueError('news.json needs dated entries, newest edition first')
current=digest[0]['date']
count=sum(item['date']==current for item in digest)
for config in ['tailwind.config.ts','postcss.config.js','tsconfig.json','package.json']:
    shutil.copy(front/config,out/config)
src=out/'src'
for rel in ['types/index.ts','components/Comparison.tsx','components/FavoriteButton.tsx','hooks/useFavorites.tsx',
            'components/ToolCard.tsx','components/ToolGrid.tsx','hooks/useData.ts','pages/ToolsPage.tsx',
            'pages/NewsPage.tsx','pages/GitHubPage.tsx','pages/ToolDetailPage.tsx','index.css']:
    text=(front/'src'/rel).read_text()
    if rel=='index.css':
        text=re.sub(r'^@import .*?;\n','',text,flags=re.M)
        text+='\n'+(root/'site.css').read_text()
    if rel=='pages/ToolDetailPage.tsx':
        text=text.replace('onClick={() => navigate(-1)}', 'onClick={() => window.history.state?.idx ? navigate(-1) : navigate("/tools")}')
    if rel in ('pages/ToolDetailPage.tsx','components/Comparison.tsx'):
        text=text.replace(" && !tool.url.includes('ai-bot.cn')",'').replace(" && !t.url.includes('ai-bot.cn')",'')
    if rel=='components/ToolGrid.tsx':
        text=text.replace('grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4','tool-grid')
    if rel=='pages/ToolsPage.tsx':
        start=text.index('        <div className="relative flex-1')
        text=text[:start]+text[text.index('        <select',start):]
        text=text.replace('      {failed ? (','''      {params.has('choose') && <p className="text-sm text-[var(--text-secondary)]">
        点击工具卡片上的分栏图标，选择两到三款工具，再点击下方的「对比」。
      </p>}
      {failed ? (''')
        text=text.replace('{scope.label} ·', "{current && !scope.key ? current.name : scope.label} ·")
    if rel=='pages/NewsPage.tsx':
        text=text.replace('实时数据', digest[0]['date']).replace('每日 AI 快讯','AI 快讯')
        text=text.replace('flex items-center gap-3 mb-2','flex items-center gap-2 flex-wrap mb-2')
        text=text.replace('        <div className="space-y-3">','''        <div className="space-y-3">
          <a href="/daily.html" className="inline-flex font-medium underline underline-offset-4">阅读本期 5 条摘要与往期情报</a>''')
        text=text.replace('          {news.map((item: AINews, i: number) => (','''          {news.map((item: AINews, i: number) => (
            <div key={item.url + i}>
              {i === 5 && <h2 className="text-lg font-bold py-3">往期情报</h2>}
              {i === 8 && <h2 className="text-lg font-bold py-3">历史快讯</h2>}''').replace('            </a>\n          ))}', '            </a></div>\n          ))}')
        text=text.replace('本期 5 条',f'本期 {count} 条').replace('i === 5 ',f'i === {count} ').replace('i === 8 ',f'i === {len(digest)} ')
    if rel.startswith('pages/'):
        text=text.replace('实时数据','收录快照').replace('每日 AI 快讯','AI 快讯').replace('} today','} 当日')
    text=text.replace('rel="noopener noreferrer"', 'rel="noopener noreferrer" referrerPolicy="no-referrer"')
    (src/rel).parent.mkdir(parents=True,exist_ok=True)
    (src/rel).write_text(text)
(src/'services').mkdir(exist_ok=True)
shutil.copy(root/'api.ts',src/'services/api.ts')
(src/'main.tsx').write_text((root/'main.tsx').read_text().replace('__EDITION__',current[5:10].replace('.','/')))
(src/'snapshot.ts').write_text("export default "+json.dumps(snap,ensure_ascii=False,separators=(',',':'))+";\n")
(out/'index.html').write_text((front/'index.html').read_text().replace('<title>AI 工具导航 - 发现最好的 AI 工具</title>','''<title>AI Navigator · AI 工具导航 | 发大财 AI 实验室</title>
    <link rel="canonical" href="https://fadacai.ai.studio/navigator.html">
    <meta name="referrer" content="no-referrer">'''))
(out/'vite.config.ts').write_text("""import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({plugins:[react()], build:{modulePreload:false}})
""")
subprocess.run(['npm','run','build'],cwd=out,check=True)
dist=out/'dist'
js,=list((dist/'assets').glob('*.js'))
css,=list((dist/'assets').glob('*.css'))
html=(dist/'index.html').read_text()
html=re.sub('<script type="module".*?</script>','',html)
html=re.sub('<link rel="stylesheet"[^>]+>',lambda m:'<style>'+css.read_text()+'</style>',html)
html=html.replace('</body>','<script type="module">'+js.read_text().replace('</script','<\\/script')+'</script></body>')
for term in ['/api/ai-recommend','/api/save-llm-config','/api/get-llm-config','/Users/','src="/assets/', 'href="/assets/','navigator_session']:
    if term in html:
        raise ValueError('Unexpected reference in static release: '+term)
if re.search(r'ai\s*工具集|ai-bot\.cn|目录来源|返回实验室|<footer|open-ai-recommend', html, re.I):
    raise ValueError('Unexpected directory branding or model action in static release')
dest=root/'release/navigator.html'
dest.write_text(html)
with zipfile.ZipFile(root/'navigator-only.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write(dest,'public/navigator.html')
print('Release',dest.stat().st_size,'bytes')
