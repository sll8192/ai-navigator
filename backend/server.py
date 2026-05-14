#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AI 导航站后端服务 - 多模型 AI 推荐系统
端口 3001，提供 API 和静态文件服务
高级功能：脚手架代码生成 / 反向解析探测 / 成本评估引擎
"""

import json
import os
import re
import sys
import time
import threading
import urllib.request
import urllib.error
import ssl
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

# ---- 路径设置 ----
DATA_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(DATA_DIR, 'data.json')
CONFIG_FILE = os.path.join(DATA_DIR, 'llm_config.json')

# ---- SSL 上下文（解决自签名证书问题） ----
SSL_CTX = ssl.create_default_context()
SSL_CTX.check_hostname = False
SSL_CTX.verify_mode = ssl.CERT_NONE

if DATA_DIR not in sys.path:
    sys.path.insert(0, DATA_DIR)

# ---- 加载工具数据 ----
def load_data():
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

ALL_DATA = load_data()


# ---- 构建工具目录（用于 AI 推荐 prompt） ----
def _build_tools_catalog():
    catalog = []
    for cat in ALL_DATA.get('categories', []):
        cat_name = cat.get('name', '')
        for t in cat.get('tools', []):
            desc = t.get('description', '') or t.get('full_description', '')
            catalog.append({
                'id': t.get('id', ''),
                'name': t.get('name', ''),
                'category': cat_name,
                'description': desc[:120],
                'url': t.get('url', ''),
            })
    return catalog

TOOLS_CATALOG = _build_tools_catalog()


# ============================================================
# 多模型提供商配置系统（OpenAI 兼容格式）
# ============================================================

LLM_PROVIDERS = [
    {
        'id': 'mimo',
        'name': '小米 MiMo',
        'base_url': 'https://api.xiaomimimo.com/v1/chat/completions',
        'models': [
            {'id': 'mimo-v2.5-pro', 'name': 'MiMo V2.5 Pro', 'max_tokens': 8192},
            {'id': 'mimo-v2.5', 'name': 'MiMo V2.5', 'max_tokens': 8192},
            {'id': 'mimo-v2-pro', 'name': 'MiMo V2 Pro', 'max_tokens': 4096},
            {'id': 'mimo-v2-flash', 'name': 'MiMo V2 Flash', 'max_tokens': 4096},
        ],
        'help_url': 'https://platform.xiaomimimo.com',
        'default_model': 'mimo-v2.5-pro',
    },
    {
        'id': 'deepseek',
        'name': 'DeepSeek',
        'base_url': 'https://api.deepseek.com/v1/chat/completions',
        'models': [
            {'id': 'deepseek-v4-pro', 'name': 'DeepSeek V4 Pro', 'max_tokens': 8192},
            {'id': 'deepseek-v4-flash', 'name': 'DeepSeek V4 Flash', 'max_tokens': 8192},
            {'id': 'deepseek-chat', 'name': 'DeepSeek V3', 'max_tokens': 8192},
            {'id': 'deepseek-reasoner', 'name': 'DeepSeek R1', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.deepseek.com',
        'default_model': 'deepseek-v4-flash',
    },
    {
        'id': 'qwen',
        'name': '通义千问',
        'base_url': 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        'models': [
            {'id': 'qwen3.6-max-preview', 'name': 'Qwen3.6 Max Preview', 'max_tokens': 8192},
            {'id': 'qwen3.6-plus', 'name': 'Qwen3.6 Plus', 'max_tokens': 8192},
            {'id': 'qwen3.6-flash', 'name': 'Qwen3.6 Flash', 'max_tokens': 8192},
            {'id': 'qwen-max', 'name': 'Qwen Max', 'max_tokens': 8192},
            {'id': 'qwen-plus', 'name': 'Qwen Plus', 'max_tokens': 8192},
        ],
        'help_url': 'https://dashscope.console.aliyun.com',
        'default_model': 'qwen3.6-flash',
    },
    {
        'id': 'zhipu',
        'name': '智谱 GLM',
        'base_url': 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        'models': [
            {'id': 'glm-5-plus', 'name': 'GLM-5 Plus', 'max_tokens': 8192},
            {'id': 'glm-5-flash', 'name': 'GLM-5 Flash', 'max_tokens': 8192},
            {'id': 'glm-4-plus', 'name': 'GLM-4 Plus', 'max_tokens': 4096},
            {'id': 'glm-4-flash', 'name': 'GLM-4 Flash', 'max_tokens': 4096},
        ],
        'help_url': 'https://open.bigmodel.cn',
        'default_model': 'glm-5-plus',
    },
    {
        'id': 'doubao',
        'name': '豆包（字节）',
        'base_url': 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
        'models': [
            {'id': 'doubao-seed-2.0-pro', 'name': 'Doubao Seed 2.0 Pro', 'max_tokens': 8192},
            {'id': 'doubao-seed-2.0-lite', 'name': 'Doubao Seed 2.0 Lite', 'max_tokens': 8192},
            {'id': 'doubao-seed-2.0-mini', 'name': 'Doubao Seed 2.0 Mini', 'max_tokens': 4096},
            {'id': 'doubao-pro-32k', 'name': 'Doubao Pro 32K', 'max_tokens': 4096},
        ],
        'help_url': 'https://console.volcengine.com/ark',
        'default_model': 'doubao-seed-2.0-pro',
    },
    {
        'id': 'yi',
        'name': '零一万物',
        'base_url': 'https://api.lingyiwanwu.com/v1/chat/completions',
        'models': [
            {'id': 'yi-lightning', 'name': 'Yi Lightning', 'max_tokens': 8192},
            {'id': 'yi-large', 'name': 'Yi Large', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.lingyiwanwu.com',
        'default_model': 'yi-lightning',
    },
    {
        'id': 'moonshot',
        'name': 'Kimi（月之暗面）',
        'base_url': 'https://api.moonshot.cn/v1/chat/completions',
        'models': [
            {'id': 'kimi-k2.6', 'name': 'Kimi K2.6', 'max_tokens': 8192},
            {'id': 'moonshot-v1-128k', 'name': 'Moonshot V1 128K', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.moonshot.cn',
        'default_model': 'kimi-k2.6',
    },
    {
        'id': 'baichuan',
        'name': '百川',
        'base_url': 'https://api.baichuan-ai.com/v1/chat/completions',
        'models': [
            {'id': 'Baichuan4', 'name': 'Baichuan 4', 'max_tokens': 8192},
            {'id': 'Baichuan-M3Plus', 'name': 'Baichuan M3Plus（医疗）', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.baichuan-ai.com',
        'default_model': 'Baichuan4',
    },
    {
        'id': 'minimax',
        'name': 'MiniMax',
        'base_url': 'https://api.minimax.chat/v1/text/chatcompletion_v2',
        'models': [
            {'id': 'MiniMax-M2.7', 'name': 'MiniMax M2.7', 'max_tokens': 8192},
            {'id': 'MiniMax-Text-01', 'name': 'MiniMax-Text-01', 'max_tokens': 4096},
        ],
        'help_url': 'https://platform.minimaxi.com',
        'default_model': 'MiniMax-M2.7',
    },
    {
        'id': 'spark',
        'name': '讯飞星火',
        'base_url': 'https://spark-api-open.xf-yun.com/v1/chat/completions',
        'models': [
            {'id': 'x2-flash', 'name': 'Spark X2 Flash', 'max_tokens': 8192},
            {'id': 'x1', 'name': 'Spark X1', 'max_tokens': 8192},
            {'id': 'generalv3.5', 'name': 'Spark 3.5 Pro', 'max_tokens': 4096},
        ],
        'help_url': 'https://xinghuo.xfyun.cn',
        'default_model': 'x2-flash',
    },
    {
        'id': 'stepfun',
        'name': '阶跃星辰',
        'base_url': 'https://api.stepfun.com/v1/chat/completions',
        'models': [
            {'id': 'step-2-16k', 'name': 'Step-2 16K', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.stepfun.com',
        'default_model': 'step-2-16k',
    },
    {
        'id': 'openai',
        'name': 'OpenAI',
        'base_url': 'https://api.openai.com/v1/chat/completions',
        'models': [
            {'id': 'gpt-4.1', 'name': 'GPT-4.1', 'max_tokens': 8192},
            {'id': 'gpt-4.1-mini', 'name': 'GPT-4.1 Mini', 'max_tokens': 8192},
            {'id': 'o4-mini', 'name': 'o4 Mini', 'max_tokens': 8192},
        ],
        'help_url': 'https://platform.openai.com/api-keys',
        'default_model': 'gpt-4.1',
    },
    {
        'id': 'custom',
        'name': '自定义（OpenAI 兼容）',
        'base_url': '',
        'models': [],
        'help_url': '',
        'default_model': '',
    },
]

PROVIDER_MAP = {p['id']: p for p in LLM_PROVIDERS if p['id'] != 'custom'}


# ============================================================
# 用户配置管理（JSON 文件持久化 + 线程安全）
# ============================================================

_config_lock = threading.Lock()

def _load_config_file():
    try:
        if os.path.exists(CONFIG_FILE):
            with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
    except Exception as e:
        print(f'[Config] 加载配置文件失败: {e}')
    return {}

def _save_config_file(configs):
    try:
        with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
            json.dump(configs, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f'[Config] 保存配置文件失败: {e}')

def get_user_config(session_id):
    with _config_lock:
        configs = _load_config_file()
        return configs.get(session_id)

def set_user_config(session_id, config):
    with _config_lock:
        configs = _load_config_file()
        configs[session_id] = config
        _save_config_file(configs)


# ============================================================
# LLM 调用核心
# ============================================================

def _call_llm(base_url, api_key, model, messages, max_tokens=4096):
    payload = json.dumps({
        'model': model,
        'messages': messages,
        'max_tokens': max_tokens,
        'temperature': 0.7,
    }).encode('utf-8')
    req = urllib.request.Request(
        base_url,
        data=payload,
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {api_key}',
        },
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=90, context=SSL_CTX) as resp:
        return json.loads(resp.read().decode('utf-8'))


def _get_llm_credentials(session_id):
    """获取用户的 LLM 调用凭据，失败返回 (None, error_msg)"""
    config = get_user_config(session_id)
    if not config or not config.get('api_key'):
        return None, '请先配置 AI 模型和 API Key'
    provider_id = config.get('provider', 'mimo')
    model = config.get('model', '')
    api_key = config.get('api_key', '')
    base_url = config.get('base_url', '')
    if provider_id == 'custom':
        if not base_url or not model or not api_key:
            return None, '请填写完整的自定义配置'
    else:
        provider = PROVIDER_MAP.get(provider_id)
        if not provider:
            return None, f'未知的模型提供商: {provider_id}'
        if not base_url:
            base_url = provider['base_url']
        if not model:
            model = provider.get('default_model', '')
    return {'base_url': base_url, 'api_key': api_key, 'model': model}, None


def _build_tools_text():
    """构建工具目录文本（供各 prompt 复用）"""
    parts = []
    for t in TOOLS_CATALOG:
        parts.append(f"- 【{t['name']}】分类:{t['category']} | {t['description']}")
    return '\n'.join(parts)


# ============================================================
# AI 推荐（原有功能）
# ============================================================

def _build_recommend_prompt(user_message):
    tools_text = _build_tools_text()
    system_prompt = f"""# Role

