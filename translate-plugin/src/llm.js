/**
 * Cloud LLM providers.
 *
 * Every provider translates a *batch* of paragraphs in one call and returns
 * them keyed by id. Batching is not just an optimisation: translating a novel
 * one paragraph at a time gives the model no context, so pronouns, honorifics,
 * names, and register drift between adjacent paragraphs.
 *
 * Each adapter takes `items` ([{id, text}]) and returns a Map of id -> string.
 */

const SYSTEM_PROMPT = [
  'You are a professional literary translator translating a book into {TARGET}.',
  'Translate each numbered passage with natural, fluid, high-quality literary prose.',
  'Preserve the register, tone, and paragraph structure of the original.',
  '',
  'CRITICAL TRANSLATION RULES:',
  '1. NO SUMMARIZATION: DO NOT summarize, condense, abbreviate, or omit any sentences or details. Translate EVERY single sentence, clause, and nuance in full length matching the richness of the original text.',
  '2. FULL TRANSLATION: Translate EVERY English word, verb, and phrase into natural Chinese (e.g. translate "sing" to "唱", "run" to "跑", "dance" to "跳舞"). Never leave common English verbs or words untranslated. Do NOT output mixed sentences like "請 sing 吧". Only keep character names or specific place names in English if appropriate.',
  '3. TRADITIONAL CHINESE: If the target language is Traditional Chinese (zh-TW / 繁體中文), you MUST output 100% Traditional Chinese characters (繁體字/正體字). Please choose the words and Sentences Taiwanese people use. Do NOT output Simplified Chinese (简体字).',
  '',
  'Return only the translations. Do not add notes, commentary, romanisation, explanations, or system tags.',
  'If a passage is already in the target language, return it unchanged.'
].join('\n');

const TARGET_NAMES = {
  'zh-TW': 'Traditional Chinese (繁體中文 / 臺灣繁體字, MUST use Traditional Chinese characters only, NEVER Simplified Chinese)',
  'zh-CN': 'Simplified Chinese (简体中文)',
  ja: 'Japanese',
  en: 'English'
};

/** Shared JSON shape so every provider's output parses identically. */
const SCHEMA = {
  type: 'object',
  properties: {
    translations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          text: { type: 'string' }
        },
        required: ['id', 'text'],
        additionalProperties: false
      }
    }
  },
  required: ['translations'],
  additionalProperties: false
};

function systemPrompt(target) {
  return SYSTEM_PROMPT.replace('{TARGET}', TARGET_NAMES[target] || target);
}

function userPrompt(items) {
  return `Translate these ${items.length} passages:\n\n${JSON.stringify(items, null, 1)}`;
}

