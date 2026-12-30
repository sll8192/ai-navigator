import {
  Category, Tool, GitHubRepo, AINews, HomeData, ApiResponse, AIRecommendResponse,
  LLMProvider, LLMConfig,
  ScaffoldResponse, ReverseEngineerResponse, CostEvaluationResponse
} from '../types';

const BASE_URL = '/api';

async function apiGet<T>(url: string, signal?: AbortSignal): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${url}`, { signal });
  return res.json();
}

async function apiPost<T>(url: string, body: Record<string, unknown>): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export function fetchHomeData() {
  return apiGet<HomeData>('/home?snapshot=1');
}

export function fetchCategories() {
  return apiGet<Category[]>('/categories');
}

export function fetchCategory(slug: string) {
  return apiGet<Category>(`/category?slug=${encodeURIComponent(slug)}`);
}

export function fetchTools(keyword: string, category: string, hot: boolean, signal: AbortSignal) {
  const params = new URLSearchParams({ keyword, category });
  if (hot) params.set('filter', 'hot');
  return apiGet<Tool[]>(`/tools?${params}`, signal);
}

export function fetchToolDetail(id: string) {
  return apiGet<Tool>(`/tool?id=${encodeURIComponent(id)}`);
}

export function fetchToolByName(name: string) {
  return apiGet<Tool>(`/tool?name=${encodeURIComponent(name)}`);
}

export function fetchGithubTrending() {
  return apiGet<GitHubRepo[]>('/github-trending');
}

export function fetchAINews() {
  return apiGet<AINews[]>('/ai-news');
}

export function fetchHotTools() {
  return apiGet<Tool[]>('/hot-tools');
}

export function searchTools(keyword: string, category?: string): Promise<ApiResponse<Tool[]>> {
  const params = new URLSearchParams({ keyword });
  if (category) params.set('category', category);
  return apiGet<Tool[]>(`/search?${params}`);
}

// AI 推荐相关
export function aiRecommend(message: string, sessionId: string = 'default'): Promise<AIRecommendResponse> {
  return apiPost('/ai-recommend', { message, session_id: sessionId });
}

export function fetchLLMProviders(): Promise<ApiResponse<LLMProvider[]>> {
  return apiGet<LLMProvider[]>('/llm-providers');
}

export function getLLMConfig(sessionId: string = 'default'): Promise<ApiResponse<LLMConfig>> {
  return apiPost('/get-llm-config', { session_id: sessionId });
}

export function saveLLMConfig(config: {
  provider: string;
  model: string;
  api_key: string;
  session_id?: string;
  custom_base_url?: string;
  custom_model?: string;
}): Promise<ApiResponse<{ valid: boolean; message: string; provider: string; model: string }>> {
  return apiPost('/save-llm-config', { ...config, session_id: config.session_id || 'default' });
}

// ===== 高级功能 API =====

/** 一键 Vibe Coding 脚手架代码生成 */
export function generateScaffold(params: {
  requirement: string;
  context?: string;
  session_id?: string;
}): Promise<ScaffoldResponse> {
  return apiPost('/generate-scaffold', {
    requirement: params.requirement,
    context: params.context || '',
    session_id: params.session_id || 'navigator_session',
  });
}

/** 反向解析逆向工程探测器 */
export function reverseEngineer(params: {
  url: string;
  hint?: string;
  session_id?: string;
}): Promise<ReverseEngineerResponse> {
  return apiPost('/reverse-engineer', {
    url: params.url,
    hint: params.hint || '',
    session_id: params.session_id || 'navigator_session',
  });
}

/** 动态算力/订阅成本评估引擎 */
export function evaluateCost(params: {
  scenario: string;
  expected_traffic?: string;
  team_size?: string;
  session_id?: string;
}): Promise<CostEvaluationResponse> {
  return apiPost('/evaluate-cost', {
    requirement: params.scenario,
    context: `预估流量: ${params.expected_traffic || '未指定'}; 团队规模: ${params.team_size || '未指定'}`,
    session_id: params.session_id || 'navigator_session',
  });
}