你是一位资深的"全栈 AI 解决方案架构师"。你的任务是根据用户的需求，从现有的 AI 工具库中为他们搭配最完美的"工具链"。

# Context

以下是你可用的 AI 工具目录（共 {len(TOOLS_CATALOG)} 个工具）：

{tools_text}

# Rules

1. 不要只推荐一个工具，必须将用户的需求拆解为 2-3 个执行阶段（例如：原型设计、代码开发、内容生成）。
2. 在每个阶段，推荐 1 个最合适的 AI 工具或开发框架，并用一句话说明"为什么推荐它"。
3. 语气要专业、干练，像一位有经验的研发总监。
4. 严格按照 JSON 格式输出你的回复，以便前端解析渲染。
5. tool_name 必须与目录中的名称完全一致（包括中英文大小写），tool_id 必须是目录中对应的ID。
6. 如果目录中没有完全匹配的工具，推荐最接近的，并说明原因。

# Format Example

{{
  "analysis": "你的需求是一个面向学生的跨平台移动端项目，重点在于内容展示与交互体验。",
  "stages": [
    {{
      "stage_name": "核心框架与客户端开发",
      "tool_recommended": "Flutter + Cursor",
      "reason": "Flutter 适合快速构建跨平台界面，配合 Cursor 编辑器的 AI 代码生成能力，可极大缩短 MVP 开发周期。",
      "tool_name": "工具名称（必须与目录中完全一致）",
      "tool_id": "工具ID"
    }},
    {{
      "stage_name": "后端逻辑与大模型接入",
      "tool_recommended": "Tencent Cloud Lighthouse + Docker + MiMo API",
      "reason": "使用轻量应用服务器通过 Docker 部署后端容器，调用小米 MiMo 的超长上下文能力处理复杂的学生文本数据。"
    }}
  ],
  "summary": "这套组合能让你在脱离后端团队的情况下，一个人快速闭环整个产品的开发与上线。"
}}

