export interface Tool {
  id: string;
  name: string;
  url: string;
  description: string;
  full_description?: string;
  image?: string;
  logo?: string;
  category?: string;
  category_name?: string;
  categorySlug?: string;
  category_slug?: string;
  icon?: string;
  tags?: string[];
}

export interface Category {
  id: string;
  name: string;
  slug?: string;
  count?: number;
  icon?: string;
  tools: Tool[];
}

export interface GitHubRepo {
  full_name?: string;
  name?: string;
  author?: string;
  url: string;
  description: string;
  language?: string;
  stars: string | number;
  forks?: string | number;
  today_stars?: string | number;
  todayStars?: string | number;
  summary?: string;
}

export interface AINews {
  title: string;
  url: string;
  date: string;
  source?: string;
}

export interface HomeData {
  categories: Category[];
  github_trending: GitHubRepo[];
  ai_news: AINews[];
  hot_tools: Tool[];
  stats: {
    total_tools: number;
    total_categories: number;
    total_news: number;
    total_github: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// AI 推荐相关
export interface RecommendedTool {
  tool_name: string;
  tool_id?: string;
  reason: string;
  usage: string;
  url?: string;
  category?: string;
}

export interface StageRecommendation {
  stage_name: string;
  tool_recommended: string;
  reason: string;
  tool_name?: string;
  tool_id?: string;
  url?: string;
  category?: string;
}

export interface AIRecommendResult {
  thinking?: string;
  workflow?: string[];
  recommendations?: RecommendedTool[];
  summary?: string;
  raw?: boolean;
  // 新格式字段
  analysis?: string;
  stages?: StageRecommendation[];
  _raw?: boolean;
  _fallback?: AIRecommendResult;
}

export interface AIRecommendResponse {
  success: boolean;
  data?: AIRecommendResult;
  message?: string;
  need_config?: boolean;
}

// LLM 模型配置
export interface LLMModel {
  id: string;
  name: string;
  max_tokens: number;
}

export interface LLMProvider {
  id: string;
  name: string;
  models: LLMModel[];
  help_url: string;
  default_model: string;
}

export interface LLMConfig {
  provider?: string;
  model?: string;
  has_key?: boolean;
  key_preview?: string;
  custom_base_url?: string;
  custom_model?: string;
}

// ===== 高级功能类型 =====

// 脚手架代码生成
export interface ScaffoldFile {
  filename: string;
  content: string;
  description: string;
}

export interface ScaffoldResult {
  title: string;
  description: string;
  files: ScaffoldFile[];
  quick_start: string;
  prerequisites: string[];
  notes?: string;
}

export interface ScaffoldResponse {
  success: boolean;
  data?: ScaffoldResult;
  message?: string;
  need_config?: boolean;
}

// 反向解析
export interface ReverseTech {
  name: string;
  category: string;
  confidence: string;
}

export interface ReverseAlternative {
  tool_name: string;
  tool_id?: string;
  url?: string;
  category?: string;
  reason: string;
}

export interface ReverseEngineerResult {
  target_url: string;
  page_title: string;
  tech_stack: ReverseTech[];
  features_detected: string[];
  features?: string[];
  alternatives: ReverseAlternative[];
  replication_difficulty: string;
  difficulty?: string;
  estimated_effort: string;
  confidence?: string;
  analysis?: string;
  tips: string[];
}

export interface ReverseEngineerResponse {
  success: boolean;
  data?: ReverseEngineerResult;
  message?: string;
  need_config?: boolean;
}

// 成本评估
export interface CostItem {
  service: string;
  plan: string;
  monthly_cost_rmb: number;
  notes: string;
}

export interface CostBreakdown {
  items: CostItem[];
  subtotal_rmb: number;
}

export interface OptimizationSuggestion {
  area: string;
  current: string;
  suggested: string;
  saving_rmb: number;
  description: string;
}

export interface ROIMetric {
  metric: string;
  value: string;
}

export interface CostEvaluationResult {
  scenario_summary: string;
  cost_breakdown: CostBreakdown;
  total_monthly_rmb: number;
  total_yearly_rmb: number;
  optimization: OptimizationSuggestion[];
  roi_analysis: ROIMetric[];
  architectural_advice: string;
  tier_comparison?: {
    tier_name: string;
    monthly_cost_rmb: number;
    description: string;
  }[];
}

export interface CostEvaluationResponse {
  success: boolean;
  data?: CostEvaluationResult;
  message?: string;
  need_config?: boolean;
}
