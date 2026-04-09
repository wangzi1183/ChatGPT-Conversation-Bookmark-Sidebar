(function initPageSync(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const debug = namespace.debug;

  function createPageSync(options) {
    const onSync = options.onSync;
    const onSessionChange = options.onSessionChange;
    const debounceMs = options.debounceMs || 220;

    let mutationObserver = null;
    let syncTimer = null;
    let urlTimer = null;
    let currentUrl = window.location.href;

    function start() {
      mutationObserver = new MutationObserver((mutations) => {
        const hasRelevantMutation = mutations.some((mutation) => {
          if (mutation.type === "characterData") {
            return true;
          }

          return mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0;
        });

        if (hasRelevantMutation) {
          scheduleSync("mutation");
        }
      });

      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });

      urlTimer = window.setInterval(() => {
        if (window.location.href !== currentUrl) {
          const previousUrl = currentUrl;
          currentUrl = window.location.href;
          debug.log("pageSync.urlChanged", { previousUrl, currentUrl });

          if (typeof onSessionChange === "function") {
            onSessionChange(currentUrl, previousUrl);
          }

          scheduleSync("url-change", 100);
        }
      }, 800);

      window.addEventListener("popstate", handleRouteHint, true);
      window.addEventListener("hashchange", handleRouteHint, true);

      // The first sync is delayed slightly so ChatGPT's SPA layout can finish hydrating.
      scheduleSync("start", 50);
    }

    function handleRouteHint() {
      scheduleSync("route-hint", 50);
    }

    function scheduleSync(reason, delay) {
      if (syncTimer) {
        window.clearTimeout(syncTimer);
      }

      syncTimer = window.setTimeout(() => {
        syncTimer = null;
        if (typeof onSync === "function") {
          onSync(reason);
        }
      }, typeof delay === "number" ? delay : debounceMs);
    }

    function stop() {
      if (mutationObserver) {
        mutationObserver.disconnect();
        mutationObserver = null;
      }

      if (syncTimer) {
        window.clearTimeout(syncTimer);
        syncTimer = null;
      }

      if (urlTimer) {
        window.clearInterval(urlTimer);
        urlTimer = null;
      }

      window.removeEventListener("popstate", handleRouteHint, true);
      window.removeEventListener("hashchange", handleRouteHint, true);
    }

    return {
      start,
      stop,
      scheduleSync
    };
  }

  namespace.pageSync = {
    createPageSync
  };
})(window);
