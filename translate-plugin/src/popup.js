const FIELDS = [
  'enabled', 'target', 'source', 'layout', 'engine',
  'llmProvider', 'llmModel', 'llmBaseUrl', 'ollamaModel', 'ollamaBaseUrl'
];
const LANG_TAGS = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' };

const DEFAULT_MODELS = {
  anthropic: 'claude-sonnet-5',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.0-flash',
  compatible: ''
};

const PROVIDER_ORIGINS = {
  anthropic: 'https://api.anthropic.com/*',
  openai: 'https://api.openai.com/*',
  gemini: 'https://generativelanguage.googleapis.com/*'
};

// Auto-load the Ollama list once per popup open. refreshOllamaModels() can
// call save(), which re-enters refreshEngineState() — without this latch the
// two would bounce a network request off each other on every save.
let ollamaListLoaded = false;

const $ = (id) => document.getElementById(id);
const status = $('status');
const engineState = $('engineState');
const downloadButton = $('download');
const grantButton = $('grant');
const testButton = $('test');

function read() {
  return {
    enabled: $('enabled').checked,
    target: $('target').value,
    source: $('source').value,
    layout: $('layout').value,
    engine: $('engine').value,
    llm: {
      provider: $('llmProvider').value,
      model: $('llmModel').value.trim(),
      baseUrl: $('llmBaseUrl').value.trim()
    },
    ollama: {
      model: $('ollamaModel').value.trim(),
      baseUrl: $('ollamaBaseUrl').value.trim()
    }
  };
}

/** The origin the selected engine needs, as a match pattern. */
function requiredOrigin() {
  const engine = $('engine').value;
  const raw =
    engine === 'ollama'
      ? $('ollamaBaseUrl').value.trim() || 'http://localhost:11434'
      : $('llmProvider').value === 'compatible'
        ? $('llmBaseUrl').value.trim()
        : null;

  if (raw === null) return PROVIDER_ORIGINS[$('llmProvider').value] || null;
  try {
    const url = new URL(raw);
    return `${url.protocol}//${url.hostname}/*`;
  } catch {
    return null;
  }
}

function toTag(lang) {
  return LANG_TAGS[lang] || lang;
}

function setEngineState(text, kind = '') {
  engineState.textContent = text;
  engineState.className = kind;
}

/**
 * Ask the open reader tab which language it actually detected. Assuming English
 * whenever the source is "auto" is what made the popup report en→zh-Hant while
 * a Japanese book was on screen — and made this button download the wrong model.
 */
async function detectedSourceFromTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return null;
    // frameId 0: only the top frame drives translation and holds the state.
    const status = await chrome.tabs.sendMessage(tab.id, { type: 'getStatus' }, { frameId: 0 });
    return status?.detectedSource || null;
  } catch {
    return null; // not a reader tab, or the content script isn't there
  }
}

/** The pair the extension will really use, given the current settings. */
async function activePair() {
  const source = document.getElementById('source').value;
  const target = toTag(document.getElementById('target').value);

  if (source !== 'auto') {
    return { sourceLanguage: toTag(source), targetLanguage: target, detected: false };
  }

  const detected = await detectedSourceFromTab();
  return detected
    ? { sourceLanguage: toTag(detected), targetLanguage: target, detected: true }
    : { sourceLanguage: null, targetLanguage: target, detected: false };
}

/**
 * Report whether the on-device model can serve the pair actually in use.
 * Chrome may require a user gesture before it will download a model, which is
 * exactly what the button below provides — the content script can't.
 */
