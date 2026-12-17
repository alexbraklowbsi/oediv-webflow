function onReady(fn){
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

/* =========================================================
   Sprunglink + main-Landmarke (Barrierefreiheit)
   - a.skip-link im HTML fokussiert #main per Klick/Enter
   - Kein <main> im Dokument: wird aus Body-Kindern gebaut
     (zwischen header.site_header und div.footer-main,
      Skripte, Stile und position:fixed-Elemente bleiben außerhalb)
   - Vorhandenes <main>: id="main" + tabindex="-1" ergänzen falls nötig
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var main = document.querySelector("main");

    if (!main) {
      main = document.createElement("main");
      main.id = "main";
      main.setAttribute("tabindex", "-1");

      var body   = document.body;
      var kids   = Array.prototype.slice.call(body.children);
      var header = body.querySelector("header.site_header");
      var footer = body.querySelector("div.footer-main");

      /* Direktkind-Indizes (querySelector findet auch tief verschachtelte) */
      var headerIdx = header ? kids.indexOf(header) : -1;
      var footerIdx = footer ? kids.indexOf(footer) : -1;
      var start = headerIdx >= 0 ? headerIdx + 1 : 0;
      var end   = footerIdx >= 0 ? footerIdx      : kids.length;

      var toMove = kids.slice(start, end).filter(function (el) {
        if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return false;
        try { if (window.getComputedStyle(el).position === "fixed") return false; }
        catch (e) {}
        return true;
      });

      /* <main> vor dem Footer (oder ans Body-Ende) einfügen, dann befüllen */
      body.insertBefore(main, footer || null);
      toMove.forEach(function (el) { main.appendChild(el); });

    } else {
      if (!main.id)                       main.id = "main";
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    }

    /* Skip-Link-Klick: Fokus auf <main> setzen */
    document.addEventListener("click", function (e) {
      var link = e.target.closest("a.skip-link");
      if (!link) return;
      var target = document.getElementById("main");
      if (!target) return;
      e.preventDefault();
      target.focus({ preventScroll: false });
    });
  });
})();

/* =========================================================
   Breadcrumb – Trenn-Icons vor Screenreadern verbergen
   Jedes direkte Kind von nav[aria-label="breadcrumb"], das
   kein <a> ist und ein .g-material-icon-text enthält,
   bekommt aria-hidden="true" (idempotent).
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";
    var navs = Array.prototype.slice.call(
      document.querySelectorAll('nav[aria-label="breadcrumb"]')
    );
    navs.forEach(function (nav) {
      Array.prototype.forEach.call(nav.children, function (child) {
        if (child.tagName === "A") return;
        if (!child.querySelector(".g-material-icon-text")) return;
        if (!child.hasAttribute("aria-hidden")) {
          child.setAttribute("aria-hidden", "true");
        }
      });
    });
  });
})();

(function () {
  /*
   * Mega Menu
   */
  onReady(function () {
    'use strict';

    const PANEL_DURATION = 280;
    const PRIMARY_FADE_DURATION = 200;
    const EASING = 'cubic-bezier(0.42, 0, 0.58, 1)';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const megaNav = document.querySelector('[data-mega-nav="true"]');

    if (!megaNav) return;

    const topLevelTriggers = Array.from(megaNav.querySelectorAll('.nav_menu-trigger[data-mega-trigger]'));

    const solutionsTrigger = megaNav.querySelector('[data-mega-trigger="loesungen"]');

    const solutionsPanel = document.getElementById('mega-loesungen');

    const solutionsPrimaryColumn = solutionsPanel ? solutionsPanel.querySelector('.mega_menu-column.is-primary') : null;

    const sectionButtons = solutionsPanel ? Array.from(solutionsPanel.querySelectorAll('button[data-mega-section]')) : [];

    const searchTrigger = document.getElementById('nav-search-trigger');

    const searchPanel = document.getElementById('site-search-panel');

    const searchInput = document.getElementById('site-search-input');

    const searchClose = document.getElementById('site-search-close');

    let solutionsAnimationId = 0;

    function waitForLayout() {
      return new Promise(function (resolve) {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(resolve);
        });
      });
    }

    function getTopLevelPanel(trigger) {
      const panelId = trigger.getAttribute('aria-controls');

      if (!panelId) return null;

      return document.getElementById(panelId);
    }

    function getControlledPanels(button) {
      const controlledIds = (button.getAttribute('aria-controls') || '').split(/\s+/).filter(Boolean);

      return controlledIds
        .map(function (id) {
          return document.getElementById(id);
        })
        .filter(Boolean);
    }

    function getFirstFocusableElement(container) {
      if (!container) return null;

      return container.querySelector(['a[href]:not([tabindex="-1"])', 'button:not([disabled]):not([tabindex="-1"])', 'input:not([disabled]):not([tabindex="-1"])', '[tabindex]:not([tabindex="-1"])'].join(','));
    }

    function cancelSolutionsAnimations() {
      if (solutionsPanel) {
        solutionsPanel.getAnimations().forEach(function (animation) {
          animation.cancel();
        });
      }

      if (solutionsPrimaryColumn) {
        solutionsPrimaryColumn.getAnimations().forEach(function (animation) {
          animation.cancel();
        });
      }
    }

    function resetSolutionsStyles() {
      if (solutionsPanel) {
        solutionsPanel.style.height = '';
        solutionsPanel.style.overflow = '';
      }

      if (solutionsPrimaryColumn) {
        solutionsPrimaryColumn.style.opacity = '';
        solutionsPrimaryColumn.style.transform = '';
        solutionsPrimaryColumn.style.pointerEvents = '';
      }
    }

    function setTopLevelTriggerState(trigger, isOpen) {
      trigger.setAttribute('aria-expanded', String(isOpen));

      trigger.classList.toggle('is-active', isOpen);

      const icon = trigger.querySelector('.nav_menu-trigger-icon-image');

      if (icon) {
        icon.style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      }
    }

    function closeAllSections() {
      sectionButtons.forEach(function (button) {
        button.setAttribute('aria-expanded', 'false');
        button.classList.remove('is-active');

        getControlledPanels(button).forEach(function (panel) {
          panel.hidden = true;
        });
      });
    }

    function openSection(button) {
      closeAllSections();

      button.setAttribute('aria-expanded', 'true');
      button.classList.add('is-active');

      getControlledPanels(button).forEach(function (panel) {
        panel.hidden = false;
      });
    }

    async function animateSolutionsOpen(moveFocusInside) {
      if (!solutionsPanel) return;

      const animationId = ++solutionsAnimationId;
      const wasHidden = solutionsPanel.hidden;

      const currentHeight = wasHidden ? 0 : solutionsPanel.getBoundingClientRect().height;

      cancelSolutionsAnimations();

      if (solutionsPrimaryColumn) {
        solutionsPrimaryColumn.style.opacity = '0';
        solutionsPrimaryColumn.style.transform = 'translateY(-0.35rem)';
        solutionsPrimaryColumn.style.pointerEvents = 'none';
      }

      solutionsPanel.style.height = currentHeight + 'px';
      solutionsPanel.style.overflow = 'hidden';
      solutionsPanel.hidden = false;

      if (reduceMotion) {
        resetSolutionsStyles();

        if (moveFocusInside && sectionButtons.length) {
          sectionButtons[0].focus();
        }

        return;
      }

      await waitForLayout();

      if (animationId !== solutionsAnimationId) return;

      const targetHeight = solutionsPanel.scrollHeight;

      const panelAnimation = solutionsPanel.animate([{ height: currentHeight + 'px' }, { height: targetHeight + 'px' }], {
        duration: PANEL_DURATION,
        easing: EASING,
        fill: 'forwards',
      });

      try {
        await panelAnimation.finished;
      } catch (error) {
        return;
      }

      if (animationId !== solutionsAnimationId) return;

      solutionsPanel.style.height = targetHeight + 'px';
      panelAnimation.cancel();

      solutionsPanel.style.height = '';
      solutionsPanel.style.overflow = '';

      if (solutionsPrimaryColumn) {
        const primaryAnimation = solutionsPrimaryColumn.animate(
          [
            {
              opacity: 0,
              transform: 'translateY(-0.35rem)',
            },
            {
              opacity: 1,
              transform: 'translateY(0)',
            },
          ],
          {
            duration: PRIMARY_FADE_DURATION,
            easing: EASING,
            fill: 'forwards',
          },
        );

        try {
          await primaryAnimation.finished;
        } catch (error) {
          return;
        }

        if (animationId !== solutionsAnimationId) return;

        solutionsPrimaryColumn.style.opacity = '1';
        solutionsPrimaryColumn.style.transform = 'translateY(0)';

        primaryAnimation.cancel();
      }

      resetSolutionsStyles();

      if (moveFocusInside && sectionButtons.length) {
        sectionButtons[0].focus();
      }
    }

    async function animateSolutionsClose(returnFocus) {
      if (!solutionsPanel) return;

      const animationId = ++solutionsAnimationId;

      if (solutionsPanel.hidden) {
        resetSolutionsStyles();

        if (returnFocus && solutionsTrigger) {
          solutionsTrigger.focus();
        }

        return;
      }

      const currentHeight = solutionsPanel.getBoundingClientRect().height;

      cancelSolutionsAnimations();

      solutionsPanel.style.height = currentHeight + 'px';
      solutionsPanel.style.overflow = 'hidden';

      closeAllSections();

      if (reduceMotion) {
        solutionsPanel.hidden = true;
        resetSolutionsStyles();

        if (returnFocus && solutionsTrigger) {
          solutionsTrigger.focus();
        }

        return;
      }

      const panelAnimation = solutionsPanel.animate([{ height: currentHeight + 'px' }, { height: '0px' }], {
        duration: PANEL_DURATION,
        easing: EASING,
        fill: 'forwards',
      });

      try {
        await panelAnimation.finished;
      } catch (error) {
        return;
      }

      if (animationId !== solutionsAnimationId) return;

      solutionsPanel.style.height = '0px';
      panelAnimation.cancel();

      solutionsPanel.hidden = true;
      resetSolutionsStyles();

      if (returnFocus && solutionsTrigger) {
        solutionsTrigger.focus();
      }
    }

    function closeSolutionsImmediately() {
      if (!solutionsTrigger || !solutionsPanel) return;

      ++solutionsAnimationId;

      cancelSolutionsAnimations();
      setTopLevelTriggerState(solutionsTrigger, false);
      closeAllSections();

      solutionsPanel.hidden = true;
      resetSolutionsStyles();
    }

    function closeTopLevelMenu(trigger, returnFocus, animateMenu) {
      const panel = getTopLevelPanel(trigger);

      setTopLevelTriggerState(trigger, false);

      if (trigger === solutionsTrigger) {
        if (animateMenu) {
          animateSolutionsClose(returnFocus);
        } else {
          closeSolutionsImmediately();
        }

        return;
      }

      if (panel) {
        panel.hidden = true;
      }

      if (returnFocus) {
        trigger.focus();
      }
    }

    function closeAllTopLevelMenus(exceptTrigger) {
      topLevelTriggers.forEach(function (trigger) {
        if (trigger === exceptTrigger) return;

        closeTopLevelMenu(trigger, false, false);
      });
    }

    function closeSearch(returnFocus) {
      if (!searchTrigger || !searchPanel) return;

      searchTrigger.setAttribute('aria-expanded', 'false');

      searchTrigger.classList.remove('is-active');
      searchPanel.hidden = true;

      if (returnFocus) {
        searchTrigger.focus();
      }
    }

    function openSearch() {
      if (!searchTrigger || !searchPanel) return;

      closeAllTopLevelMenus();

      searchTrigger.setAttribute('aria-expanded', 'true');

      searchTrigger.classList.add('is-active');
      searchPanel.hidden = false;

      window.requestAnimationFrame(function () {
        if (searchInput) {
          searchInput.focus();
        }
      });
    }

    function openTopLevelMenu(trigger, moveFocusInside) {
      const panel = getTopLevelPanel(trigger);

      if (!panel) return;

      closeSearch(false);
      closeAllTopLevelMenus(trigger);

      setTopLevelTriggerState(trigger, true);

      if (trigger === solutionsTrigger) {
        animateSolutionsOpen(moveFocusInside);
        return;
      }

      panel.hidden = false;

      if (!moveFocusInside) return;

      window.requestAnimationFrame(function () {
        const firstFocusable = getFirstFocusableElement(panel);

        if (firstFocusable) {
          firstFocusable.focus();
        }
      });
    }

    topLevelTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        const isOpen = trigger.getAttribute('aria-expanded') === 'true';

        if (isOpen) {
          closeTopLevelMenu(trigger, false, true);

          return;
        }

        const openedWithKeyboard = event.detail === 0;

        openTopLevelMenu(trigger, openedWithKeyboard);
      });
    });

    sectionButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const isOpen = button.getAttribute('aria-expanded') === 'true';

        if (isOpen) {
          closeAllSections();
        } else {
          openSection(button);
        }
      });

      button.addEventListener('keydown', function (event) {
        const isOpen = button.getAttribute('aria-expanded') === 'true';

        if (event.key !== 'Tab' || event.shiftKey || !isOpen) {
          return;
        }

        const firstFocusable = getControlledPanels(button).map(getFirstFocusableElement).find(Boolean);

        if (!firstFocusable) return;

        event.preventDefault();
        firstFocusable.focus();
      });
    });

    if (searchTrigger && searchPanel) {
      searchTrigger.addEventListener('click', function () {
        const isOpen = searchTrigger.getAttribute('aria-expanded') === 'true';

        if (isOpen) {
          closeSearch(false);
        } else {
          openSearch();
        }
      });
    }

    if (searchClose) {
      searchClose.addEventListener('click', function () {
        closeSearch(true);
      });
    }

    document.addEventListener(
      'keydown',
      function (event) {
        const isEscape = event.key === 'Escape' || event.key === 'Esc';

        if (!isEscape) return;

        if (searchPanel && !searchPanel.hidden) {
          event.preventDefault();
          event.stopPropagation();

          closeSearch(true);
          return;
        }

        const openTrigger = topLevelTriggers.find(function (trigger) {
          return trigger.getAttribute('aria-expanded') === 'true';
        });

        if (!openTrigger) return;

        event.preventDefault();
        event.stopPropagation();

        closeTopLevelMenu(openTrigger, true, true);
      },
      true,
    );
  });
})();

(function () {
  /*
   * Language switcher
   */
  onReady(function () {
    'use strict';

    const switcher = document.querySelector('.nav_language-switcher');

    if (!switcher) return;

    const languageLinks = Array.from(switcher.querySelectorAll('.nav_language-link'));

    if (languageLinks.length < 2) return;

    const documentLanguage = (document.documentElement.lang || 'de').toLowerCase();

    const currentLanguage = documentLanguage.startsWith('en') ? 'en' : 'de';

    const alternateLanguage = currentLanguage === 'de' ? 'en' : 'de';

    const currentLink = languageLinks.find(function (link) {
      return link.getAttribute('lang') === currentLanguage;
    });

    const alternateLink = languageLinks.find(function (link) {
      return link.getAttribute('lang') === alternateLanguage;
    });

    if (!currentLink || !alternateLink) return;

    const currentHreflang = document.head.querySelector('link[rel="alternate"][hreflang="' + currentLanguage + '"]');

    const alternateHreflang = document.head.querySelector('link[rel="alternate"][hreflang="' + alternateLanguage + '"]');

    if (currentHreflang) {
      currentLink.href = currentHreflang.href;
    }

    if (alternateHreflang) {
      alternateLink.href = alternateHreflang.href;
    }

    currentLink.classList.add('is-active', 'is-current');

    currentLink.classList.remove('is-alternate');

    currentLink.setAttribute('role', 'button');
    currentLink.setAttribute('aria-current', 'page');
    currentLink.setAttribute('aria-expanded', 'false');
    currentLink.setAttribute('aria-controls', 'language-alternate-link');

    alternateLink.classList.remove('is-active', 'is-current');

    alternateLink.classList.add('is-alternate');
    alternateLink.removeAttribute('aria-current');
    alternateLink.id = 'language-alternate-link';

    /*
     * Aktuelle Sprache steht nach dem Globus,
     * alternative Sprache folgt als Pulldown.
     */
    switcher.append(currentLink, alternateLink);

    function openSwitcher(moveFocus) {
      currentLink.setAttribute('aria-expanded', 'true');

      alternateLink.hidden = false;
      switcher.classList.add('is-open');

      if (moveFocus) {
        window.requestAnimationFrame(function () {
          alternateLink.focus();
        });
      }
    }

    function closeSwitcher(returnFocus) {
      currentLink.setAttribute('aria-expanded', 'false');

      switcher.classList.remove('is-open');
      alternateLink.hidden = true;

      if (returnFocus) {
        currentLink.focus();
      }
    }

    currentLink.addEventListener('click', function (event) {
      event.preventDefault();

      const isOpen = currentLink.getAttribute('aria-expanded') === 'true';

      if (isOpen) {
        closeSwitcher(false);
      } else {
        openSwitcher(event.detail === 0);
      }
    });

    currentLink.addEventListener('keydown', function (event) {
      if (event.key !== ' ' && event.key !== 'Enter' && event.key !== 'ArrowDown') {
        return;
      }

      event.preventDefault();
      openSwitcher(true);
    });

    document.addEventListener('click', function (event) {
      if (switcher.contains(event.target)) return;

      closeSwitcher(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' && event.key !== 'Esc') {
        return;
      }

      if (currentLink.getAttribute('aria-expanded') !== 'true') {
        return;
      }

      event.preventDefault();
      closeSwitcher(true);
    });

    switcher.addEventListener('focusout', function () {
      window.requestAnimationFrame(function () {
        if (!switcher.contains(document.activeElement)) {
          closeSwitcher(false);
        }
      });
    });

    /*
     * Verhindert, dass EN beim Laden kurz sichtbar bleibt.
     */
    closeSwitcher(false);
  });
})();

(function () {
  /*
   * Client und Iso Tool-Tip
   */
  window.Webflow = window.Webflow || [];

  window.Webflow.push(function () {
    'use strict';

    const STYLE_ID = 'client-logo-tooltip-styles';
    const WRAPPER_SELECTOR = '.uui-logos01_wrapper';
    const IMAGE_SELECTOR = '.uui-logos01_logo';
    const TOOLTIP_SELECTOR = '.clinet-logo-iso-text';

    /*
     * Tooltip-Styles einmalig einfügen.
     */
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;

      style.textContent = `
        ${WRAPPER_SELECTOR} {
          position: relative;
        }

        ${WRAPPER_SELECTOR} ${TOOLTIP_SELECTOR} {
          position: absolute;
          top: -10px;
          left: 50%;
          bottom: calc(100% + 10px);
          z-index: 10;
          white-space: nowrap;
          
          background-color: #ffffff;
          
          pointer-events: none;

          opacity: 0;
          visibility: hidden;
          transform: translateX(-50%) scale(0.88);
          transform-origin: center bottom;

          transition:
            opacity 180ms ease-in-out,
            transform 180ms ease-in-out,
            visibility 180ms ease-in-out;
        }

        ${WRAPPER_SELECTOR}.is-tooltip-visible ${TOOLTIP_SELECTOR} {
          opacity: 1;
          visibility: visible;
          transform: translateX(-50%) scale(1);
        }

        @media (prefers-reduced-motion: reduce) {
          ${WRAPPER_SELECTOR} ${TOOLTIP_SELECTOR} {
            transition: none;
          }
        }
      `;

      document.head.appendChild(style);
    }

    /*
     * Alle Logo-Tooltips initialisieren.
     */
    document.querySelectorAll(WRAPPER_SELECTOR).forEach(function (wrapper, index) {
      const image = wrapper.querySelector(IMAGE_SELECTOR);
      const tooltip = wrapper.querySelector(TOOLTIP_SELECTOR);

      if (!image || !tooltip) return;

      const tooltipId = `client-logo-tooltip-${index + 1}`;

      tooltip.id = tooltipId;
      tooltip.setAttribute('role', 'tooltip');

      wrapper.setAttribute('tabindex', '0');
      wrapper.setAttribute('aria-describedby', tooltipId);

      function showTooltip() {
        wrapper.classList.add('is-tooltip-visible');
      }

      function hideTooltip() {
        wrapper.classList.remove('is-tooltip-visible');
      }

      image.addEventListener('mouseenter', showTooltip);
      image.addEventListener('mouseleave', hideTooltip);

      wrapper.addEventListener('focus', showTooltip);
      wrapper.addEventListener('blur', hideTooltip);

      wrapper.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          hideTooltip();
          wrapper.blur();
        }
      });
    });
  });
})();

/* =========================================================
   Case Data Counter – animiert Zahl UND Text aus counter-data
   - Zahl am Wortanfang zählt hoch (de-DE, Dezimalen/Tausenderpunkt wie eingegeben)
   - Text "entschlüsselt" sich (Standard) oder tippt sich ein (counter-effect="type")
   - counter-duration="ms" optional (Standard 1600)
   - Screenreader lesen nur den Endwert; prefers-reduced-motion -> sofort Endwert
   ========================================================= */