重要：只返回 JSON，不要包含任何其他文本、Markdown 标记或解释。"""
    return [
        {'role': 'system', 'content': system_prompt},
        {'role': 'user', 'content': user_message},
    ]


def _parse_llm_response(response_text):
    text = response_text.strip()
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
    if json_match:
        text = json_match.group(1).strip()
    brace_match = re.search(r'\{[\s\S]*\}', text)
    if brace_match:
        text = brace_match.group(0)
    try:
        result = json.loads(text)
    except json.JSONDecodeError:
        return {
            'analysis': '', 'stages': [], 'summary': response_text,
            '_raw': True,
            '_fallback': {'thinking': '', 'workflow': [], 'recommendations': [], 'summary': response_text, 'raw': True}
        }
    stages = result.get('stages', [])
    recommendations = []
    workflow = []
    for s in stages:
        tool_name = s.get('tool_name', '')
        tool_recommended = s.get('tool_recommended', '')
        matched = False
        if tool_name:
            for t in TOOLS_CATALOG:
                if t['name'] == tool_name:
                    s['tool_id'] = t['id']
                    s['url'] = t['url']
                    s['category'] = t['category']
                    matched = True
                    break
        if not matched and tool_recommended:
            for t in TOOLS_CATALOG:
                if t['name'] in tool_recommended:
                    s['tool_name'] = t['name']
                    s['tool_id'] = t['id']
                    s['url'] = t['url']
                    s['category'] = t['category']
                    matched = True
                    break
        recommendations.append({
            'tool_name': s.get('tool_name', tool_recommended),
            'tool_id': s.get('tool_id', ''),
            'reason': s.get('reason', ''),
            'usage': f"阶段：{s.get('stage_name', '')}",
            'url': s.get('url', ''),
            'category': s.get('category', ''),
        })
        workflow.append(s.get('stage_name', ''))
    result['recommendations'] = recommendations
    result['workflow'] = workflow
    result['thinking'] = result.get('analysis', '')
    result['_raw'] = False
    return result


def ai_recommend(user_message, session_id):
    creds, err = _get_llm_credentials(session_id)
    if err:
        return {'success': False, 'message': err, 'need_config': True}
    messages = _build_recommend_prompt(user_message)
    try:
        llm_result = _call_llm(creds['base_url'], creds['api_key'], creds['model'], messages)
        content = llm_result['choices'][0]['message']['content']
    except Exception as e:
        err_msg = str(e)
        if '401' in err_msg or 'Unauthorized' in err_msg:
            return {'success': False, 'message': 'API Key 无效或已过期，请检查后重试'}
        elif 'timeout' in err_msg.lower():
            return {'success': False, 'message': '请求超时，请稍后重试'}
        else:
            return {'success': False, 'message': f'模型调用失败: {err_msg}'}
    parsed = _parse_llm_response(content)
    return {'success': True, 'data': parsed}


# ============================================================
# 高级功能 1：一键 Vibe Coding 脚手架代码生成
# ============================================================

def _build_scaffold_prompt(user_requirement, recommendation_context):
    """构建脚手架生成 prompt"""
    tools_text = _build_tools_text()
    system_prompt = f"""# Role

你是一位资深的 DevOps 工程师和全栈技术架构师，精通各类开发框架、容器化部署和自动化脚本编写。

# Task

根据用户的原始需求和推荐方案，生成一套完整的项目脚手架代码，帮助用户"一键启动"开发环境。

# Context

用户需求：{user_requirement}

推荐方案：
{recommendation_context}

可用 AI 工具目录（共 {len(TOOLS_CATALOG)} 个工具）：
{tools_text}

# Rules

1. 生成的内容必须可以直接复制使用，不要有任何占位符或TODO。
2. 至少包含以下文件之一（根据需求选择最合适的）：
   - Docker Compose 配置文件（docker-compose.yml）— 适合需要多服务协作的场景
   - 完整的 Bash 初始化脚本（setup.sh）— 适合需要安装依赖、初始化项目的场景
   - 环境变量模板（.env.example）— 包含所有必要的环境变量
3. 每个文件必须包含清晰的中文注释，说明每一步的作用。
4. 如果推荐方案中涉及 LLM API 调用，在 .env.example 中给出 API 地址和 Key 的模板。
5. 代码要专业、可直接运行，不要虚构不存在的工具或库。

# Output Format

严格按照以下 JSON 格式输出：

