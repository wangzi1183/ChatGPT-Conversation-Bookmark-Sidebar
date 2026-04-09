(function initMessageExtractor(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const debug = namespace.debug;
  const i18n = namespace.i18n;

  function normalizeText(text) {
    return (text || "")
      .replace(/\u200b/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function clampText(text, maxLength) {
    if (text.length <= maxLength) {
      return text;
    }

    return `${text.slice(0, maxLength - 3).trim()}...`;
  }

  function getSessionKey() {
    const path = window.location.pathname || "/";
    const parts = path.split("/").filter(Boolean);
    const maybeConversationId = parts[1] || parts[0] || "root";
    return maybeConversationId.replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  function isVisibleElement(node) {
    if (!(node instanceof HTMLElement)) {
      return false;
    }

    const style = window.getComputedStyle(node);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function getConversationRoot() {
    const candidates = [
      "main",
      "[role='main']",
      "[data-testid='conversation-view']"
    ];

    for (const selector of candidates) {
      const node = document.querySelector(selector);
      if (node) {
        return node;
      }
    }

    return document.body;
  }

  function collectMessageCandidates(root) {
    const selectorGroups = [
      "[data-message-author-role]",
      "article[data-testid^='conversation-turn-']",
      "article",
      "[role='article']"
    ];

    for (const selector of selectorGroups) {
      const nodes = Array.from(root.querySelectorAll(selector)).filter(isVisibleElement);
      if (nodes.length >= 2) {
        return dedupeNodes(nodes);
      }
    }

    return [];
  }

  function dedupeNodes(nodes) {
    const seen = new Set();
    const deduped = [];

    for (const node of nodes) {
      if (seen.has(node)) {
        continue;
      }

      seen.add(node);
      deduped.push(node);
    }

    return deduped;
  }

  function getRoleFromNode(node) {
    const directRole = node.getAttribute("data-message-author-role");
    if (directRole === "user" || directRole === "assistant") {
      return directRole;
    }

    const nestedRoleNode = node.querySelector("[data-message-author-role]");
    if (nestedRoleNode) {
      const nestedRole = nestedRoleNode.getAttribute("data-message-author-role");
      if (nestedRole === "user" || nestedRole === "assistant") {
        return nestedRole;
      }
    }

    // Fallback assumption:
    // On some ChatGPT DOM revisions only the turn wrapper may be easy to locate.
    // We keep this heuristic intentionally narrow to reduce false positives.
    const testId = node.getAttribute("data-testid") || "";
    if (testId.includes("conversation-turn")) {
      const text = normalizeText(node.innerText);
      if (matchesLocalizedUserPrefix(text)) {
        return "user";
      }
    }

    return null;
  }

  function matchesLocalizedUserPrefix(text) {
    const normalized = normalizeText(text);
    const lowerCased = normalized.toLowerCase();
    const englishPrefixes = [
      "you said:",
      "you said "
    ];
    const chinesePrefixes = [
      "\u4f60\u8bf4\uff1a",
      "\u4f60\u8bf4:",
      "\u4f60\u8bf4 ",
      "\u60a8\u8bf4\uff1a",
      "\u60a8\u8bf4:",
      "\u60a8\u8bf4 "
    ];

    return englishPrefixes.some((prefix) => lowerCased.startsWith(prefix))
      || chinesePrefixes.some((prefix) => normalized.startsWith(prefix));
  }

  function getNodeStableKey(node, fallbackIndex) {
    const attributeCandidates = [
      "data-message-id",
      "data-testid",
      "id"
    ];

    for (const name of attributeCandidates) {
      const value = node.getAttribute(name);
      if (value) {
        return value.replace(/[^a-zA-Z0-9_-]/g, "_");
      }
    }

    const nestedMessageNode = node.querySelector("[data-message-id], [id]");
    if (nestedMessageNode) {
      const value = nestedMessageNode.getAttribute("data-message-id") || nestedMessageNode.id;
      if (value) {
        return value.replace(/[^a-zA-Z0-9_-]/g, "_");
      }
    }

    return `index_${fallbackIndex}`;
  }

  function extractDisplayText(node) {
    const preferredContentNode = node.querySelector("[data-message-author-role]") || node;
    return normalizeText(preferredContentNode.innerText || preferredContentNode.textContent || "");
  }

  function summarize(text, emptyText, maxLength) {
    const normalized = normalizeText(text);
    if (!normalized) {
      return emptyText;
    }

    return clampText(normalized, maxLength);
  }

  function assignAnchorId(node, anchorId) {
    if (!(node instanceof HTMLElement)) {
      return;
    }

    node.dataset.cgptBookmarkAnchor = anchorId;

    // Only set id when we are not overriding a first-party id.
    if (!node.id || node.dataset.cgptBookmarkGeneratedId === "true") {
      node.id = anchorId;
      node.dataset.cgptBookmarkGeneratedId = "true";
    }
  }

  function buildTurns() {
    const root = getConversationRoot();
    const candidates = collectMessageCandidates(root);
    const sessionKey = getSessionKey();
    const turns = [];
    let currentTurn = null;
    let userIndex = 0;

    for (let index = 0; index < candidates.length; index += 1) {
      const node = candidates[index];
      const role = getRoleFromNode(node);

      if (!role) {
        continue;
      }

      const text = extractDisplayText(node);
      const stableNodeKey = getNodeStableKey(node, index);

      // A turn is a user message plus the next assistant message in DOM order.
      if (role === "user") {
        userIndex += 1;
        const anchorId = `cgpt-bookmark-${sessionKey}-${stableNodeKey}-${userIndex}`;

        assignAnchorId(node, anchorId);

        currentTurn = {
          id: anchorId,
          number: userIndex,
          userText: text,
          userSummary: summarize(text, i18n.t("userMessageNotDetected"), 64),
          assistantText: "",
          assistantSummary: i18n.t("waitingForReply"),
          userNode: node,
          assistantNode: null
        };

        turns.push(currentTurn);
        continue;
      }

      if (!currentTurn) {
        continue;
      }

      currentTurn.assistantText = text;
      currentTurn.assistantSummary = summarize(text, i18n.t("waitingForReply"), 88);
      currentTurn.assistantNode = node;
      assignAnchorId(node, currentTurn.id);
    }

    debug.log("extractor.buildTurns", {
      sessionKey,
      candidates: candidates.length,
      turns: turns.length
    });

    return {
      sessionKey,
      root,
      turns
    };
  }

  namespace.messageExtractor = {
    buildTurns
  };
})(window);
