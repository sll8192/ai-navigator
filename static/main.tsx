import { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Link, useLocation, useNavigate } from 'react-router';
import { Layers, Moon, Sun, Sparkles, Menu, Search, Home, Star, Github, Newspaper,
  Bookmark, Columns2, ChevronRight, FlaskConical } from 'lucide-react';
import { ComparisonProvider, ComparePage } from './components/Comparison';
import { FavoritesProvider } from './hooks/useFavorites';
import ToolGrid from './components/ToolGrid';
import ToolsPage from './pages/ToolsPage';
import ToolDetailPage from './pages/ToolDetailPage';
import GitHubPage from './pages/GitHubPage';
import NewsPage from './pages/NewsPage';
import { categories } from './services/api';
import './index.css';

const nav = [
  ['/', '首页', Home], ['/tools','全部工具',Layers], ['/tools?filter=saved','我的收藏',Bookmark],
  ['/tools?filter=hot','热门工具',Star], ['/github','GitHub 热门',Github], ['/news','AI 快讯',Newspaper]
] as const;
const categoryPath = (id:string) => '/tools?category='+encodeURIComponent(id);

function Sidebar() {
  const {pathname, search} = useLocation();
  const params = new URLSearchParams(search);
  const filter = params.get('filter');
  const category = params.get('category');
  const active = pathname === '/tools' && filter ? '/tools?filter='+filter : pathname;
  return <nav aria-label="导航与工具分类">
    <div className="shortcuts">{nav.map(([path,label,Icon])=>
      <Link to={path} key={path} aria-current={path===active && !category ? 'page' : undefined}>
        <Icon size={18}/>{label}{path==='/news' && <small>__EDITION__</small>}
      </Link>)}</div>
    <h2><Sparkles size={13}/>工具分类</h2>
    {categories.map(c=><Link key={c.id} to={categoryPath(c.id)}
      aria-current={category && [c.id,c.name,c.slug].includes(category) ? 'page' : undefined}>
      <Sparkles size={18}/>{c.name}<small>{c.tools.length}</small>
    </Link>)}
  </nav>;
}

function Directory() {
  return <div className="directory">
    <h1 className="sr-only">AI 工具导航</h1>
    {categories.map(c=><section key={c.id}>
      <div className="section-title">
        <h2>{c.name}</h2>
        <Link to={categoryPath(c.id)}>查看全部 {c.tools.length} 款 <ChevronRight size={15}/></Link>
      </div>
      <ToolGrid tools={c.tools.slice(0,6)} />
    </section>)}
  </div>;
}

function SearchBox(){
  const {pathname,search}=useLocation();
  const navigate=useNavigate();
  const params=new URLSearchParams(search);
  const query=params.get('search') ?? params.get('keyword') ?? '';
  const [value,setValue]=useState(query);
  useEffect(()=>setValue(query),[query,pathname,search]);
  function find(q:string) {
    const next = pathname==='/tools' ? new URLSearchParams(search) : new URLSearchParams();
    next.delete('keyword');
    if(q) next.set('search',q); else next.delete('search');
    const target='/tools'+(next.size?'?'+next:'');
    if(target!==pathname+search) navigate(target,{replace:pathname==='/tools' && !!query});
  }
  return <form className="search-box" role="search" onSubmit={e=>{e.preventDefault();find(value)}}>
    <button aria-label="搜索" type="submit"><Search size={16}/></button>
    <input type="search" value={value} aria-label="搜索 AI 工具" placeholder="搜索 AI 工具..."
      onChange={e=>{setValue(e.target.value);if(!(e.nativeEvent as InputEvent).isComposing)find(e.target.value)}}
      onCompositionEnd={e=>find(e.currentTarget.value)} />
  </form>;
}

function App() {
  const {pathname,search} = useLocation();
  const drawer = useRef<HTMLDialogElement>(null);
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('ai-navigator:theme') === 'dark'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark',dark);
    try { localStorage.setItem('ai-navigator:theme',dark?'dark':'light'); } catch {}
  },[dark]);
  useEffect(() => {
    drawer.current?.close();
    window.scrollTo({top:0,behavior:'instant'});
  },[pathname,search]);
  const listing = <ToolsPage categories={categories}/>;
  return (
    <FavoritesProvider><ComparisonProvider>
      <header className="topbar">
        <button className="menu" aria-label="打开导航" onClick={()=>drawer.current?.showModal()}><Menu size={21}/></button>
        <Link to="/" className="brand" aria-label="AI 导航站"><span><Sparkles size={16}/></span><b>AI 导航站</b></Link>
        <SearchBox/>
        <div className="actions">
          <Link to="/tools?choose=1" className="primary" aria-label="工具对比"><Columns2 size={16}/><span>工具对比</span></Link>
          <Link to="/tools?filter=saved" className="saved">我的收藏</Link>
          <a href="/" aria-label="发大财 AI 实验室"><FlaskConical size={16}/><span>实验室</span></a>
          <button aria-label={dark?'切换亮色模式':'切换深色模式'} onClick={()=>setDark(v=>!v)}>
            {dark?<Sun size={16}/>:<Moon size={16}/>}
          </button>
        </div>
      </header>
      <dialog aria-label="选择栏目" ref={drawer} className="drawer"
        onClick={e=>{if(e.target===drawer.current || (e.target as Element).closest('a'))drawer.current?.close()}}>
        <Sidebar/>
      </dialog>
      <div className="app-layout">
        <aside className="sidebar"><Sidebar/></aside>
        <main className="main-content">
          <Routes>
            <Route path="/" element={search ? listing : <Directory/>} />
            <Route path="/tools" element={listing} />
            <Route path="/tool/:id" element={<ToolDetailPage categories={categories}/>}/>
            <Route path="/compare" element={<ComparePage categories={categories} loading={false} error={null}/>}/>
            <Route path="/github" element={<GitHubPage/>}/>
            <Route path="/news" element={<NewsPage/>}/>
            <Route path="*" element={<Link to="/tools">返回工具库</Link>}/>
          </Routes>
        </main>
      </div>
    </ComparisonProvider></FavoritesProvider>
  );
}
createRoot(document.getElementById('root')!).render(<HashRouter><App/></HashRouter>);