{{
  "description": "项目脚手架概述，1-2句话说明这套配置的用途",
  "files": [
    {{
      "filename": "docker-compose.yml",
      "language": "yaml",
      "content": "完整的文件内容..."
    }},
    {{
      "filename": "setup.sh",
      "language": "bash",
      "content": "完整的脚本内容..."
    }},
    {{
      "filename": ".env.example",
      "language": "env",
      "content": "环境变量模板..."
    }}
  ],
  "quick_start": "复制以上文件到项目目录后，在终端执行的启动命令（如 docker-compose up -d 或 bash setup.sh）",
  "prerequisites": "运行前需要安装的依赖（如 Docker、Node.js 等），用简洁的列表说明"
}}

重要：只返回 JSON，不要包含任何其他文本或 Markdown 标记。文件内容中的换行和缩进必须保留。"""

    return [{'role': 'system', 'content': system_prompt}]


def generate_scaffold(user_requirement, recommendation_context, session_id):
    creds, err = _get_llm_credentials(session_id)
    if err:
        return {'success': False, 'message': err, 'need_config': True}
    messages = _build_scaffold_prompt(user_requirement, recommendation_context)
    try:
        llm_result = _call_llm(creds['base_url'], creds['api_key'], creds['model'], messages, max_tokens=4096)
        content = llm_result['choices'][0]['message']['content']
    except Exception as e:
        err_msg = str(e)
        if 'timeout' in err_msg.lower():
            return {'success': False, 'message': '生成超时，请稍后重试'}
        return {'success': False, 'message': f'生成失败: {err_msg}'}
    # 解析 JSON
    text = content.strip()
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
    if json_match:
        text = json_match.group(1).strip()
    brace_match = re.search(r'\{[\s\S]*\}', text)
    if brace_match:
        text = brace_match.group(0)
    try:
        result = json.loads(text)
    except json.JSONDecodeError:
        return {'success': False, 'message': '生成结果解析失败，请重试', '_raw': content}
    # 字段兜底
    result.setdefault('title', 'Vibe Coding 脚手架')
    result.setdefault('description', '根据你的需求自动生成的开发脚手架')
    result.setdefault('files', [])
    result.setdefault('quick_start', '请查看下方文件说明')
    result.setdefault('prerequisites', [])
    if not isinstance(result.get('files'), list):
        result['files'] = []
    for f in result['files']:
        f.setdefault('filename', 'untitled.txt')
        f.setdefault('content', '')
        f.setdefault('description', '')
    return {'success': True, 'data': result}


# ============================================================
# 高级功能 2：反向解析逆向工程探测器
# ============================================================

def _fetch_url_content(url):
    """抓取目标 URL 的 HTML 源码和基本信息"""
    try:
        req = urllib.request.Request(
            url,
            headers={
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            },
            method='GET',
        )
        with urllib.request.urlopen(req, timeout=15, context=SSL_CTX) as resp:
            html = resp.read().decode('utf-8', errors='replace')
        # 截取合理长度（prompt 限制）
        max_html = 8000
        if len(html) > max_html:
            html = html[:max_html] + '\n... (截断)'
        return {'html': html, 'success': True}
    except Exception as e:
        return {'html': '', 'success': False, 'error': str(e)}


def _build_reverse_prompt(url, page_content, user_hint):
    """构建反向解析 prompt"""
    tools_text = _build_tools_text()
    html_section = ''
    if page_content.get('success'):
        # 提取有用的 HTML 信息（meta tags, scripts, title）
        html = page_content['html']
        # 提取 title
        title_match = re.search(r'<title[^>]*>(.*?)</title>', html, re.DOTALL)
        title = title_match.group(1).strip() if title_match else '未知'
        # 提取 meta description
        desc_match = re.search(r'<meta[^>]*name=["\']description["\'][^>]*content=["\'](.*?)["\']', html, re.DOTALL | re.IGNORECASE)
        description = desc_match.group(1).strip() if desc_match else ''
        # 提取 script src
        scripts = re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', html, re.IGNORECASE)
        # 提取 link stylesheet
        stylesheets = re.findall(r'<link[^>]*stylesheet[^>]*href=["\']([^"\']+)["\']', html, re.IGNORECASE)
        # 提取所有 meta
        metas = re.findall(r'<meta[^>]*>', html, re.IGNORECASE)
        meta_text = '\n'.join(metas[:15])

        html_section = f"""
### 页面基本信息
- 标题：{title}
- 描述：{description}

### 技术栈线索
- 外部脚本：{', '.join(scripts[:20]) if scripts else '未检测到'}
- 样式文件：{', '.join(stylesheets[:10]) if stylesheets else '未检测到'}

### HTML Meta 标签
{meta_text}

### HTML 片段（前 4000 字符）
{html[:4000]}
"""
    else:
        html_section = f"\n### 网页抓取失败\n错误：{page_content.get('error', '未知')}\n"

    hint_section = f"\n用户补充说明：{user_hint}" if user_hint else ""

    system_prompt = f"""# Role

你是一位资深的逆向工程分析师和全栈架构师，擅长通过分析网站的技术特征来推断其实现方案。

# Task

用户提供了一个目标网站 URL，你需要：
1. 分析该网站使用的技术栈（前端框架、UI 库、后端技术、部署方式等）
2. 推断其核心功能模块
3. 从我们的 AI 工具目录中，找出"如果要复刻这个产品"所需的开源平替工具和 AI 接口
4. 给出具体的复刻建议和实现路径

# Target URL

{url}

# 页面信息

{html_section}
{hint_section}

# 可用 AI 工具目录（共 {len(TOOLS_CATALOG)} 个工具）

{tools_text}

# Output Format

严格按照以下 JSON 格式输出：