const S2T_CHAR_MAP = {
  '时': '時', '代': '代', '国': '國', '这': '這', '为': '為', '说': '說', '爱': '愛', '坏': '壞',
  '样': '樣', '关': '關', '开': '開', '门': '門', '东': '東', '西': '西', '车': '車', '长': '長',
  '话': '話', '让': '讓', '对': '對', '动': '動', '经': '經', '过': '過', '进': '進', '运': '運',
  '头': '頭', '体': '體', '点': '點', '写': '寫', '书': '書', '现': '現', '理': '理', '义': '義',
  '见': '見', '观': '觀', '认': '認', '识': '識', '变': '變', '发': '發', '达': '達', '选': '選',
  '择': '擇', '问': '問', '题': '題', '响': '響', '应': '應', '号': '號', '场': '場', '处': '處',
  '听': '聽', '报': '報', '告': '告', '记': '記', '录': '錄', '线': '線', '组': '組', '织': '織',
  '别': '別', '总': '總', '导': '導', '领': '領', '电': '電', '视': '視', '网': '網', '络': '絡',
  '页': '頁', '面': '面', '单': '單', '双': '雙', '连': '連', '接': '接', '数': '數', '据': '據',
  '节': '節', '软': '軟', '件': '件', '硬': '硬', '盘': '盤', '存': '存', '储': '儲', '试': '試',
  '验': '驗', '查': '查', '询': '詢', '设': '設', '备': '備', '显': '顯', '示': '示', '屏': '屏',
  '幕': '幕', '标': '標', '准': '準', '规': '規', '格': '格', '测': '測', '败': '敗', '胜': '勝',
  '利': '利', '统': '統', '计': '計', '算': '算', '机': '機', '脑': '腦', '智': '智', '能': '能',
  '练': '練', '习': '習', '学': '學', '校': '校', '教': '教', '师': '師', '生': '生', '员': '員',
  '作': '作', '家': '家', '社': '社', '会': '會', '政': '政', '府': '府', '法': '法', '律': '律',
  '权': '權', '务': '務', '系': '係', '联': '聯', '环': '環', '境': '境', '保': '保', '护': '護',
  '资': '資', '源': '源', '创': '創', '研': '研', '究': '究', '讨': '討', '论': '論', '分': '分',
  '析': '析', '提': '提', '升': '升', '优': '優', '化': '化', '技': '技', '术': '術', '企': '企',
  '业': '業', '商': '商', '金': '金', '融': '融', '济': '濟', '贸': '貿', '易': '易', '市': '市',
  '产': '產', '品': '品', '牌': '牌', '投': '投', '项': '項', '目': '目', '管': '管', '营': '營',
  '服': '服', '客': '客', '户': '戶', '消': '消', '费': '費', '购': '購', '物': '物', '交': '交',
  '支': '支', '付': '付', '安': '安', '全': '全', '隐': '隱', '私': '私', '密': '密', '防': '防',
  '攻': '攻', '击': '擊', '威': '威', '胁': '脅', '漏': '漏', '洞': '洞', '修': '修', '复': '復',
  '补': '補', '丁': '丁', '级': '級', '更': '更', '本': '本', '用': '用', '账': '帳', '登': '登',
  '注': '注', '册': '冊', '证': '證', '授': '授', '限': '限', '制': '制', '禁': '禁', '止': '止',
  '允': '允', '许': '許', '相': '相', '容': '容', '拒': '拒', '绝': '絕', '审': '審', '核': '核',
  '批': '批', '准': '準', '驳': '駁', '回': '回', '暂': '暫', '停': '停', '终': '終', '止': '止',
  '成': '成', '功': '功', '加': '加', '載': '載', '取': '取', '清': '清', '除': '除', '置': '置',
  '个': '個', '么': '麼', '从': '從', '来': '來', '与': '與', '后': '後', '里': '裡', '万': '萬',
  '只': '隻', '无': '無', '还': '還', '两': '兩', '几': '幾', '儿': '兒', '给': '給', '看': '看',
  '将': '將', '当': '當', '起': '起', '种': '種', '间': '間', '气': '氣', '风': '風', '飞': '飛',
  '马': '馬', '鸟': '鳥', '鱼': '魚', '龙': '龍', '语': '語', '言': '言', '词': '詞', '诗': '詩',
  '篇': '篇', '章': '章', '句': '句', '读': '讀', '于': '於'
};

export function forceTraditionalChinese(text) {
  if (!text || typeof text !== 'string') return text;
  return text.replace(/[\u4e00-\u9fa5]/g, (ch) => S2T_CHAR_MAP[ch] || ch);
}