(function () {
  "use strict";

  var DEFAULT_DURATION = 1600;
  var SCRAMBLE_TICK = 50;
  var UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var LOWER = "abcdefghijklmnopqrstuvwxyz";
  var DIGITS = "0123456789";
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Parsing ---------- */
  var NUM_RE = /(^|[^0-9A-Za-zÄÖÜäöüß])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)/;

  function parse(raw) {
    var m = raw.match(NUM_RE);
    if (!m) return { prefix: raw, suffix: "", value: null };
    var num = m[2];
    var start = m.index + m[1].length;
    return {
      prefix: raw.slice(0, start),
      suffix: raw.slice(start + num.length),
      value: parseFloat(num.replace(/\./g, "").replace(",", ".")),
      decimals: num.indexOf(",") !== -1 ? num.split(",")[1].length : 0,
      grouped: num.indexOf(".") !== -1
    };
  }

  function formatNumber(v, p) {
    return v.toLocaleString("de-DE", {
      minimumFractionDigits: p.decimals,
      maximumFractionDigits: p.decimals,
      useGrouping: p.grouped
    });
  }

  /* ---------- Text-Effekte ---------- */
  function randomLike(ch) {
    var set = /[0-9]/.test(ch) ? DIGITS :
      /[A-ZÄÖÜ]/.test(ch) ? UPPER :
      /[a-zäöüß]/.test(ch) ? LOWER : null;
    return set ? set.charAt(Math.floor(Math.random() * set.length)) : ch;
  }

  function textFrame(text, offset, revealed, effect) {
    var out = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (offset + i < revealed || /\s/.test(ch)) out += ch;
      else if (effect !== "type") out += randomLike(ch);
    }
    return out;
  }

  /* ---------- Setup (idempotent: überspringt bereits initialisierte Elemente) ---------- */
  function prepare(el) {
    if (el.classList.contains("is-counter-ready")) return null;
    var raw = (el.getAttribute("counter-data") || "").replace(/\s+/g, " ").trim();
    if (!raw) return null;

    var final = document.createElement("span");
    final.className = "counter-final";
    final.textContent = raw;
    el.textContent = "";
    el.appendChild(final);

    if (reduceMotion) {
      el.classList.add("is-counter-ready", "is-counter-done");
      return null;
    }

    var anim = document.createElement("span");
    anim.className = "counter-anim";
    anim.setAttribute("aria-hidden", "true");
    el.appendChild(anim);
    el.classList.add("is-counter-ready");

    var state = {
      el: el,
      anim: anim,
      raw: raw,
      parts: parse(raw),
      effect: el.getAttribute("counter-effect") || "scramble",
      duration: parseInt(el.getAttribute("counter-duration"), 10) || DEFAULT_DURATION,
      lastTick: -1,
      lastRevealed: -1,
      cache: ["", ""]
    };
    render(state, 0, 0);
    return state;
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function render(s, progress, elapsed) {
    var p = s.parts;
    var textLen = p.prefix.length + p.suffix.length;
    var revealed = Math.floor(progress * textLen);
    var tick = Math.floor(elapsed / SCRAMBLE_TICK);
    if (tick !== s.lastTick || revealed !== s.lastRevealed) {
      s.lastTick = tick;
      s.lastRevealed = revealed;
      s.cache = [
        textFrame(p.prefix, 0, revealed, s.effect),
        textFrame(p.suffix, p.prefix.length, revealed, s.effect)
      ];
    }
    var numOut = p.value === null ? "" : formatNumber(p.value * progress, p);
    s.anim.textContent = s.cache[0] + numOut + s.cache[1];
  }

  function run(s) {
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var elapsed = now - start;
      var t = Math.min(elapsed / s.duration, 1);
      render(s, easeOutCubic(t), elapsed);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        s.anim.parentNode.removeChild(s.anim);
        s.el.classList.add("is-counter-done");
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Initialisierung für einen optionalen scope ---------- */
  function initCounters(scope) {
    var root = scope || document;
    var els = Array.prototype.filter.call(
      root.querySelectorAll("[counter-data]"),
      function (el) { return !el.classList.contains("is-counter-ready"); }
    );
    if (!els.length) return;

    var states = els.map(prepare).filter(Boolean);
    if (!states.length) return;

    if (!("IntersectionObserver" in window)) {
      states.forEach(run);
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        states.forEach(function (s) { if (s.el === entry.target) run(s); });
      });
    }, { threshold: 0.5 });

    states.forEach(function (s) { io.observe(s.el); });
  }

  window._oediv = window._oediv || {};
  window._oediv.initCounters = initCounters;

  onReady(function () { initCounters(document); });
})();

(function () {
  window.Webflow = window.Webflow || [];

  window.Webflow.push(function () {
    "use strict";

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* Gewollte Seitenabstände des Edge-Sliders – unabhängig von anderen
       Containern, auf jeder Seite identisch. */
    var SLIDER_SIDE_GUTTER = "5%"; // Abstand links & rechts ("5%" oder z.B. "64px")
    var SLIDER_MAX_WIDTH = 0;      // 0 = kein Limit; sonst px (zentriert auf breiten Screens)

    function getReferenceContainer() {
      var pageWidth = document.documentElement.clientWidth;
      var g = /%\s*$/.test(SLIDER_SIDE_GUTTER)
        ? pageWidth * (parseFloat(SLIDER_SIDE_GUTTER) / 100)
        : parseFloat(SLIDER_SIDE_GUTTER) || 0;

      var width = Math.max(0, pageWidth - 2 * g);
      if (SLIDER_MAX_WIDTH && width > SLIDER_MAX_WIDTH) width = SLIDER_MAX_WIDTH;

      var left = Math.round((pageWidth - width) / 2);
      var rect = { left: left, right: left + width, width: width,
                   top: 0, bottom: 0, height: 1 };
      return { getBoundingClientRect: function () { return rect; } };
    }

    document.querySelectorAll(".std-slider").forEach(function (slider) {
      const layout = slider.dataset.sliderLayout || "contained";

      const sliderContainer = slider.closest(".udesly-container.is-slider");
      const viewport = slider.querySelector(".std-slider-viewport");
      const track = slider.querySelector(".std-slider-track");
      let slides = Array.from(slider.querySelectorAll(".std-slider-slide"));
      const prev = slider.querySelector("[data-slider-prev]");
      const next = slider.querySelector("[data-slider-next]");

      if (!viewport || !track || !slides.length || !prev || !next) {
        return;
      }

      const move = Math.max(1, parseInt(slider.dataset.sliderMove, 10) || 1);

      const autoSlideValue =
        slider.getAttribute("auto-slide") || slider.dataset.sliderAuto;

      const autoSlideEnabled = autoSlideValue === "true";

      const autoSlideInterval = Math.max(
        1000,
        parseInt(
          slider.getAttribute("auto-slide-interval") ||
            slider.dataset.sliderInterval,
          10
        ) || 5000
      );

      /* ----------------------------------------------------------------
       * Feintuning für das Drag-Gefühl
       * ---------------------------------------------------------------- */
      const RELEASE_PROJECTION = 120;   // ms Nachlauf der Geschwindigkeit (größer = mehr "Throw")
      const COMMIT_THRESHOLD = 0.15;    // Anteil einer Slide bis zum Wechsel (kleiner = früher)
      const IDLE_VELOCITY_RESET = 80;   // ms – stand der Finger länger, gilt es nicht als Flick
      const RELEASE_MIN_DURATION = 280; // ms
      const RELEASE_MAX_DURATION = 600; // ms
      const AXIS_LOCK = 6;              // px bis die Wischrichtung feststeht
      const EDGE_RESISTANCE = 0.3;      // Rubber-Band jenseits der Ränder (0 = hart, 1 = kein Widerstand)

      /* Bewegungszustand (alles in px, "offset" = wie weit nach links geschoben) */
      let offset = 0;
      let step = 0;

      let animationFrame = null;
      let dragFrame = null;
      let pendingOffset = null;
      let resizeFrame;
      let autoSlideTimer;
      let wheelIdleTimer;

      let isHovered = false;
      let isFocused = false;
      let isDragging = false;
      let dragMoved = false;
      let dragAxis = null;

      let dragStartX = 0;
      let dragStartY = 0;
      let dragStartOffset = 0;

      let velocity = 0;      // px/ms im Offset-Raum
      let lastOffset = 0;
      let lastMoveTime = 0;

      let suppressClick = false;
      let lastTouchTime = 0;

      /* ----------------------------------------------------------------
       * Nativen Scroll abschalten – die gesamte Bewegung läuft jetzt
       * GPU-kompositiert über transform. Das ist die eigentliche
       * Ursache für flüssiges vs. hakeliges Verhalten.
       * ---------------------------------------------------------------- */
      viewport.style.overflow = "hidden";
      viewport.style.scrollSnapType = "none";
      viewport.style.scrollBehavior = "auto";
      viewport.style.cursor = "grab";
      viewport.style.touchAction = "pan-y"; // vertikales Scrollen bleibt dem Browser

      track.style.willChange = "transform";
      track.style.transform = "translate3d(0, 0, 0)";
      track.style.backfaceVisibility = "hidden";

      slides.forEach(function (slide) {
        slide.querySelectorAll("img").forEach(function (image) {
          image.setAttribute("draggable", "false");
          image.style.webkitUserDrag = "none";
        });
      });

      function clamp(value, min, max) {
        return Math.max(min, Math.min(value, max));
      }

      function getVisibleSlides() {
        const width = window.innerWidth;
        let value;

        if (width >= 1600) {
          value =
            slider.dataset.sliderLargeDesktop || slider.dataset.sliderDesktop;
        } else if (width >= 1280) {
          value =
            slider.dataset.sliderDesktop || slider.dataset.sliderLargeDesktop;
        } else if (width >= 992) {
          value =
            slider.dataset.sliderLaptop ||
            slider.dataset.sliderTablet ||
            slider.dataset.sliderDesktop;
        } else if (width >= 768) {
          value = slider.dataset.sliderTablet || slider.dataset.sliderLaptop;
        } else if (width >= 480) {
          value = slider.dataset.sliderLandscape;
        } else {
          value = slider.dataset.sliderPortrait;
        }

        return Math.max(1, parseFloat(value) || 1);
      }

      /*
       * Transform ist layout-neutral, daher bleibt scrollWidth stabil,
       * egal wie weit der Track geschoben ist.
       */
      function getMaxOffset() {
        return Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      }

      function applyTransform() {
        track.style.transform = "translate3d(" + -offset + "px, 0, 0)";
      }

      function setOffset(value) {
        offset = value;
        applyTransform();
      }

      function updateButtons() {
        const maxOffset = getMaxOffset();

        prev.disabled = offset <= 2;
        next.disabled = maxOffset <= 2 || offset >= maxOffset - 2;
      }

      function cancelAnimation() {
        if (!animationFrame) return;
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }

      /*
       * Zentrale Bewegungs-Animation.
       *
       * ease === "out": startet mit der Wischgeschwindigkeit und läuft
       *   sanft aus (easeOutCubic). Fürs Loslassen => kein Bruch, gleitet.
       *
       * ease === "inOut": weiches Ein-/Aus aus dem Stand.
       *   Für Buttons, Tastatur und Auto-Slide.
       */
      function animateTo(targetOffset, options) {
        cancelAnimation();

        const settings = options || {};
        const ease = settings.ease || "inOut";
        const releaseVelocity = settings.velocity || 0;

        const start = offset;
        const target = clamp(targetOffset, 0, getMaxOffset());
        const distance = target - start;

        if (reducedMotion.matches || Math.abs(distance) < 0.5) {
          setOffset(target);
          updateButtons();
          return;
        }

        let duration;

        if (ease === "out") {
          /*
           * easeOutCubic hat am Start die Steigung 3:
           * v0 = 3 * distance / duration  =>  duration = 3 * distance / v0.
           * Dadurch setzt die Animation die Fingergeschwindigkeit nahtlos fort.
           */
          const speed = Math.abs(releaseVelocity);
          duration =
            speed > 0.01
              ? clamp(
                  (Math.abs(distance) * 3) / speed,
                  RELEASE_MIN_DURATION,
                  RELEASE_MAX_DURATION
                )
              : 460;
        } else {
          duration = 460;
        }

        let startTime = null;

        function frame(time) {
          if (startTime === null) startTime = time;

          const progress = Math.min(1, (time - startTime) / duration);

          let eased;

          if (ease === "out") {
            eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
          } else {
            eased =
              progress < 0.5
                ? 2 * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 2) / 2; // easeInOutQuad
          }

          setOffset(start + distance * eased);

          if (progress < 1) {
            animationFrame = requestAnimationFrame(frame);
          } else {
            animationFrame = null;
            setOffset(target);
            updateButtons();
          }
        }

        animationFrame = requestAnimationFrame(frame);
      }

      function moveSlider(direction) {
        if (!step) return;

        const currentIndex = Math.round(offset / step);

        animateTo((currentIndex + direction * move) * step, { ease: "inOut" });
      }

      function layoutSlider() {
        cancelAnimation();

        const pageWidth = document.documentElement.clientWidth;

        const oldIndex = step ? Math.round(offset / step) : 0;

        let viewportWidth;

        if (layout === "edge") {
          const referenceContainer = getReferenceContainer();

          let rightBuffer = pageWidth * 0.05;

          if (referenceContainer && sliderContainer) {
            const referenceRect = referenceContainer.getBoundingClientRect();

            rightBuffer = Math.max(0, pageWidth - referenceRect.right);

            sliderContainer.style.setProperty(
              "--std-slider-container-left",
              referenceRect.left + "px"
            );

            sliderContainer.style.setProperty(
              "--std-slider-container-width",
              referenceRect.width + "px"
            );
          }

          const viewportLeft = viewport.getBoundingClientRect().left;

          viewportWidth = Math.max(0, pageWidth - viewportLeft);

          slider.style.setProperty(
            "--std-slider-viewport-width",
            viewportWidth + "px"
          );

          slider.style.setProperty(
            "--std-slider-end-buffer",
            rightBuffer + "px"
          );
        } else {
          slider.style.setProperty("--std-slider-viewport-width", "100%");
          slider.style.setProperty("--std-slider-end-buffer", "0px");

          viewportWidth = viewport.clientWidth;
        }

        const visibleSlides = getVisibleSlides();

        const trackStyles = window.getComputedStyle(track);

        const gap =
          parseFloat(trackStyles.columnGap || trackStyles.gap) || 0;

        const slideWidth = Math.max(
          1,
          (viewportWidth - gap * (visibleSlides - 1)) / visibleSlides
        );

        const slideSize = slideWidth + "px";

        slider.style.setProperty("--std-slider-slide-width", slideSize);

        slides.forEach(function (slide) {
          slide.style.setProperty("flex", "0 0 " + slideSize);
          slide.style.setProperty("width", slideSize);
          slide.style.setProperty("max-width", slideSize);
        });

        step = slideWidth + gap;

        setOffset(clamp(oldIndex * step, 0, getMaxOffset()));

        updateButtons();
        restartAutoSlide();
      }

      /* ---------------- Auto-Slide ---------------- */

      function clearAutoSlide() {
        window.clearTimeout(autoSlideTimer);
        autoSlideTimer = null;
      }

      function autoSlideIsPaused() {
        return (
          reducedMotion.matches ||
          isHovered ||
          isFocused ||
          isDragging ||
          document.hidden ||
          getMaxOffset() <= 2
        );
      }

      function scheduleAutoSlide() {
        clearAutoSlide();

        if (!autoSlideEnabled || autoSlideIsPaused()) {
          return;
        }

        autoSlideTimer = window.setTimeout(runAutoSlide, autoSlideInterval);
      }

      function restartAutoSlide() {
        clearAutoSlide();
        scheduleAutoSlide();
      }

      function runAutoSlide() {
        if (autoSlideIsPaused()) return;

        if (offset >= getMaxOffset() - 2) {
          animateTo(0, { ease: "inOut" });
        } else {
          moveSlider(1);
        }

        scheduleAutoSlide();
      }

      /* ---------------- Drag-Mechanik (transform-basiert) ---------------- */

      function requestDragRender(value) {
        pendingOffset = value;

        if (!dragFrame) {
          dragFrame = requestAnimationFrame(function () {
            dragFrame = null;

            if (pendingOffset === null) return;

            setOffset(pendingOffset);
            pendingOffset = null;
          });
        }
      }

      function cancelDragRender() {
        if (dragFrame) {
          cancelAnimationFrame(dragFrame);
          dragFrame = null;
        }

        if (pendingOffset !== null) {
          setOffset(pendingOffset);
          pendingOffset = null;
        }
      }

      function startDragging(x, y) {
        cancelAnimation();
        cancelDragRender();
        clearAutoSlide();

        isDragging = true;
        dragMoved = false;
        dragAxis = null;

        dragStartX = x;
        dragStartY = y;
        dragStartOffset = offset;

        velocity = 0;
        lastOffset = offset;
        lastMoveTime = performance.now();

        viewport.style.cursor = "grabbing";
        document.documentElement.style.userSelect = "none";

        slider.classList.add("is-dragging");
      }

      function moveDragging(x, y, event) {
        if (!isDragging) return;

        const differenceX = x - dragStartX;
        const differenceY = y - dragStartY;

        if (!dragAxis) {
          if (Math.max(Math.abs(differenceX), Math.abs(differenceY)) < AXIS_LOCK) {
            return;
          }

          if (Math.abs(differenceX) > Math.abs(differenceY)) {
            dragAxis = "horizontal";

            // Ohne Sprung starten: aktueller Punkt wird zum Nullpunkt
            dragStartX = x;
            dragStartOffset = offset;
            lastOffset = offset;
            lastMoveTime = performance.now();
          } else {
            // Vertikal: Drag verwerfen, Seite scrollt normal weiter.
            dragAxis = "vertical";
            isDragging = false;

            slider.classList.remove("is-dragging");
            viewport.style.cursor = "grab";
            document.documentElement.style.removeProperty("user-select");

            return;
          }
        }

        if (dragAxis !== "horizontal") return;

        dragMoved = true;

        if (event.cancelable) {
          event.preventDefault();
        }

        const maxOffset = getMaxOffset();

        let raw = dragStartOffset - (x - dragStartX);

        // Sanfter Widerstand jenseits der Ränder (Rubber-Band).
        if (raw < 0) {
          raw = raw * EDGE_RESISTANCE;
        } else if (raw > maxOffset) {
          raw = maxOffset + (raw - maxOffset) * EDGE_RESISTANCE;
        }

        // Geschwindigkeit glätten (Low-Pass) für stabile Flick-Erkennung.
        const now = performance.now();
        const elapsed = now - lastMoveTime;

        if (elapsed > 0) {
          const instantaneous = (raw - lastOffset) / elapsed;
          velocity = velocity * 0.6 + instantaneous * 0.4;
          lastOffset = raw;
          lastMoveTime = now;
        }

        requestDragRender(raw);
      }

      function settleDrag() {
        if (!step) {
          updateButtons();
          return;
        }

        const maxOffset = getMaxOffset();

        // Finger vor dem Loslassen kurz still? Dann kein Flick.
        if (performance.now() - lastMoveTime > IDLE_VELOCITY_RESET) {
          velocity = 0;
        }

        const clampedOffset = clamp(offset, 0, maxOffset);
        const startIndex = Math.round(dragStartOffset / step);

        // Momentum-Projektion aus der Restgeschwindigkeit.
        const projected = clampedOffset + velocity * RELEASE_PROJECTION;

        let targetIndex = Math.round(projected / step);

        // Kleine Schwelle: schon ein leichtes Ziehen wechselt die Slide.
        const moved = clampedOffset / step - startIndex;

        if (targetIndex === startIndex && Math.abs(moved) > COMMIT_THRESHOLD) {
          targetIndex = startIndex + (moved > 0 ? 1 : -1);
        }

        targetIndex = Math.max(0, targetIndex);

        animateTo(targetIndex * step, { ease: "out", velocity: velocity });
      }

      function finishDragging(shouldSettle) {
        if (!isDragging) return;

        cancelDragRender();

        const wasHorizontalDrag = dragMoved && dragAxis === "horizontal";

        isDragging = false;

        slider.classList.remove("is-dragging");
        viewport.style.cursor = "grab";
        document.documentElement.style.removeProperty("user-select");

        if (wasHorizontalDrag) {
          suppressClick = true;

          window.setTimeout(function () {
            suppressClick = false;
          }, 120);

          if (shouldSettle) {
            settleDrag();
          } else {
            animateTo(clamp(offset, 0, getMaxOffset()), {
              ease: "out",
              velocity: velocity
            });
          }
        } else {
          updateButtons();
        }

        dragAxis = null;
        restartAutoSlide();
      }

      /* ---------------- Events ---------------- */

      prev.addEventListener("click", function () {
        moveSlider(-1);
        restartAutoSlide();
      });

      next.addEventListener("click", function () {
        moveSlider(1);
        restartAutoSlide();
      });

      // Desktop: Maus-Drag über Window-Events (auch außerhalb des Sliders).
      viewport.addEventListener("mousedown", function (event) {
        if (Date.now() - lastTouchTime < 700) {
          return;
        }

        if (event.button !== 0) return;

        if (
          event.target.closest(
            'button, input, select, textarea, [contenteditable="true"]'
          )
        ) {
          return;
        }

        event.preventDefault();
        startDragging(event.clientX, event.clientY);
      });

      window.addEventListener("mousemove", function (event) {
        moveDragging(event.clientX, event.clientY, event);
      });

      window.addEventListener("mouseup", function () {
        finishDragging(true);
      });

      window.addEventListener("blur", function () {
        finishDragging(false);
      });

      // Mobile: eigene Touch-Mechanik.
      viewport.addEventListener(
        "touchstart",
        function (event) {
          if (event.touches.length !== 1) return;

          if (
            event.target.closest(
              'button, input, select, textarea, [contenteditable="true"]'
            )
          ) {
            return;
          }

          lastTouchTime = Date.now();

          const touch = event.touches[0];
          startDragging(touch.clientX, touch.clientY);
        },
        { passive: true }
      );

      viewport.addEventListener(
        "touchmove",
        function (event) {
          if (!isDragging || event.touches.length !== 1) return;

          const touch = event.touches[0];
          moveDragging(touch.clientX, touch.clientY, event);
        },
        { passive: false }
      );

      viewport.addEventListener("touchend", function () {
        finishDragging(true);
      });

      viewport.addEventListener("touchcancel", function () {
        finishDragging(false);
      });

      viewport.addEventListener(
        "click",
        function (event) {
          if (!suppressClick) return;

          event.preventDefault();
          event.stopImmediatePropagation();
        },
        true
      );

      viewport.addEventListener("dragstart", function (event) {
        event.preventDefault();
      });

      // Trackpad: nur bei horizontaler Absicht übernehmen, sonst Seite scrollen.
      viewport.addEventListener(
        "wheel",
        function (event) {
          if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
            return;
          }

          event.preventDefault();

          cancelAnimation();
          clearAutoSlide();

          setOffset(clamp(offset + event.deltaX, 0, getMaxOffset()));
          updateButtons();

          window.clearTimeout(wheelIdleTimer);

          wheelIdleTimer = window.setTimeout(function () {
            if (step) {
              animateTo(Math.round(offset / step) * step, {
                ease: "out",
                velocity: 0
              });
            }
            restartAutoSlide();
          }, 90);
        },
        { passive: false }
      );

      viewport.addEventListener("mouseenter", function () {
        isHovered = true;
        clearAutoSlide();
      });

      viewport.addEventListener("mouseleave", function () {
        isHovered = false;
        scheduleAutoSlide();
      });

      slider.addEventListener("focusin", function (event) {
        isFocused = true;
        clearAutoSlide();

        // Fokussierte Slide bei Tastaturnavigation ins Sichtfeld holen.
        if (step && !isDragging) {
          const slide = event.target.closest(".std-slider-slide");
          const index = slide ? slides.indexOf(slide) : -1;

          if (index >= 0) {
            const targetLeft = index * step;
            const visibleRight = offset + viewport.clientWidth - 10;

            if (targetLeft < offset || targetLeft > visibleRight) {
              animateTo(clamp(targetLeft, 0, getMaxOffset()), {
                ease: "inOut"
              });
            }
          }
        }
      });

      slider.addEventListener("focusout", function (event) {
        if (event.relatedTarget && slider.contains(event.relatedTarget)) {
          return;
        }

        isFocused = false;
        scheduleAutoSlide();
      });

      viewport.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          moveSlider(-1);
          restartAutoSlide();
        }

        if (event.key === "ArrowRight") {
          event.preventDefault();
          moveSlider(1);
          restartAutoSlide();
        }
      });

      window.addEventListener("resize", function () {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(layoutSlider);
      });

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          cancelAnimation();
          clearAutoSlide();
        } else {
          scheduleAutoSlide();
        }
      });

      reducedMotion.addEventListener("change", function () {
        cancelAnimation();
        restartAutoSlide();
      });

      /* Neue Karten nachgeladen: Slides neu zählen + Layout neu berechnen */
      function refreshSlider() {
        slides = Array.from(slider.querySelectorAll(".std-slider-slide"));
        slides.forEach(function (slide) {
          slide.querySelectorAll("img").forEach(function (image) {
            image.setAttribute("draggable", "false");
            image.style.webkitUserDrag = "none";
          });
        });
        layoutSlider();
      }

      slider._oedivRefresh = refreshSlider;
      layoutSlider();
    });
  });
})();