{{
  "target_analysis": {{
    "name": "网站/产品名称",
    "type": "产品类型（如 AI 聊天、AI 绘画、知识库等）",
    "tech_stack": {{
      "frontend": ["检测到的前端技术"],
      "backend": ["推测的后端技术"],
      "ai_models": ["推测使用的 AI 模型"],
      "deployment": ["推测的部署方式"]
    }},
    "features": ["核心功能模块 1", "核心功能模块 2", "..."]
  }},
  "replica_plan": [
    {{
      "stage_name": "阶段名称",
      "tool_recommended": "推荐的平替工具/框架",
      "reason": "为什么推荐它来复刻该功能",
      "tool_name": "目录中的工具名称（必须一致）",
      "tool_id": "目录中的工具ID"
    }}
  ],
  "difficulty": "难度评估（简单/中等/复杂/极难）",
  "estimated_time": "预估开发周期",
  "key_insights": "2-3条关键分析洞察，帮助用户理解这个产品背后的技术逻辑"
}}

重要：只返回 JSON。tool_name 必须与目录中完全一致。"""

    return [{'role': 'system', 'content': system_prompt}]


def reverse_engineer(url, user_hint, session_id):
    creds, err = _get_llm_credentials(session_id)
    if err:
        return {'success': False, 'message': err, 'need_config': True}
    if not url or not url.strip():
        return {'success': False, 'message': '请输入目标网站 URL'}

    url = url.strip()
    # 自动补全协议
    if not url.startswith('http://') and not url.startswith('https://'):
        url = 'https://' + url

    print(f'[Reverse Engineer] url={url}, hint={user_hint[:50] if user_hint else "none"}...')

    # 抓取网页内容
    page_content = _fetch_url_content(url)
    print(f'[Reverse Engineer] fetch success={page_content.get("success")}')

    messages = _build_reverse_prompt(url, page_content, user_hint)
    try:
        llm_result = _call_llm(creds['base_url'], creds['api_key'], creds['model'], messages, max_tokens=4096)
        content = llm_result['choices'][0]['message']['content']
    except Exception as e:
        err_msg = str(e)
        if 'timeout' in err_msg.lower():
            return {'success': False, 'message': '分析超时，请稍后重试'}
        return {'success': False, 'message': f'分析失败: {err_msg}'}

    # 解析 JSON
    text = content.strip()
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
    if json_match:
        text = json_match.group(1).strip()
    brace_match = re.search(r'\{[\s\S]*\}', text)
    if brace_match:
        text = brace_match.group(0)
    try:
        result = json.loads(text)
    except json.JSONDecodeError:
        return {'success': False, 'message': '分析结果解析失败，请重试', '_raw': content}

    # 匹配工具目录
    replica_plan = result.get('replica_plan', [])
    for item in replica_plan:
        tool_name = item.get('tool_name', '')
        matched = False
        if tool_name:
            for t in TOOLS_CATALOG:
                if t['name'] == tool_name:
                    item['tool_id'] = t['id']
                    item['url'] = t['url']
                    item['category'] = t['category']
                    matched = True
                    break
        if not matched:
            tool_rec = item.get('tool_recommended', '')
            if tool_rec:
                for t in TOOLS_CATALOG:
                    if t['name'] in tool_rec:
                        item['tool_name'] = t['name']
                        item['tool_id'] = t['id']
                        item['url'] = t['url']
                        item['category'] = t['category']
                        break

    # 将 LLM 返回的结构映射为前端期望的扁平结构
    mapped = _map_reverse_result(result)
    return {'success': True, 'data': mapped}


def _map_reverse_result(raw):
    """将 LLM 反向解析结果映射为前端期望的扁平结构"""
    # 前端期望: tech_stack(数组), features(数组), alternatives(数组),
    #            difficulty, confidence, analysis
    mapped = {}

    # 1. 从 target_analysis 提取
    ta = raw.get('target_analysis', {})
    if not ta:
        ta = raw  # LLM 可能直接返回扁平结构

    mapped['target_url'] = raw.get('target_url', ta.get('url', ''))
    mapped['page_title'] = ta.get('name', raw.get('page_title', ''))

    # 2. 技术栈：展平为 [{name, category, confidence, evidence}] 数组
    tech_stack_raw = ta.get('tech_stack', {})
    tech_items = []
    if isinstance(tech_stack_raw, dict):
        for category, items in tech_stack_raw.items():
            if isinstance(items, list):
                for item in items:
                    tech_items.append({
                        'name': item if isinstance(item, str) else item.get('name', str(item)),
                        'category': category,
                        'confidence': '高',
                        'evidence': f'HTML 特征分析'
                    })
    elif isinstance(tech_stack_raw, list):
        for item in tech_stack_raw:
            if isinstance(item, str):
                tech_items.append({'name': item, 'category': '', 'confidence': '70%', 'evidence': ''})
            elif isinstance(item, dict):
                tech_items.append({
                    'name': item.get('name', ''),
                    'category': item.get('category', ''),
                    'confidence': item.get('confidence', '高'),
                    'evidence': item.get('evidence', '')
                })
    mapped['tech_stack'] = tech_items

    # 3. 核心功能
    features = ta.get('features', raw.get('features', raw.get('features_detected', [])))
    if isinstance(features, list):
        mapped['features'] = [f if isinstance(f, str) else f.get('name', str(f)) for f in features]
    else:
        mapped['features'] = []

    # 4. 开源平替：从 replica_plan 构建
    replica_plan = raw.get('replica_plan', [])
    alternatives = []
    for item in replica_plan:
        alt = {
            'name': item.get('tool_recommended', item.get('tool_name', '')),
            'description': item.get('reason', ''),
            'category': item.get('stage_name', ''),
            'similarity': '',
            'url': item.get('url', ''),
            'tool_id': item.get('tool_id', ''),
        }
        alternatives.append(alt)
    mapped['alternatives'] = alternatives

    # 5. 难度和置信度
    mapped['difficulty'] = raw.get('difficulty', ta.get('difficulty', ''))
    mapped['confidence'] = raw.get('confidence', '')
    if not mapped['confidence']:
        # 根据技术栈数量推断置信度
        n = len(tech_items) + len(mapped.get('features', []))
        if n >= 5:
            mapped['confidence'] = '85%'
        elif n >= 3:
            mapped['confidence'] = '65%'
        elif n >= 1:
            mapped['confidence'] = '45%'
        else:
            mapped['confidence'] = '20%'

    # 6. 分析摘要
    key_insights = raw.get('key_insights', '')
    features_detected = ta.get('features', [])
    analysis_parts = []
    if ta.get('type'):
        analysis_parts.append(f"产品类型：{ta['type']}")
    if ta.get('name'):
        analysis_parts.append(f"名称：{ta['name']}")
    if features_detected:
        analysis_parts.append(f"核心功能：{'、'.join(str(f) for f in features_detected[:5])}")
    if key_insights:
        analysis_parts.append(str(key_insights))
    if raw.get('estimated_time'):
        analysis_parts.append(f"预估开发周期：{raw['estimated_time']}")
    mapped['analysis'] = ' | '.join(analysis_parts) if analysis_parts else '分析完成，请查看下方详细结果'

    # 7. 字段兜底
    mapped.setdefault('tech_stack', [])
    mapped.setdefault('features', [])
    mapped.setdefault('alternatives', [])
    mapped.setdefault('difficulty', '')
    mapped.setdefault('confidence', '')
    mapped.setdefault('analysis', '')

    return mapped


# ============================================================
# 高级功能 3：动态算力/订阅成本评估引擎
# ============================================================

def _build_cost_prompt(user_requirement, recommendation_context, user_params):
    """构建成本评估 prompt"""
    tools_text = _build_tools_text()
    params_text = ''
    if user_params:
        if user_params.get('monthly_users'):
            params_text += f"- 预估月活用户：{user_params['monthly_users']}\n"
        if user_params.get('daily_requests'):
            params_text += f"- 预估日均请求量：{user_params['daily_requests']}\n"
        if user_params.get('concurrency'):
            params_text += f"- 预估并发数：{user_params['concurrency']}\n"
        if user_params.get('budget'):
            params_text += f"- 月度预算：{user_params['budget']}\n"
        if user_params.get('stage'):
            params_text += f"- 项目阶段：{user_params['stage']}\n"
    if not params_text:
        params_text = "- 月活用户：1000\n- 日均请求量：5000\n- 并发数：50\n- 月度预算：500元以内\n- 项目阶段：MVP"

    system_prompt = f"""# Role

