(function initDebug(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const enabled = true;

  namespace.debug = {
    enabled,
    log(...args) {
      if (!enabled) {
        return;
      }

      console.log("[ChatGPT Bookmark Sidebar]", ...args);
    },
    warn(...args) {
      console.warn("[ChatGPT Bookmark Sidebar]", ...args);
    },
    error(...args) {
      console.error("[ChatGPT Bookmark Sidebar]", ...args);
    }
  };
})(window);
