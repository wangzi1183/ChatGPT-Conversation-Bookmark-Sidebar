(function initI18n(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const fallbackMessages = {
    extensionName: "ChatGPT Conversation Bookmark Sidebar",
    extensionDescription: "Adds a collapsible bookmark sidebar on ChatGPT pages for quickly navigating conversation turns.",
    sidebarTitle: "Conversation Marks",
    sidebarSubtitle: "Quickly jump to each prompt and reply turn",
    collapseSidebar: "Collapse conversation bookmark sidebar",
    expandSidebar: "Expand conversation bookmark sidebar",
    turnCount: "$1 turns",
    detectingConversation: "Detecting conversation content...",
    noCompleteTurns: "No complete question and answer turns are available yet. The sidebar will refresh automatically.",
    myPromptLabel: "My prompt",
    gptReplyLabel: "GPT reply",
    userMessageNotDetected: "User message not detected",
    waitingForReply: "Waiting for reply..."
  };

  function toArray(substitutions) {
    if (typeof substitutions === "undefined" || substitutions === null) {
      return [];
    }

    return Array.isArray(substitutions) ? substitutions : [substitutions];
  }

  function formatFallback(template, substitutions) {
    return String(template).replace(/\$([1-9]\d*)/g, (_, index) => {
      const value = substitutions[Number(index) - 1];
      return typeof value === "undefined" ? "" : String(value);
    });
  }

  function t(key, substitutions, fallback) {
    const api = global.chrome && global.chrome.i18n;
    const values = toArray(substitutions);

    if (api && typeof api.getMessage === "function") {
      const message = api.getMessage(key, values.length <= 1 ? values[0] : values);
      if (message) {
        return message;
      }
    }

    return formatFallback(fallback || fallbackMessages[key] || key, values);
  }

  function getUILanguage() {
    const api = global.chrome && global.chrome.i18n;
    if (api && typeof api.getUILanguage === "function") {
      return api.getUILanguage();
    }

    return global.navigator.language || "en";
  }

  namespace.i18n = {
    t,
    getUILanguage
  };
})(window);