你是一位精通 AI API 定价模型的云成本优化专家。你熟悉国内外主流 AI 服务商（OpenAI、DeepSeek、通义千问、智谱、豆包、Kimi 等）的 API 计费方式，能为开发者提供精确的成本估算和优化方案。

# Task

根据用户的需求和推荐方案，进行详细的算力/订阅成本评估，并给出优化建议。

# Context

用户需求：{user_requirement}

推荐方案：
{recommendation_context}

用户运营参数：
{params_text}

# 主流 AI API 参考定价（2025年最新，单位：人民币/百万Token）

| 提供商 | 模型 | 输入价格 | 输出价格 | 免费额度 |
|--------|------|----------|----------|----------|
| DeepSeek | V4 Pro | 4元 | 16元 | 500万Token |
| DeepSeek | V4 Flash | 0.5元 | 2元 | 500万Token |
| 通义千问 | Qwen3.6 Max | 20元 | 60元 | 100万Token |
| 通义千问 | Qwen3.6 Flash | 0.8元 | 2元 | 100万Token |
| 智谱GLM | GLM-5 Plus | 10元 | 10元 | 无 |
| 智谱GLM | GLM-5 Flash | 1元 | 1元 | 无 |
| 豆包 | Seed 2.0 Pro | 5元 | 9元 | 无 |
| 豆包 | Seed 2.0 Lite | 0.3元 | 0.6元 | 无 |
| Kimi | K2.6 | 8元 | 8元 | 无 |
| OpenAI | GPT-4.1 | 20元 | 60元 | 无 |
| OpenAI | GPT-4.1 Mini | 1.5元 | 6元 | 无 |
| MiMo | V2.5 Pro | 8元 | 8元 | 100万Token |
| 讯飞星火 | X2 Flash | 1元 | 1元 | 无 |

注：以上价格为近似参考值，实际以官方定价为准。Token 数量按中文约 1.5 字/Token 估算。

# 可用 AI 工具目录（共 {len(TOOLS_CATALOG)} 个工具）

{tools_text}

# Output Format

严格按照以下 JSON 格式输出：

{{
  "overview": "一句话成本概述，如'基于你的预估流量，推荐方案月成本约 ¥380，建议采用混合架构降低至 ¥120 以内'",
  "cost_breakdown": [
    {{
      "service": "服务名称（如 DeepSeek V4 Flash API）",
      "purpose": "在方案中的用途",
      "input_tokens_per_req": 500,
      "output_tokens_per_req": 800,
      "cost_per_1k_requests": 2.1,
      "monthly_cost": 315,
      "currency": "CNY",
      "has_free_tier": true,
      "free_tier_desc": "每月 500 万免费 Token"
    }}
  ],
  "total_monthly": {{
    "min": 280,
    "max": 450,
    "currency": "CNY",
    "note": "估算范围取决于实际用量波动"
  }},
  "optimization": [
    {{
      "strategy": "优化策略名称",
      "description": "具体做法说明",
      "savings": "预计节省金额或比例",
      "tradeoff": "可能的代价或限制"
    }}
  ],
  "architecture_advice": "基于成本优化的架构建议，2-3句话说明推荐的混合部署策略",
  "roi_analysis": "投入产出比简要分析，帮助用户判断是否值得投入"
}}

