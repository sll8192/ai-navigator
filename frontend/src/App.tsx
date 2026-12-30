import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ToolsPage from './pages/ToolsPage';
import ToolDetailPage from './pages/ToolDetailPage';
import GitHubPage from './pages/GitHubPage';
import NewsPage from './pages/NewsPage';
import { useHomeData } from './hooks/useData';
import { Category } from './types';

function Layout() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dark-mode') === 'true';
    }
    return false;
  });
  const home = useHomeData();
  const categories: Category[] = home.data?.categories || [];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('dark-mode', String(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  return (
    <div className={darkMode ? 'dark' : ''}>
      <TopBar onDarkModeToggle={toggleDarkMode} darkMode={darkMode} />
      <div className="app-layout">
        <Sidebar categories={categories} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage {...home} />} />
            <Route path="/tools" element={<ToolsPage categories={categories} />} />
            <Route path="/tool/:id" element={<ToolDetailPage categories={categories} />} />
            <Route path="/github" element={<GitHubPage />} />
            <Route path="/news" element={<NewsPage />} />
          </Routes>
        </main>
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return <Layout />;
}