async function refreshEngineState() {
  const engine = $('engine').value;

  // Show only the panel for the selected engine; the others are noise. 'auto'
  // gets the LLM panel too — that's what it falls back to, so hiding it would
  // leave the fallback unconfigurable.
  $('llmPanel').hidden = engine !== 'llm' && engine !== 'auto';
  $('ollamaPanel').hidden = engine !== 'ollama';

  const custom = $('llmProvider').value === 'compatible';
  $('llmBaseUrl').hidden = !custom;
  $('llmBaseUrlLabel').hidden = !custom;

  if (engine === 'llm' || engine === 'ollama') {
    downloadButton.style.display = 'none';
    testButton.hidden = false;

    const origin = requiredOrigin();
    if (!origin) {
      setEngineState('請先填入有效的 API 端點', 'warn');
      grantButton.hidden = true;
      return;
    }

    // Custom endpoints can't be declared in the manifest, so the host is
    // requested at runtime — which needs a click to satisfy the gesture rule.
    const granted = await chrome.permissions.contains({ origins: [origin] });
    grantButton.hidden = granted;
    setEngineState(
      granted ? `已可存取 ${origin}` : `尚未取得 ${origin} 的存取權限`,
      granted ? 'ready' : 'warn'
    );

    if (engine === 'ollama' && granted && !ollamaListLoaded) {
      ollamaListLoaded = true;
      refreshOllamaModels({ silent: true });
    }
    return;
  }

  // 'auto' still reaches the network whenever the on-device model can't serve
  // the pair, so it needs the same origin grant — and is worth testing.
  const fallbackOrigin = engine === 'auto' ? requiredOrigin() : null;
  testButton.hidden = engine !== 'auto';
  grantButton.hidden =
    !fallbackOrigin || (await chrome.permissions.contains({ origins: [fallbackOrigin] }));

  if (typeof Translator === 'undefined') {
    setEngineState('此 Chrome 版本沒有內建翻譯模型，請改選雲端 LLM 或 Ollama', 'warn');
    downloadButton.style.display = 'none';
    return;
  }

  const pair = await activePair();

  if (!pair.sourceLanguage) {
    setEngineState('原文語言尚未偵測 —— 請先開啟書本頁面，或直接指定原文語言', 'warn');
    downloadButton.style.display = 'none';
    return;
  }

  const label = `${pair.sourceLanguage} → ${pair.targetLanguage}`;
  const suffix = pair.detected ? '（自動偵測）' : '';

  try {
    const state = await Translator.availability({
      sourceLanguage: pair.sourceLanguage,
      targetLanguage: pair.targetLanguage
    });

    if (state === 'available') {
      setEngineState(`本機模型就緒：${label}${suffix}`, 'ready');
      downloadButton.style.display = 'none';
    } else if (state === 'unavailable') {
      setEngineState(
        engine === 'auto'
          ? `本機模型不支援 ${label} —— 將改用已設定的 LLM`
          : `本機模型不支援 ${label} —— 請改選雲端 LLM 或 Ollama`,
        'warn'
      );
      downloadButton.style.display = 'none';
    } else {
      setEngineState(`本機模型尚未下載：${label}${suffix}`, 'warn');
      downloadButton.textContent = `下載本機翻譯模型（${label}）`;
      downloadButton.style.display = 'block';
    }
  } catch (err) {
    setEngineState(`無法查詢本機模型：${err.message}`, 'warn');
  }
}

async function load() {
  const settings = await chrome.runtime.sendMessage({ type: 'getSettings' });
  $('enabled').checked = settings.enabled;
  $('target').value = settings.target;
  $('source').value = settings.source;
  $('layout').value = settings.layout;
  $('engine').value = settings.engine;

  $('llmProvider').value = settings.llm?.provider || 'anthropic';
  $('llmModel').value = settings.llm?.model || '';
  $('llmBaseUrl').value = settings.llm?.baseUrl || '';
  $('ollamaModel').value = settings.ollama?.model || '';
  $('ollamaBaseUrl').value = settings.ollama?.baseUrl || '';

  // Keys are read back only to show whether one is set — never to display it.
  const { apiKeys = {} } = await chrome.storage.local.get('apiKeys');
  $('llmKey').value = apiKeys[$('llmProvider').value] ? '' : '';
  $('llmKey').placeholder = apiKeys[$('llmProvider').value]
    ? '已儲存（重新輸入可覆蓋）'
    : '貼上後會自動儲存';

  refreshLayoutState();
  refreshEngineState();
}

async function save() {
  await chrome.storage.sync.set({ settings: read() });
  status.textContent = '已儲存';
  setTimeout(() => (status.textContent = ''), 1500);
  refreshEngineState();
}

/** API keys go to storage.local so they never sync to the Google account. */
async function saveKey() {
  const provider = $('llmProvider').value;
  const value = $('llmKey').value.trim();
  if (!value) return;

  const { apiKeys = {} } = await chrome.storage.local.get('apiKeys');
  apiKeys[provider] = value;
  await chrome.storage.local.set({ apiKeys });

  $('llmKey').value = '';
  $('llmKey').placeholder = '已儲存（重新輸入可覆蓋）';
  status.textContent = `已儲存 ${provider} 金鑰`;
  setTimeout(() => (status.textContent = ''), 1500);
}

for (const id of FIELDS) {
  $(id).addEventListener('change', save);
}
$('llmKey').addEventListener('change', saveKey);

// Switching provider swaps in that provider's default model and key status.
$('llmProvider').addEventListener('change', async () => {
  const provider = $('llmProvider').value;
  $('llmModel').value = DEFAULT_MODELS[provider] ?? '';
  const { apiKeys = {} } = await chrome.storage.local.get('apiKeys');
  $('llmKey').value = '';
  $('llmKey').placeholder = apiKeys[provider] ? '已儲存（重新輸入可覆蓋）' : '貼上後會自動儲存';
  save();
});

// Must call permissions.request synchronously inside the click — awaiting
// anything first discards the user gesture and Chrome rejects the prompt.
grantButton.addEventListener('click', () => {
  const origin = requiredOrigin();
  if (!origin) {
    setEngineState('請先填入有效的 API 端點', 'warn');
    return;
  }
  chrome.permissions.request({ origins: [origin] }).then((granted) => {
    setEngineState(granted ? `已取得 ${origin}` : '權限被拒絕', granted ? 'ready' : 'warn');
    grantButton.hidden = granted;
  });
});

