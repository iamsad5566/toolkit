const FIELDS = ['enabled', 'target', 'source', 'layout', 'engine'];
const LANG_TAGS = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' };

const status = document.getElementById('status');
const engineState = document.getElementById('engineState');
const downloadButton = document.getElementById('download');

function read() {
  return {
    enabled: document.getElementById('enabled').checked,
    target: document.getElementById('target').value,
    source: document.getElementById('source').value,
    layout: document.getElementById('layout').value,
    engine: document.getElementById('engine').value
  };
}

function toTag(lang) {
  return LANG_TAGS[lang] || lang;
}

function setEngineState(text, kind = '') {
  engineState.textContent = text;
  engineState.className = kind;
}

/**
 * Report whether the on-device model can serve the currently selected pair.
 * Chrome may require a user gesture before it will download a model, which is
 * exactly what the button below provides — the content script can't.
 */
async function refreshEngineState() {
  if (typeof Translator === 'undefined') {
    setEngineState('此 Chrome 版本沒有內建翻譯模型，將使用 Google 翻譯', 'warn');
    downloadButton.style.display = 'none';
    return;
  }

  const source = document.getElementById('source').value;
  const target = toTag(document.getElementById('target').value);
  const pair = {
    sourceLanguage: source === 'auto' ? 'en' : toTag(source),
    targetLanguage: target
  };

  try {
    const state = await Translator.availability(pair);
    if (state === 'available') {
      setEngineState(`本機模型就緒（${pair.sourceLanguage} → ${pair.targetLanguage}）`, 'ready');
      downloadButton.style.display = 'none';
    } else if (state === 'unavailable') {
      setEngineState(`本機模型不支援 ${pair.sourceLanguage} → ${pair.targetLanguage}`, 'warn');
      downloadButton.style.display = 'none';
    } else {
      setEngineState(`本機模型尚未下載（${state}）`, 'warn');
      downloadButton.style.display = 'block';
    }
  } catch (err) {
    setEngineState(`無法查詢本機模型：${err.message}`, 'warn');
  }
}

async function load() {
  const settings = await chrome.runtime.sendMessage({ type: 'getSettings' });
  document.getElementById('enabled').checked = settings.enabled;
  document.getElementById('target').value = settings.target;
  document.getElementById('source').value = settings.source;
  document.getElementById('layout').value = settings.layout;
  document.getElementById('engine').value = settings.engine;
  refreshEngineState();
}

async function save() {
  await chrome.storage.sync.set({ settings: read() });
  status.textContent = '已儲存';
  setTimeout(() => (status.textContent = ''), 1500);
  refreshEngineState();
}

for (const id of FIELDS) {
  document.getElementById(id).addEventListener('change', save);
}

downloadButton.addEventListener('click', async () => {
  const source = document.getElementById('source').value;
  const pair = {
    sourceLanguage: source === 'auto' ? 'en' : toTag(source),
    targetLanguage: toTag(document.getElementById('target').value)
  };

  downloadButton.disabled = true;
  try {
    // Kicking this off from a click gives Chrome the user gesture it wants.
    // The model is browser-wide, so the reader tab picks it up afterwards.
    await Translator.create({
      ...pair,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', (event) => {
          setEngineState(`下載中… ${Math.round((event.loaded || 0) * 100)}%`);
        });
      }
    });
    setEngineState('本機模型就緒', 'ready');
    downloadButton.style.display = 'none';
  } catch (err) {
    setEngineState(`下載失敗：${err.message}`, 'warn');
  } finally {
    downloadButton.disabled = false;
  }
});

document.getElementById('clear').addEventListener('click', async () => {
  const { removed } = await chrome.runtime.sendMessage({ type: 'clearCache' });
  status.textContent = `已清除 ${removed} 筆快取`;
});

load();