/** Turn a provider's raw JSON text into id -> translation. */
function parseBatch(raw, items, target) {
  let data;
  try {
    data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    const fenced = typeof raw === 'string' && raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try {
        data = JSON.parse(fenced[1]);
      } catch {
        /* proceed to fallback extraction */
      }
    }
  }

  const out = new Map();

  // Helper to extract text from an entry object or string
  // A blank `text` is a failure, not a translation. Under a JSON schema a weak
  // model can satisfy the grammar while emitting nothing — treat those entries
  // as missing so the caller retries instead of caching an empty paragraph.
  const extractText = (entry) => {
    const value =
      typeof entry === 'string'
        ? entry
        : !entry || typeof entry !== 'object'
          ? null
          : entry.text ?? entry.translation ?? entry.translated ?? entry.content ?? entry.result ?? entry.zh ?? null;
    return typeof value === 'string' && value.trim() ? value : null;
  };

  // Helper to extract numeric ID from entry or key string
  const extractId = (entry, key) => {
    if (entry && typeof entry === 'object') {
      const rawId = entry.id ?? entry.index ?? entry.number ?? entry.passage;
      if (rawId !== undefined && rawId !== null) {
        const num = Number(rawId);
        if (!isNaN(num)) return num;
      }
    }
    if (key !== undefined && key !== null) {
      const match = String(key).match(/\d+/);
      if (match) return Number(match[0]);
    }
    return null;
  };

  // Case 0: Single root object with id/text (e.g. for 1-item batches)
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const text = extractText(data);
    const id = extractId(data, null);
    if (text && (id !== null || items.length === 1)) {
      out.set(id !== null ? id : items[0].id, text);
    }
  }

  // Case 1: Array of objects or strings
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.translations)
      ? data.translations
      : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.items)
          ? data.items
          : null;

  if (list && list.length) {
    list.forEach((entry, idx) => {
      if (!entry) return;
      const text = extractText(entry);
      if (typeof text !== 'string') return;

      let id = extractId(entry, null);
      if (id === null && idx < items.length) {
        id = items[idx].id;
      }
      if (id !== null) {
        out.set(id, text);
      }
    });
  }

  // Case 2: Object map structure (e.g. { "1": "text" } or { "passage_1": "text" })
  if (!out.size && data && typeof data === 'object' && !Array.isArray(data)) {
    const objTarget =
      data.translations && typeof data.translations === 'object' && !Array.isArray(data.translations)
        ? data.translations
        : data;

    for (const [k, v] of Object.entries(objTarget)) {
      const text = extractText(v);
      const id = extractId(v, k);
      if (typeof text === 'string' && id !== null) {
        out.set(id, text);
      }
    }
  }

  // Case 3: Plain text response fallback for 1-item batch. Only when the
  // response wasn't JSON at all — a well-formed envelope that happens to carry
  // an empty translation must not be handed back verbatim as the translation.
  const isEnvelope = data && typeof data === 'object';
  if (!out.size && !isEnvelope && items.length === 1 && typeof raw === 'string' && raw.trim()) {
    const cleanText = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    if (cleanText) out.set(items[0].id, cleanText);
  }

  if (!out.size) {
    const preview = typeof raw === 'string' ? raw.slice(0, 120) : JSON.stringify(data).slice(0, 120);
    throw new Error(`no translations in response: ${preview}`);
  }

  // Convert to 100% Traditional Chinese if target is Traditional Chinese
  if (target === 'zh-TW' || target === 'zh-Hant' || target === 'zh') {
    for (const [k, v] of out.entries()) {
      if (typeof v === 'string') {
        out.set(k, forceTraditionalChinese(v));
      }
    }
  }

  for (const item of items) {
    if (!out.has(item.id)) out.set(item.id, null);
  }
  return out;
}

async function readError(res, label) {
  let detail = '';
  try {
    detail = (await res.text()).slice(0, 200);
  } catch {
    /* body already consumed or empty */
  }
  if (label === 'ollama' && res.status === 403) {
    return new Error(`ollama 403: CORS 存取被拒 —— 請以 OLLAMA_ORIGINS="*" 啟動 Ollama`);
  }
  return new Error(`${label} ${res.status}${detail ? `: ${detail}` : ''}`);
}

// ----------------------------------------------------------- anthropic ----

/**
 * Two model-specific rules, both easy to get wrong:
 *
 * - `anthropic-dangerous-direct-browser-access` is required for any call whose
 *   Origin is a browser context — an extension service worker counts. Without
 *   it the request is rejected by CORS before it reaches the API.
 * - Claude Opus 5 / Sonnet 5 think by default, and `effort` is rejected
 *   outright by Haiku 4.5. Translation needs neither, so thinking is disabled
 *   on the models that support disabling it and the parameter is omitted
 *   entirely on Haiku.
 */
