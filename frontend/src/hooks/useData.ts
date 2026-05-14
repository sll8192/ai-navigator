import { useState, useEffect, useCallback } from 'react';
import { Category, Tool, GitHubRepo, AINews, HomeData } from '../types';
import {
  fetchHomeData, fetchCategories, fetchTools, fetchToolDetail,
  searchTools, fetchGithubTrending, fetchAINews, fetchHotTools
} from '../services/api';

export function useHomeData() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHomeData()
      .then(res => {
        if (res.success) setData(res.data);
        else setError(res.message || '加载失败');
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHomeData()
      .then(res => {
        if (res.success && res.data) setCategories(res.data.categories || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { categories, loading, error };
}

export function useAllTools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTools()
      .then(res => { if (res.success) setTools(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { tools, loading };
}

export function useGithubTrending() {
  const [data, setData] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGithubTrending()
      .then(res => { if (res.success) setData(res.data); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useAINews() {
  const [data, setData] = useState<AINews[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAINews()
      .then(res => { if (res.success) setData(res.data); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useHotTools() {
  const [data, setData] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHotTools()
      .then(res => { if (res.success) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { data, loading };
}

export function useToolSearch() {
  const [results, setResults] = useState<Tool[]>([]);
  const [searching, setSearching] = useState(false);

  const search = useCallback(async (keyword: string, categoryId?: string) => {
    if (!keyword.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await searchTools(keyword, categoryId);
      if (res.success) setResults(res.data);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  return { results, searching, search };
}

export function useToolDetail(id: string) {
  const [data, setData] = useState<Tool | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchToolDetail(id)
      .then(res => {
        if (res.success) setData(res.data);
        else setError(res.message || '工具不存在');
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return { data, loading, error };
}
