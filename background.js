const WINDOW_SECONDS = 2 * 60 * 60;
const LIMIT_SECONDS = 60 * 60;
const STORAGE_KEY = "bilibiliLimiterState";
const RULE_IDS = [910001, 910002, 910003, 910004, 910005, 910006];

const BLOCK_RULES = [
  {
    id: 910001,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||bilibili.com^",
      resourceTypes: ["main_frame"]
    }
  },
  {
    id: 910002,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||b23.tv^",
      resourceTypes: ["main_frame"]
    }
  },
  {
    id: 910003,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||bilibili.tv^",
      resourceTypes: ["main_frame"]
    }
  },
  {
    id: 910004,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||youtube.com^",
      resourceTypes: ["main_frame"]
    }
  },
  {
    id: 910005,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||youtu.be^",
      resourceTypes: ["main_frame"]
    }
  },
  {
    id: 910006,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { extensionPath: "/blocked.html" }
    },
    condition: {
      urlFilter: "||youtube-nocookie.com^",
      resourceTypes: ["main_frame"]
    }
  }
];

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

async function loadState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return stored[STORAGE_KEY] || { events: [], blocked: false };
}

async function saveState(state) {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
}

function pruneEvents(events, now = nowSeconds()) {
  const cutoff = now - WINDOW_SECONDS;
  return events.filter((event) => event.t >= cutoff);
}

function totalSeconds(events) {
  return events.reduce((sum, event) => sum + event.d, 0);
}

async function setBlocked(blocked) {
  if (blocked) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: RULE_IDS,
      addRules: BLOCK_RULES
    });
    await redirectActiveLimitedTabs();
  } else {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: RULE_IDS
    });
  }
}

function isLimitedUrl(urlText) {
  try {
    const host = new URL(urlText).hostname.toLowerCase();
    return host === "bilibili.com" ||
      host.endsWith(".bilibili.com") ||
      host === "b23.tv" ||
      host.endsWith(".b23.tv") ||
      host === "bilibili.tv" ||
      host.endsWith(".bilibili.tv") ||
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtu.be" ||
      host.endsWith(".youtu.be") ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube-nocookie.com");
  } catch {
    return false;
  }
}

async function redirectActiveLimitedTabs() {
  const tabs = await chrome.tabs.query({});
  const blockedUrl = chrome.runtime.getURL("blocked.html");
  await Promise.all(tabs
    .filter((tab) => tab.id && tab.url && isLimitedUrl(tab.url))
    .map((tab) => chrome.tabs.update(tab.id, { url: blockedUrl }).catch(() => {})));
}

async function refreshBlockState() {
  const state = await loadState();
  state.events = pruneEvents(state.events);
  const shouldBlock = totalSeconds(state.events) >= LIMIT_SECONDS;
  if (state.blocked !== shouldBlock) {
    state.blocked = shouldBlock;
    await setBlocked(shouldBlock);
  }
  await saveState(state);
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  refreshBlockState();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  refreshBlockState();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "refresh") {
    refreshBlockState();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    if (message?.type === "tick" && sender.tab?.active) {
      const state = await loadState();
      if (!state.blocked) {
        const now = nowSeconds();
        state.events = pruneEvents(state.events, now);
        state.events.push({ t: now, d: 1 });
      }
      const used = totalSeconds(state.events);
      const shouldBlock = used >= LIMIT_SECONDS;
      if (state.blocked !== shouldBlock) {
        state.blocked = shouldBlock;
        await setBlocked(shouldBlock);
      }
      await saveState(state);
      sendResponse({ ok: true, used, limit: LIMIT_SECONDS, blocked: state.blocked });
      return;
    }

    if (message?.type === "status") {
      const state = await loadState();
      state.events = pruneEvents(state.events);
      const used = totalSeconds(state.events);
      sendResponse({ ok: true, used, limit: LIMIT_SECONDS, blocked: state.blocked });
      await saveState(state);
      return;
    }

    if (message?.type === "reset") {
      const state = { events: [], blocked: false };
      await saveState(state);
      await setBlocked(false);
      sendResponse({ ok: true, used: 0, limit: LIMIT_SECONDS, blocked: false });
      return;
    }

    sendResponse({ ok: false });
  })();
  return true;
});