(function () {
  window.Webflow = window.Webflow || [];

  window.Webflow.push(function () {
    'use strict';

    const duration = 280;
    const easing = 'ease-in-out';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('.faq-gridbox').forEach(function (box, index) {
      const title = box.querySelector('.faq-gridbox-title-wrapper');

      const content = box.querySelector('.faq-gridbox-content-wrapper');

      if (!title || !content) return;

      const contentId = content.id || 'faq-grid-content-' + (index + 1);

      const titleId = title.id || 'faq-grid-title-' + (index + 1);

      content.id = contentId;
      title.id = titleId;

      /*
       * Beide Wrapper liegen in derselben Grid-Zelle.
       * Trotzdem bleiben beide im Layout und die größere
       * Höhe bestimmt automatisch die Höhe der Box.
       */
      box.style.display = 'grid';

      title.style.gridArea = '1 / 1';
      content.style.gridArea = '1 / 1';

      title.style.zIndex = '1';
      content.style.zIndex = '2';

      title.style.cursor = 'pointer';
      content.style.cursor = 'pointer';

      if (!reducedMotion) {
        const transition = 'opacity ' + duration + 'ms ' + easing + ', transform ' + duration + 'ms ' + easing;

        title.style.transition = transition;
        content.style.transition = transition;
      }

      title.setAttribute('role', 'button');
      title.setAttribute('tabindex', '0');
      title.setAttribute('aria-controls', contentId);
      title.setAttribute('aria-expanded', 'false');

      content.setAttribute('role', 'region');
      content.setAttribute('aria-labelledby', titleId);

      function setOpen(open) {
        box.classList.toggle('is-open', open);

        title.setAttribute('aria-expanded', String(open));

        content.setAttribute('aria-hidden', String(!open));

        content.inert = !open;

        title.style.opacity = open ? '0' : '1';
        title.style.transform = open ? 'translateY(-12px)' : 'translateY(0)';
        title.style.pointerEvents = open ? 'none' : 'auto';

        content.style.opacity = open ? '1' : '0';
        content.style.transform = open ? 'translateY(0)' : 'translateY(12px)';
        content.style.pointerEvents = open ? 'auto' : 'none';
      }

      function toggle() {
        const isOpen = title.getAttribute('aria-expanded') === 'true';

        setOpen(!isOpen);
      }

      setOpen(false);

      title.addEventListener('click', toggle);

      title.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggle();
        }
      });

      content.addEventListener('click', function (event) {
        if (event.target.closest('a, button, input, select, textarea, label')) {
          return;
        }

        setOpen(false);
      });

      content.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          title.focus();
        }
      });
    });
  });
})();

(function () {
  /*
   * Paralax Effect
   */
  window.Webflow = window.Webflow || [];

  window.Webflow.push(function () {
    'use strict';

    const PARALLAX_EXTRA = 0.3;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) return;

    const items = Array.from(document.querySelectorAll('.fullbody-section-image-wrapper.is-paralax'))
      .map(function (wrapper) {
        const image = wrapper.querySelector('.fullbody-image');

        if (!image) return null;

        wrapper.style.overflow = 'hidden';

        image.style.position = 'absolute';
        image.style.top = -(PARALLAX_EXTRA / 2) * 100 + '%';
        image.style.left = '0';
        image.style.width = '100%';
        image.style.height = (1 + PARALLAX_EXTRA) * 100 + '%';
        image.style.maxWidth = 'none';
        image.style.objectFit = 'cover';
        image.style.willChange = 'transform';

        return {
          wrapper: wrapper,
          image: image,
        };
      })
      .filter(Boolean);

    if (!items.length) return;

    let ticking = false;

    function updateParallax() {
      const viewportHeight = window.innerHeight;

      items.forEach(function (item) {
        const rect = item.wrapper.getBoundingClientRect();

        if (rect.bottom < 0 || rect.top > viewportHeight) {
          return;
        }

        const scrollProgress = (viewportHeight - rect.top) / (viewportHeight + rect.height);

        const limitedProgress = Math.max(0, Math.min(1, scrollProgress));

        const movement = (limitedProgress - 0.5) * rect.height * PARALLAX_EXTRA;

        item.image.style.transform = 'translate3d(0, ' + movement + 'px, 0)';
      });

      ticking = false;
    }

    function requestUpdate() {
      if (ticking) return;

      ticking = true;
      requestAnimationFrame(updateParallax);
    }

    var parallaxMobile = window.matchMedia('(max-width: 767px)');

    function applyParallaxMode() {
      if (parallaxMobile.matches) {
        items.forEach(function (item) {
          item.wrapper.style.overflow = '';
          item.image.style.position = '';
          item.image.style.top = '';
          item.image.style.left = '';
          item.image.style.width = '';
          item.image.style.height = '';
          item.image.style.maxWidth = '';
          item.image.style.objectFit = '';
          item.image.style.willChange = '';
          item.image.style.transform = '';
        });
      } else {
        items.forEach(function (item) {
          item.wrapper.style.overflow = 'hidden';
          item.image.style.position = 'absolute';
          item.image.style.top = -(PARALLAX_EXTRA / 2) * 100 + '%';
          item.image.style.left = '0';
          item.image.style.width = '100%';
          item.image.style.height = (1 + PARALLAX_EXTRA) * 100 + '%';
          item.image.style.maxWidth = 'none';
          item.image.style.objectFit = 'cover';
          item.image.style.willChange = 'transform';
        });
        updateParallax();
      }
    }

    function requestUpdateGuarded() {
      if (parallaxMobile.matches) return;
      requestUpdate();
    }

    parallaxMobile.addEventListener('change', applyParallaxMode);
    window.addEventListener('scroll', requestUpdateGuarded, { passive: true });
    window.addEventListener('resize', function () {
      applyParallaxMode();
      requestUpdateGuarded();
    });

    applyParallaxMode();
  });
})();

  /*
   * Mega Menu – Ergänzungen
   * 1) Klick außerhalb schließt das offene Menü
   * 2) Shift+Tab führt exakt den Tab-Weg zurück (erster Panel-Link -> Auslöse-Button)
   */
  (function () {
    onReady(function () {
      "use strict";

      var megaNav = document.querySelector('[data-mega-nav="true"]');
      if (!megaNav) return;

      var triggers = Array.from(
        megaNav.querySelectorAll(".nav_menu-trigger[data-mega-trigger]")
      );

      var solutionsPanel = document.getElementById("mega-loesungen");

      var sectionButtons = solutionsPanel
        ? Array.from(solutionsPanel.querySelectorAll("button[data-mega-section]"))
        : [];

      /* ---- 1) Klick außerhalb schließt das offene Menü ---- */
      document.addEventListener("click", function (event) {
        // Klicks innerhalb der Navigation (inkl. Panels) ignorieren
        if (megaNav.contains(event.target)) return;

        var openTrigger = triggers.find(function (trigger) {
          return trigger.getAttribute("aria-expanded") === "true";
        });

        // Bestehende Schließ-Logik des Triggers wiederverwenden (inkl. Animation)
        if (openTrigger) openTrigger.click();
      });

      /* ---- 2) Shift+Tab: sauberer Rückweg zum Auslöse-Button ---- */
      function getFirstFocusable(container) {
        if (!container) return null;
        return container.querySelector(
          [
            'a[href]:not([tabindex="-1"])',
            'button:not([disabled]):not([tabindex="-1"])',
            'input:not([disabled]):not([tabindex="-1"])',
            '[tabindex]:not([tabindex="-1"])'
          ].join(",")
        );
      }

      sectionButtons.forEach(function (button) {
        var panelIds = (button.getAttribute("aria-controls") || "")
          .split(/\s+/)
          .filter(Boolean);

        var panels = panelIds
          .map(function (id) {
            return document.getElementById(id);
          })
          .filter(Boolean);

        function firstFocusableAcrossPanels() {
          for (var i = 0; i < panels.length; i++) {
            var el = getFirstFocusable(panels[i]);
            if (el) return el;
          }
          return null;
        }

        panels.forEach(function (panel) {
          panel.addEventListener("keydown", function (event) {
            if (event.key !== "Tab" || !event.shiftKey) return;
            if (button.getAttribute("aria-expanded") !== "true") return;

            // Nur beim ersten Element des Panels zurück auf den Button springen.
            // Alle weiteren Rückwärts-Schritte laufen bereits natürlich in
            // DOM-Reihenfolge und spiegeln damit den Hin-Weg.
            if (event.target !== firstFocusableAcrossPanels()) return;

            event.preventDefault();
            button.focus();
          });
        });
      });
    });
  })();

  /*
   * Logo Trust Slider – getaktetes Endlos-Marquee, from scratch
   * - alle 3s eine .logo-trust-slide nach links (ease-in-out 250ms)
   * - nahtloser Loop über Klone + Offset-Wrap
   * - Pause bei Hover/Drag, geschmeidiger Drag mit Einrasten
   * - Gradienten übernehmen die Hintergrundfarbe der Eltern-.udesly-section
   * - Slide-Breite kommt aus dem Webflow-CSS (wird nur gelesen)
   */
  (function () {
    onReady(function () {
      "use strict";

      /* ---- Feintuning ---- */
      var AUTO_INTERVAL = 3000;   // ms zwischen den Schritten
      var STEP_DURATION = 250;    // ms für einen Auto-Schritt (ease-in-out)
      var SNAP_DURATION = 250;    // ms fürs Einrasten nach dem Drag
      var AXIS_LOCK = 6;          // px bis die Wischrichtung feststeht
      var FLICK_PROJECTION = 90;  // ms Nachlauf der Wischgeschwindigkeit

      var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

      document.querySelectorAll(".logo-trust-slider").forEach(function (slider) {
        var mask = slider.querySelector(".logo-trust-slider-mask");
        if (!mask) return;

        var originalSlides = Array.prototype.slice.call(
          mask.querySelectorAll(".logo-trust-slide")
        );
        if (!originalSlides.length) return;

        /* Optional: zufällige Reihenfolge bei jedem Seitenaufruf
           Attribut data-sorting="random" (oder sorting="random")
           an .logo-trust-slider-mask oder .logo-trust-slider */
        var sortAttr = (
          mask.getAttribute("data-sorting") || mask.getAttribute("sorting") ||
          slider.getAttribute("data-sorting") || slider.getAttribute("sorting") || ""
        ).toLowerCase();

        if (sortAttr === "random") {
          for (var i = originalSlides.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = originalSlides[i];
            originalSlides[i] = originalSlides[j];
            originalSlides[j] = tmp;
          }
        }

        var gradients = Array.prototype.slice.call(
          mask.querySelectorAll(".logo-trust-slider-mask-gradient")
        );

        /* Gap aus dem ursprünglichen (Flex-)Zustand der Maske lesen,
           bevor wir sie überschreiben. */
        var maskStyles = window.getComputedStyle(mask);
        var gap =
          parseFloat(maskStyles.columnGap || maskStyles.gap) || 0;

        /* ---- Track anlegen und Slides hineinlegen ---- */
        var track = document.createElement("div");
        track.className = "logo-trust-slider-track";
        originalSlides.forEach(function (slide) {
          track.appendChild(slide);
        });

        /* Maske: Wrap zur Laufzeit überschreiben, Gradienten bleiben Kinder */
        mask.style.display = "block";
        mask.style.position = "relative";
        mask.style.overflow = "hidden";
        mask.style.cursor = "grab";
        mask.style.touchAction = "pan-y";
        mask.insertBefore(track, mask.firstChild);

        track.style.display = "flex";
        track.style.flexWrap = "nowrap";
        track.style.alignItems = "center";
        track.style.width = "100%";
        track.style.columnGap = gap + "px";
        track.style.willChange = "transform";
        track.style.transform = "translate3d(0,0,0)";
        track.style.userSelect = "none";

        gradients.forEach(function (g) {
          g.style.pointerEvents = "none";
          g.style.zIndex = "2";
        });

        function prepSlide(el) {
          el.style.flexGrow = "0";
          el.style.flexShrink = "0";
          el.querySelectorAll("img").forEach(function (img) {
            img.setAttribute("draggable", "false");
            img.style.webkitUserDrag = "none";
          });
          if (el.tagName === "A") {
            el.addEventListener("dragstart", function (e) {
              e.preventDefault();
            });
          }
        }
        originalSlides.forEach(prepSlide);

        /* ---- Zustand ---- */
        var offset = 0;      // aktuelle Verschiebung (px), immer in [0, setWidth)
        var unit = 0;        // Breite einer Slide inkl. Gap
        var setWidth = 0;    // Breite eines Original-Satzes
        var viewport = 0;

        var animId = null;
        var autoTimer = null;

        var isHovered = false;
        var isVisible = true;
        var isDragging = false;
        var moved = false;
        var suppressClick = false;

        var pointerId = null;
        var axis = null;
        var downX = 0;
        var downY = 0;
        var dragStartOffset = 0;
        var velocity = 0;
        var lastX = 0;
        var lastT = 0;

        function setTransform() {
          track.style.transform = "translate3d(" + -offset + "px,0,0)";
        }

        function wrapOffset() {
          if (setWidth > 0) {
            offset = ((offset % setWidth) + setWidth) % setWidth;
          }
        }

        function cancelAnim() {
          if (animId) {
            cancelAnimationFrame(animId);
            animId = null;
          }
        }

        function animateTo(target, duration, done) {
          cancelAnim();
          var start = offset;
          var dist = target - start;

          if (reducedMotion.matches || duration <= 0 || Math.abs(dist) < 0.5) {
            offset = target;
            wrapOffset();
            setTransform();
            if (done) done();
            return;
          }

          var t0 = null;
          function frame(now) {
            if (t0 === null) t0 = now;
            var p = Math.min(1, (now - t0) / duration);
            var e =
              p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // easeInOutQuad
            offset = start + dist * e;
            setTransform();
            if (p < 1) {
              animId = requestAnimationFrame(frame);
            } else {
              animId = null;
              offset = target;
              wrapOffset();
              setTransform();
              if (done) done();
            }
          }
          animId = requestAnimationFrame(frame);
        }

        /* ---- Klone aufbauen, damit der Loop lückenlos ist ---- */
        function rebuild() {
          Array.prototype.slice
            .call(track.querySelectorAll('[data-logo-clone="1"]'))
            .forEach(function (n) {
              n.remove();
            });

          viewport = mask.clientWidth;
          unit = originalSlides[0].getBoundingClientRect().width + gap;
          setWidth = originalSlides.length * unit;
          if (!setWidth) return;

          var copies = Math.max(
            1,
            Math.ceil((viewport + 2 * unit) / setWidth)
          );

          for (var c = 0; c < copies; c++) {
            originalSlides.forEach(function (s) {
              var clone = s.cloneNode(true);
              clone.setAttribute("data-logo-clone", "1");
              clone.setAttribute("aria-hidden", "true");
              prepSlide(clone);
              track.appendChild(clone);
            });
          }

          wrapOffset();
          setTransform();
        }

        /* ---- Gradienten an die Section-Farbe angleichen ---- */
        function parseRGBA(str) {
          var m = (str || "").match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          var parts = m[1].split(",").map(function (v) {
            return parseFloat(v);
          });
          return {
            r: parts[0],
            g: parts[1],
            b: parts[2],
            a: parts.length > 3 ? parts[3] : 1
          };
        }

        function effectiveBg(el) {
          while (el) {
            var c = parseRGBA(window.getComputedStyle(el).backgroundColor);
            if (c && c.a > 0) return c;
            el = el.parentElement;
          }
          return { r: 255, g: 255, b: 255, a: 1 };
        }

        function updateGradients() {
          var section = slider.closest(".udesly-section") || slider.parentElement;
          var col = effectiveBg(section);
          var solid = "rgba(" + col.r + "," + col.g + "," + col.b + ",1)";
          var clear = "rgba(" + col.r + "," + col.g + "," + col.b + ",0)";
          var maskRect = mask.getBoundingClientRect();

          gradients.forEach(function (g) {
            var r = g.getBoundingClientRect();
            var center = (r.left + r.right) / 2 - maskRect.left;
            var dir = center < maskRect.width / 2 ? "to right" : "to left";
            g.style.background =
              "linear-gradient(" + dir + ", " + solid + " 0%, " + clear + " 100%)";
          });
        }

        /* ---- Auto-Lauf ---- */
        function autoPaused() {
          return (
            reducedMotion.matches ||
            isHovered ||
            isDragging ||
            document.hidden ||
            !isVisible
          );
        }

        function step() {
          animateTo(offset + unit, STEP_DURATION);
        }

        function stopAuto() {
          window.clearTimeout(autoTimer);
          autoTimer = null;
        }

        function startAuto() {
          stopAuto();
          if (reducedMotion.matches) return;
          autoTimer = window.setTimeout(onTick, AUTO_INTERVAL);
        }

        function onTick() {
          if (!autoPaused()) step();
          autoTimer = window.setTimeout(onTick, AUTO_INTERVAL);
        }

        /* ---- Drag ---- */
        function cleanupPointer() {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          pointerId = null;
          axis = null;
        }

        mask.addEventListener("pointerdown", function (e) {
          if (e.pointerType === "mouse" && e.button !== 0) return;

          cancelAnim();
          pointerId = e.pointerId;
          downX = e.clientX;
          downY = e.clientY;
          dragStartOffset = offset;
          isDragging = false;
          moved = false;
          axis = null;
          velocity = 0;
          lastX = e.clientX;
          lastT = performance.now();

          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("pointercancel", onUp);
        });

        function onMove(e) {
          if (e.pointerId !== pointerId) return;

          var dx = e.clientX - downX;
          var dy = e.clientY - downY;

          if (axis === null) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              axis = "h";
              isDragging = true;
              mask.style.cursor = "grabbing";
              downX = e.clientX;
              dragStartOffset = offset;
              lastX = e.clientX;
              lastT = performance.now();
            } else {
              // Vertikal: Drag verwerfen, Seite scrollt normal.
              cleanupPointer();
              return;
            }
          }

          if (axis !== "h") return;
          moved = true;
          if (e.cancelable) e.preventDefault();

          var raw = dragStartOffset - (e.clientX - downX);
          offset = ((raw % setWidth) + setWidth) % setWidth;
          setTransform();

          var now = performance.now();
          var dt = now - lastT;
          if (dt > 0) {
            var inst = (e.clientX - lastX) / dt;
            velocity = velocity * 0.6 + inst * 0.4;
            lastX = e.clientX;
            lastT = now;
          }
        }

        function onUp() {
          var wasDragging = isDragging;
          cleanupPointer();
          isDragging = false;
          mask.style.cursor = "grab";

          if (moved) {
            suppressClick = true;
            window.setTimeout(function () {
              suppressClick = false;
            }, 120);
          }

          if (wasDragging) {
            // Wischgeschwindigkeit kurz projizieren, dann in die Slide einrasten.
            var projected = offset - velocity * FLICK_PROJECTION;
            var target = Math.round(projected / unit) * unit;
            if (target < 0) {
              // Nahtlos in den geklonten Bereich rechts verschieben.
              offset += setWidth;
              target += setWidth;
              setTransform();
            }
            animateTo(target, SNAP_DURATION);
          } else {
            // Reiner Tap: auf die nächste Slide ausrichten (falls mitten drin gestoppt).
            animateTo(Math.round(offset / unit) * unit, SNAP_DURATION);
          }

          startAuto();
        }

        mask.addEventListener(
          "click",
          function (e) {
            if (!suppressClick) return;
            e.preventDefault();
            e.stopImmediatePropagation();
          },
          true
        );

        /* ---- Pausen ---- */
        slider.addEventListener("mouseenter", function () {
          isHovered = true;
        });
        slider.addEventListener("mouseleave", function () {
          isHovered = false;
          startAuto();
        });

        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (entries) {
            isVisible = entries[0].isIntersecting;
          }).observe(slider);
        }

        document.addEventListener("visibilitychange", function () {
          if (!document.hidden) startAuto();
        });

        reducedMotion.addEventListener("change", function () {
          if (reducedMotion.matches) {
            cancelAnim();
            stopAuto();
          } else {
            startAuto();
          }
        });

        /* ---- Resize ---- */
        var resizeFrame;
        window.addEventListener("resize", function () {
          cancelAnimationFrame(resizeFrame);
          resizeFrame = requestAnimationFrame(function () {
            offset = Math.round(offset / (unit || 1)) * (unit || 1);
            rebuild();
            updateGradients();
          });
        });

        /* ---- Start ---- */
        rebuild();
        updateGradients();
        startAuto();
      });
    });
  })();

  /*
   * Hero Hub Square
   * - .hero-hub-square = 50% der Breite von .udesly-container.is-hero.is-hub
   *   (Breite = Höhe -> bleibt quadratisch)
   * - vertikal in der Section zentriert, horizontal rechts
   * - Section: min-height = Quadrat + vertikales Padding + Puffer
   * - < 768px: Script deaktiviert sich und setzt Inline-Styles zurück
   *   (manuelle Mobile-Steuerung im Webflow)
   */
  (function () {
    onReady(function () {
      "use strict";

      /* ---- Feintuning ---- */
      var BREAKPOINT = 768;    // ab hier abwärts übernimmt manuelles CSS
      var EXTRA_BUFFER = 60;   // px zusätzlicher vertikaler Puffer

      var squares = Array.prototype.slice.call(
        document.querySelectorAll(".hero-hub-square")
      );
      if (!squares.length) return;

      var items = squares
        .map(function (square) {
          var container =
            square.closest(".udesly-container.is-hero.is-hub") ||
            square.closest(".udesly-container");
          var section =
            square.closest(".udesly-section.is-hero.is-hub-page") ||
            square.closest(".udesly-section");
          if (!container) return null;
          return { square: square, container: container, section: section };
        })
        .filter(Boolean);

      if (!items.length) return;

      function reset(item) {
        item.square.style.width = "";
        item.square.style.height = "";
        item.square.style.top = "";
        item.square.style.bottom = "";
        item.square.style.transform = "";
        if (item.section) item.section.style.minHeight = "";
      }

      function applyOne(item) {
        var width = item.container.getBoundingClientRect().width;
        if (!width) return;

        var size = width / 2;

        // Quadrat: Breite = Höhe
        item.square.style.width = size + "px";
        item.square.style.height = size + "px";

        // Vertikal zentrieren (überschreibt bottom: 0)
        item.square.style.bottom = "auto";
        item.square.style.top = "50%";
        item.square.style.transform = "translateY(-50%)";

        // Section hoch genug halten + vorhandenes Padding + Puffer
        if (item.section) {
          var cs = window.getComputedStyle(item.section);
          var padTop = parseFloat(cs.paddingTop) || 0;
          var padBottom = parseFloat(cs.paddingBottom) || 0;
          item.section.style.minHeight =
            size + padTop + padBottom + EXTRA_BUFFER + "px";
        }
      }

      var frame = null;
      function scheduleAll() {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = null;
          var mobile = window.innerWidth < BREAKPOINT;
          items.forEach(function (item) {
            if (mobile) reset(item);
            else applyOne(item);
          });
        });
      }

      window.addEventListener("resize", scheduleAll);
      window.addEventListener("orientationchange", scheduleAll);
      window.addEventListener("load", scheduleAll);

      scheduleAll();
    });
  })();

  /*
   * FAQ Accordion (schlank)
   * - Klick auf .faq-question-wrapper öffnet/schließt das .faq-element
   * - pro .faq-wrapper ist immer nur ein Element offen; Wrapper sind unabhängig
   * - Pfeil .is-faq-indicatior dreht beim Öffnen nach oben
   */
  (function () {
    onReady(function () {
      "use strict";

      var DURATION = 300; // ms
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      var wrappers = Array.prototype.slice.call(
        document.querySelectorAll(".faq-wrapper")
      );
      if (!wrappers.length) return;

      var uid = 0;

      wrappers.forEach(function (wrapper) {
        var elements = Array.prototype.slice
          .call(wrapper.querySelectorAll(".faq-element"))
          .map(function (el) {
            var header = el.querySelector(".faq-question-wrapper");
            var content = el.querySelector(".faq-content-wrapper");
            var arrow = el.querySelector(".is-faq-indicatior");
            if (!header || !content) return null;
            return { el: el, header: header, content: content, arrow: arrow };
          })
          .filter(Boolean);

        function closeItem(item) {
          if (!item.el.classList.contains("is-open")) return;
          setOpen(item, false);
        }

        function setOpen(item, open) {
          item.el.classList.toggle("is-open", open);
          item.header.setAttribute("aria-expanded", String(open));
          item.content.inert = !open;

          if (item.arrow) {
            item.arrow.style.transform = open ? "rotate(180deg)" : "rotate(0deg)";
          }

          var content = item.content;

          if (reduced) {
            content.style.height = open ? "auto" : "0px";
            content.style.overflow = open ? "" : "hidden";
            return;
          }

          content.style.overflow = "hidden";

          if (open) {
            content.style.height = content.scrollHeight + "px";
            var onEnd = function (e) {
              if (e.propertyName !== "height") return;
              content.removeEventListener("transitionend", onEnd);
              if (item.el.classList.contains("is-open")) {
                content.style.height = "auto";
                content.style.overflow = "";
              }
            };
            content.addEventListener("transitionend", onEnd);
          } else {
            // von aktueller Höhe -> 0 (erst px fixieren, dann animieren)
            content.style.height = content.getBoundingClientRect().height + "px";
            content.getBoundingClientRect(); // Reflow erzwingen
            requestAnimationFrame(function () {
              content.style.height = "0px";
            });
          }
        }

        elements.forEach(function (item, index) {
          var contentId =
            item.content.id || "faq-content-" + ++uid;
          item.content.id = contentId;

          item.header.setAttribute("role", "button");
          item.header.setAttribute("tabindex", "0");
          item.header.setAttribute("aria-controls", contentId);
          item.header.setAttribute("aria-expanded", "false");
          item.header.style.cursor = "pointer";

          item.content.setAttribute("role", "region");
          item.content.style.height = "0px";
          item.content.style.overflow = "hidden";
          item.content.inert = true;

          if (!reduced) {
            item.content.style.transition = "height " + DURATION + "ms ease";
            if (item.arrow) {
              item.arrow.style.transition = "transform " + DURATION + "ms ease";
            }
          }

          function toggle() {
            var willOpen = !item.el.classList.contains("is-open");
            // andere im selben Wrapper schließen
            elements.forEach(function (other) {
              if (other !== item) closeItem(other);
            });
            setOpen(item, willOpen);
          }

          item.header.addEventListener("click", toggle);

          item.header.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              toggle();
            }
          });
        });
      });
    });
  })();

