/**
 * background.js — Service worker MV3.
 *
 * Rôles :
 *  - initialiser les réglages par défaut à l'installation ;
 *  - relayer les commandes clavier et l'icône vers le content script ;
 *  - tenir à jour le badge de l'action (état par onglet) ;
 *  - conserver un historique de sessions consultable dans le popup.
 *
 * Un service worker est éphémère : aucun état critique n'est gardé en mémoire,
 * tout ce qui doit survivre est écrit dans `storage.local`/`storage.session`.
 */

/* Abstraction cross-browser (Firefox : `browser`, Chrome/Edge : `chrome`). */
const api = typeof browser !== 'undefined' && browser.runtime ? browser : chrome;

const STORAGE_KEY = 'settings';
const HISTORY_KEY = 'sessionHistory';
const HISTORY_MAX = 50;

/* ------------------------------------------------------------------ */
/* Réglages par défaut (source unique : config/settings.json)          */
/* ------------------------------------------------------------------ */

async function loadDefaults() {
  try {
    const url = api.runtime.getURL('config/settings.json');
    const res = await fetch(url);
    const json = await res.json();
    delete json._comment;
    return json;
  } catch (e) {
    console.warn('[AutoForm] settings.json illisible, valeurs minimales utilisées', e);
    return { enabled: true, mode: 'manual' };
  }
}

api.runtime.onInstalled.addListener(async (details) => {
  const stored = await api.storage.local.get(STORAGE_KEY);
  if (!stored[STORAGE_KEY]) {
    const defaults = await loadDefaults();
    await api.storage.local.set({ [STORAGE_KEY]: defaults });
    console.info('[AutoForm] Réglages par défaut installés');
  }
  if (details.reason === 'install') {
    // Ouvre la page d'aide au premier lancement (non bloquant).
    try { api.tabs.create({ url: api.runtime.getURL('popup.html') }); } catch { /* ignoré */ }
  }
});

/* ------------------------------------------------------------------ */
/* Badge d'état par onglet                                             */
/* ------------------------------------------------------------------ */

async function setBadge(tabId, text, color) {
  if (tabId === undefined || tabId === null) return;
  try {
    await api.action.setBadgeText({ tabId, text: text || '' });
    if (color) await api.action.setBadgeBackgroundColor({ tabId, color });
  } catch { /* l'onglet peut être fermé */ }
}

/* ------------------------------------------------------------------ */
/* Historique des sessions                                             */
/* ------------------------------------------------------------------ */

async function pushHistory(entry) {
  const data = await api.storage.local.get(HISTORY_KEY);
  const list = data[HISTORY_KEY] || [];
  list.unshift(Object.assign({ at: Date.now() }, entry));
  await api.storage.local.set({ [HISTORY_KEY]: list.slice(0, HISTORY_MAX) });
}

/* ------------------------------------------------------------------ */
/* Envoi de messages au content script (avec injection de secours)      */
/* ------------------------------------------------------------------ */

function sendToTab(tabId, message, frameId) {
  return new Promise((resolve) => {
    try {
      const opts = frameId !== undefined ? { frameId } : undefined;
      api.tabs.sendMessage(tabId, message, opts, (resp) => {
        // `lastError` doit être lu pour éviter un warning non capturé.
        const err = api.runtime.lastError;
        resolve(err ? { ok: false, reason: err.message } : resp);
      });
    } catch (e) {
      resolve({ ok: false, reason: String(e) });
    }
  });
}

/**
 * Garantit la présence du content script (utile après une mise à jour de
 * l'extension, où les scripts déjà injectés sont invalidés).
 */
async function ensureInjected(tabId) {
  const pong = await sendToTab(tabId, { type: 'ping' });
  if (pong && pong.ok) return true;
  try {
    await api.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: [
        'utils/logger.js',
        'utils/settings.js',
        'utils/data-generator.js',
        'utils/form-detector.js',
        'utils/form-filler.js',
        'utils/button-detector.js',
        'utils/overlay.js',
        'content-script.js'
      ]
    });
    await api.scripting.insertCSS({ target: { tabId, allFrames: true }, files: ['styles/content.css'] });
    return true;
  } catch (e) {
    console.warn('[AutoForm] Injection impossible :', e && e.message);
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Messages entrants (content script & popup)                          */
/* ------------------------------------------------------------------ */

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return;
  const tabId = sender.tab && sender.tab.id;

  switch (msg.type) {
    case 'session-started':
      setBadge(tabId, '…', '#2563eb');
      return false;

    case 'session-finished':
      setBadge(tabId, String((msg.payload && msg.payload.filled) || 0), '#16a34a');
      pushHistory({ kind: 'finished', url: msg.url, summary: msg.payload });
      setTimeout(() => setBadge(tabId, ''), 15000);
      return false;

    case 'session-aborted':
      setBadge(tabId, '!', '#d97706');
      pushHistory({ kind: 'aborted', url: msg.url, reason: msg.payload && msg.payload.reason });
      setTimeout(() => setBadge(tabId, ''), 8000);
      return false;

    case 'button-clicked':
      return false;

    // Relais popup → content script (le popup n'a pas toujours la permission tabs).
    case 'relay': {
      const target = msg.tabId;
      ensureInjected(target).then(() =>
        sendToTab(target, msg.message, msg.frameId).then(sendResponse)
      );
      return true;
    }

    case 'get-history':
      api.storage.local.get(HISTORY_KEY).then((d) => sendResponse({ ok: true, history: d[HISTORY_KEY] || [] }));
      return true;

    case 'clear-history':
      api.storage.local.set({ [HISTORY_KEY]: [] }).then(() => sendResponse({ ok: true }));
      return true;

    default:
      return false;
  }
});

/* ------------------------------------------------------------------ */
/* Raccourcis clavier                                                  */
/* ------------------------------------------------------------------ */

if (api.commands && api.commands.onCommand) {
  api.commands.onCommand.addListener(async (command) => {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    if (command === 'run-autofill') {
      await ensureInjected(tab.id);
      sendToTab(tab.id, { type: 'run' });
    } else if (command === 'stop-autofill') {
      sendToTab(tab.id, { type: 'stop' });
    }
  });
}

/* ------------------------------------------------------------------ */
/* Nettoyage du badge à la navigation                                  */
/* ------------------------------------------------------------------ */

api.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') setBadge(tabId, '');
});