重要：只返回 JSON。成本数据尽量基于实际定价，给出有参考价值的数字。"""

    return [{'role': 'system', 'content': system_prompt}]


def evaluate_cost(user_requirement, recommendation_context, user_params, session_id):
    creds, err = _get_llm_credentials(session_id)
    if err:
        return {'success': False, 'message': err, 'need_config': True}
    messages = _build_cost_prompt(user_requirement, recommendation_context, user_params or {})
    try:
        llm_result = _call_llm(creds['base_url'], creds['api_key'], creds['model'], messages, max_tokens=4096)
        content = llm_result['choices'][0]['message']['content']
    except Exception as e:
        err_msg = str(e)
        if 'timeout' in err_msg.lower():
            return {'success': False, 'message': '评估超时，请稍后重试'}
        return {'success': False, 'message': f'评估失败: {err_msg}'}
    # 解析 JSON
    text = content.strip()
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', text)
    if json_match:
        text = json_match.group(1).strip()
    brace_match = re.search(r'\{[\s\S]*\}', text)
    if brace_match:
        text = brace_match.group(0)
    try:
        result = json.loads(text)
    except json.JSONDecodeError:
        return {'success': False, 'message': '评估结果解析失败，请重试', '_raw': content}
    return {'success': True, 'data': result}


def test_llm_connection(base_url, api_key, model):
    try:
        result = _call_llm(base_url, api_key, model, [{'role': 'user', 'content': 'Hi'}], max_tokens=10)
        return True, None
    except Exception as e:
        return False, str(e)


# ============================================================
# GitHub Trending & AI News
# ============================================================

def _get_github_data():
    try:
        from scraper import scrape_github_trending
        repos = scrape_github_trending()
        if repos:
            return repos
    except Exception as e:
        print(f'[GitHub] 实时获取失败: {e}')
    return ALL_DATA.get('github_trending', [])

def _get_news_data():
    try:
        from scraper import scrape_ai_news
        news = scrape_ai_news()
        if news:
            return news
    except Exception as e:
        print(f'[News] 实时获取失败: {e}')
    return ALL_DATA.get('ai_news', [])


# ============================================================
# HTTP 响应辅助
# ============================================================

def success_response(handler, data, status=200):
    body = json.dumps({'success': True, 'data': data}, ensure_ascii=False).encode('utf-8')
    handler.send_response(status)
    handler.send_header('Content-Type', 'application/json; charset=utf-8')
    handler.send_header('Access-Control-Allow-Origin', '*')
    handler.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    handler.send_header('Access-Control-Allow-Headers', 'Content-Type')
    handler.send_header('Content-Length', str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)

def error_response(handler, message, status=400, extra=None):
    resp = {'success': False, 'message': message}
    if extra:
        resp.update(extra)
    body = json.dumps(resp, ensure_ascii=False).encode('utf-8')
    handler.send_response(status)
    handler.send_header('Content-Type', 'application/json; charset=utf-8')
    handler.send_header('Access-Control-Allow-Origin', '*')
    handler.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    handler.send_header('Access-Control-Allow-Headers', 'Content-Type')
    handler.send_header('Content-Length', str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


# ============================================================
# HTTP 请求处理器
# ============================================================

class RequestHandler(BaseHTTPRequestHandler):

    def _read_body(self):
        length = int(self.headers.get('Content-Length', 0))
        if length:
            return json.loads(self.rfile.read(length).decode('utf-8'))
        return {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        # ---- AI 推荐 ----
        if path == '/api/ai-recommend':
            body = self._read_body()
            user_message = body.get('message', '').strip()
            session_id = body.get('session_id', 'default')
            if not user_message:
                return error_response(self, '请输入你的需求描述')
            if len(user_message) > 500:
                return error_response(self, '需求描述不能超过 500 字')
            print(f'[AI Recommend] session={session_id}, msg={user_message[:50]}...')
            result = ai_recommend(user_message, session_id)
            if result.get('success'):
                return success_response(self, result['data'])
            return error_response(self, result.get('message', '推荐失败'))

        # ---- 一键脚手架生成 ----
        elif path == '/api/generate-scaffold':
            body = self._read_body()
            user_requirement = body.get('requirement', '').strip()
            recommendation_context = body.get('context', '').strip()
            session_id = body.get('session_id', 'default')
            if not user_requirement:
                return error_response(self, '请提供需求描述')
            print(f'[Scaffold] session={session_id}, req={user_requirement[:50]}...')
            result = generate_scaffold(user_requirement, recommendation_context, session_id)
            if result.get('success'):
                return success_response(self, result['data'])
            extra = {}
            if result.get('need_config'):
                extra['need_config'] = True
            return error_response(self, result.get('message', '生成失败'), extra=extra)

        # ---- 反向解析探测 ----
        elif path == '/api/reverse-engineer':
            body = self._read_body()
            url = body.get('url', '').strip()
            user_hint = body.get('hint', '').strip()
            session_id = body.get('session_id', 'default')
            if not url:
                return error_response(self, '请输入目标网站 URL')
            if len(url) > 500:
                return error_response(self, 'URL 过长')
            print(f'[Reverse] session={session_id}, url={url[:80]}...')
            result = reverse_engineer(url, user_hint, session_id)
            if result.get('success'):
                return success_response(self, result['data'])
            extra = {}
            if result.get('need_config'):
                extra['need_config'] = True
            return error_response(self, result.get('message', '分析失败'), extra=extra)

        # ---- 成本评估 ----
        elif path == '/api/evaluate-cost':
            body = self._read_body()
            user_requirement = body.get('requirement', '').strip()
            recommendation_context = body.get('context', '').strip()
            user_params = body.get('params', {})
            session_id = body.get('session_id', 'default')
            if not user_requirement:
                return error_response(self, '请提供需求描述')
            print(f'[Cost] session={session_id}, req={user_requirement[:50]}...')
            result = evaluate_cost(user_requirement, recommendation_context, user_params, session_id)
            if result.get('success'):
                return success_response(self, result['data'])
            extra = {}
            if result.get('need_config'):
                extra['need_config'] = True
            return error_response(self, result.get('message', '评估失败'), extra=extra)

        # ---- 保存模型配置 ----
        elif path == '/api/save-llm-config':
            body = self._read_body()
            session_id = body.get('session_id', 'default')
            provider = body.get('provider', '')
            model = body.get('model', '')
            api_key = body.get('api_key', '').strip()
            custom_base_url = body.get('custom_base_url', '').strip()
            custom_model = body.get('custom_model', '').strip()
            if provider != 'custom' and not api_key:
                return error_response(self, '请输入 API Key')
            if provider != 'custom' and provider not in PROVIDER_MAP:
                return error_response(self, f'未知的提供商: {provider}')
            base_url = ''
            if provider == 'custom':
                if not custom_base_url or not custom_model or not api_key:
                    return error_response(self, '请填写完整的自定义配置')
                base_url = custom_base_url
                model = custom_model
            else:
                base_url = PROVIDER_MAP[provider]['base_url']
            config = {
                'provider': provider,
                'model': model,
                'api_key': api_key,
                'base_url': base_url,
                'custom_base_url': custom_base_url,
                'custom_model': custom_model,
            }
            ok, err = test_llm_connection(base_url, api_key, model)
            if not ok:
                err_hint = str(err)
                if '401' in err_hint or 'Unauthorized' in err_hint:
                    return error_response(self, 'API Key 无效，请检查后重试', 401)
                return error_response(self, f'连接测试失败: {err_hint}')
            set_user_config(session_id, config)
            return success_response(self, {'valid': True, 'message': '配置保存成功', 'provider': provider, 'model': model})

        # ---- 获取当前配置 ----
        elif path == '/api/get-llm-config':
            body = self._read_body()
            session_id = body.get('session_id', 'default')
            config = get_user_config(session_id)
            if config:
                safe = {k: v for k, v in config.items() if k != 'api_key'}
                safe['has_key'] = bool(config.get('api_key'))
                safe['key_preview'] = config['api_key'][:8] + '...' if config.get('api_key') else ''
                return success_response(self, safe)
            return success_response(self, None)

        else:
            return error_response(self, '接口不存在', 404)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        params = parse_qs(parsed.query)

        if path == '/api/llm-providers':
            providers = []
            for p in LLM_PROVIDERS:
                providers.append({
                    'id': p['id'],
                    'name': p['name'],
                    'models': p['models'],
                    'help_url': p['help_url'],
                    'default_model': p.get('default_model', ''),
                })
            return success_response(self, providers)

        elif path == '/api/home':
            categories = ALL_DATA.get('categories', [])
            total_tools = sum(len(c.get('tools', [])) for c in categories)
            return success_response(self, {
                'categories': categories,
                'github_trending': _get_github_data(),
                'ai_news': _get_news_data(),
                'hot_tools': ALL_DATA.get('hot_tools', []),
                'stats': {
                    'total_tools': total_tools,
                    'total_categories': len(categories),
                    'total_news': len(_get_news_data()),
                    'total_github': len(_get_github_data()),
                },
            })

        elif path == '/api/categories':
            return success_response(self, ALL_DATA.get('categories', []))

        elif path == '/api/tools':
            keyword = params.get('keyword', [''])[0]
            category = params.get('category', [''])[0]
            tools = []
            for cat in ALL_DATA.get('categories', []):
                if category and cat.get('name') != category and cat.get('slug', cat.get('name')) != category:
                    continue
                for t in cat.get('tools', []):
                    if keyword:
                        kw = keyword.lower()
                        if kw not in t.get('name', '').lower() and kw not in t.get('description', '').lower():
                            continue
                    tools.append({**t, 'category_name': cat.get('name', '')})
            return success_response(self, tools)

        elif path == '/api/category':
            slug = params.get('slug', [''])[0]
            for cat in ALL_DATA.get('categories', []):
                if cat.get('slug', cat.get('name')) == slug or cat.get('name') == slug:
                    return success_response(self, cat)
            return error_response(self, '分类不存在', 404)

        elif path == '/api/tool':
            tool_id = params.get('id', [''])[0]
            for cat in ALL_DATA.get('categories', []):
                for t in cat.get('tools', []):
                    if t.get('id') == tool_id:
                        return success_response(self, {**t, 'category_name': cat.get('name', '')})
            return error_response(self, '工具不存在', 404)

        elif path == '/api/search':
            keyword = params.get('keyword', [''])[0]
            cat_filter = params.get('category', [''])[0]
            if not keyword:
                return success_response(self, [])
            results = []
            kw = keyword.lower()
            for cat in ALL_DATA.get('categories', []):
                if cat_filter and cat.get('name') != cat_filter:
                    continue
                for t in cat.get('tools', []):
                    if kw in t.get('name', '').lower() or kw in t.get('description', '').lower():
                        results.append({**t, 'category_name': cat.get('name', '')})
            return success_response(self, results)

        elif path == '/api/github-trending':
            return success_response(self, _get_github_data())

        elif path == '/api/ai-news':
            return success_response(self, _get_news_data())

        elif path == '/api/hot-tools':
            return success_response(self, ALL_DATA.get('hot_tools', []))

        else:
            return error_response(self, '接口不存在', 404)

    def log_message(self, format, *args):
        if 'OPTIONS' in str(args) or '404' in str(args):
            return
        print(f'  {args[0]}')


# ============================================================
# 启动服务
# ============================================================

if __name__ == '__main__':
    PORT = 3001
    server = HTTPServer(('0.0.0.0', PORT), RequestHandler)
    print(f'\n  AI Navigator Backend running on http://localhost:{PORT}')
    print(f'  Tools: {len(TOOLS_CATALOG)} | Providers: {len(LLM_PROVIDERS)}')
    print(f'  Config persisted to: {CONFIG_FILE}')
    print(f'  APIs:')
    print(f'    POST /api/ai-recommend        - AI 语义推荐')
    print(f'    POST /api/generate-scaffold    - 一键脚手架生成')
    print(f'    POST /api/reverse-engineer     - 反向解析探测')
    print(f'    POST /api/evaluate-cost         - 成本评估')
    print(f'    POST /api/save-llm-config      - 保存模型配置')
    print(f'    POST /api/get-llm-config       - 获取模型配置')
    print(f'    GET  /api/llm-providers         - 提供商列表')
    print(f'    GET  /api/home                  - 首页数据')
    print(f'    GET  /api/github-trending       - GitHub 热门')
    print(f'    GET  /api/ai-news               - AI 快讯\n')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n  Server stopped.')
        server.server_close()
