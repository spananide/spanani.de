(() => {
  let reqSeq = 0;
  let preselectFn = null;

  window.preselectKind = (serviceId) => {
    if (typeof preselectFn === "function") {
      preselectFn(serviceId);
    }
  };

  function mountRequest(el, data) {
    const req = data && data.request;
    if (!req) return;
    const services = Array.isArray(data.services) ? data.services : [];
    const contactCfg = data.contact || {};
    const links = data.links || {};
    const lang = data.lang || "de";
    const hasTurnstile = Boolean(contactCfg.siteKey);

    reqSeq += 1;
    const seq = reqSeq;

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "rq-root";

    const measure = document.createElement("span");
    measure.className = "rq-measure";
    measure.setAttribute("aria-hidden", "true");

    const form = document.createElement("form");
    form.noValidate = true;

    const sentence = document.createElement("p");
    sentence.className = "rq-sentence";

    const kindSelect = document.createElement("select");
    kindSelect.className = "rq-field rq-select";
    kindSelect.id = `req-kind-${seq}`;
    kindSelect.setAttribute("aria-label", req.labels.kind);

    for (const svc of services) {
      const opt = document.createElement("option");
      opt.value = svc.id;
      opt.textContent = svc.ask;
      kindSelect.appendChild(opt);
    }
    for (const extraText of req.kinds || []) {
      const opt = document.createElement("option");
      opt.value = "other";
      opt.textContent = extraText;
      kindSelect.appendChild(opt);
    }

    const whenSelect = document.createElement("select");
    whenSelect.className = "rq-field rq-select";
    whenSelect.id = `req-when-${seq}`;
    whenSelect.setAttribute("aria-label", req.labels.when);
    for (const optText of req.whens || []) {
      const opt = document.createElement("option");
      opt.value = optText;
      opt.textContent = optText;
      whenSelect.appendChild(opt);
    }

    const ideaInput = document.createElement("textarea");
    ideaInput.className = "rq-field rq-textarea";
    ideaInput.id = `req-idea-${seq}`;
    ideaInput.rows = 1;
    ideaInput.maxLength = 2000;
    ideaInput.placeholder = req.idea;
    ideaInput.setAttribute("aria-label", req.labels.idea);

    const contactInput = document.createElement("input");
    contactInput.type = "text";
    contactInput.className = "rq-field rq-input";
    contactInput.id = `req-contact-${seq}`;
    contactInput.maxLength = 200;
    contactInput.placeholder = req.contact;
    contactInput.setAttribute("aria-label", req.labels.contact);

    const afterIdea = document.createTextNode(req.mid3);
    sentence.append(
      document.createTextNode(req.before),
      kindSelect,
      document.createTextNode(req.mid1),
      whenSelect,
      document.createTextNode(req.mid2),
      ideaInput,
      afterIdea,
      contactInput,
      document.createTextNode(req.end)
    );

    const honeypot = document.createElement("input");
    honeypot.type = "text";
    honeypot.name = "website";
    honeypot.className = "sr-only";
    honeypot.tabIndex = -1;
    honeypot.autocomplete = "off";
    honeypot.setAttribute("aria-hidden", "true");

    const controls = document.createElement("div");
    controls.className = "rq-controls";

    const actions = document.createElement("div");
    actions.className = "rq-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = hasTurnstile ? "rq-secondary-btn" : "rq-primary-btn";
    copyBtn.textContent = req.copy;

    const discordLink = document.createElement("a");
    discordLink.className = "rq-link";
    discordLink.href = links.discord || "https://discord.com/users/723110232263491635";
    discordLink.target = "_blank";
    discordLink.rel = "noopener";
    discordLink.textContent = req.discord;

    const mailLink = document.createElement("a");
    mailLink.className = "rq-link";
    mailLink.href = `mailto:${links.mail || "webmaster@spanani.de"}?subject=${encodeURIComponent(req.mailSubject)}`;
    mailLink.textContent = req.mail;

    let sendBtn = null;
    let turnstileWrap = null;
    let widgetId = null;
    let turnstileRequested = false;
    let turnstileToken = "";
    let tokenWaiters = [];

    if (hasTurnstile) {
      sendBtn = document.createElement("button");
      sendBtn.type = "submit";
      sendBtn.className = "rq-primary-btn";
      sendBtn.textContent = req.send;

      turnstileWrap = document.createElement("div");
      turnstileWrap.className = "rq-turnstile";

      actions.append(sendBtn, copyBtn, discordLink, mailLink);
    } else {
      actions.append(copyBtn, discordLink, mailLink);
    }

    const statusEl = document.createElement("p");
    statusEl.className = "rq-status";
    statusEl.setAttribute("aria-live", "polite");

    const fallbackWrap = document.createElement("div");
    fallbackWrap.className = "rq-fallback";
    fallbackWrap.hidden = true;

    const fallbackBox = document.createElement("textarea");
    fallbackBox.className = "rq-fallback-box";
    fallbackBox.readOnly = true;
    fallbackBox.setAttribute("aria-label", req.copy);
    fallbackWrap.appendChild(fallbackBox);

    controls.append(actions);
    if (turnstileWrap) controls.appendChild(turnstileWrap);
    controls.append(statusEl, fallbackWrap);

    if (hasTurnstile) {
      const privacyNote = document.createElement("p");
      privacyNote.className = "rq-note";
      privacyNote.appendChild(document.createTextNode(`${req.privacy} `));
      const pLink = document.createElement("a");
      pLink.href = data.privacyHref || "/datenschutz/";
      pLink.textContent = req.privacyLink;
      privacyNote.appendChild(pLink);
      controls.appendChild(privacyNote);
    }

    form.append(sentence, honeypot, controls);
    root.append(measure, form);
    el.appendChild(root);

    function measureTextWidth(text) {
      measure.textContent = text;
      return measure.getBoundingClientRect().width;
    }

    // Browsers with field-sizing fit the fields themselves; an iPhone once reported wrong text widths to scripts.
    const nativeFit = window.CSS && CSS.supports("field-sizing", "content");
    if (nativeFit) root.classList.add("rq-native");

    function syncSelectWidth(selectEl) {
      if (nativeFit) return;
      const selected = selectEl.options[selectEl.selectedIndex];
      const text = selected ? selected.textContent : "";
      const w = Math.ceil(measureTextWidth(text)) + 2;
      selectEl.style.width = `${Math.max(44, w)}px`;
    }

    function syncIdeaSize() {
      const containerW = Math.max(120, root.clientWidth);
      const val = ideaInput.value;
      const text = val || ideaInput.placeholder;
      const hasNewline = val.includes("\n");
      if (nativeFit) {
        const full = hasNewline || ideaInput.offsetWidth >= root.clientWidth - 1;
        afterIdea.data = full ? req.mid3.replace(/^\.\s*/, "") : req.mid3;
        return;
      }
      const textW = Math.ceil(measureTextWidth(text)) + 2;

      if (!hasNewline && textW <= containerW) {
        afterIdea.data = req.mid3;
        ideaInput.style.width = `${Math.max(44, textW)}px`;
        ideaInput.style.height = "auto";
      } else {
        // A full-width field would push the leading full stop onto its own line.
        afterIdea.data = req.mid3.replace(/^\.\s*/, "");
        ideaInput.style.width = "100%";
        ideaInput.style.height = "auto";
        ideaInput.style.height = `${ideaInput.scrollHeight}px`;
      }
    }

    function syncContactWidth() {
      if (nativeFit) return;
      const containerW = Math.max(120, root.clientWidth);
      const text = contactInput.value || contactInput.placeholder;
      const w = Math.ceil(measureTextWidth(text)) + 2;
      contactInput.style.width = `${Math.max(44, Math.min(containerW, w))}px`;
    }

    function syncAll() {
      if (!root.isConnected) return;
      syncSelectWidth(kindSelect);
      syncSelectWidth(whenSelect);
      syncIdeaSize();
      syncContactWidth();
    }

    function buildSentence() {
      const kindText = kindSelect.options[kindSelect.selectedIndex]
        ? kindSelect.options[kindSelect.selectedIndex].textContent
        : "";
      const idea = ideaInput.value.trim() || ideaInput.placeholder;
      const contact = contactInput.value.trim() || contactInput.placeholder;
      return `${req.before}${kindText}${req.mid1}${whenSelect.value}${req.mid2}${idea}${req.mid3}${contact}${req.end}`;
    }

    preselectFn = (serviceId) => {
      if (!serviceId) return;
      for (const opt of kindSelect.options) {
        if (opt.value === serviceId) {
          kindSelect.value = serviceId;
          syncSelectWidth(kindSelect);
          break;
        }
      }
    };

    function loadTurnstile() {
      if (!hasTurnstile || turnstileRequested || !turnstileWrap) return;
      turnstileRequested = true;

      const renderWidget = () => {
        if (!window.turnstile || widgetId !== null) return;
        widgetId = window.turnstile.render(turnstileWrap, {
          sitekey: contactCfg.siteKey,
          appearance: "interaction-only",
          language: lang,
          callback: (token) => {
            turnstileToken = token || "";
            if (turnstileToken && tokenWaiters.length > 0) {
              const waiters = tokenWaiters;
              tokenWaiters = [];
              for (const fn of waiters) fn(turnstileToken);
            }
          },
          "expired-callback": () => {
            turnstileToken = "";
          },
          "error-callback": () => {
            turnstileToken = "";
          }
        });
      };

      if (window.turnstile) {
        renderWidget();
        return;
      }

      const existing = document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/"]');
      if (existing) {
        existing.addEventListener("load", renderWidget, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    }

    function waitForToken(maxMs = 10000) {
      const current = turnstileToken || (window.turnstile && widgetId !== null ? window.turnstile.getResponse(widgetId) || "" : "");
      if (current) {
        turnstileToken = current;
        return Promise.resolve(current);
      }
      return new Promise((resolve) => {
        let done = false;
        let timerId = 0;
        let pollId = 0;

        const finish = (tok) => {
          if (done) return;
          done = true;
          clearTimeout(timerId);
          clearInterval(pollId);
          tokenWaiters = tokenWaiters.filter((fn) => fn !== finish);
          resolve(tok || "");
        };

        tokenWaiters.push(finish);
        pollId = setInterval(() => {
          const resp = turnstileToken || (window.turnstile && widgetId !== null ? window.turnstile.getResponse(widgetId) || "" : "");
          if (resp) {
            turnstileToken = resp;
            finish(resp);
          }
        }, 150);

        timerId = setTimeout(() => finish(""), maxMs);
      });
    }

    if (hasTurnstile) {
      sentence.addEventListener("focusin", loadTurnstile, { once: true });
      sentence.addEventListener("change", loadTurnstile, { once: true });
      sentence.addEventListener("input", loadTurnstile, { once: true });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        statusEl.textContent = "";

        const idea = ideaInput.value.trim();
        if (idea.length < 10) {
          statusEl.textContent = req.errIdea;
          ideaInput.focus();
          return;
        }

        const contactVal = contactInput.value.trim();
        if (contactVal.length < 3) {
          statusEl.textContent = req.errContact;
          contactInput.focus();
          return;
        }

        loadTurnstile();
        sendBtn.disabled = true;
        sendBtn.textContent = req.sending;

        const token = await waitForToken(10000);
        if (!token) {
          statusEl.textContent = req.errSend;
          if (window.turnstile && widgetId !== null) {
            try {
              window.turnstile.reset(widgetId);
            } catch (_) {}
          }
          turnstileToken = "";
          sendBtn.disabled = false;
          sendBtn.textContent = req.send;
          return;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
          const res = await fetch(contactCfg.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: kindSelect.value,
              what: idea,
              when: whenSelect.value,
              contact: contactVal,
              lang,
              token,
              website: honeypot.value
            }),
            signal: controller.signal
          });

          const body = await res.json().catch(() => null);
          if (res.ok && body && body.ok === true) {
            const sentMsg = document.createElement("p");
            sentMsg.className = "rq-sent";
            sentMsg.setAttribute("role", "status");
            sentMsg.textContent = req.sent.replace("{contact}", contactVal);
            form.replaceWith(sentMsg);
            return;
          }
          throw new Error("Send failed");
        } catch (_) {
          statusEl.textContent = req.errSend;
          if (window.turnstile && widgetId !== null) {
            try {
              window.turnstile.reset(widgetId);
            } catch (_) {}
          }
          turnstileToken = "";
          sendBtn.disabled = false;
          sendBtn.textContent = req.send;
        } finally {
          clearTimeout(timeoutId);
        }
      });
    }

    kindSelect.addEventListener("change", () => syncSelectWidth(kindSelect));
    whenSelect.addEventListener("change", () => syncSelectWidth(whenSelect));
    ideaInput.addEventListener("input", syncIdeaSize);
    contactInput.addEventListener("input", syncContactWidth);

    mailLink.addEventListener("click", () => {
      const address = links.mail || "webmaster@spanani.de";
      mailLink.href = `mailto:${address}?subject=${encodeURIComponent(req.mailSubject)}&body=${encodeURIComponent(buildSentence())}`;
    });

    let copyTimer = 0;
    copyBtn.addEventListener("click", async () => {
      const text = buildSentence();
      let copied = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {
          copied = false;
        }
      }
      if (copied) {
        fallbackWrap.hidden = true;
        copyBtn.textContent = req.copied;
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = req.copy;
        }, 2000);
      } else {
        fallbackWrap.hidden = false;
        fallbackBox.value = text;
        fallbackBox.focus();
        fallbackBox.select();
        try {
          fallbackBox.setSelectionRange(0, text.length);
        } catch (_) {}
      }
    });

    syncAll();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncAll);
    }
    if (typeof ResizeObserver === "function") {
      // Only the width matters, and one frame later: resizing fields inside the callback changes the observed box.
      let lastW = root.clientWidth;
      const ro = new ResizeObserver(() => {
        if (root.clientWidth === lastW) return;
        lastW = root.clientWidth;
        requestAnimationFrame(syncAll);
      });
      ro.observe(root);
    }
  }

  window.mountRequest = mountRequest;
})();
