(function initSidebarRenderer(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const debug = namespace.debug;
  const i18n = namespace.i18n;

  const SIDEBAR_HOST_ID = "cgpt-bookmark-sidebar-host";

  function createStyles() {
    return `
      :host {
        all: initial;
      }

      .cgpt-sidebar {
        position: fixed;
        top: 72px;
        right: 16px;
        bottom: 20px;
        width: 320px;
        z-index: 2147483640;
        display: flex;
        pointer-events: none;
        color: #e5eef7;
        font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      }

      .cgpt-sidebar[data-collapsed="true"] {
        width: 48px;
      }

      .cgpt-shell {
        width: 100%;
        display: flex;
        align-items: stretch;
        justify-content: flex-end;
      }

      .cgpt-tab {
        pointer-events: auto;
        width: 40px;
        margin-right: 8px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 14px;
        background:
          linear-gradient(180deg, rgba(18, 23, 31, 0.92), rgba(10, 13, 19, 0.98));
        box-shadow: 0 16px 42px rgba(0, 0, 0, 0.28);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        backdrop-filter: blur(14px);
      }

      .cgpt-tab button {
        all: unset;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        min-height: 80px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #d6e1ea;
        font-size: 18px;
        cursor: pointer;
      }

      .cgpt-panel {
        pointer-events: auto;
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 18px;
        overflow: hidden;
        background:
          radial-gradient(circle at top right, rgba(52, 211, 153, 0.12), transparent 32%),
          linear-gradient(180deg, rgba(18, 23, 31, 0.94), rgba(8, 10, 16, 0.98));
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.32);
        backdrop-filter: blur(16px);
      }

      .cgpt-sidebar[data-collapsed="true"] .cgpt-panel {
        display: none;
      }

      .cgpt-header {
        padding: 14px 14px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }

      .cgpt-title {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: #f8fbff;
      }

      .cgpt-subtitle {
        margin-top: 6px;
        font-size: 12px;
        color: rgba(214, 225, 234, 0.72);
      }

      .cgpt-count {
        margin-top: 8px;
        display: inline-flex;
        padding: 4px 9px;
        border-radius: 999px;
        background: rgba(52, 211, 153, 0.14);
        color: #9ef0ca;
        font-size: 11px;
        font-weight: 700;
      }

      .cgpt-list {
        flex: 1;
        overflow: auto;
        padding: 10px;
      }

      .cgpt-list::-webkit-scrollbar {
        width: 8px;
      }

      .cgpt-list::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 999px;
      }

      .cgpt-empty {
        padding: 18px 16px;
        border-radius: 14px;
        color: rgba(214, 225, 234, 0.78);
        background: rgba(255, 255, 255, 0.04);
        font-size: 12px;
        line-height: 1.5;
      }

      .cgpt-item {
        width: 100%;
        display: block;
        margin: 0 0 10px;
        padding: 12px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.04);
        cursor: pointer;
        text-align: left;
        color: inherit;
        transition: transform 120ms ease, border-color 120ms ease, background 120ms ease;
      }

      .cgpt-item:hover {
        transform: translateY(-1px);
        border-color: rgba(52, 211, 153, 0.45);
        background: rgba(52, 211, 153, 0.08);
      }

      .cgpt-item[data-active="true"] {
        border-color: rgba(52, 211, 153, 0.8);
        background: rgba(52, 211, 153, 0.14);
        box-shadow: inset 0 0 0 1px rgba(52, 211, 153, 0.18);
      }

      .cgpt-item-number {
        display: inline-flex;
        margin-bottom: 8px;
        padding: 4px 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        font-size: 11px;
        font-weight: 700;
      }

      .cgpt-item-label {
        margin-bottom: 4px;
        font-size: 11px;
        color: rgba(214, 225, 234, 0.6);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .cgpt-item-text {
        font-size: 12px;
        line-height: 1.45;
        color: #f4f8fb;
      }

      .cgpt-item-answer {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }

      @media (max-width: 1280px) {
        .cgpt-sidebar {
          width: min(300px, calc(100vw - 20px));
          right: 10px;
        }
      }

      @media (max-width: 900px) {
        .cgpt-sidebar {
          width: min(280px, calc(100vw - 16px));
          top: 60px;
          right: 8px;
          bottom: 12px;
        }
      }
    `;
  }

  function ensureSidebarRoot() {
    let host = document.getElementById(SIDEBAR_HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = SIDEBAR_HOST_ID;
      document.documentElement.appendChild(host);
    }

    const shadowRoot = host.shadowRoot || host.attachShadow({ mode: "open" });

    if (!shadowRoot.querySelector("style")) {
      const style = document.createElement("style");
      style.textContent = createStyles();
      shadowRoot.appendChild(style);
    }

    let app = shadowRoot.querySelector(".cgpt-sidebar");
    if (!app) {
      app = document.createElement("aside");
      app.className = "cgpt-sidebar";
      app.dataset.collapsed = "false";
      app.innerHTML = `
        <div class="cgpt-shell">
          <div class="cgpt-tab">
            <button type="button" class="cgpt-toggle" aria-label="${escapeHtmlAttribute(i18n.t("collapseSidebar"))}">&lt;</button>
          </div>
          <section class="cgpt-panel">
            <header class="cgpt-header">
              <div class="cgpt-title">${escapeHtml(i18n.t("sidebarTitle"))}</div>
              <div class="cgpt-subtitle">${escapeHtml(i18n.t("sidebarSubtitle"))}</div>
              <div class="cgpt-count">${escapeHtml(i18n.t("turnCount", "0"))}</div>
            </header>
            <div class="cgpt-list">
              <div class="cgpt-empty">${escapeHtml(i18n.t("detectingConversation"))}</div>
            </div>
          </section>
        </div>
      `;
      shadowRoot.appendChild(app);
    }

    return {
      host,
      shadowRoot,
      root: app
    };
  }

  function createSidebarRenderer(options) {
    const onToggle = options.onToggle;
    const onNavigate = options.onNavigate;
    const state = {
      activeTurnId: null,
      collapsed: false,
      turns: []
    };

    const elements = ensureSidebarRoot();
    const root = elements.root;
    const toggleButton = root.querySelector(".cgpt-toggle");
    const list = root.querySelector(".cgpt-list");
    const count = root.querySelector(".cgpt-count");

    toggleButton.addEventListener("click", () => {
      state.collapsed = !state.collapsed;
      root.dataset.collapsed = String(state.collapsed);
      toggleButton.textContent = state.collapsed ? ">" : "<";
      toggleButton.setAttribute(
        "aria-label",
        state.collapsed ? i18n.t("expandSidebar") : i18n.t("collapseSidebar")
      );

      if (typeof onToggle === "function") {
        onToggle(state.collapsed);
      }
    });

    function renderTurns(turns) {
      state.turns = turns.slice();
      count.textContent = i18n.t("turnCount", String(turns.length));

      if (!turns.length) {
        list.innerHTML = `
          <div class="cgpt-empty">
            ${escapeHtml(i18n.t("noCompleteTurns"))}
          </div>
        `;
        return;
      }

      list.innerHTML = "";

      for (const turn of turns) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cgpt-item";
        button.dataset.turnId = turn.id;
        button.dataset.active = String(state.activeTurnId === turn.id);
        button.innerHTML = `
          <div class="cgpt-item-number">#${turn.number}</div>
          <div class="cgpt-item-label">${escapeHtml(i18n.t("myPromptLabel"))}</div>
          <div class="cgpt-item-text">${escapeHtml(turn.userSummary)}</div>
          <div class="cgpt-item-answer">
            <div class="cgpt-item-label">${escapeHtml(i18n.t("gptReplyLabel"))}</div>
            <div class="cgpt-item-text">${escapeHtml(turn.assistantSummary)}</div>
          </div>
        `;
        button.addEventListener("click", () => {
          if (typeof onNavigate === "function") {
            onNavigate(turn.id);
          }
        });
        list.appendChild(button);
      }
    }

    function setActiveTurn(turnId) {
      state.activeTurnId = turnId;
      const items = list.querySelectorAll(".cgpt-item");
      items.forEach((item) => {
        const active = item.dataset.turnId === turnId;
        item.dataset.active = String(active);
        if (active) {
          item.scrollIntoView({
            block: "nearest",
            behavior: "smooth"
          });
        }
      });
    }

    function destroy() {
      debug.log("renderer.destroy");
      elements.host.remove();
    }

    return {
      renderTurns,
      setActiveTurn,
      destroy
    };
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeHtmlAttribute(text) {
    return escapeHtml(text);
  }

  namespace.sidebarRenderer = {
    createSidebarRenderer
  };
})(window);