(function () {
  /*
   * Mobile Menu
   */
  onReady(function () {
    "use strict";

    const burgerButton = document.querySelector(".burger-btn");
    const mobileMenu = document.getElementById("nav-primary-menu");

    const solutionsTrigger = document.getElementById(
      "nav-trigger-loesungen"
    );

    const solutionsPanel = document.getElementById(
      "mega-loesungen"
    );

    const solutionsItem = solutionsTrigger
      ? solutionsTrigger.closest(".nav_menu-item")
      : null;

    const megaMenuLayer = document.querySelector(
      ".mega_menu-layer"
    );

    const megaGrid = solutionsPanel
      ? solutionsPanel.querySelector(".mega_menu-grid")
      : null;

    const mobileDetail = document.getElementById(
      "mega_menu-mobile-detail"
    );

    const mobileDetailContent = mobileDetail
      ? mobileDetail.querySelector(
          ".mega_menu-mobile-detail-content"
        )
      : null;

    const mobileBackButton = mobileDetail
      ? mobileDetail.querySelector(
          ".mega_menu-mobile-back"
        )
      : null;

    const sectionButtons = solutionsPanel
      ? Array.from(
          solutionsPanel.querySelectorAll(
            "button[data-mega-section]"
          )
        )
      : [];

    const mobileBreakpoint = window.matchMedia(
      "(max-width: 991px)"
    );

    if (!burgerButton || !mobileMenu) return;

    const burgerIcon = burgerButton.querySelector(
      ".g-material-icon-text"
    );

    let activeWizardTrigger = null;

    /*
     * Ursprüngliche Desktop-Position
     * des kompletten Lösungen-Panels merken.
     */
    let solutionsPlaceholder = null;

    if (
      solutionsPanel &&
      megaMenuLayer &&
      solutionsPanel.parentNode === megaMenuLayer
    ) {
      solutionsPlaceholder =
        document.createComment("mega-loesungen-position");

      megaMenuLayer.insertBefore(
        solutionsPlaceholder,
        solutionsPanel
      );
    }

    /*
     * Ursprüngliche Positionen aller
     * Subpages-/Related-Panels merken.
     */
    const panelRecords = [];

    sectionButtons.forEach(function (button) {
      const controlledIds = (
        button.getAttribute("aria-controls") || ""
      )
        .split(/\s+/)
        .filter(Boolean);

      controlledIds.forEach(function (id) {
        const panel = document.getElementById(id);

        if (!panel || !panel.parentNode) return;

        const placeholder = document.createComment(
          "original-position-" + id
        );

        panel.parentNode.insertBefore(
          placeholder,
          panel
        );

        panelRecords.push({
          panel: panel,
          placeholder: placeholder
        });
      });
    });

    function openMenu() {
      mobileMenu.classList.add("is-open");

      burgerButton.setAttribute(
        "aria-expanded",
        "true"
      );

      burgerButton.setAttribute(
        "aria-label",
        "Menü schließen"
      );

      if (burgerIcon) {
        burgerIcon.textContent = "close";
      }
    }

    function closeMenu() {
      closeWizard(false);

      mobileMenu.classList.remove("is-open");

      burgerButton.setAttribute(
        "aria-expanded",
        "false"
      );

      burgerButton.setAttribute(
        "aria-label",
        "Menü öffnen"
      );

      if (burgerIcon) {
        burgerIcon.textContent = "menu";
      }
    }

    function restoreContentPanels() {
      panelRecords.forEach(function (record) {
        const placeholder = record.placeholder;

        if (!placeholder.parentNode) return;

        placeholder.parentNode.insertBefore(
          record.panel,
          placeholder.nextSibling
        );

        record.panel.hidden = true;
      });
    }

    function openWizard(button) {
      if (
        !mobileBreakpoint.matches ||
        !mobileDetail ||
        !mobileDetailContent ||
        !megaGrid
      ) {
        return;
      }

      /*
       * Falls vorher ein anderer Bereich offen war,
       * zuerst alle Panels zurücksetzen.
       */
      restoreContentPanels();

      sectionButtons.forEach(function (sectionButton) {
        sectionButton.setAttribute(
          "aria-expanded",
          "false"
        );

        sectionButton.classList.remove("is-active");
      });

      activeWizardTrigger = button;

      button.setAttribute(
        "aria-expanded",
        "true"
      );

      button.classList.add("is-active");

      const controlledIds = (
        button.getAttribute("aria-controls") || ""
      )
        .split(/\s+/)
        .filter(Boolean);

      controlledIds.forEach(function (id) {
        const panel = document.getElementById(id);

        if (!panel) return;

        mobileDetailContent.appendChild(panel);
        panel.hidden = false;
      });

      /*
       * Primary-Step für Maus, Tastatur und
       * Screenreader deaktivieren.
       */
      megaGrid.inert = true;
      megaGrid.setAttribute("aria-hidden", "true");

      mobileDetail.hidden = false;

      if (mobileBackButton) {
        window.requestAnimationFrame(function () {
          mobileBackButton.focus();
        });
      }
    }

    function closeWizard(returnFocus) {
      if (!mobileDetail || !megaGrid) return;

      const previousTrigger = activeWizardTrigger;

      restoreContentPanels();

      sectionButtons.forEach(function (button) {
        button.setAttribute(
          "aria-expanded",
          "false"
        );

        button.classList.remove("is-active");
      });

      mobileDetail.hidden = true;

      megaGrid.inert = false;
      megaGrid.removeAttribute("aria-hidden");

      activeWizardTrigger = null;

      if (
        returnFocus &&
        previousTrigger &&
        mobileBreakpoint.matches
      ) {
        window.requestAnimationFrame(function () {
          previousTrigger.focus();
        });
      }
    }

    function moveSolutionsPanel() {
      if (
        !solutionsPanel ||
        !solutionsItem ||
        !megaMenuLayer
      ) {
        return;
      }

      if (mobileBreakpoint.matches) {
        if (
          solutionsPanel.parentNode !== solutionsItem
        ) {
          solutionsItem.appendChild(
            solutionsPanel
          );
        }

        return;
      }

      /*
       * Beim Wechsel auf Desktop:
       * Wizard vollständig zurücksetzen.
       */
      closeWizard(false);

      if (
        solutionsPlaceholder &&
        solutionsPlaceholder.parentNode &&
        solutionsPanel.parentNode !== megaMenuLayer
      ) {
        solutionsPlaceholder.parentNode.insertBefore(
          solutionsPanel,
          solutionsPlaceholder.nextSibling
        );
      }

      closeMenu();
    }

    /*
     * WICHTIG:
     * Capture-Listener fängt den Klick mobil ab,
     * bevor das bestehende Desktop-Mega-Menü-JS
     * seine normale Spaltenlogik ausführt.
     */
    sectionButtons.forEach(function (button) {
      button.addEventListener(
        "click",
        function (event) {
          if (!mobileBreakpoint.matches) return;

          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();

          openWizard(button);
        },
        true
      );
    });

    if (mobileBackButton) {
      mobileBackButton.addEventListener(
        "click",
        function () {
          closeWizard(true);
        }
      );
    }

    burgerButton.addEventListener(
      "click",
      function () {
        const isOpen =
          burgerButton.getAttribute(
            "aria-expanded"
          ) === "true";

        if (isOpen) {
          closeMenu();
        } else {
          openMenu();
        }
      }
    );

    document.addEventListener(
      "keydown",
      function (event) {
        if (
          event.key !== "Escape" &&
          event.key !== "Esc"
        ) {
          return;
        }

        /*
         * Befinden wir uns in Step 2,
         * führt Escape zunächst nur zurück
         * zur Lösungenübersicht.
         */
        if (
          mobileBreakpoint.matches &&
          mobileDetail &&
          !mobileDetail.hidden
        ) {
          event.preventDefault();
          event.stopPropagation();

          closeWizard(true);
        }
      },
      true
    );

    mobileBreakpoint.addEventListener(
      "change",
      moveSolutionsPanel
    );

    moveSolutionsPanel();
  });
})();

  /*
   * Breadcrumbs – dynamisch aus der URL (Staging + Live)
   * - Struktur aus location.pathname (kein body-Attribut nötig)
   * - Zwischen-Link-Form aus der aktuellen URL abgeleitet:
   *     .html-Seite  -> Zwischenpunkte als /pfad.html   (Live)
   *     clean-URL    -> Zwischenpunkte als /pfad        (Staging)
   * - echte URLs + Labels aus der Navigation geerntet (wo vorhanden)
   * - Label nur aus dem Titel-Element (kein Copytext mehr)
   * - Sprach-Vorbereitung: führendes /en/ wird übersprungen
   * - Homepage: blendet sich aus, wenn nur "Start" übrig bliebe
   */
  (function () {
    onReady(function () {
      "use strict";

      var wrappers = Array.prototype.slice.call(
        document.querySelectorAll(".breadcrumb-wrapper")
      );
      if (!wrappers.length) return;

      /* ---- Konfiguration ---- */
      var LABEL_OVERRIDES = {
        // "e2e-produktionsanalyse": "E2E Produktionsanalyse"
      };

      /* Feste Schreibweisen für Abkürzungen – Vergleich als ganzes Wort (Kleinbuchstaben).
         Erweiterbar: { slug-wort: "Schreibweise" } */
      var ACRONYMS = {
        sap:    "SAP",    hr:     "HR",     it:     "IT",
        ai:     "AI",     ki:     "KI",     bpo:    "BPO",
        ams:    "AMS",    avv:    "AVV",    nis2:   "NIS-2",
        s4hana: "S/4HANA", btp:  "BTP",    erp:    "ERP",
        crm:    "CRM",    m365:  "M365",   faq:    "FAQ"
      };

      var LANG_CODES = ["de", "en"];
      var START_LABEL = { de: "Start", en: "Start" };
      var GENERIC_LABELS = ["übersicht", "overview", "start", "home"];

      var lang =
        (document.documentElement.lang || "de").toLowerCase().indexOf("en") === 0
          ? "en"
          : "de";

      var nav =
        document.querySelector('[data-mega-nav="true"]') ||
        document.querySelector(".nav_component");

      var urlByPath = {};   // normalisierter Pfad -> echte href
      var labelBySlug = {}; // Slug -> schönes Label

      function cleanText(el) {
        return (el.textContent || "").replace(/\s+/g, " ").trim();
      }

      // Nur den Titel auslesen, nicht den Copytext darunter
      function labelFromEl(el) {
        var specific = el.querySelector(
          ".nav_menu-trigger-text, .mega_menu-link-text, .nav_dropdown-link-text"
        );
        return cleanText(specific || el);
      }

      function normalizePath(href) {
        var path;
        try {
          path = new URL(href, location.origin).pathname;
        } catch (e) {
          return null;
        }
        path = decodeURIComponent(path).toLowerCase();
        path = path.replace(/\/index\.html?$/, "/").replace(/\.html?$/, "");
        if (path.length > 1) path = path.replace(/\/+$/, "");
        return path || "/";
      }

      function lastSlug(path) {
        var parts = path.split("/").filter(Boolean);
        return parts.length ? parts[parts.length - 1] : "";
      }

      if (nav) {
        Array.prototype.forEach.call(
          nav.querySelectorAll("[data-mega-trigger]"),
          function (el) {
            var slug = el.getAttribute("data-mega-trigger");
            if (slug) labelBySlug[slug.toLowerCase()] = labelFromEl(el);
          }
        );
        Array.prototype.forEach.call(
          nav.querySelectorAll("[data-mega-section]"),
          function (el) {
            var slug = el.getAttribute("data-mega-section");
            if (slug) labelBySlug[slug.toLowerCase()] = labelFromEl(el);
          }
        );
        Array.prototype.forEach.call(
          nav.querySelectorAll("a[href]"),
          function (a) {
            var raw = a.getAttribute("href");
            if (!raw || raw.charAt(0) === "#") return;
            var np = normalizePath(raw);
            if (!np) return;
            if (!(np in urlByPath)) urlByPath[np] = raw;

            var slug = lastSlug(np);
            var text = labelFromEl(a);
            if (
              slug &&
              text &&
              !(slug in labelBySlug) &&
              GENERIC_LABELS.indexOf(text.toLowerCase()) === -1
            ) {
              labelBySlug[slug] = text;
            }
          }
        );
      }

      function prettify(slug) {
        return slug.replace(/[-_]+/g, " ").split(" ").map(function (word) {
          var lower = word.toLowerCase();
          return ACRONYMS[lower] || (word.charAt(0).toUpperCase() + word.slice(1));
        }).join(" ");
      }

      function labelFor(slug) {
        if (LABEL_OVERRIDES[slug]) return LABEL_OVERRIDES[slug];
        if (labelBySlug[slug]) return labelBySlug[slug];
        return prettify(slug);
      }

      /* ---- Link-Form aus der aktuellen URL ableiten ---- */
      var pathname = location.pathname;
      var usesHtml = /\.html?$/i.test(pathname);
      var usesTrailingSlash = !usesHtml && /\/$/.test(pathname);

      function buildHref(cumulative) {
        if (usesHtml) return cumulative + ".html";   // Live
        if (usesTrailingSlash) return cumulative + "/";
        return cumulative;                           // Staging (clean)
      }

      /* ---- Aktuellen Pfad zerlegen ---- */
      var segments = decodeURIComponent(pathname).split("/").filter(Boolean);

      if (segments.length) {
        var last = segments[segments.length - 1].replace(/\.html?$/i, "");
        if (last.toLowerCase() === "index") segments.pop();
        else segments[segments.length - 1] = last;
      }

      var langPrefix = "";
      if (
        segments.length &&
        LANG_CODES.indexOf(segments[0].toLowerCase()) !== -1
      ) {
        langPrefix = segments.shift().toLowerCase();
      }

      var homeHref = "/" + (langPrefix ? langPrefix + "/" : "");

      /* ---- Krümel bauen ---- */
      var crumbs = [{ label: START_LABEL[lang] || "Start", href: homeHref }];
      var cumulative = langPrefix ? "/" + langPrefix : "";

      segments.forEach(function (seg, i) {
        cumulative += "/" + seg;
        var isLast = i === segments.length - 1;
        var href = null;
        if (!isLast) {
          // echte URL aus Nav bevorzugen, sonst aus aktueller URL-Form ableiten
          href = urlByPath[cumulative.toLowerCase()] || buildHref(cumulative);
        }
        crumbs.push({ label: labelFor(seg.toLowerCase()), href: href });
      });

      if (crumbs.length <= 1) {
        wrappers.forEach(function (w) {
          w.style.display = "none";
        });
        return;
      }

      /* ---- DOM aufbauen (bestehende Elemente als Vorlage) ---- */
      wrappers.forEach(function (wrapper) {
        var linkTpl = wrapper.querySelector(".breadcrumb-link");
        var sepTpl = null;
        Array.prototype.forEach.call(wrapper.children, function (child) {
          if (!sepTpl && !child.classList.contains("breadcrumb-link")) {
            sepTpl = child;
          }
        });

        var linkBase = linkTpl
          ? linkTpl.cloneNode(true)
          : (function () {
              var a = document.createElement("a");
              a.className = "breadcrumb-link";
              return a;
            })();
        var sepClone = sepTpl ? sepTpl.cloneNode(true) : null;

        wrapper.removeAttribute("aria-lable");
        wrapper.setAttribute("aria-label", "breadcrumb");
        wrapper.innerHTML = "";

        crumbs.forEach(function (crumb, i) {
          var n = crumbs.length;

          if (i > 0 && sepClone) {
            var sep = sepClone.cloneNode(true);
            if (i <= n - 2) sep.setAttribute("data-crumb-collapse", "");
            wrapper.appendChild(sep);
          }

          var node = linkBase.cloneNode(true);
          node.classList.remove("active");
          node.removeAttribute("aria-current");
          node.textContent = crumb.label;

          if (i === n - 1) {
            node.classList.add("active");
            node.setAttribute("aria-current", "page");
            node.removeAttribute("href");
          } else if (crumb.href) {
            node.setAttribute("href", crumb.href);
          }

          if (i <= n - 3) node.setAttribute("data-crumb-collapse", "");
          wrapper.appendChild(node);
        });
      });

      /* ---- News-Detail: letzten Krümel mit Artikeltitel füllen ---- */
      function newsDetailBreadcrumb() {
        var page = document.querySelector('[data-cms-component="news-detail"]');
        if (!page) return;

        var last = null;
        wrappers.forEach(function (w) {
          var links = w.querySelectorAll(".breadcrumb-link");
          if (links.length) last = links[links.length - 1];
        });
        if (!last) return;

        // Attribut + aria-current am letzten Krümel sicherstellen
        last.setAttribute("data-newsdetail-field", "breadcrumb-title");
        last.setAttribute("aria-current", "page");
        last.removeAttribute("href");
        last.classList.add("active");

        // Titelquellen: CMS-Breadcrumb-Titel -> sonst Artikel-Titel
        function cleanText(el) {
          return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "";
        }
        var TEMPLATE_NAME = "News Article Tpl";

        // Template-Platzhalter zählt NICHT als echter CMS-Wert
        function realValue(el) {
          var t = cleanText(el);
          return t && t !== TEMPLATE_NAME ? t : "";
        }

        var cmsCrumb = realValue(
          page.querySelector('[data-newsdetail-field="breadcrumb-title"]')
        );
        var articleTitle = realValue(
          page.querySelector('[data-newsdetail-field="title"]')
        );

        // echter Breadcrumb-Titel bevorzugt, sonst Artikel-Titel
        var next = cmsCrumb || articleTitle;
        if (!next) return;                 // noch nichts Echtes da -> später erneut

        var current = cleanText(last);
        if (current !== next) last.textContent = next; // sicher via textContent
      }

      newsDetailBreadcrumb();
      // spät eingesetzte CMS-Inhalte nachziehen
      requestAnimationFrame(newsDetailBreadcrumb);
      window.addEventListener("load", newsDetailBreadcrumb);

      var ndPage = document.querySelector('[data-cms-component="news-detail"]');
      if (ndPage) {
        var ndObserver = new MutationObserver(function () { newsDetailBreadcrumb(); });
        ndObserver.observe(ndPage, { childList: true, subtree: true, characterData: true });
      }
    });
  })();

  /*
   * Anchor Sub-Nav – Mobile Pulldown + Menü-Koordination
   * - Pulldown ab <=991px
   * - Anchor-Nav wird ausgeblendet, solange Burger, ein Top-Level-Menü
   *   (Mega-Menü „Lösungen" etc.) ODER der Sprachumschalter geöffnet ist
   */
  (function () {
    onReady(function () {
      "use strict";

      var MOBILE = "(max-width: 991px)";
      var mq = window.matchMedia(MOBILE);
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

      function force(el, prop, val) { el.style.setProperty(prop, val, "important"); }
      function clear(el, prop) { el.style.removeProperty(prop); }

      /* ---------- Mobile Pulldown ---------- */
      document.querySelectorAll(".anchor-nav-wrapper").forEach(function (wrapper) {
        var row = wrapper.querySelector(".anchor-nav-row");
        var panel = wrapper.querySelector(".anchor-nav-link-collection-right");
        if (!row || !panel) return;

        var trigger =
          wrapper.querySelector("[data-anchor-toggle]") ||
          row.querySelector(".anchor-nav-link.sitename") ||
          row.querySelector(".anchor-nav-link");
        if (!trigger) return;

        var chevron = wrapper.querySelector("[data-anchor-chevron]");
        var open = false;

        function rotate() {
          if (!chevron) return;
          force(chevron, "transform", open ? "rotate(180deg)" : "rotate(0deg)");
        }

        function openPanel() {
          open = true;
          trigger.setAttribute("aria-expanded", "true");
          panel.inert = false;
          rotate();
          if (reduced.matches) { force(panel, "height", "auto"); return; }
          force(panel, "height", panel.scrollHeight + "px");
          var onEnd = function (e) {
            if (e.propertyName !== "height") return;
            panel.removeEventListener("transitionend", onEnd);
            if (open) force(panel, "height", "auto");
          };
          panel.addEventListener("transitionend", onEnd);
        }

        function closePanel(instant) {
          open = false;
          trigger.setAttribute("aria-expanded", "false");
          panel.inert = true;
          rotate();
          if (reduced.matches || instant) { force(panel, "height", "0px"); return; }
          force(panel, "height", panel.getBoundingClientRect().height + "px");
          panel.getBoundingClientRect(); // Reflow
          requestAnimationFrame(function () { force(panel, "height", "0px"); });
        }

        function applyMode() {
          if (mq.matches) {
            trigger.setAttribute("role", "button");
            trigger.setAttribute("tabindex", "0");
            trigger.setAttribute("aria-expanded", String(open));
            trigger.style.cursor = "pointer";
            force(panel, "overflow", "hidden");
            if (!reduced.matches) {
              panel.style.transition = "height 250ms ease";
              if (chevron) chevron.style.transition = "transform 250ms ease";
            }
            panel.inert = !open;
            if (!open) force(panel, "height", "0px");
            rotate();
          } else {
            clear(panel, "height");
            clear(panel, "overflow");
            panel.style.transition = "";
            panel.inert = false;
            open = false;
            trigger.removeAttribute("role");
            trigger.removeAttribute("tabindex");
            trigger.setAttribute("aria-expanded", "false");
            trigger.style.cursor = "";
            if (chevron) { clear(chevron, "transform"); chevron.style.transition = ""; }
          }
        }

        function toggle() {
          if (!mq.matches) return;
          if (open) closePanel(); else openPanel();
        }

        trigger.addEventListener("click", function (e) {
          if (!mq.matches) return;
          e.preventDefault();
          toggle();
        });
        trigger.addEventListener("keydown", function (e) {
          if (!mq.matches) return;
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
        });

        panel.addEventListener("click", function (e) {
          if (mq.matches && e.target.closest("a")) closePanel(true);
        });
        document.addEventListener("click", function (e) {
          if (!mq.matches || !open) return;
          if (!wrapper.contains(e.target)) closePanel();
        });

        mq.addEventListener("change", applyMode);
        applyMode();
      });

      /* ---------- Anchor-Nav bei offenem Menü ausblenden ---------- */
      var wrappers = document.querySelectorAll(".anchor-nav-wrapper");
      if (!wrappers.length) return;

      var expandTriggers = [];
      var burger = document.querySelector(".burger-btn");
      if (burger) expandTriggers.push(burger);
      Array.prototype.push.apply(
        expandTriggers,
        Array.prototype.slice.call(
          document.querySelectorAll(".nav_menu-trigger[data-mega-trigger]")
        )
      );
      var searchTrigger = document.getElementById("nav-search-trigger");
      if (searchTrigger) expandTriggers.push(searchTrigger);

      var langSwitcher = document.querySelector(".nav_language-switcher");

      function anyMenuOpen() {
        var expanded = expandTriggers.some(function (t) {
          return t.getAttribute("aria-expanded") === "true";
        });
        var langOpen = langSwitcher && langSwitcher.classList.contains("is-open");
        return expanded || langOpen;
      }

      function sync() {
        var openNow = anyMenuOpen();
        wrappers.forEach(function (w) { w.style.display = openNow ? "none" : ""; });
      }

      var obs = new MutationObserver(sync);
      expandTriggers.forEach(function (t) {
        obs.observe(t, { attributes: true, attributeFilter: ["aria-expanded"] });
      });
      if (langSwitcher) {
        obs.observe(langSwitcher, { attributes: true, attributeFilter: ["class"] });
      }
      sync();
    });
  })();

  /*
   * Anchor Sub-Nav – Scroll-Direction Sticky (reflow-fest)
   * - Position wird LIVE über den Platzhalter gemessen -> unempfindlich
   *   gegen nachladende Lazy-Bilder / Layout-Verschiebungen
   * - Richtungs-Totzone + Anchor-Sprung-Sperre gegen Flackern
   */
  (function () {
    onReady(function () {
      "use strict";

      var DIR_THRESHOLD = 6;   // px, bevor ein Richtungswechsel zählt
      var JUMP_LOCK = 500;     // ms Sperre nach Anchor-Sprung

      var wrapper = document.querySelector(".anchor-nav-wrapper");
      if (!wrapper) return;

      var header = document.querySelector(".site_header");
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

      var spacer = document.createElement("div");
      spacer.setAttribute("aria-hidden", "true");
      spacer.style.height = "0px";
      wrapper.parentNode.insertBefore(spacer, wrapper);

      var pinned = false;
      var currentTop = null;
      var direction = "down";
      var anchorRef = window.pageYOffset;
      var navH = 0;
      var lockUntil = 0;

      function headerHeight() {
        return header ? Math.round(header.getBoundingClientRect().height) : 0;
      }
      function originalTop() {
        return spacer.getBoundingClientRect().top + window.pageYOffset;
      }

      function setTop(top) {
        if (top === currentTop) return;
        currentTop = top;
        wrapper.style.top = top + "px";
      }

      function pinOn(top) {
        navH = wrapper.getBoundingClientRect().height;
        spacer.style.height = navH + "px";
        wrapper.style.position = "fixed";
        wrapper.style.left = "0";
        wrapper.style.right = "0";
        if (!reduced.matches) wrapper.style.transition = "top 250ms ease";
        setTop(top);
      }

      function pinOff() {
        wrapper.style.position = "";
        wrapper.style.left = "";
        wrapper.style.right = "";
        wrapper.style.top = "";
        wrapper.style.transition = "";
        currentTop = null;
        spacer.style.height = "0px";
      }

      function updateDirection(y) {
        if (y > anchorRef + DIR_THRESHOLD) { direction = "down"; anchorRef = y; }
        else if (y < anchorRef - DIR_THRESHOLD) { direction = "up"; anchorRef = y; }
        else if (
          (direction === "down" && y > anchorRef) ||
          (direction === "up" && y < anchorRef)
        ) { anchorRef = y; }
      }

      function evaluate() {
        var y = window.pageYOffset;
        var locked = Date.now() < lockUntil;
        if (!locked) updateDirection(y);

        var hH = headerHeight();
        var oTop = originalTop();
        var enterAt = oTop;
        var exitAt = oTop - hH;

        if (pinned) {
          if (y <= exitAt) { pinned = false; pinOff(); }
          else if (!locked) { setTop(direction === "down" ? 0 : hH); }
        } else if (y >= enterAt) {
          pinned = true;
          pinOn(direction === "down" ? 0 : hH);
        }
      }

      var ticking = false;
      function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () { ticking = false; evaluate(); });
      }

      function lockForJump() { lockUntil = Date.now() + JUMP_LOCK; }
      document.addEventListener("click", function (e) {
        if (e.target.closest('a[href*="#"]')) lockForJump();
      });
      window.addEventListener("hashchange", lockForJump);

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", function () {
        if (pinned) { pinned = false; pinOff(); }
        anchorRef = window.pageYOffset;
        evaluate();
      });
      window.addEventListener("load", evaluate);

      evaluate();
    });
  })();

