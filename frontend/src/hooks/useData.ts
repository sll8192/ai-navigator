import { useState, useEffect } from 'react';
import { Category, Tool, GitHubRepo, AINews, HomeData } from '../types';
import {
  fetchHomeData, fetchTools, fetchToolDetail,
  fetchGithubTrending, fetchAINews, fetchHotTools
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

export function useToolList(keyword: string, category: string, hot: boolean) {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setFailed(false);
    const timer = setTimeout(async () => {
      try {
        const res = await fetchTools(keyword, category, hot, signal);
        if (!res.success) throw new Error(res.message);
        if (!signal.aborted) setTools(res.data);
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, keyword ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [keyword, category, hot, attempt]);

  return { tools, loading, failed, retry: () => setAttempt(n => n + 1) };
}

export function useToolDetail(id: string) {
  const [data, setData] = useState<Tool | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setData(null);
    fetchToolDetail(id)
      .then(res => {
        if (!active) return;
        if (res.success) setData(res.data);
        else setError(res.message || '工具不存在');
      })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return { data, loading, error };
}