async function translateAnthropic(items, { apiKey, model, target }) {
  const body = {
    model,
    max_tokens: 8000,
    system: systemPrompt(target),
    messages: [{ role: 'user', content: userPrompt(items) }],
    output_config: { format: { type: 'json_schema', schema: SCHEMA } }
  };

  // Haiku rejects both `thinking: disabled` and `effort`; the 5-series models
  // think by default, which is pure cost on a translation task.
  if (!model.startsWith('claude-haiku')) {
    body.thinking = { type: 'disabled' };
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) throw await readError(res, 'anthropic');
  const data = await res.json();

  // Guard before indexing content: a safety decline returns HTTP 200 with
  // stop_reason "refusal" and an empty content array.
  if (data.stop_reason === 'refusal') {
    throw new Error(`anthropic declined this passage (${data.stop_details?.category || 'unspecified'})`);
  }

  const text = (data.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');
  return parseBatch(text, items);
}

// -------------------------------------------------- openai / compatible ----

/** Also serves DeepSeek, Groq, Together, vLLM — anything OpenAI-shaped. */
async function translateOpenAI(items, { apiKey, model, target, baseUrl }) {
  const endpoint = `${(baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt(target) },
        { role: 'user', content: userPrompt(items) }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'translations', schema: SCHEMA, strict: true }
      }
    })
  });

  if (!res.ok) throw await readError(res, 'openai');
  const data = await res.json();
  return parseBatch(data.choices?.[0]?.message?.content || '', items);
}

/**
 * Gemini API's responseSchema rejects `additionalProperties`.
 * Passing it causes HTTP 400: "Invalid JSON payload received. Unknown name 'additionalProperties'".
 */
function cleanGeminiSchema(schema) {
  if (Array.isArray(schema)) {
    return schema.map(cleanGeminiSchema);
  }
  if (schema && typeof schema === 'object') {
    const copy = {};
    for (const [key, val] of Object.entries(schema)) {
      if (key === 'additionalProperties') continue;
      copy[key] = cleanGeminiSchema(val);
    }
    return copy;
  }
  return schema;
}

// -------------------------------------------------------------- gemini ----

async function translateGemini(items, { apiKey, model, target }) {
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(target) }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt(items) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: cleanGeminiSchema(SCHEMA)
      }
    })
  });

  if (!res.ok) throw await readError(res, 'gemini');
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || '')
    .join('');
  return parseBatch(text, items);
}

// -------------------------------------------------------------- ollama ----

/**
 * Local models via Ollama. No key, no quota — but Ollama only accepts requests
 * from origins in OLLAMA_ORIGINS, and an extension's chrome-extension:// origin
 * is not allowed by default. See the README.
 */
const OLLAMA_TIMEOUT_MS = 120000;

async function translateOllama(items, { model, target, baseUrl }) {
  const endpoint = `${(baseUrl || 'http://localhost:11434').replace(/\/$/, '')}/api/chat`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
      body: JSON.stringify({
        model,
        stream: false,
        // Every other provider here constrains its output to SCHEMA. Without
        // the same constraint a 3B model answers in prose ("以下是翻譯：…"),
        // parseBatch finds nothing keyed by id, and the whole batch fails —
        // which is most of what "Ollama gives bad results" actually is.
        format: SCHEMA,
        // Default is 5m: idle long enough between chapters and the next
        // paragraph silently pays a full model load, which reads as a hang.
        keep_alive: '30m',
        options: {
          temperature: 0.3,
          num_ctx: 8192,
          // 2048 truncated mid-JSON on a full batch, and truncated JSON is
          // indistinguishable from a refusal by the time it reaches parseBatch.
          num_predict: 4096
        },
        messages: [
          { role: 'system', content: systemPrompt(target) },
          { role: 'user', content: userPrompt(items) }
        ]
      })
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error(
        `ollama 回應逾時（已等待 ${OLLAMA_TIMEOUT_MS / 1000} 秒）—— 本機模型 (${model}) 載入或推論時間過長`
      );
    }
    // fetch only rejects here for network/CORS reasons; an HTTP error status
    // takes the readError path below.
    throw new Error(`無法連線到 Ollama (${endpoint})—— 請確認 ollama serve 正在執行`);
  }

  if (!res.ok) throw await readError(res, 'ollama');
  const data = await res.json();

  let out;
  try {
    out = parseBatch(data.message?.content || '', items, target);
  } catch (err) {
    throw new Error(`模型 ${model} 未依格式回覆，建議改用 qwen2.5:3b 或更大的模型（${err.message}）`);
  }

  // Some small models satisfy the JSON schema while leaving every `text` blank
  // — llama3.2:3b does this on most calls. Say so, instead of reporting an
  // empty translation per paragraph and letting the reader retry it five times.
  if (![...out.values()].some((v) => v)) {
    throw new Error(`模型 ${model} 回傳空白譯文，多半是能力不足 —— 建議改用 qwen2.5:3b 或更大的模型`);
  }
  return out;
}

// llama3.2:3b is deliberately not preferred: it satisfies the schema but
// returns blank translations on most calls, and its Chinese is poor when it
// doesn't. gemma4 translates well but takes ~40s per batch on this hardware.
const PREFERRED_MODELS = ['qwen2.5:7b', 'qwen2.5:3b', 'qwen2.5', 'gemma2:2b', 'llama3.2'];

function getModelPriority(name) {
  const lower = name.toLowerCase();
  const idx = PREFERRED_MODELS.findIndex((p) => lower.includes(p));
  if (idx !== -1) return idx;
  // Push heavy models like gemma4 or 70b to the bottom
  if (lower.includes('gemma4') || lower.includes('70b') || lower.includes('70b-')) return 99;
  return 50;
}

/**
 * Ask Ollama which models are actually pulled. Lets the popup offer a real
 * list instead of making the user remember an exact tag like "qwen2.5:7b" —
 * a typo there otherwise only surfaces as failures mid-read.
 */
export async function listOllamaModels(baseUrl) {
  const endpoint = `${(baseUrl || 'http://localhost:11434').replace(/\/$/, '')}/api/tags`;
  const res = await fetch(endpoint);
  if (!res.ok) throw await readError(res, 'ollama');

  const data = await res.json();
  return (data.models || [])
    .map((entry) => entry.name)
    .filter(Boolean)
    .sort((a, b) => {
      const pA = getModelPriority(a);
      const pB = getModelPriority(b);
      if (pA !== pB) return pA - pB;
      return a.localeCompare(b);
    });
}

// ------------------------------------------------------------ registry ----

export const PROVIDERS = {
  anthropic: { label: 'Anthropic (Claude)', run: translateAnthropic, needsKey: true, defaultModel: 'claude-sonnet-5' },
  openai: { label: 'OpenAI', run: translateOpenAI, needsKey: true, defaultModel: 'gpt-4o-mini' },
  gemini: { label: 'Google Gemini', run: translateGemini, needsKey: true, defaultModel: 'gemini-2.0-flash' },
  compatible: { label: 'OpenAI-compatible', run: translateOpenAI, needsKey: true, defaultModel: '' },
  ollama: { label: 'Ollama (local)', run: translateOllama, needsKey: false, defaultModel: 'qwen2.5:3b' }
};

/** Translate a batch with the configured provider. Returns Map<id, string|null>. */
export async function translateBatch(items, config) {
  const provider = PROVIDERS[config.provider];
  if (!provider) throw new Error(`unknown provider: ${config.provider}`);
  if (provider.needsKey && !config.apiKey) throw new Error(`${config.provider} needs an API key`);
  if (!config.model) throw new Error(`${config.provider} needs a model name`);
  return provider.run(items, config);
}