(() => {
  function init() {
    const sticky  = matchMedia('(max-width: 767px)');
    const tablet  = matchMedia('(min-width: 768px) and (max-width: 991px)');
    const pointer = matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    const RADIUS_X = 0.92;
    const RADIUS_Y = 0.80;
    const START_ANGLE_DEG = -90;
    const MAX_MOVE = 12;
    const TAG_GAP = 32;
    const START_OFFSET = 24;
    const END_GAP = 60;

    const clamp = value => Math.max(0, Math.min(1, value));
    const smooth = value => {
      const t = clamp(value);
      return t * t * (3 - 2 * t);
    };

    const items = [];
    let frame = 0;
    let needsLayout = true;
    let lastTime = 0;

    document.querySelectorAll('.sun-graphic-wrapper').forEach(root => {
      if (root.classList.contains('sun-ready')) return;

      const center = root.querySelector('.sun-center-wrapper');
      const tags = [...root.querySelectorAll('.sun-tag')];

      if (!center || !tags.length) return;

      const main = tags.find(tag =>
        tag.getAttribute('sun-main-tag') === 'true'
      );

      if (main) {
        tags.splice(tags.indexOf(main), 1);
        tags.unshift(main);
      }

      root.closest('section')?.classList.add('sun-scroll-section');
      root.closest('.udesly-container')?.classList.add('sun-scroll-container');

      const stage = document.createElement('div');
      stage.className = 'sun-stage';

      const track = document.createElement('div');
      track.className = 'sun-tag-track';

      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.classList.add('sun-lines');
      svg.setAttribute('aria-hidden', 'true');

      const lines = tags.map(() => {
        const line = document.createElementNS(ns, 'line');
        svg.append(line);
        return line;
      });

      track.append(...tags);
      stage.append(svg, center, track);
      root.append(stage);
      root.classList.add('sun-ready');

      const item = {
        root,
        stage,
        center,
        track,
        tags,
        svg,
        lines,
        offsets: tags.map(() => ({ x: 0, y: 0 })),
        mouse: null,
        metrics: null
      };

      root.addEventListener('pointermove', event => {
        if (sticky.matches || tablet.matches || !pointer.matches || reduced.matches) return;

        item.mouse = { x: event.clientX, y: event.clientY };
        schedule();
      }, { passive: true });

      const resetPointer = () => {
        item.mouse = null;
        schedule();
      };

      root.addEventListener('pointerleave', resetPointer);
      root.addEventListener('pointercancel', resetPointer);

      items.push(item);
    });

    if (!items.length) return;

    function positionDesktop(item) {
      const rect = item.stage.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) return;

      const cx = w / 2;
      const cy = h / 2;
      const n = item.tags.length;
      const rx = w / 2 * RADIUS_X;
      const ry = h / 2 * RADIUS_Y;
      const start = START_ANGLE_DEG * Math.PI / 180;

      item.tags.forEach((tag, index) => {
        const angle = start + index * (Math.PI * 2 / n);
        tag.style.left = `${cx + Math.cos(angle) * rx}px`;
        tag.style.top = `${cy + Math.sin(angle) * ry}px`;
      });
    }

    function clearTagInline(item) {
      item.tags.forEach(tag => {
        tag.style.removeProperty('left');
        tag.style.removeProperty('top');
        tag.style.removeProperty('--sun-x');
        tag.style.removeProperty('--sun-y');
        tag.style.removeProperty('--sun-tag-y');
      });
    }

    function measure() {
      items.forEach(item => {
        item.stage.style.setProperty('--sun-follow', '0px');

        const isSticky = sticky.matches && !reduced.matches;

        if (!isSticky) {
          item.metrics = null;
          if (!sticky.matches && !tablet.matches) {
            positionDesktop(item);
          } else {
            clearTagInline(item);
          }
          return;
        }

        const laneTop = parseFloat(
          getComputedStyle(item.track).top
        ) || 0;

        let total = 0;

        const positions = item.tags.map(tag => {
          const position = total;
          total += tag.offsetHeight + TAG_GAP;
          return position;
        });

        total -= TAG_GAP;

        const lastIndex = item.tags.length - 1;
        const lastHeight = item.tags[lastIndex].offsetHeight;

        const height = laneTop + START_OFFSET + total + END_GAP;

        item.root.style.setProperty(
          '--sun-scroll-height',
          `${height}px`
        );

        const viewport = item.stage.getBoundingClientRect().height;
        const release = Math.max(0, height - viewport);

        const fadeStart = positions[lastIndex];
        const finish = START_OFFSET + total;
        const fadeLength = START_OFFSET + lastHeight;

        item.metrics = {
          viewport,
          positions,
          release,
          fadeStart,
          finish,
          fadeLength
        };
      });
    }

    function renderMobile(item) {
      const m = item.metrics;
      if (!m || !m.viewport) return;

      const top = item.root.getBoundingClientRect().top;
      const scroll = Math.max(0, -top);

      const enter = smooth(
        (m.viewport * 0.35 - top) / (m.viewport * 0.35)
      );

      const exit = 1 - smooth(
        (scroll - m.fadeStart) / m.fadeLength
      );

      const follow = Math.round(
        Math.max(0, Math.min(scroll, m.finish) - m.release)
      );

      const movement = Math.min(scroll, m.release);

      item.stage.style.setProperty('--sun-follow', `${follow}px`);
      item.stage.style.setProperty('--sun-opacity', enter * exit);

      item.tags.forEach((tag, index) => {
        const y =
          START_OFFSET +
          m.positions[index] -
          movement -
          follow;

        tag.style.setProperty('--sun-tag-y', `${y}px`);
      });
    }

    function drawLines(item) {
      const bounds = item.stage.getBoundingClientRect();
      const sun = item.center.getBoundingClientRect();

      if (!sun.width || !sun.height) return;

      item.svg.setAttribute(
        'viewBox',
        `0 0 ${bounds.width} ${bounds.height}`
      );

      const cx = sun.left + sun.width / 2 - bounds.left;
      const cy = sun.top + sun.height / 2 - bounds.top;

      const rects = item.tags.map(tag => tag.getBoundingClientRect());

      rects.forEach((rect, index) => {
        const dx = rect.left + rect.width / 2 - bounds.left - cx;
        const dy = rect.top + rect.height / 2 - bounds.top - cy;

        if (!dx && !dy) return;

        const start = 1 / Math.hypot(
          dx / (sun.width / 2),
          dy / (sun.height / 2)
        );

        const end = Math.min(
          dx ? rect.width / 2 / Math.abs(dx) : Infinity,
          dy ? rect.height / 2 / Math.abs(dy) : Infinity
        );

        const line = item.lines[index];

        line.setAttribute('x1', cx + dx * start);
        line.setAttribute('y1', cy + dy * start);
        line.setAttribute('x2', cx + dx * (1 - end));
        line.setAttribute('y2', cy + dy * (1 - end));
      });
    }

    function renderDesktop(item, ease) {
      const active =
        pointer.matches &&
        !reduced.matches &&
        item.mouse;

      const rects = item.tags.map(tag => tag.getBoundingClientRect());

      let moving = false;

      item.tags.forEach((tag, index) => {
        const offset = item.offsets[index];
        const rect = rects[index];

        let x = 0;
        let y = 0;

        if (active) {
          const cx = rect.left + rect.width / 2 - offset.x;
          const cy = rect.top + rect.height / 2 - offset.y;
          const dx = item.mouse.x - cx;
          const dy = item.mouse.y - cy;

          const scale = MAX_MOVE / Math.max(320, Math.hypot(dx, dy));

          x = dx * scale;
          y = dy * scale;
        }

        if (reduced.matches) {
          offset.x = x;
          offset.y = y;
        } else {
          offset.x += (x - offset.x) * ease;
          offset.y += (y - offset.y) * ease;
        }

        if (Math.hypot(x - offset.x, y - offset.y) > 0.03) {
          moving = true;
        } else {
          offset.x = x;
          offset.y = y;
        }

        tag.style.setProperty('--sun-x', `${offset.x}px`);
        tag.style.setProperty('--sun-y', `${offset.y}px`);
      });

      drawLines(item);
      return moving;
    }

    function tick(time) {
      frame = 0;

      const dt = lastTime ? Math.min(time - lastTime, 64) : 16;
      const ease = 1 - Math.exp(-dt / 110);
      lastTime = time;

      if (needsLayout) {
        needsLayout = false;
        measure();
      }

      let moving = false;

      items.forEach(item => {
        if (sticky.matches) {
          item.mouse = null;
          if (!reduced.matches) {
            renderMobile(item);
          }
        } else if (tablet.matches) {
          /* statischer Zwei-Spalter */
        } else {
          moving = renderDesktop(item, ease) || moving;
        }
      });

      if (moving) schedule();
      else lastTime = 0;
    }

    function schedule() {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    }

    function layout() {
      needsLayout = true;
      schedule();
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', layout, { passive: true });

    [sticky, tablet, pointer, reduced].forEach(query => {
      query.addEventListener('change', layout);
    });

    const observer = new ResizeObserver(layout);

    items.forEach(({ stage, center, tags }) => {
      observer.observe(stage);
      observer.observe(center);
      tags.forEach(tag => observer.observe(tag));
    });

    if (document.fonts) {
      document.fonts.ready.then(layout);
    }

    layout();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();

  /*
   * Generisches Modal-System
   * - Öffnen:  Element mit [modal-action-trigger="NAME"]
   * - Modal:   Element mit [modal-action="is-NAME"] oder [modal-action="NAME"]
   * - Schließen: [modal-action="close"], Klick außerhalb .modal-inner-wrapper, Escape
   */
  (function () {
    onReady(function () {
      "use strict";

      var OPEN_CLASS = "is-open";
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

      function normalize(value) {
        return (value || "").trim().replace(/^is-/, "").toLowerCase();
      }

      var modals = {};
      Array.prototype.forEach.call(
        document.querySelectorAll("[modal-action]"),
        function (el) {
          var raw = el.getAttribute("modal-action");
          if (!raw || raw.toLowerCase() === "close") return;
          if (!el.classList.contains("modal-wrapper")) return;
          modals[normalize(raw)] = el;
        }
      );

      var openModal = null;
      var lastTrigger = null;

      function open(modal, trigger) {
        if (!modal || modal === openModal) return;
        if (openModal) hide(openModal, true);

        openModal = modal;
        lastTrigger = trigger || null;

        modal.style.display = "flex";
        modal.setAttribute("aria-hidden", "false");
        document.documentElement.classList.add("modal-open");

        modal.getBoundingClientRect();
        requestAnimationFrame(function () {
          modal.classList.add(OPEN_CLASS);
        });

        var focusable = modal.querySelector(
          'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable) {
          window.requestAnimationFrame(function () { focusable.focus(); });
        }
      }

      function hide(modal, instant) {
        if (!modal) return;
        modal.classList.remove(OPEN_CLASS);
        modal.setAttribute("aria-hidden", "true");

        var finish = function () {
          modal.style.display = "none";
        };

        if (instant || reduced.matches) {
          finish();
        } else {
          var done = false;
          var onEnd = function (e) {
            if (e && e.target !== modal) return;
            if (done) return;
            done = true;
            modal.removeEventListener("transitionend", onEnd);
            finish();
          };
          modal.addEventListener("transitionend", onEnd);
          window.setTimeout(function () { onEnd(); }, 400);
        }

        if (modal === openModal) {
          openModal = null;
          document.documentElement.classList.remove("modal-open");
          if (lastTrigger && typeof lastTrigger.focus === "function") {
            lastTrigger.focus();
          }
          lastTrigger = null;
        }
      }

      function close() {
        if (openModal) hide(openModal, false);
      }

      document.addEventListener("click", function (event) {
        var trigger = event.target.closest("[modal-action-trigger]");
        if (!trigger) return;

        var name = normalize(trigger.getAttribute("modal-action-trigger"));
        var modal = modals[name];
        if (!modal) return;

        event.preventDefault();
        open(modal, trigger);
      });

      document.addEventListener("click", function (event) {
        var closer = event.target.closest('[modal-action="close"]');
        if (closer && openModal && openModal.contains(closer)) {
          event.preventDefault();
          close();
          return;
        }

        if (openModal && event.target === openModal) {
          close();
        }
      });

      document.addEventListener("keydown", function (event) {
        if ((event.key === "Escape" || event.key === "Esc") && openModal) {
          event.preventDefault();
          close();
        }
      });
    });
  })();

  /*
   * News-Filter/Sort – attribut-gesteuert & erweiterbar
   * Dropdown-Link-Attribute:
   *   data-filter-action="sort"   data-filter-field="date" data-filter-dir="desc|asc"
   *   data-filter-action="filter" data-filter-field="<feld>" data-filter-value="<wert>"
   *   data-filter-action="reset"
   * Ohne Attribute: Text-Fallback (neuste/älteste -> Datums-Sortierung).
   */
  (function () {
    onReady(function () {
      "use strict";

      var FILTER_INCLUDES_HIGHLIGHT = false;

      var FIELDS = {
        date: function (c) {
          var t = c.querySelector("time[datetime-newsteaser]");
          var ms = Date.parse(t ? t.getAttribute("datetime-newsteaser") : "");
          return isNaN(ms) ? 0 : ms;
        },
        "author-id": function (c) {
          return (c.getAttribute("data-newsteaser-author-id") || "").trim().toLowerCase();
        },
        author: function (c) {
          var a = c.querySelector('[data-newsteaser-field="author-name"]');
          return a ? a.textContent.trim().toLowerCase() : "";
        },
        highlight: function (c) {
          return (c.getAttribute("data-newsteaser-highlight-box") || "").trim().toLowerCase();
        }
      };

      function fieldValue(card, field) {
        if (FIELDS[field]) return FIELDS[field](card);
        var v = card.getAttribute("data-newsteaser-" + field);
        if (v == null) v = card.getAttribute("data-" + field);
        return (v || "").trim().toLowerCase();
      }

      function isHighlight(card) {
        return (card.getAttribute("data-newsteaser-highlight-box") || "").toLowerCase() === "true";
      }

      var states = new Map();

      function parseDefaultSort(list) {
        var raw = (list.getAttribute("data-sort") || "").toLowerCase();
        if (!raw) return null;
        var m = raw.split("-");
        var field = m[0] === "published" ? "date" : m[0];
        return { field: field, dir: (m[1] === "asc" ? "asc" : "desc") };
      }

      function getState(list) {
        if (states.has(list)) return states.get(list);
        var cards = Array.prototype.slice.call(
          list.querySelectorAll('[data-cms-component="news-card"]')
        );
        var state = {
          list: list,
          highlight: cards.filter(isHighlight),
          regular: cards.filter(function (c) { return !isHighlight(c); }),
          sort: parseDefaultSort(list),
          filters: {}
        };
        state.originalOrder = state.regular.slice();
        states.set(list, state);
        render(state);
        return state;
      }

      function render(state) {
        var filters = state.filters;
        var keys = Object.keys(filters).filter(function (k) {
          return filters[k] != null && filters[k] !== "";
        });

        function matches(card) {
          return keys.every(function (k) {
            return fieldValue(card, k) === String(filters[k]).toLowerCase();
          });
        }

        state.regular.forEach(function (card) {
          card.style.display = matches(card) ? "" : "none";
        });
        if (FILTER_INCLUDES_HIGHLIGHT) {
          state.highlight.forEach(function (card) {
            card.style.display = matches(card) ? "" : "none";
          });
        }

        var order = state.regular.slice();
        if (state.sort) {
          var f = state.sort.field, dir = state.sort.dir === "asc" ? 1 : -1;
          order.sort(function (a, b) {
            var va = fieldValue(a, f), vb = fieldValue(b, f);
            if (va < vb) return -1 * dir;
            if (va > vb) return 1 * dir;
            return 0;
          });
        } else {
          order = state.originalOrder.slice();
        }
        order.forEach(function (card) { state.list.appendChild(card); });
      }

      function linkAction(link) {
        var a = (link.getAttribute("data-filter-action") || "").toLowerCase();
        if (a === "sort") {
          return {
            type: "sort",
            field: (link.getAttribute("data-filter-field") || "date").toLowerCase(),
            dir: (link.getAttribute("data-filter-dir") || "desc").toLowerCase()
          };
        }
        if (a === "filter") {
          return {
            type: "filter",
            field: (link.getAttribute("data-filter-field") || "").toLowerCase(),
            value: link.getAttribute("data-filter-value")
          };
        }
        if (a === "reset") return { type: "reset" };

        var t = (link.textContent || "").toLowerCase();
        if (/neu|neue?ste/.test(t)) return { type: "sort", field: "date", dir: "desc" };
        if (/alt|ä?lteste|aelteste/.test(t)) return { type: "sort", field: "date", dir: "asc" };
        return null;
      }

      function titleEl(dd) {
        return dd.querySelector("[dropdown-trigger-title]") ||
               dd.querySelector(".article-dropdown-title");
      }

      function updateTitle(dd, link, action) {
        var el = titleEl(dd);
        if (!el) return;
        if (!el.hasAttribute("data-default-title")) {
          el.setAttribute("data-default-title", el.textContent.trim());
        }
        el.textContent = (action && action.type === "reset")
          ? el.getAttribute("data-default-title")
          : (link.textContent || "").trim();
      }

      function markActive(dd, link) {
        Array.prototype.forEach.call(
          dd.querySelectorAll("[article-filter-select]"),
          function (a) {
            var on = a === link;
            a.classList.toggle("is-active", on);
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          }
        );
      }

      function closeWebflowDropdown(dd) {
        var wf = dd.classList.contains("w-dropdown")
          ? dd
          : (dd.querySelector(".w-dropdown") || dd);
        var toggle = wf.querySelector(".w-dropdown-toggle");
        var list = wf.querySelector(".w-dropdown-list");

        ["pointerdown", "mousedown"].forEach(function (type) {
          try {
            document.documentElement.dispatchEvent(
              new MouseEvent(type, { bubbles: true, cancelable: true })
            );
          } catch (e) {}
        });

        if (toggle) {
          toggle.classList.remove("w--open");
          toggle.setAttribute("aria-expanded", "false");
        }
        if (list) list.classList.remove("w--open");
        if (document.activeElement && wf.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      }

      document.addEventListener("click", function (event) {
        var link = event.target.closest("[article-filter-select]");
        if (!link) return;

        var list = link.closest('[data-cms-component="news-list"]');
        if (!list) {
          var scoped = link.closest("[data-filter-target]");
          if (scoped) list = document.querySelector(scoped.getAttribute("data-filter-target"));
        }
        if (!list) return;

        var action = linkAction(link);
        if (!action) return;

        event.preventDefault();
        var state = getState(list);

        if (action.type === "sort") {
          state.sort = { field: action.field, dir: action.dir };
        } else if (action.type === "filter") {
          if (action.value == null || action.value === "") delete state.filters[action.field];
          else state.filters[action.field] = String(action.value).toLowerCase();
        } else if (action.type === "reset") {
          state.filters = {};
          state.sort = parseDefaultSort(list);
        }

        render(state);

        var dd = link.closest(".article-filter-dropdown") || list;
        updateTitle(dd, link, action);
        markActive(dd, link);

        requestAnimationFrame(function () { closeWebflowDropdown(dd); });
      });

      Array.prototype.forEach.call(
        document.querySelectorAll('[data-cms-component="news-list"]'),
        getState
      );
    });
  })();

  (function () {
    /*
     * A11y-Fix: Direktlinks im Mega-Menü (.mega_menu-link.is-secondary)
     * type="link" / aria-expanded stammen aus Webflows Nav-Runtime -> hier entfernt.
     */
    onReady(function () {
      "use strict";
      var links = Array.prototype.slice.call(
        document.querySelectorAll("a.mega_menu-link.is-secondary")
      ).filter(function (el) {
        return !el.hasAttribute("data-mega-trigger") &&
               !el.hasAttribute("data-mega-section") &&
               !el.hasAttribute("aria-controls");
      });
      if (!links.length) return;
      function clean(el) {
        if (el.getAttribute("type") === "link") el.removeAttribute("type");
        if (el.hasAttribute("aria-expanded")) el.removeAttribute("aria-expanded");
      }
      links.forEach(function (el) {
        clean(el);
        new MutationObserver(function () { clean(el); }).observe(el, {
          attributes: true, attributeFilter: ["type", "aria-expanded"]
        });
      });
    });
  })();

/* =========================================================
   YouTube – Zwei-Klick-Lösung (DSGVO)
   - Webflow: Div mit data-yt-id="VIDEO_ID" (KEIN Webflow-YouTube-Element)
   - optional: data-yt-title, data-yt-start (Sekunden)
   - Thumbnail/Overlay im .video-wrapper bleiben bis zum Klick sichtbar
   - Verbindung zu YouTube erst nach Klick (youtube-nocookie.com)
   - Einwilligung gilt für die Sitzung (sessionStorage)
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var PRIVACY_URL = "/datenschutz.html";
    var STORAGE_KEY = "oediv-youtube-consent";

    var players = Array.prototype.slice.call(document.querySelectorAll("[data-yt-id]"));
    if (!players.length) return;

    function hasConsent() {
      try { return sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (e) { return false; }
    }
    function saveConsent() {
      try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) {}
    }
    function wrapperOf(el) {
      return el.closest(".video-wrapper") || el.parentNode;
    }

    function load(el, autoplay) {
      if (el.querySelector("iframe")) return null;

      var id = (el.getAttribute("data-yt-id") || "").trim();
      if (!id) return null;

      var params = "rel=0&controls=1&playsinline=1" + (autoplay ? "&autoplay=1" : "");
      var start = parseInt(el.getAttribute("data-yt-start"), 10);
      if (start > 0) params += "&start=" + start;

      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?" + params;
      frame.title = el.getAttribute("data-yt-title") || "YouTube-Video";
      frame.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.className = "yt-consent-frame";
      el.appendChild(frame);

      var wrap = wrapperOf(el);
      wrap.classList.add("is-yt-loaded");
      var consent = wrap.querySelector(".yt-consent");
      if (consent) consent.parentNode.removeChild(consent);

      return frame;
    }

    function renderConsent(el) {
      var wrap = wrapperOf(el);
      if (wrap.querySelector(".yt-consent")) return;

      var box = document.createElement("div");
      box.className = "yt-consent";

      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn-std";

      var icon = document.createElement("span");
      icon.className = "icon-box-std small";
      icon.setAttribute("aria-hidden", "true");
      var glyph = document.createElement("span");
      glyph.className = "g-material-icon-text";
      glyph.textContent = "play_arrow";
      icon.appendChild(glyph);

      var label = document.createElement("span");
      label.className = "btn-text-span";
      label.textContent = "Video abspielen";

      button.appendChild(icon);
      button.appendChild(label);

      var text = document.createElement("p");
      text.className = "paragraph yt-consent-text";
      text.appendChild(document.createTextNode(
        "Mit Klick auf „Video abspielen“ willigen Sie ein, dass Daten wie Ihre IP-Adresse " +
        "an YouTube (Google) übertragen werden. Mehr dazu in unserer "
      ));
      var privacy = document.createElement("a");
      privacy.href = PRIVACY_URL;
      privacy.textContent = "Datenschutzerklärung";
      text.appendChild(privacy);
      text.appendChild(document.createTextNode("."));

      button.addEventListener("click", function () {
        saveConsent();
        var frame = load(el, true);
        players.forEach(function (other) {
          if (other !== el) {
            load(other, false);
          }
        });
        if (frame) frame.focus();
      });

      box.appendChild(button);
      box.appendChild(text);
      wrap.appendChild(box);
    }

    players.forEach(function (el) {
      if (hasConsent()) load(el, false);
      else renderConsent(el);
    });
  });
})();

/* =========================================================
   Nav Current State – markiert die aktuelle Position im Menü
   - Ebene 1: genau ein Top-Level-Trigger [data-mega-trigger] -> .is-current
     Gewinner = Trigger, dessen Slug am tiefsten im Pfad steht
     (/unternehmen/karriere -> Karriere, nicht Unternehmen);
     ohne Slug-Treffer: Trigger, dessen Panel einen exakt passenden Link hat
   - Ebene 2: [data-mega-section] = nächstes Pfadsegment nach dem Trigger-Slug,
     sowie .mega_menu-link.is-primary, deren URL Präfix des Pfads ist
   - Ebene 3: Link mit exakt passender URL -> .is-current + aria-current="page"
   - Markiert nur im Panel des Gewinners (Platzhalter anderer Menüs zählen nicht)
   - Ignoriert Links mit #, sowie .html, /index, Slash am Ende, Sprachpräfix /en
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var nav = document.querySelector('[data-mega-nav="true"]');
    if (!nav) return;

    var LANG_CODES = ["de", "en"];
    var CLS = "is-current";

    function segmentsOf(path) {
      try { path = decodeURIComponent(path); } catch (e) {}
      var segs = path.toLowerCase().replace(/\.html?$/, "").split("/").filter(Boolean);
      if (segs.length && segs[segs.length - 1] === "index") segs.pop();
      if (segs.length && LANG_CODES.indexOf(segs[0]) !== -1) segs.shift();
      return segs;
    }

    function linkSegs(a) {
      var raw = a.getAttribute("href");
      if (!raw || raw.indexOf("#") !== -1) return null;
      var url;
      try { url = new URL(raw, location.href); } catch (e) { return null; }
      if (url.origin !== location.origin) return null;
      return segmentsOf(url.pathname);
    }

    function isPrefix(a, b) {
      if (a.length > b.length) return false;
      for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    }
    function same(a, b) { return a.length === b.length && isPrefix(a, b); }

    var current = segmentsOf(location.pathname);
    if (!current.length) return; // Startseite: nichts aktiv

    function mark(el, exact) {
      el.classList.add(CLS);
      if (exact) el.setAttribute("aria-current", "page");
    }

    function panelOf(trigger) {
      var id = (trigger.getAttribute("aria-controls") || "").split(/\s+/)[0];
      return id ? document.getElementById(id) : null;
    }

    function exactLinksIn(panel) {
      if (!panel) return [];
      return Array.prototype.filter.call(panel.querySelectorAll("a[href]"), function (a) {
        var s = linkSegs(a);
        return s && s.length && same(s, current);
      });
    }

    var triggers = Array.prototype.slice.call(nav.querySelectorAll("[data-mega-trigger]"));

    /* ---- Ebene 1 ---- */
    var winner = null;
    var best = 0;
    triggers.forEach(function (t) {
      var pos = current.indexOf((t.getAttribute("data-mega-trigger") || "").toLowerCase());
      if (pos !== -1 && pos + 1 > best) { best = pos + 1; winner = t; }
    });
    if (!winner) {
      winner = triggers.filter(function (t) {
        return exactLinksIn(panelOf(t)).length > 0;
      })[0] || null;
    }
    if (!winner) return;

    mark(winner, false);

    var panel = panelOf(winner);
    if (!panel) return;

    /* ---- Ebene 2 ---- */
    var slugPos = current.indexOf((winner.getAttribute("data-mega-trigger") || "").toLowerCase());
    var next = slugPos !== -1 ? current[slugPos + 1] : null;

    if (next) {
      Array.prototype.forEach.call(panel.querySelectorAll("[data-mega-section]"), function (btn) {
        if ((btn.getAttribute("data-mega-section") || "").toLowerCase() === next) mark(btn, false);
      });
    }

    Array.prototype.forEach.call(
      panel.querySelectorAll("a.mega_menu-link.is-primary[href]"),
      function (a) {
        var s = linkSegs(a);
        if (s && s.length && isPrefix(s, current)) mark(a, same(s, current));
      }
    );

    /* ---- Ebene 3 ---- */
    exactLinksIn(panel).forEach(function (a) { mark(a, true); });
  });
})();

