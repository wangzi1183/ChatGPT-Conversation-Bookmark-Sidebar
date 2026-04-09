(function initExtension(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const debug = namespace.debug;
  const extractor = namespace.messageExtractor;
  const rendererFactory = namespace.sidebarRenderer;
  const scrollFactory = namespace.scrollManager;
  const pageSyncFactory = namespace.pageSync;

  if (!debug || !extractor || !rendererFactory || !scrollFactory || !pageSyncFactory) {
    console.error("[ChatGPT Bookmark Sidebar] Missing required modules.");
    return;
  }

  if (global.__cgptBookmarkSidebarInitialized) {
    debug.log("index.skipDuplicateInit");
    return;
  }

  global.__cgptBookmarkSidebarInitialized = true;

  let currentSessionKey = null;
  let renderer = null;
  let scrollManager = null;
  let sync = null;

  function ensureApp() {
    if (!renderer) {
      renderer = rendererFactory.createSidebarRenderer({
        onNavigate: (turnId) => {
          debug.log("index.navigate", turnId);
          scrollManager.scrollToTurn(turnId);
        }
      });
    }

    if (!scrollManager) {
      scrollManager = scrollFactory.createScrollManager({
        onActiveChange: (turnId) => {
          renderer.setActiveTurn(turnId);
        }
      });
    }

    if (!sync) {
      sync = pageSyncFactory.createPageSync({
        onSync: performSync,
        onSessionChange: handleSessionChange
      });
      sync.start();
    }
  }

  function performSync(reason) {
    ensureApp();

    const { sessionKey, turns } = extractor.buildTurns();

    if (sessionKey !== currentSessionKey) {
      debug.log("index.sessionRebuild", { from: currentSessionKey, to: sessionKey, reason });
      currentSessionKey = sessionKey;
    }

    // Rendering and active-turn observation are refreshed together so DOM references stay aligned.
    renderer.renderTurns(turns);
    scrollManager.observe(turns);
  }

  function handleSessionChange() {
    currentSessionKey = null;
    performSync("session-change");
  }

  ensureApp();
  performSync("bootstrap");
})(window);
