(function initScrollManager(global) {
  const namespace = global.ChatGPTBookmarkSidebar || (global.ChatGPTBookmarkSidebar = {});
  const debug = namespace.debug;

  function createScrollManager(options) {
    const onActiveChange = options.onActiveChange;
    let turns = [];
    let observer = null;
    let scrollTicking = false;
    let activeTurnId = null;

    function disconnect() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }

      window.removeEventListener("scroll", onScroll, true);
    }

    function scrollToTurn(turnId) {
      const turn = turns.find((item) => item.id === turnId);
      if (!turn || !turn.userNode) {
        debug.warn("scrollToTurn.missingTarget", turnId);
        return;
      }

      turn.userNode.scrollIntoView({
        behavior: "smooth",
        block: "start",
        inline: "nearest"
      });

      window.setTimeout(() => {
        setActiveTurn(turnId);
      }, 180);
    }

    function observe(newTurns) {
      disconnect();
      turns = newTurns.slice();

      observer = new IntersectionObserver(handleIntersections, {
        root: null,
        rootMargin: "-18% 0px -60% 0px",
        threshold: [0, 0.2, 0.5, 1]
      });

      for (const turn of turns) {
        if (turn.userNode instanceof Element) {
          observer.observe(turn.userNode);
        }
      }

      // IntersectionObserver handles most cases; this scroll listener smooths out
      // fast jumps and viewport edge cases where intersection ratios alone are noisy.
      window.addEventListener("scroll", onScroll, { capture: true, passive: true });
      refreshActiveFromLayout();
    }

    function handleIntersections(entries) {
      let bestTurn = null;

      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }

        const turn = turns.find((item) => item.userNode === entry.target);
        if (!turn) {
          continue;
        }

        if (!bestTurn || entry.intersectionRatio > bestTurn.ratio) {
          bestTurn = {
            id: turn.id,
            ratio: entry.intersectionRatio
          };
        }
      }

      if (bestTurn) {
        setActiveTurn(bestTurn.id);
      }
    }

    function onScroll() {
      if (scrollTicking) {
        return;
      }

      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        refreshActiveFromLayout();
      });
    }

    function refreshActiveFromLayout() {
      if (!turns.length) {
        return;
      }

      const offsetTarget = 140;
      let bestMatch = null;

      for (const turn of turns) {
        if (!(turn.userNode instanceof Element)) {
          continue;
        }

        const rect = turn.userNode.getBoundingClientRect();
        const distance = Math.abs(rect.top - offsetTarget);

        if (!bestMatch || distance < bestMatch.distance) {
          bestMatch = {
            id: turn.id,
            distance
          };
        }
      }

      if (bestMatch) {
        setActiveTurn(bestMatch.id);
      }
    }

    function setActiveTurn(turnId) {
      if (!turnId || turnId === activeTurnId) {
        return;
      }

      activeTurnId = turnId;
      if (typeof onActiveChange === "function") {
        onActiveChange(turnId);
      }
    }

    return {
      observe,
      scrollToTurn,
      disconnect
    };
  }

  namespace.scrollManager = {
    createScrollManager
  };
})(window);