/* =========================================================
   Std Slider – Equal Height (+ Testimonial 16:9 bei Stapel-Layout)
   - aktiv für .std-slider mit .testimonial-slide-big-wrapper
     oder mit Attribut data-slider-equal-height
   - misst die natürliche Inhaltshöhe jedes Slides, höchster gibt Höhe vor
     (-> --std-slider-slide-height am Slider)
   - erkennt, ob Bild + Text untereinander stehen -> .is-stacked
     (dann Bild fest 16:9, kein Hoch-/Quadratformat)
   - neu messen bei Resize (nur Breitenänderung), Bild-Load, Fonts, window.load
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var sliders = Array.prototype.filter.call(
      document.querySelectorAll(".std-slider"),
      function (s) {
        return s.hasAttribute("data-slider-equal-height") ||
          !!s.querySelector(".testimonial-slide-big-wrapper");
      }
    );
    if (!sliders.length) return;

    function detectStacked(slider) {
      var img = slider.querySelector(".testimonial-slide-big-box.is-image");
      if (!img) return false;
      var txt = img.parentNode.querySelector(".testimonial-slide-big-box:not(.is-image)");
      if (!txt) return false;
      var a = img.getBoundingClientRect();
      var b = txt.getBoundingClientRect();
      if (!a.height || !b.height) return false;
      return b.top >= a.bottom - 1;
    }

    function measure(slider) {
      var slides = slider.querySelectorAll(".std-slider-slide");
      if (!slides.length) return;

      // Ausgangszustand: keine erzwungene Höhe, kein Stapel-Modus
      slider.removeAttribute("data-equal-height-ready");
      slider.style.removeProperty("--std-slider-slide-height");
      slider.classList.remove("is-stacked");

      // Layout erkennen (Webflow-Original), dann 16:9-Modus setzen
      slider.classList.toggle("is-stacked", detectStacked(slider));

      // Natürliche Inhaltshöhe messen
      slider.classList.add("is-measuring");
      var max = 0;
      for (var i = 0; i < slides.length; i++) {
        max = Math.max(max, slides[i].getBoundingClientRect().height);
      }
      slider.classList.remove("is-measuring");

      if (max > 0) {
        slider.style.setProperty("--std-slider-slide-height", Math.ceil(max) + "px");
        slider.setAttribute("data-equal-height-ready", "");
      }
    }

    sliders.forEach(function (slider) {
      var frame = null;
      function schedule() {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = null;
          measure(slider);
        });
      }

      Array.prototype.forEach.call(slider.querySelectorAll("img"), function (img) {
        if (!img.complete) img.addEventListener("load", schedule, { once: true });
      });

      var lastWidth = slider.getBoundingClientRect().width;
      window.addEventListener("resize", function () {
        var w = slider.getBoundingClientRect().width;
        if (w === lastWidth) return;
        lastWidth = w;
        schedule();
      }, { passive: true });

      if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
      window.addEventListener("load", schedule);

      schedule();
    });
  });
})();

/* =========================================================
   Insight-Artikel – Inhaltsverzeichnis (TOC) aus Rich-Text
   - nav[data-insight-component="toc"] mit einer Muster-<li> als Vorlage
   - Quelle: [data-insight-field="body"] (Fallback: .w-richtext)
   - Ebenen: data-toc-levels="h2,h3" am nav (Standard h2,h3)
   - IDs aus Text (Umlaute -> ae/oe/ue/ss), eindeutig
   - sichtbar erst ab data-toc-min (Standard 2) Überschriften
   - aktueller Abschnitt: .is-current + aria-current="location"
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    Array.prototype.forEach.call(
      document.querySelectorAll('[data-insight-component="toc"]'),
      function (nav) {
        var scope = nav.closest(".article-copy-wrapper") || document;
        var body = scope.querySelector('[data-insight-field="body"]') ||
          document.querySelector('[data-insight-field="body"]') ||
          scope.querySelector(".w-richtext");
        if (!body) return;

        var levels = (nav.getAttribute("data-toc-levels") || "h2,h3").toLowerCase();
        var min = parseInt(nav.getAttribute("data-toc-min"), 10) || 2;
        var headings = Array.prototype.filter.call(
          body.querySelectorAll(levels),
          function (h) { return h.textContent.trim(); }
        );

        var list = nav.querySelector("ul, ol");
        var tpl = list && list.querySelector("li");
        if (!list || !tpl || headings.length < min) return;

        var tplText = tpl.querySelector(".data-insight-toc-list-text");
        var textClass = tplText ? tplText.className : "data-insight-toc-list-text";
        tpl = tpl.cloneNode(false); // nur das <li> mit Klassen
        list.textContent = "";

        var used = {};
        function slug(text) {
          var s = text.toLowerCase()
            .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
            .normalize("NFD").replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "abschnitt";
          var base = s, i = 2;
          while (used[s] || (document.getElementById(s) && !used[s])) s = base + "-" + i++;
          used[s] = true;
          return s;
        }

        var topLevel = headings[0].tagName;
        var links = headings.map(function (h) {
          if (!h.id) h.id = slug(h.textContent.trim());
          else used[h.id] = true;

          var li = tpl.cloneNode(false);
          if (h.tagName !== topLevel) li.classList.add("is-sub");

          var a = document.createElement("a");
          a.className = textClass;
          a.href = "#" + h.id;
          a.textContent = h.textContent.trim();

          li.appendChild(a);
          list.appendChild(li);
          return a;
        });

        nav.hidden = false;

        /* aktuellen Abschnitt markieren */
        if (!("IntersectionObserver" in window)) return;
        var current = null;
        function setCurrent(a) {
          if (a === current) return;
          if (current) { current.classList.remove("is-current"); current.removeAttribute("aria-current"); }
          current = a;
          if (a) { a.classList.add("is-current"); a.setAttribute("aria-current", "location"); }
        }

        var visible = {};
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
          for (var i = 0; i < headings.length; i++) {
            if (visible[headings[i].id]) { setCurrent(links[i]); return; }
          }
        }, { rootMargin: "-15% 0px -70% 0px" });

        headings.forEach(function (h) { io.observe(h); });
      }
    );
  });
})();