/**
 * Populate the model list from Ollama itself. Falls back silently to free-text
 * entry — the datalist is a convenience, never a gate.
 */
async function refreshOllamaModels({ silent = false } = {}) {
  const baseUrl = $('ollamaBaseUrl').value.trim() || 'http://localhost:11434';
  const hint = $('ollamaHint');

  let origin;
  try {
    const url = new URL(baseUrl);
    origin = `${url.protocol}//${url.hostname}/*`;
  } catch {
    if (!silent) hint.textContent = '端點網址無效';
    return;
  }

  if (!(await chrome.permissions.contains({ origins: [origin] }))) {
    if (!silent) hint.textContent = '請先按「授予網路存取權限」，才能讀取模型清單';
    return;
  }

  if (!silent) hint.textContent = '讀取中…';
  const result = await chrome.runtime.sendMessage({ type: 'listOllamaModels', baseUrl });

  if (result?.error) {
    hint.textContent = `讀取失敗：${result.error} —— 可能是 Ollama 未啟動，或未設定 OLLAMA_ORIGINS`;
    return;
  }

  const models = result?.models || [];
  const select = $('ollamaModel');

  if (!models.length) {
    select.replaceChildren(
      Object.assign(document.createElement('option'), { value: '', textContent: '未安裝任何模型' })
    );
    hint.textContent = 'Ollama 已連線，但沒有安裝任何模型（先跑 ollama pull）';
    return;
  }

  const current = select.value.trim();

  select.replaceChildren(
    ...models.map((name) =>
      Object.assign(document.createElement('option'), { value: name, textContent: name })
    )
  );

  if (models.includes(current)) {
    select.value = current;
  } else {
    select.value = models[0];
    save();
  }

  hint.textContent = `已載入 ${models.length} 個本機模型（當前：${select.value}）`;
}

$('refreshOllama').addEventListener('click', () => refreshOllamaModels());

testButton.addEventListener('click', async () => {
  testButton.disabled = true;
  const engine = $('engine').value;
  setEngineState(engine === 'ollama' ? '測試中…（本機模型載入與推論需時較長，請稍候）' : '測試中…');
  try {
    await save();
    const result = await chrome.runtime.sendMessage({ type: 'testEngine' });
    if (result?.error) setEngineState(`測試失敗：${result.error}`, 'warn');
    else setEngineState(`連線正常（${result.model}）：${result.text.slice(0, 40)}`, 'ready');
  } finally {
    testButton.disabled = false;
  }
});

downloadButton.addEventListener('click', async () => {
  const pair = await activePair();
  if (!pair.sourceLanguage) {
    setEngineState('請先開啟書本頁面讓外掛偵測語言，或直接指定原文語言', 'warn');
    return;
  }

  downloadButton.disabled = true;
  try {
    // Kicking this off from a click gives Chrome the user gesture it wants.
    // The model is browser-wide, so the reader tab picks it up afterwards.
    await Translator.create({
      sourceLanguage: pair.sourceLanguage,
      targetLanguage: pair.targetLanguage,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', (event) => {
          setEngineState(`下載中… ${Math.round((event.loaded || 0) * 100)}%`);
        });
      }
    });
    setEngineState(`本機模型就緒：${pair.sourceLanguage} → ${pair.targetLanguage}`, 'ready');
    downloadButton.style.display = 'none';

    // Let the reader retry the paragraphs it had to give up on.
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) chrome.tabs.sendMessage(tab.id, { type: 'modelReady' }, { frameId: 0 }).catch(() => {});
  } catch (err) {
    setEngineState(`下載失敗：${err.message}`, 'warn');
  } finally {
    downloadButton.disabled = false;
  }
});

// Only 'below' lengthens the chapter, so only 'below' can strand its tail.
function refreshLayoutState() {
  const below = $('layout').value === 'below';
  $('repaginate').hidden = !below;
  $('repaginateHint').hidden = !below;
}

$('layout').addEventListener('change', refreshLayoutState);

$('repaginate').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  try {
    // frameId 0: the top frame owns the frame tree and does the nudging.
    await chrome.tabs.sendMessage(tab.id, { type: 'repaginate' }, { frameId: 0 });
    status.textContent = '已請閱讀器重新分頁';
  } catch {
    status.textContent = '目前分頁不是 Kobo 閱讀器';
  }
  setTimeout(() => (status.textContent = ''), 2000);
});

document.getElementById('clear').addEventListener('click', async () => {
  const { removed } = await chrome.runtime.sendMessage({ type: 'clearCache' });
  status.textContent = `已清除 ${removed} 筆快取`;
});

load();