/* =========================================================
   HubSpot-Formulare – Klick-Einwilligung (DSGVO)
   - Klassisches Embed:
     <div class="hs-form-frame" data-region="eu1" data-form-id="…" data-portal-id="…"></div>
     -> lädt /forms/embed/<portal>.js
   - Developer-Embed:
     <div class="hs-form-html" data-region="eu1" data-form-id="…" data-portal-id="…"></div>
     -> lädt /forms/embed/developer/<portal>.js
   - (KEIN <script src="…hsforms.net…"> im Webflow-Embed)
   - optional: data-hs-fallback="mail@domain.de" (alternative Kontaktmöglichkeit im Hinweis)
   - Einwilligung gilt für die Sitzung (sessionStorage), dann alle Formulare direkt
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var PRIVACY_URL = "/datenschutz.html";
    var STORAGE_KEY = "oediv-hubspot-consent";

    var frames = Array.prototype.slice.call(
      document.querySelectorAll(".hs-form-frame[data-portal-id], .hs-form-html[data-portal-id]")
    );
    if (!frames.length) return;

    var loaded = {};

    function hasConsent() {
      try { return sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (e) { return false; }
    }
    function saveConsent() {
      try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) {}
    }

    function loadAll() {
      frames.forEach(function (frame) {
        var box = frame.previousElementSibling;
        if (box && box.classList.contains("hs-consent")) box.parentNode.removeChild(box);
        frame.hidden = false;

        var region = frame.getAttribute("data-region") || "eu1";
        var portal = frame.getAttribute("data-portal-id");
        var dev = frame.classList.contains("hs-form-html");
        var src = "https://js-" + region + ".hsforms.net/forms/embed/" +
          (dev ? "developer/" : "") + encodeURIComponent(portal.trim()) + ".js";
        if (loaded[src]) return;
        loaded[src] = true;

        var s = document.createElement("script");
        s.src = src;
        s.defer = true;
        document.head.appendChild(s);
      });
    }

    function renderConsent(frame) {
      frame.hidden = true;

      var box = document.createElement("div");
      box.className = "hs-consent";

      var text = document.createElement("p");
      text.className = "paragraph hs-consent-text";
      text.appendChild(document.createTextNode(
        "Dieses Formular wird von HubSpot bereitgestellt. Mit Klick auf „Formular laden“ " +
        "willigen Sie ein, dass Daten wie Ihre IP-Adresse an HubSpot übertragen werden. " +
        "Mehr dazu in unserer "
      ));
      var privacy = document.createElement("a");
      privacy.href = PRIVACY_URL;
      privacy.textContent = "Datenschutzerklärung";
      text.appendChild(privacy);
      text.appendChild(document.createTextNode("."));

      var fallback = frame.getAttribute("data-hs-fallback");
      if (fallback) {
        text.appendChild(document.createTextNode(" Alternativ erreichen Sie uns per E-Mail an "));
        var mail = document.createElement("a");
        mail.href = "mailto:" + fallback;
        mail.textContent = fallback;
        text.appendChild(mail);
        text.appendChild(document.createTextNode("."));
      }

      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn-std";
      var label = document.createElement("span");
      label.className = "btn-text-span";
      label.textContent = "Formular laden";
      button.appendChild(label);

      button.addEventListener("click", function () {
        saveConsent();
        loadAll();
        frame.setAttribute("tabindex", "-1");
        frame.focus();
      });

      box.appendChild(text);
      box.appendChild(button);
      frame.parentNode.insertBefore(box, frame);
    }

    if (hasConsent()) loadAll();
    else frames.forEach(renderConsent);
  });
})();

/* =========================================================
   Glossar – Buchstabenfilter
   Markup-Vertrag:
   - nav[data-glossary-filter="<list-id>"]
       button[data-glossary-letter]  → "all" | "A"–"Z"
   - #<list-id>  (die Karten-Liste)
       [data-cms-component="glossary-card"]
         [data-glossaryteaser-field="term"]  (Begrifftext)
   - [data-glossary-empty]  (Leerzustand, standard display:none per CSS)
   CSS-Klassen (Webflow): .is-active, .is-disabled
   Hash: #glossar-<buchstabe-klein> bzw. kein Hash für "all"
   Mehrere Filter-Navs pro Seite werden unterstützt.
   nav._oedivRefresh() – nach CMS-Nachladen aufrufen.
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var HASH_PREFIX = "glossar-";

    function initialOf(term) {
      var ch = term.trim().charAt(0).toUpperCase();
      if (ch === "\xC4") return "A"; // Ä
      if (ch === "\xD6") return "O"; // Ö
      if (ch === "\xDC") return "U"; // Ü
      if (ch >= "A" && ch <= "Z") return ch;
      return "#";
    }

    var navs = Array.prototype.slice.call(
      document.querySelectorAll("nav[data-glossary-filter]")
    );
    if (!navs.length) return;

    navs.forEach(function (nav) {
      if (nav.dataset.glossaryInit) return; // idempotent
      nav.dataset.glossaryInit = "1";

      var listId = nav.getAttribute("data-glossary-filter");
      var list = document.getElementById(listId);
      if (!list) return;

      var empty = list.querySelector("[data-glossary-empty]");
      var btns = Array.prototype.slice.call(
        nav.querySelectorAll("button[data-glossary-letter]")
      );
      var cards = [];
      var usedLetters = {};
      var currentLetter = "all";

      /* Karten neu scannen + Buttons aktualisieren (bei CMS-Nachladen wiederholbar) */
      function refresh() {
        cards = Array.prototype.slice.call(
          list.querySelectorAll('[data-cms-component="glossary-card"]')
        );
        usedLetters = {};
        cards.forEach(function (card) {
          var termEl = card.querySelector('[data-glossaryteaser-field="term"]');
          var initial = termEl ? initialOf(termEl.textContent) : "#";
          card.setAttribute("data-glossary-initial", initial);
          usedLetters[initial] = true;
        });

        btns.forEach(function (btn) {
          var letter = btn.getAttribute("data-glossary-letter");
          if (letter === "all") return;
          var empty = !usedLetters[letter];
          btn.classList.toggle("is-disabled", empty);
          btn.disabled = empty;
          if (empty) btn.setAttribute("aria-disabled", "true");
          else btn.removeAttribute("aria-disabled");
        });

        applyFilter(currentLetter);
      }

      function applyFilter(letter) {
        currentLetter = letter;
        var showAll = (letter === "all");
        var anyVisible = false;

        cards.forEach(function (card) {
          var match = showAll || card.getAttribute("data-glossary-initial") === letter;
          card.style.display = match ? "" : "none";
          if (match) anyVisible = true;
        });

        if (empty) empty.style.display = anyVisible ? "" : "block";

        btns.forEach(function (btn) {
          var active = btn.getAttribute("data-glossary-letter") === letter;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }

      function letterFromHash() {
        var hash = location.hash.replace("#", "");
        if (!hash || hash.indexOf(HASH_PREFIX) !== 0) return "all";
        var candidate = hash.slice(HASH_PREFIX.length).toUpperCase();
        if (candidate.length === 1 && usedLetters[candidate]) return candidate;
        return "all";
      }

      function pushHash(letter) {
        var target = letter === "all" ? "" : "#" + HASH_PREFIX + letter.toLowerCase();
        if (history.replaceState) {
          history.replaceState(null, "", target || location.pathname + location.search);
        }
      }

      /* Klick-Handler – einmalig binden */
      nav.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-glossary-letter]");
        if (!btn || btn.disabled) return;
        var letter = btn.getAttribute("data-glossary-letter");
        applyFilter(letter);
        pushHash(letter);
      });

      nav._oedivRefresh = refresh;

      /* Startzustand */
      currentLetter = letterFromHash();
      refresh();
    });
  });
})();

/* =========================================================
   Karten-Filter (Experten + Blog-Insights) – generalisiert
   Jede Konfiguration beschreibt einen Filtertyp:

   Experten:
   - nav.experts-filter[data-person-filter="<list-id>"]
       button.glossary-btn[data-person-filter-value]
     Karte: [data-person-area], Leerzustand: [data-person-empty]
     Hash: #experten-<erster Key> | #experten-weitere

   Blog-Insights:
   - nav[data-insight-filter="<list-id>"]
       button.glossary-btn[data-insight-filter-value]
     Karte: [data-insight-area], Leerzustand: [data-insight-empty]
     Hash: #beitraege-<erster Key> | #beitraege-weitere

   Gemeinsam: Werte "all" | "none" | "key1 key2 …" (Leerzeichen-getrennt),
   Hash-Zustand, mobiles select + Label (experts-filter-label/select),
   sr-only-Status, is-active/aria-pressed, idempotent.
   Karten = Direktkinder ohne .w-embed und ohne Leerzustand-Element.
   nav._oedivRefresh() – nach CMS-Nachladen aufrufen.
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var FILTER_CONFIGS = [
      {
        navAttr:      "data-person-filter",
        btnAttr:      "data-person-filter-value",
        areaAttr:     "data-person-area",
        emptyAttr:    "data-person-empty",
        initKey:      "personFilterInit",
        hashPrefix:   "experten-",
        hashNone:     "experten-weitere",
        selectPrefix: "experts-filter-select-",
        singular:     " Experte",
        plural:       " Experten"
      },
      {
        navAttr:      "data-insight-filter",
        btnAttr:      "data-insight-filter-value",
        areaAttr:     "data-insight-area",
        emptyAttr:    "data-insight-empty",
        initKey:      "insightFilterInit",
        hashPrefix:   "beitraege-",
        hashNone:     "beitraege-weitere",
        selectPrefix: "insight-filter-select-",
        singular:     " Beitrag",
        plural:       " Beiträge"
      },
      {
        navAttr:      "data-case-filter",
        btnAttr:      "data-case-filter-value",
        areaAttr:     "data-case-area",
        emptyAttr:    "data-case-empty",
        initKey:      "caseFilterInit",
        hashPrefix:   "cases-",
        hashNone:     "cases-weitere",
        selectPrefix: "case-filter-select-",
        singular:     " Case",
        plural:       " Cases"
      },
      {
        navAttr:      "data-whitepaper-filter",
        btnAttr:      "data-whitepaper-filter-value",
        areaAttr:     "data-whitepaper-area",
        emptyAttr:    "data-whitepaper-empty",
        initKey:      "whitepaperFilterInit",
        hashPrefix:   "whitepaper-",
        hashNone:     "whitepaper-weitere",
        selectPrefix: "whitepaper-filter-select-",
        singular:     " Whitepaper",
        plural:       " Whitepaper"
      },
      {
        navAttr:      "data-webinar-filter",
        btnAttr:      "data-webinar-filter-value",
        areaAttr:     "data-webinar-area",
        emptyAttr:    "data-webinar-empty",
        initKey:      "webinarFilterInit",
        hashPrefix:   "webinare-",
        hashNone:     "webinare-weitere",
        selectPrefix: "webinar-filter-select-",
        singular:     " Webinar",
        plural:       " Webinare"
      }
    ];

    function initFilter(cfg) {
      var navs = Array.prototype.slice.call(
        document.querySelectorAll("nav[" + cfg.navAttr + "]")
      );

      navs.forEach(function (nav) {
        if (nav.dataset[cfg.initKey]) return; // idempotent
        nav.dataset[cfg.initKey] = "1";

        var listId = nav.getAttribute(cfg.navAttr);
        var list   = document.getElementById(listId);
        if (!list) return;

        var btns     = Array.prototype.slice.call(
          nav.querySelectorAll("button[" + cfg.btnAttr + "]")
        );
        /* Leerzustand: erst in der Liste, sonst direkt dahinter (Blog/Cases) */
        var emptyEl  = list.querySelector("[" + cfg.emptyAttr + "]") ||
          (list.nextElementSibling && list.nextElementSibling.hasAttribute(cfg.emptyAttr)
            ? list.nextElementSibling : null);
        var cards    = [];
        var currentValue = "all";
        var select   = null;
        var selectId = cfg.selectPrefix + listId;

        /* Screenreader-Statusmeldung – NACH dem nav, nicht darin (nav ist Flex-Zeile) */
        var statusEl = document.createElement("span");
        statusEl.setAttribute("aria-live", "polite");
        statusEl.setAttribute("aria-atomic", "true");
        statusEl.className = "sr-only";
        nav.insertAdjacentElement("afterend", statusEl);

        /* ---- Hilfsfunktionen ---- */
        function areasOf(card) {
          var raw = (card.getAttribute(cfg.areaAttr) || "").trim();
          return raw ? raw.split(/\s+/) : [];
        }

        function cardMatches(card, value) {
          if (value === "all") return true;
          var areas = areasOf(card);
          if (value === "none") return areas.length === 0;
          var keys = value.split(/\s+/);
          for (var i = 0; i < keys.length; i++) {
            if (areas.indexOf(keys[i]) !== -1) return true;
          }
          return false;
        }

        function scanCards() {
          cards = Array.prototype.filter.call(
            list.children,
            function (el) {
              return !el.classList.contains("w-embed") &&
                     !el.hasAttribute(cfg.emptyAttr);
            }
          );
        }

        function updateButtonStates() {
          btns.forEach(function (btn) {
            var val = btn.getAttribute(cfg.btnAttr);
            if (val === "all") {
              btn.classList.remove("is-disabled");
              btn.disabled = false;
              btn.removeAttribute("aria-disabled");
              return;
            }
            var hasMatch = false;
            for (var i = 0; i < cards.length; i++) {
              if (cardMatches(cards[i], val)) { hasMatch = true; break; }
            }
            btn.classList.toggle("is-disabled", !hasMatch);
            btn.disabled = !hasMatch;
            if (!hasMatch) btn.setAttribute("aria-disabled", "true");
            else           btn.removeAttribute("aria-disabled");
          });
        }

        function updateSelectState() {
          if (!select) return;
          Array.prototype.forEach.call(select.options, function (opt) {
            var disabled = false;
            for (var i = 0; i < btns.length; i++) {
              if (btns[i].getAttribute(cfg.btnAttr) === opt.value) {
                disabled = btns[i].disabled;
                break;
              }
            }
            opt.disabled = disabled;
          });
          select.value = currentValue;
        }

        function applyFilter(value) {
          currentValue = value;
          var count = 0;

          cards.forEach(function (card) {
            var show = cardMatches(card, value);
            card.style.display = show ? "" : "none";
            if (show) count++;
          });

          if (emptyEl) emptyEl.style.display = count === 0 ? "block" : "";

          btns.forEach(function (btn) {
            var active = btn.getAttribute(cfg.btnAttr) === value;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-pressed", active ? "true" : "false");
          });

          if (select) select.value = value;

          statusEl.textContent =
            count + (count === 1 ? cfg.singular : cfg.plural) + " angezeigt";
        }

        function refresh() {
          scanCards();
          updateButtonStates();
          applyFilter(currentValue);
          updateSelectState();
        }

        function valueFromHash() {
          var hash = location.hash.replace("#", "");
          if (!hash) return "all";
          if (hash === cfg.hashNone) return "none";
          if (hash.indexOf(cfg.hashPrefix) !== 0) return "all";
          var key = hash.slice(cfg.hashPrefix.length);
          for (var i = 0; i < btns.length; i++) {
            var val = (btns[i].getAttribute(cfg.btnAttr) || "").trim();
            if (val === key || val.split(/\s+/)[0] === key) return val;
          }
          return "all";
        }

        function pushHash(value) {
          var target = "";
          if (value === "none") {
            target = "#" + cfg.hashNone;
          } else if (value !== "all") {
            target = "#" + cfg.hashPrefix + value.split(/\s+/)[0];
          }
          if (history.replaceState) {
            history.replaceState(null, "", target || location.pathname + location.search);
          }
        }

        /* ---- Natives <select> für Mobil ---- */
        function buildSelect() {
          var existing = document.getElementById(selectId);
          if (existing) { select = existing; return; } // idempotent

          var label = document.createElement("label");
          label.className = "experts-filter-label";
          label.htmlFor = selectId;
          label.textContent = "Bereich";

          select = document.createElement("select");
          select.className = "experts-filter-select";
          select.id = selectId;

          btns.forEach(function (btn) {
            var opt    = document.createElement("option");
            var textEl = btn.querySelector(".glossary-btn-text");
            opt.textContent = (textEl ? textEl.textContent : btn.textContent).trim();
            opt.value  = btn.getAttribute(cfg.btnAttr);
            select.appendChild(opt);
          });

          select.addEventListener("change", function () {
            applyFilter(select.value);
            pushHash(select.value);
          });

          /* DOM-Reihenfolge: nav | label | select | statusEl */
          nav.insertAdjacentElement("afterend", select);
          nav.insertAdjacentElement("afterend", label);
        }

        /* ---- Event-Handler ---- */
        nav.addEventListener("click", function (e) {
          var btn = e.target.closest("button[" + cfg.btnAttr + "]");
          if (!btn || btn.disabled) return;
          var value = btn.getAttribute(cfg.btnAttr);
          applyFilter(value);
          pushHash(value);
        });

        window.addEventListener("hashchange", function () {
          applyFilter(valueFromHash());
        });

        nav._oedivRefresh = refresh;

        /* ---- Startzustand ---- */
        scanCards();
        buildSelect();
        updateButtonStates();
        currentValue = valueFromHash();
        applyFilter(currentValue);
        updateSelectState();
      });
    }

    FILTER_CONFIGS.forEach(initFilter);
  });
})();

/* =========================================================
   AVV-Download – Suche + mobiler Spalten-Umschalter +
   Frühere-Versionen Akkordeon
   Markup-Vertrag:
   - input[data-avv-search]
   - [data-avv-switch] > button[data-avv-switch-value="services"|"produkte"]
   - [data-avv-status]  (Klasse sr-only, schon im HTML)
   - [data-avv-col="services"|"produkte"]  (Spalten-Wrapper)
       #avv-services / #avv-produkte  (Listen)
         .avv-article (Zeilen, direkte Kinder ohne .w-embed)
           [data-avvteaser-field="title"]
           [data-avvteaser-field="former-names"]
           p.details-old-version[data-avvteaser-if="past-versions"]
           [data-cms-component="avv-versions-past"]
       [data-avv-empty]  (Leerzustand pro Spalte)
   html.avv-js  = per JS gesetzt; CSS nutzt diese Klasse für Umschalter-Logik
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";

    var input = document.querySelector("input[data-avv-search]");
    if (!input) return;

    /* idempotent + CSS-Scope */
    var html = document.documentElement;
    if (html.classList.contains("avv-js")) return;
    html.classList.add("avv-js");

    var switchEl = document.querySelector("[data-avv-switch]");
    var statusEl = document.querySelector("[data-avv-status]");

    var colEls  = {
      services: document.querySelector('[data-avv-col="services"]'),
      produkte:  document.querySelector('[data-avv-col="produkte"]')
    };
    var listEls = {
      services: document.getElementById("avv-services"),
      produkte:  document.getElementById("avv-produkte")
    };

    /* ---- Hilfsfunktionen ---- */
    function getRows(list) {
      if (!list) return [];
      return Array.prototype.filter.call(list.children, function (el) {
        return !el.classList.contains("w-embed");
      });
    }

    function normalize(s) {
      return (s || "").toLowerCase()
        .replace(/ä/g, "ae").replace(/ö/g, "oe")
        .replace(/ü/g, "ue").replace(/ß/g, "ss");
    }

    function rowText(row) {
      var t = row.querySelector('[data-avvteaser-field="title"]');
      var f = row.querySelector('[data-avvteaser-field="former-names"]');
      return normalize((t ? t.textContent : "") + " " + (f ? f.textContent : ""));
    }

    /* ---- Umschalter (vor applySearch definieren, damit Auto-Switch möglich) ---- */
    var switchBtns = [];
    var activateSwitch = function () {};

    if (switchEl) {
      switchBtns = Array.prototype.slice.call(
        switchEl.querySelectorAll("button[data-avv-switch-value]")
      );

      activateSwitch = function (value) {
        switchBtns.forEach(function (btn) {
          var active = btn.getAttribute("data-avv-switch-value") === value;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
        ["services", "produkte"].forEach(function (key) {
          if (colEls[key]) colEls[key].classList.toggle("is-active", key === value);
        });
      };

      switchEl.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-avv-switch-value]");
        if (!btn) return;
        activateSwitch(btn.getAttribute("data-avv-switch-value"));
      });

      activateSwitch("services"); // Startzustand
    }

    /* ---- Suche ---- */
    function applySearch() {
      var q = normalize(input.value);
      var counts = { services: 0, produkte: 0 };

      ["services", "produkte"].forEach(function (key) {
        var rows  = getRows(listEls[key]);
        var col   = colEls[key];
        var empty = col && col.querySelector("[data-avv-empty]");
        var count = 0;

        rows.forEach(function (row) {
          var match = !q || rowText(row).indexOf(q) !== -1;
          row.style.display = match ? "" : "none";
          if (match) count++;
        });

        counts[key] = count;
        if (empty) empty.style.display = count === 0 ? "block" : "";
      });

      var total = counts.services + counts.produkte;
      if (statusEl) {
        statusEl.textContent = total + (total === 1 ? " Eintrag" : " Einträge") + " gefunden";
      }

      /* Auto-Switch auf Mobil: aktive Spalte leer, andere hat Treffer */
      if (switchEl && q && window.innerWidth < 992) {
        var activeKey = null;
        ["services", "produkte"].forEach(function (k) {
          if (colEls[k] && colEls[k].classList.contains("is-active")) activeKey = k;
        });
        if (activeKey) {
          var otherKey = activeKey === "services" ? "produkte" : "services";
          if (counts[activeKey] === 0 && counts[otherKey] > 0) {
            activateSwitch(otherKey);
          }
        }
      }
    }

    input.addEventListener("input", applySearch);

    /* ---- Frühere-Versionen Akkordeon ---- */
    var pastIdCounter = 0;

    function initPastVersionToggles(scope) {
      var articles = Array.prototype.slice.call(
        (scope || document).querySelectorAll(".avv-article")
      );
      articles.forEach(function (article) {
        var p = article.querySelector(
          'p.details-old-version[data-avvteaser-if="past-versions"]'
        );
        if (!p) return;
        if (p.querySelector("button.avv-past-toggle")) return; // idempotent

        var list = p.nextElementSibling;
        if (!list || list.getAttribute("data-cms-component") !== "avv-versions-past") return;

        if (!list.id) list.id = "avv-past-" + (++pastIdCounter);

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "avv-past-toggle";
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-controls", list.id);
        btn.textContent = p.textContent.trim();

        var icon = document.createElement("span");
        icon.className = "avv-past-toggle-icon";
        icon.setAttribute("aria-hidden", "true");
        btn.appendChild(icon);

        p.textContent = "";
        p.appendChild(btn);

        list.hidden = true;

        btn.addEventListener("click", function () {
          var expanded = btn.getAttribute("aria-expanded") === "true";
          btn.setAttribute("aria-expanded", String(!expanded));
          list.hidden = expanded;
        });
      });
    }

    /* ---- CMS-Nachladen ---- */
    document.addEventListener("oediv:content-loaded", function (e) {
      var t = e.target;
      if (t === listEls.services || t === listEls.produkte) {
        initPastVersionToggles(t);
        applySearch();
      }
    });

    initPastVersionToggles(document);
    applySearch(); // Startzustand
  });
})();

/* =========================================================
   CMS-Nachladen – zentraler oediv:content-loaded Listener
   Das CMS löst auf dem Listen-Container aus:
     new CustomEvent("oediv:content-loaded", {
       bubbles: true,
       detail: { type: "experts" | "glossary" | … }
     })
   Hier werden Slider, Counter und Filter für den betroffenen
   Container neu initialisiert (alle Ops idempotent).
   ========================================================= */
/*
 * Standort-Tabs – tauscht Card + Hintergrundbild per Schlüssel.
 * Kopplung: [data-location-tab] / [data-location-card] / [data-location-image]
 * Elegant via Opacity-Crossfade; .is-active bleibt der Zustands-Marker.
 */
(function () {

  onReady(function () {
    "use strict";

    var section = document.querySelector(".is-standorte") || document;

    var tabs = Array.prototype.slice.call(
      section.querySelectorAll("[data-location-tab]")
    );
    var cards = Array.prototype.slice.call(
      section.querySelectorAll("[data-location-card]")
    );
    var images = Array.prototype.slice.call(
      section.querySelectorAll("[data-location-image]")
    );
    if (!tabs.length || !cards.length) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Cards überlagern sich zum Crossfaden -> Wrapper als Grid-Stapel
    var cardParent = cards[0].parentNode;
    cardParent.style.display = "grid";

    function byKey(list, key) {
      for (var i = 0; i < list.length; i++) {
        if (
          (list[i].getAttribute("data-location-card") ||
            list[i].getAttribute("data-location-image")) === key
        ) return list[i];
      }
      return null;
    }

    // Grundzustand: nur aktive Elemente sichtbar, Rest ausgeblendet (aber im Fluss)
    function prime(list) {
      list.forEach(function (el) {
        var on = el.classList.contains("is-active");
        el.style.opacity = on ? "1" : "0";
        el.style.pointerEvents = on ? "" : "none";
        if (!on) el.setAttribute("aria-hidden", "true");
        else el.removeAttribute("aria-hidden");
      });
    }
    prime(cards);
    prime(images);

    function activate(key) {
      // Tabs: Klasse + a11y
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-location-tab") === key;
        t.classList.toggle("is-active", on);
        if (on) t.setAttribute("aria-current", "true");
        else t.removeAttribute("aria-current");
      });

      crossfade(cards, "data-location-card", key);
      crossfade(images, "data-location-image", key);
    }

    function crossfade(list, attr, key) {
      list.forEach(function (el) {
        var on = el.getAttribute(attr) === key;
        el.classList.toggle("is-active", on);
        el.style.opacity = on ? "1" : "0";
        el.style.pointerEvents = on ? "" : "none";
        if (on) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", "true");
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function (e) {
        e.preventDefault();
        var key = tab.getAttribute("data-location-tab");
        if (tab.classList.contains("is-active") && byKey(cards, key)) {
          // schon aktiv -> nichts tun
          if (
            cards.filter(function (c) { return c.classList.contains("is-active"); })[0] ===
            byKey(cards, key)
          ) return;
        }
        activate(key);
      });
    });
  });
})();

/*
 * Standort-Karten mit Einwilligung (DSGVO)
 * - Map-Box: [id^="load-map-"] oder [data-map-query]
 * - Suchtext (Reihenfolge):
 *     1. data-map-query (kompletter Suchtext)
 *     2. Koordinaten: data-map-coords > COORDS[standort]
 *     3. Name + Adresse – nur wenn data-map-name oder NAME_OVERRIDES gesetzt
 *     4. Adresse aus <strong> in .lr-gridbox-text-summary (Standard)
 * - Erst Platzhalter + "Karte laden"; Klick lädt ALLE Karten der Seite
 * - Einwilligung gilt für die Browser-Sitzung (sessionStorage)
 * - "Auf Google Maps anzeigen"-Links mit href="#" werden automatisch befüllt
 */
(function () {

  onReady(function () {
    "use strict";

    /* ---- Konfiguration ---- */
    var PRIVACY_URL = "/datenschutz";        // Link zur Datenschutzerklärung
    var STORAGE_KEY = "oediv-maps-consent";
    var REMEMBER_CONSENT = true;              // false = bei jedem Seitenaufruf neu fragen

    // Schlüssel = Teil nach "load-map-" (z. B. "chemnitz")
    // Nur eintragen, wenn die Suche in Google Maps nachweislich den Eintrag findet.
    var NAME_OVERRIDES = {
      chemnitz: "OEDIV HR Services"
    };

    // Sicherste Variante: Koordinaten (Rechtsklick in Google Maps -> oberster Eintrag)
    var COORDS = {
      // chemnitz: "50.8123, 12.9456"
    };

    var maps = Array.prototype.slice.call(
      document.querySelectorAll('[id^="load-map-"], [data-map-query]')
    );
    if (!maps.length) return;

    function clean(text) {
      return (text || "")
        .replace(/\s*·\s*/g, ", ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function getKey(el) {
      return (el.id || "").replace(/^load-map-/, "").toLowerCase();
    }

    function getAddress(el) {
      var grid = el.closest(".left-right-grid") || el.parentNode;
      var strong = grid && grid.querySelector(".lr-gridbox-text-summary strong");
      return strong ? clean(strong.textContent) : "";
    }

    function getQuery(el) {
      var key = getKey(el);

      var manual = el.getAttribute("data-map-query");
      if (manual) return clean(manual);

      var coords = el.getAttribute("data-map-coords") || COORDS[key];
      if (coords) return clean(coords);

      var address = getAddress(el);
      var name = el.getAttribute("data-map-name") || NAME_OVERRIDES[key];

      if (name && address) {
        name = clean(name);
        if (address.toLowerCase().indexOf(name.toLowerCase()) !== -1) return address;
        return name + ", " + address;
      }

      return address || ("OEDIV " + key);
    }

    function hasConsent() {
      try { return sessionStorage.getItem(STORAGE_KEY) === "1"; }
      catch (e) { return false; }
    }

    function saveConsent() {
      if (!REMEMBER_CONSENT) return;
      try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (e) {}
    }

    function renderPlaceholder(el) {
      if (el.querySelector("iframe, .map-consent")) return;

      var box = document.createElement("div");
      box.className = "map-consent";

      var text = document.createElement("p");
      text.className = "paragraph";
      text.appendChild(document.createTextNode(
        "Beim Laden der Karte werden Daten, z. B. Ihre IP-Adresse, an Google übertragen. " +
        "Weitere Informationen finden Sie in unserer "
      ));
      var privacy = document.createElement("a");
      privacy.href = PRIVACY_URL;
      privacy.textContent = "Datenschutzerklärung";
      text.appendChild(privacy);
      text.appendChild(document.createTextNode("."));

      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn-std card-btn outline";
      var label = document.createElement("span");
      label.className = "btn-text-span";
      label.textContent = "Karte laden";
      button.appendChild(label);

      button.addEventListener("click", function () {
        saveConsent();
        loadAll();
        var frame = el.querySelector("iframe");
        if (frame) frame.focus();
      });

      box.appendChild(text);
      box.appendChild(button);
      el.appendChild(box);
    }

    function loadMap(el) {
      if (el.querySelector("iframe")) return;

      var query = getQuery(el);
      var frame = document.createElement("iframe");
      frame.src = "https://www.google.com/maps?q=" + encodeURIComponent(query) +
        "&z=16&output=embed";
      frame.title = "Karte: " + (getAddress(el) || query);
      frame.loading = "lazy";
      frame.referrerPolicy = "no-referrer-when-downgrade";
      frame.allowFullscreen = true;

      el.textContent = "";
      el.appendChild(frame);
    }

    function loadAll() {
      maps.forEach(loadMap);
    }

    // "Auf Google Maps anzeigen"-Links befüllen (nur wenn href="#" oder leer)
    maps.forEach(function (el) {
      var grid = el.closest(".left-right-grid");
      if (!grid) return;

      Array.prototype.forEach.call(grid.querySelectorAll("a"), function (a) {
        var href = a.getAttribute("href");
        if (!/google\s*maps/i.test(a.textContent)) return;
        if (href && href !== "#") return;

        a.href = "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(getQuery(el));
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      });
    });

    if (hasConsent()) loadAll();
    else maps.forEach(renderPlaceholder);
  });
})();

/*
 * List Paging / "Mehr laden"
 * Container:  data-paging-initial="3"  [data-paging-step] [data-paging-param]
 *             [data-paging-label] [data-paging-items]
 * Kacheln:    direkte Kinder mit data-cms-component="*-card" oder data-paging-item
 * Ausnahmen:  Highlight (data-newsteaser-highlight-box="true" / .is-highlight)
 *             und data-paging-ignore = immer sichtbar, zählen nicht mit
 *             Bereits ausgeblendete Kacheln (w-condition-invisible, display:none) zählen nicht
 * Steuerung:  [data-paging-control="<container-id>"] mit [data-paging-button] darin
 *             (fehlt sie, wird sie erzeugt)
 * URL:        ?page=n (replaceState), ab Seite 2 robots "noindex, follow"
 */
(function () {

  onReady(function () {
    "use strict";

    var lists = Array.prototype.slice.call(document.querySelectorAll("[data-paging-initial]"));
    if (!lists.length) return;

    var DEFAULT_ITEMS = ':scope > [data-cms-component$="-card"], :scope > [data-paging-item]';
    var IGNORE = '[data-paging-ignore], [data-newsteaser-highlight-box="true"], .is-highlight';
    var DEFAULT_LABEL = "Mehr laden";
    var NEW_ITEM_MS = 600;
    var instances = [];
    var uid = 0;

    /* ---------- robots meta ---------- */
    var robotsMeta = document.querySelector('meta[name="robots"]');
    var robotsOriginal = robotsMeta ? robotsMeta.getAttribute("content") : null;
    var robotsCreated = false;

    function updateRobots() {
      var paged = instances.some(function (inst) { return inst.page > 1; });
      if (paged) {
        if (!robotsMeta) {
          robotsMeta = document.createElement("meta");
          robotsMeta.name = "robots";
          document.head.appendChild(robotsMeta);
          robotsCreated = true;
        }
        robotsMeta.setAttribute("content", "noindex, follow");
      } else if (robotsMeta) {
        if (robotsCreated) {
          robotsMeta.parentNode.removeChild(robotsMeta);
          robotsMeta = null;
          robotsCreated = false;
        } else {
          robotsMeta.setAttribute("content", robotsOriginal);
        }
      }
    }

    /* ---------- helpers ---------- */
    function toInt(value, fallback) {
      var n = parseInt(value, 10);
      return isNaN(n) || n < 1 ? fallback : n;
    }

    function getCandidates(list) {
      var selector = list.getAttribute("data-paging-items") || DEFAULT_ITEMS;
      var items;
      try { items = Array.prototype.slice.call(list.querySelectorAll(selector)); }
      catch (e) { items = []; }
      if (!items.length) items = Array.prototype.slice.call(list.children);
      return items.filter(function (el) { return !el.matches(IGNORE); });
    }

    // Nur Kacheln, die ohne Paging tatsächlich sichtbar wären
    function getItems(list) {
      var candidates = getCandidates(list);
      candidates.forEach(function (el) { el.removeAttribute("data-paging-hidden"); });
      return candidates.filter(function (el) {
        if (el.classList.contains("w-condition-invisible")) return false;
        return window.getComputedStyle(el).display !== "none";
      });
    }

    function readPage(param) {
      try { return toInt(new URL(window.location.href).searchParams.get(param), 1); }
      catch (e) { return 1; }
    }

    function writePage(param, page) {
      try {
        var url = new URL(window.location.href);
        if (page > 1) url.searchParams.set(param, page);
        else url.searchParams.delete(param);
        if (url.href !== window.location.href) {
          window.history.replaceState(window.history.state, "", url.href);
        }
      } catch (e) {}
    }

    function pageUrl(param, page) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set(param, page);
        return url.pathname + url.search + url.hash;
      } catch (e) { return "#"; }
    }

    /* ---------- control ---------- */
    function buildControl(list, label) {
      var wrap = document.createElement("div");
      wrap.className = "paging-control";
      wrap.setAttribute("data-paging-control", list.id);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-std outline";
      btn.setAttribute("data-paging-button", "");

      var span = document.createElement("span");
      span.className = "btn-text-span";
      span.textContent = label;

      btn.appendChild(span);
      wrap.appendChild(btn);
      list.parentNode.insertBefore(wrap, list.nextSibling);
      return wrap;
    }

    function findButton(control) {
      if (control.matches("a, button, [data-paging-button]")) return control;
      return control.querySelector("[data-paging-button]") || control.querySelector("a, button");
    }

    /* ---------- instance ---------- */
    function setup(list) {
      if (!list.id) list.id = "paging-list-" + (++uid);

      var initial = toInt(list.getAttribute("data-paging-initial"), 3);
      var step = toInt(list.getAttribute("data-paging-step"), initial);
      var param = list.getAttribute("data-paging-param") || "page";
      var label = list.getAttribute("data-paging-label") || DEFAULT_LABEL;

      var control = document.querySelector('[data-paging-control="' + list.id + '"]') ||
        buildControl(list, label);
      var button = findButton(control);
      if (!button) return;

      var status = document.createElement("p");
      status.className = "paging-status";
      status.setAttribute("aria-live", "polite");
      control.parentNode.insertBefore(status, control.nextSibling);

      button.setAttribute("aria-controls", list.id);
      if (button.tagName === "A") button.setAttribute("role", "button");

      var inst = {
        list: list,
        initial: initial,
        step: step,
        param: param,
        shown: initial + (readPage(param) - 1) * step,
        page: 1
      };
      instances.push(inst);

      function render(announce) {
        var items = getItems(list);
        var total = items.length;
        var visible = Math.min(inst.shown, total);
        if (visible < Math.min(initial, total)) visible = Math.min(initial, total);

        items.forEach(function (el, i) {
          if (i >= visible) el.setAttribute("data-paging-hidden", "");
        });

        // Seite aus sichtbarer Anzahl ableiten (korrigiert ungültige URL-Werte)
        inst.page = visible <= initial ? 1 : Math.ceil((visible - initial) / step) + 1;
        inst.shown = initial + (inst.page - 1) * step;

        var done = visible >= total;
        if (done) control.setAttribute("data-paging-done", "");
        else control.removeAttribute("data-paging-done");

        if (button.tagName === "A") button.setAttribute("href", pageUrl(param, inst.page + 1));

        if (announce) status.textContent = visible + " von " + total + " Beiträgen angezeigt";

        writePage(param, inst.page);
        updateRobots();
        return items;
      }

      button.addEventListener("click", function (e) {
        e.preventDefault();
        var before = Math.min(inst.shown, getItems(list).length);
        inst.shown += step;
        var items = render(true);

        var newItems = items.slice(before, Math.min(inst.shown, items.length));
        newItems.forEach(function (el) {
          el.setAttribute("data-paging-new", "");
          setTimeout(function () { el.removeAttribute("data-paging-new"); }, NEW_ITEM_MS);
        });

        var first = newItems[0];
        if (first) {
          var focusable = first.matches("a, button, [tabindex]") ? first :
            first.querySelector("a, button, [tabindex]");
          if (!focusable) {
            first.setAttribute("tabindex", "-1");
            focusable = first;
          }
          focusable.focus();
        }
      });

      // Sortierung/Filter ändern die Reihenfolge, Breakpoints die Sichtbarkeit -> neu verteilen
      var scheduled = false;
      function schedule() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(function () {
          scheduled = false;
          render(false);
        });
      }

      new MutationObserver(schedule).observe(list, { childList: true });

      var lastWidth = window.innerWidth;
      window.addEventListener("resize", function () {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        schedule();
      });

      render(false);
    }

    lists.forEach(setup);
  });
})();

(function () {
  "use strict";

  document.addEventListener("oediv:content-loaded", function (e) {
    var container = e.target;
    if (!container || container.nodeType !== 1) return;

    /* Slider: layoutSlider() + neue Slides registrieren */
    var sliderEl = container.closest(".std-slider");
    if (sliderEl && sliderEl._oedivRefresh) {
      sliderEl._oedivRefresh();
    }

    /* Counter: neue [counter-data]-Elemente starten */
    if (window._oediv && window._oediv.initCounters) {
      window._oediv.initCounters(container);
    }

    /* Glossar-Filter: Nav(s) neu scannen, die auf diesen Container zeigen */
    var listId = container.id;
    if (listId) {
      Array.prototype.forEach.call(
        document.querySelectorAll('nav[data-glossary-filter="' + listId + '"]'),
        function (nav) { if (nav._oedivRefresh) nav._oedivRefresh(); }
      );
    }

    /* Karten-Filter (Experten + Blog-Insights + Cases + Whitepaper): Nav(s) neu scannen */
    if (listId) {
      ["data-person-filter", "data-insight-filter", "data-case-filter", "data-whitepaper-filter", "data-webinar-filter"].forEach(function (attr) {
        Array.prototype.forEach.call(
          document.querySelectorAll('nav[' + attr + '="' + listId + '"]'),
          function (nav) { if (nav._oedivRefresh) nav._oedivRefresh(); }
        );
      });
    }
  });
})();

/* =========================================================
   Cookie-Einstellungen öffnen
   - Link/Button mit [data-cookie-settings] öffnet den Cookiebot-Dialog
   - kein javascript:-href nötig (CSP-freundlich)
   ========================================================= */
(function () {
  onReady(function () {
    "use strict";
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-cookie-settings]");
      if (!el) return;
      e.preventDefault();
      if (window.Cookiebot && typeof window.Cookiebot.renew === "function") {
        window.Cookiebot.renew();
      }
    });
  });
})();
