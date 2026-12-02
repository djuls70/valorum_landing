// Чистый Шов (Clean Seam Contract // Валорум MVP)
window.AppContract = {
    brand: 'ВАЛОРУМ',
    archetype: 'ARCH-02-FJORD',
    rateAnnualPct: 20,
    delayDays: 45,
    netMarginGainRub: 151013,
    ymCounterId: 114652395
};
window.AppUI = { version: '1.0.0' };

/* КОНТУР 1: Независимая приборная кинетика (телеметрия, проявление, ведомость) */
(function () {
    try {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
        const prefersReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        /* 1. Линия телеметрии чтения в нижней грани шапки */
        const progressEl = document.getElementById('scroll-telemetry');
        if (progressEl && document.documentElement) {
            let ticking = false;
            const updateProgress = () => {
                const maxScroll = Math.max(document.documentElement.scrollHeight - (window.innerHeight || 0), 1);
                const ratio = Math.min(Math.max((window.scrollY || 0) / maxScroll, 0), 1);
                progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
                ticking = false;
            };
            if (typeof window.addEventListener === 'function') {
                window.addEventListener('scroll', () => {
                    if (!ticking && typeof window.requestAnimationFrame === 'function') {
                        window.requestAnimationFrame(updateProgress);
                        ticking = true;
                    } else if (!ticking) {
                        updateProgress();
                    }
                }, { passive: true });
            }
            updateProgress();
        }

        /* 2. Проявление блоков и очистка transform после завершения (кристальная резкость букв) */
        const revealItems = document.querySelectorAll('.reveal-item');
        if (!prefersReduced && typeof window.IntersectionObserver === 'function') {
            revealItems.forEach((el) => {
                el.addEventListener('transitionend', (e) => {
                    if (e.target === el && e.propertyName === 'transform') el.classList.add('is-settled');
                });
            });

            const observer = new window.IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            observer.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
            );
            revealItems.forEach((el) => observer.observe(el));
        } else {
            revealItems.forEach((el) => el.classList.add('is-visible', 'is-settled'));
        }

        /* 3. Однократный точный пересчет цифр в финансовой таблице при доскролле */
        const ledger = document.getElementById('financial-ledger');
        if (ledger && !prefersReduced && typeof window.IntersectionObserver === 'function') {
            const formatInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
            const countObserver = new window.IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (!entry.isIntersecting) return;
                        countObserver.unobserve(ledger);
                        const cells = ledger.querySelectorAll('[data-count]');
                        const duration = 520;
                        const start = performance.now();

                        const tick = (now) => {
                            const t = Math.min((now - start) / duration, 1);
                            const eased = 0.72 + 0.28 * (1 - Math.pow(1 - t, 3));
                            cells.forEach((el) => {
                                const target = Number(el.getAttribute('data-count') || 0);
                                const prefix = el.getAttribute('data-prefix') || '';
                                const suffix = el.getAttribute('data-suffix') || '';
                                const val = t === 1 ? target : target * eased;
                                el.textContent = prefix + formatInt(val) + suffix;
                            });
                            if (t < 1) requestAnimationFrame(tick);
                        };
                        requestAnimationFrame(tick);
                    });
                },
                { threshold: 0.2 }
            );
            countObserver.observe(ledger);
        }

        /* 4. Делегированный фильтр рубрик блога ([data-filter] -> [data-rubric]) */
        if (typeof document.addEventListener === 'function') {
            document.addEventListener('click', (e) => {
                const target = e.target;
                const btn = target && typeof target.closest === 'function' ? target.closest('[data-filter]') : null;
                if (!btn || btn.disabled) return;
                const filter = btn.getAttribute('data-filter') || 'all';
                document.querySelectorAll('[data-filter]').forEach((b) => {
                    b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
                });
                let visibleCount = 0;
                document.querySelectorAll('[data-rubric]').forEach((card) => {
                    const match = filter === 'all' || card.getAttribute('data-rubric') === filter;
                    card.hidden = !match;
                    if (match) {
                        card.removeAttribute('hidden');
                        visibleCount += 1;
                    } else {
                        card.setAttribute('hidden', '');
                    }
                });
                const emptyEl = document.querySelector('[data-blog-empty]');
                if (emptyEl) {
                    emptyEl.hidden = visibleCount > 0;
                    if (visibleCount > 0) emptyEl.setAttribute('hidden', '');
                    else emptyEl.removeAttribute('hidden');
                }
            });
        }
    } catch (_err) {}
})();

/* КОНТУР 2: safeStorage, плашка cookie, Яндекс Метрика и BigInt-атрибуция Telegram CTA */
(function () {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const COOKIE_ACK_KEY = 'valorum_cookie_ack';
    const ATTR_STORAGE_KEY = 'valorum_attr_v1';
    const ORG_CAMP_SESSION_KEY = 'valorum_org_camp_v1';
    const LAST_BLOG_CAMP_KEY = 'valorum_last_blog_camp';
    const AI_SESSION_KEY = 'valorum_ai_s_v1';
    const AI_FIRST_KEY = 'valorum_ai_f_v1';
    const ENGAGED_SESSION_KEY = 'valorum_engaged_b2b_v1';
    const ATTR_TTL_MS = 21 * 86400 * 1000;
    const BOT_BASE_URL = 'https://t.me/valorum_official_bot?start=';
    const DEFAULT_START = 'landing_cta';
    const METRIKA_SRC = 'https://mc.yandex.ru/metrika/tag.js';
    const BASE36_MOD_6 = 2176782336; // 36^6
    const NON_SEARCH_HOSTS = ['vc.ru', 'dzen.ru', 't.me', 'telegram.me', 'vk.com', 'mail.ru', 'klerk.ru', 'habr.com'];
    const AI_RULES = [
        { code: 'ai-cgp', utm: /^chatgpt(\.com)?$/i, hosts: ['chatgpt.com'], exact: ['chat.openai.com'], app: ['com.openai.chatgpt'] },
        { code: 'ai-ppl', utm: /^perplexity(\.ai)?$/i, hosts: ['perplexity.ai'], app: ['ai.perplexity.app.android'] },
        { code: 'ai-cld', utm: /^claude(\.ai)?$/i, hosts: ['claude.ai'], app: ['com.anthropic.claude'] },
        { code: 'ai-gem', utm: /^gemini(\.google\.com)?$/i, hosts: ['gemini.google.com', 'notebooklm.google.com'] },
        { code: 'ai-dsk', utm: /^deepseek(\.com)?$/i, exact: ['deepseek.com', 'chat.deepseek.com'], app: ['com.deepseek.chat'] },
        { code: 'ai-qwn', utm: /^(qwen(\.ai)?|qianwen(\.com)?)$/i, hosts: ['qwen.ai', 'qwenlm.ai', 'qianwen.com'], path: /^tongyi\.aliyun\.com\/qianwen(?:\/|$)/i, app: ['ai.qwenlm.chat.android'] },
        { code: 'ai-gig', utm: /^(gigachat|giga\.chat)$/i, hosts: ['giga.chat', 'gigachat.com'], exact: ['gigachat.devices.sberbank.ru'], path: /^(?:www\.)?developers\.sber\.ru\/portal\/products\/gigachat(?:\/|$)/i },
        { code: 'ai-cop', utm: /^copilot(\.com)?$/i, hosts: ['copilot.microsoft.com', 'copilot.com', 'edgeservices.bing.com'], path: /^(?:www\.)?bing\.com\/chat(?:\/|$)/i, app: ['com.microsoft.copilot'] },
        { code: 'ai-grk', utm: /^grok(\.com)?$/i, hosts: ['grok.com'], path: /^(?:www\.)?(?:x|twitter)\.com\/i\/grok(?:\/|$)/i },
        { code: 'ai-kim', utm: /^kimi(\.ai|\.com)?$/i, hosts: ['kimi.ai', 'kimi.com'], exact: ['kimi.moonshot.cn'], app: ['com.moonshot.kimichat'] },
        { code: 'ai-mst', utm: /^(mistral(\.ai)?|lechat)$/i, exact: ['chat.mistral.ai'] },
        { code: 'ai-ali', utm: /^alice(\.yandex\.ru)?$/i, hosts: ['alice.yandex.ru'], path: /^(?:www\.)?ya\.ru\/ai(?:\/|$)/i },
        { code: 'ai-oth', utm: /^(you(\.com)?|genspark(\.ai)?|felo(\.ai)?|duck\.ai|poe(\.com)?)$/i, hosts: ['you.com', 'genspark.ai', 'felo.ai', 'duck.ai', 'poe.com'], exact: ['chat.z.ai'] }
    ];

    const makeSafeStorage = (areaName) => {
        const memoryStore = Object.create(null);
        return {
            getItem(key) {
                try {
                    const area = window[areaName];
                    if (area) {
                        const val = area.getItem(key);
                        if (val !== null) return val;
                    }
                } catch (_e) {}
                return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
            },
            setItem(key, value) {
                const val = String(value);
                memoryStore[key] = val;
                try {
                    const area = window[areaName];
                    if (area) area.setItem(key, val);
                } catch (_e) {}
            },
            removeItem(key) {
                delete memoryStore[key];
                try {
                    const area = window[areaName];
                    if (area) area.removeItem(key);
                } catch (_e) {}
            }
        };
    };
    const safeStorage = makeSafeStorage('localStorage');
    const safeSessionStorage = makeSafeStorage('sessionStorage');

    const parseQuery = (searchStr) => {
        const result = Object.create(null);
        if (!searchStr || typeof searchStr !== 'string') return result;
        const clean = searchStr.charAt(0) === '?' ? searchStr.slice(1) : searchStr;
        if (!clean) return result;
        const pairs = clean.split('&');
        for (let i = 0; i < pairs.length; i++) {
            const part = pairs[i];
            if (!part) continue;
            const eqIdx = part.indexOf('=');
            const rawKey = eqIdx >= 0 ? part.slice(0, eqIdx) : part;
            const rawVal = eqIdx >= 0 ? part.slice(eqIdx + 1) : '';
            try {
                const k = decodeURIComponent(rawKey.replace(/\+/g, ' '));
                const v = decodeURIComponent(rawVal.replace(/\+/g, ' '));
                if (!(k in result)) result[k] = v;
            } catch (_e) {}
        }
        return result;
    };

    const utf8Bytes = (str) => {
        if (typeof TextEncoder === 'function') return new TextEncoder().encode(str);
        const bytes = [];
        for (let i = 0; i < str.length; i++) {
            let code = str.charCodeAt(i);
            if (code < 0x80) {
                bytes.push(code);
            } else if (code < 0x800) {
                bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
            } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
                const next = str.charCodeAt(++i);
                code = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
                bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
            } else {
                bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
            }
        }
        return bytes;
    };

    const encodeCamp6 = (rawCamp) => {
        const trimmed = typeof rawCamp === 'string' ? rawCamp.trim() : '';
        if (!trimmed) return '0';
        const dashed = trimmed.replace(/_/g, '-');
        if (/^[A-Za-z0-9-]{1,6}$/.test(dashed)) return dashed.toLowerCase();
        const bytes = utf8Bytes(trimmed);
        let hash = 0x811c9dc5;
        for (let i = 0; i < bytes.length; i++) {
            hash ^= bytes[i];
            hash = Math.imul(hash, 0x01000193) >>> 0;
        }
        return (hash % BASE36_MOD_6).toString(36).padStart(6, '0');
    };

    const encodeNumericB36 = (raw) => {
        const val = String(raw == null ? '' : raw).trim();
        if (!/^\d{1,38}$/.test(val)) return '0';
        try {
            return BigInt(val).toString(36);
        } catch (_e) {
            return '0';
        }
    };

    const readYmUidFromCookie = () => {
        try {
            const rawCookie = document.cookie || '';
            const match = rawCookie.match(/(?:^|;\s*)_ym_uid=(\d{1,38})(?:;|$)/);
            return match ? match[1] : '';
        } catch (_e) {
            return '';
        }
    };

    const BTN_CAMP_RE = /^[a-z0-9-]{1,6}$/;
    const readJsonWithTtl = (area, key, nowMs) => {
        const raw = area.getItem(key);
        if (!raw) return null;
        try {
            const p = JSON.parse(raw);
            const ts = Number((p && p.ts) || 0);
            if (p && typeof p === 'object' && Number.isFinite(ts) && ts > 0 && nowMs - ts <= ATTR_TTL_MS && nowMs >= ts - 60000) return p;
        } catch (_e) {}
        area.removeItem(key);
        return null;
    };

    const readStoredAttribution = (nowMs) => {
        const p = readJsonWithTtl(safeStorage, ATTR_STORAGE_KEY, nowMs);
        if (!p) return null;
        const yclid = /^\d{1,38}$/.test(String(p.yclid || '')) ? String(p.yclid) : '';
        return { yclid, camp: typeof p.camp === 'string' ? p.camp : '', ts: Number(p.ts) };
    };

    let ymClientIdCache = '';
    let currentUrlCamp = '';
    let freshAiHit = null;
    const hasDomain = (h, d) => h === d || (h.length > d.length && h.slice(-(d.length + 1)) === '.' + d);
    const matchDomainList = (h, list) => Array.isArray(list) && list.some((d) => hasDomain(h, d));

    const readAiRecord = (area, key, nowMs) => {
        const p = readJsonWithTtl(area, key, nowMs);
        if (p && typeof p.code === 'string' && BTN_CAMP_RE.test(p.code)) return p;
        if (p) area.removeItem(key);
        return null;
    };

    const detectAiHit = (params) => {
        const utmSrc = String((params && params.utm_source) || '').trim();
        if (utmSrc) {
            const hit = AI_RULES.find((r) => r.utm.test(utmSrc));
            if (hit) return { code: hit.code, sig: 'u', snippet: '' };
        }
        const ref = typeof document.referrer === 'string' ? document.referrer.trim() : '';
        if (ref.indexOf('android-app://') === 0) {
            const am = ref.match(/^android-app:\/\/([^/?#]+)(?:[/?#]|$)/i);
            const appId = am ? am[1].toLowerCase() : '';
            const hit = appId ? AI_RULES.find((r) => r.app && r.app.indexOf(appId) >= 0) : null;
            return hit ? { code: hit.code, sig: 'a', snippet: '' } : null;
        }
        const hm = ref.match(/^https?:\/\/(?:[^/?#@]*@)?([^/?#:]+)(?::\d+)?(\/[^?#]*)?(?:[?#]|$)/i);
        const refHost = hm ? hm[1].toLowerCase().replace(/\.$/, '') : '';
        const loc = typeof window.location === 'object' && window.location ? window.location : {};
        const curHost = typeof loc.hostname === 'string' ? loc.hostname.toLowerCase().replace(/\.$/, '') : '';
        const isInternal = Boolean(refHost && (hasDomain(refHost, 'valorum.ru') || (curHost && hasDomain(refHost, curHost))));
        if (refHost && !isInternal) {
            const hostPath = refHost + (hm[2] || '');
            const hit = AI_RULES.find((r) => matchDomainList(refHost, r.hosts) || (r.exact && r.exact.indexOf(refHost) >= 0) || (r.path && r.path.test(hostPath)));
            if (hit) return { code: hit.code, sig: 'r', snippet: '' };
        }
        if (!isInternal && !(refHost && matchDomainList(refHost, NON_SEARCH_HOSTS))) {
            const nav = typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function' ? performance.getEntriesByType('navigation') : null;
            const navUrl = nav && nav[0] && typeof nav[0].name === 'string' ? nav[0].name : '';
            const locHref = typeof loc.href === 'string' ? loc.href : '';
            const locHash = typeof loc.hash === 'string' ? loc.hash : '';
            const fragSrc = navUrl.indexOf(':~:text=') >= 0 ? navUrl : (locHref.indexOf(':~:text=') >= 0 ? locHref : locHash);
            const tm = fragSrc ? fragSrc.match(/:~:text=([^&#]+)/i) : null;
            if (tm && refHost) {
                let snippet = tm[1];
                try {
                    snippet = decodeURIComponent(tm[1]);
                } catch (_e) {}
                snippet = snippet.trim().slice(0, 100);
                if (/^(?:[a-z0-9-]+\.)?google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/i.test(refHost)) return { code: 'ai-gao', sig: 'f', snippet };
                if (/^(?:(?:[a-z0-9-]+\.)?ya\.ru|(?:[a-z0-9-]+\.)?yandex\.[a-z]{2,6})$/i.test(refHost)) return { code: 'ai-yao', sig: 'f', snippet };
            }
            const ua = typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string' ? navigator.userAgent : '';
            if (/GeminiiOS/i.test(ua)) return { code: 'ai-gem', sig: 'w', snippet: '' };
        }
        return null;
    };

    const syncAttributionState = () => {
        try {
            const nowMs = Date.now();
            const stored = readStoredAttribution(nowMs);
            const searchStr = (window.location && window.location.search) || '';
            const params = parseQuery(searchStr);
            const qYclidRaw = String(params.yclid || '').trim();
            const qYclid = /^\d{1,38}$/.test(qYclidRaw) ? qYclidRaw : '';
            const qCamp = String(params.utm_campaign || params.camp || '').trim();
            let state = stored || { yclid: '', camp: '', ts: 0 };
            if (qYclid) {
                state = { yclid: qYclid, camp: qCamp, ts: nowMs };
                safeStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(state));
            } else if (qCamp) {
                currentUrlCamp = qCamp;
                if (!stored || !stored.yclid) safeSessionStorage.setItem(ORG_CAMP_SESSION_KEY, qCamp);
            }
            const pathStr = String((window.location && window.location.pathname) || '');
            if (/^\/blog\/[a-z0-9-]+\/?$/i.test(pathStr)) {
                const ctas = document.querySelectorAll('[data-bot-cta]');
                for (let i = 0; i < ctas.length; i++) {
                    const rawBtnCamp = typeof ctas[i].getAttribute === 'function' ? ctas[i].getAttribute('data-bot-camp') : '';
                    const cleanBtnCamp = typeof rawBtnCamp === 'string' && BTN_CAMP_RE.test(rawBtnCamp.trim()) ? rawBtnCamp.trim() : '';
                    if (cleanBtnCamp && /^bg-a\d{2}$/.test(cleanBtnCamp)) {
                        safeSessionStorage.setItem(LAST_BLOG_CAMP_KEY, cleanBtnCamp);
                        break;
                    }
                }
            }
            const aiHit = detectAiHit(params);
            if (aiHit) {
                const entrySlug = pathStr.replace(/^\/+|\/+$/g, '') || 'index';
                const aiRec = { code: aiHit.code, sig: aiHit.sig, slug: entrySlug, ts: nowMs };
                freshAiHit = { code: aiHit.code, sig: aiHit.sig, slug: entrySlug, snippet: aiHit.snippet };
                safeSessionStorage.setItem(AI_SESSION_KEY, JSON.stringify(aiRec));
                if (!readAiRecord(safeStorage, AI_FIRST_KEY, nowMs)) safeStorage.setItem(AI_FIRST_KEY, JSON.stringify(aiRec));
            }
            return state;
        } catch (_e) {
            return { yclid: '', camp: '', ts: 0 };
        }
    };

    const buildStartParam = (campRaw, yclidRaw, ymuidRaw) => {
        const camp6 = encodeCamp6(campRaw);
        const yclidB36 = encodeNumericB36(yclidRaw);
        const ymuidB36 = encodeNumericB36(ymuidRaw);
        if (camp6 === '0' && yclidB36 === '0' && ymuidB36 === '0') return DEFAULT_START;
        const token = 'v1_' + camp6 + '_' + yclidB36 + '_' + ymuidB36;
        return /^[A-Za-z0-9_-]{1,64}$/.test(token) ? token : DEFAULT_START;
    };

    const updateBotCtaLinks = () => {
        try {
            const ctas = document.querySelectorAll('[data-bot-cta]');
            if (!ctas || !ctas.length) return;
            const nowMs = Date.now();
            const state = readStoredAttribution(nowMs) || { yclid: '', camp: '', ts: 0 };
            const ymuid = ymClientIdCache || readYmUidFromCookie();
            const orgCamp = safeSessionStorage.getItem(ORG_CAMP_SESSION_KEY) || '';
            const aiRec = readAiRecord(safeSessionStorage, AI_SESSION_KEY, nowMs) || readAiRecord(safeStorage, AI_FIRST_KEY, nowMs);
            const activeAiCode = orgCamp ? '' : ((freshAiHit && freshAiHit.code) || (aiRec && aiRec.code) || '');
            const lastBlogCamp = safeSessionStorage.getItem(LAST_BLOG_CAMP_KEY) || '';
            ctas.forEach((el) => {
                const rawBtnCamp = typeof el.getAttribute === 'function' ? el.getAttribute('data-bot-camp') : '';
                const cleanBtnCamp = typeof rawBtnCamp === 'string' && BTN_CAMP_RE.test(rawBtnCamp.trim()) ? rawBtnCamp.trim() : '';
                let startParam;
                if (state.yclid) {
                    startParam = buildStartParam(state.camp, state.yclid, ymuid);
                } else if (currentUrlCamp) {
                    startParam = buildStartParam(currentUrlCamp, '', ymuid);
                } else if (activeAiCode) {
                    startParam = buildStartParam(activeAiCode, '', ymuid);
                } else if (cleanBtnCamp) {
                    startParam = 'v1_' + cleanBtnCamp + '_0_' + encodeNumericB36(ymuid);
                } else if (orgCamp || lastBlogCamp) {
                    startParam = buildStartParam(orgCamp || lastBlogCamp, '', ymuid);
                } else {
                    startParam = buildStartParam('', '', ymuid);
                }
                el.setAttribute('href', BOT_BASE_URL + startParam);
            });
        } catch (_e) {}
    };

    /* 1. Первичная синхронизация атрибуции и пересборка CTA */
    try {
        syncAttributionState();
        updateBotCtaLinks();
        document.querySelectorAll('[data-bot-cta]').forEach((el) => {
            ['pointerdown', 'focus', 'click'].forEach((evtName) => el.addEventListener(evtName, updateBotCtaLinks));
        });
    } catch (_e) {}

    /* 3. Плашка технических cookie */
    const noticeEl = document.getElementById('cookie-notice');
    const acceptBtn = document.getElementById('cookie-accept-btn');
    if (noticeEl) {
        if (safeStorage.getItem(COOKIE_ACK_KEY) !== '1') {
            noticeEl.hidden = false;
            noticeEl.removeAttribute('hidden');
        }
        if (acceptBtn) {
            acceptBtn.addEventListener('click', () => {
                safeStorage.setItem(COOKIE_ACK_KEY, '1');
                noticeEl.hidden = true;
                noticeEl.setAttribute('hidden', '');
            });
        }
    }

    /* 4. Мгновенный запуск Яндекс Метрики по контракту window.AppContract.ymCounterId */
    const counterId = window.AppContract && window.AppContract.ymCounterId;
    if (Number.isInteger(counterId) && counterId > 0 && !window.__valorumYmInited) {
        window.__valorumYmInited = true;
        if (typeof window.ym !== 'function') {
            window.ym = function () {
                (window.ym.a = window.ym.a || []).push(arguments);
            };
            window.ym.l = Number(new Date());
        }
        try {
            const existingScripts = document.querySelectorAll('script[src]');
            let hasTagScript = false;
            existingScripts.forEach((s) => {
                if ((s.getAttribute('src') || '').indexOf(METRIKA_SRC) === 0) hasTagScript = true;
            });
            if (!hasTagScript && typeof document.createElement === 'function') {
                const tag = document.createElement('script');
                tag.async = true;
                tag.src = METRIKA_SRC;
                const parent = document.head || document.body || document.documentElement;
                if (parent) parent.appendChild(tag);
            }
        } catch (_e) {}

        try {
            window.ym(counterId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
            if (freshAiHit) {
                const ymParams = { ai_source: freshAiHit.code + '_' + freshAiHit.sig, ai_entry_slug: freshAiHit.slug };
                if (freshAiHit.snippet) ymParams.ai_cited_fragment = freshAiHit.snippet;
                window.ym(counterId, 'params', ymParams);
            }
            window.ym(counterId, 'getClientID', (cid) => {
                const cleanCid = String(cid == null ? '' : cid).trim();
                if (/^\d{1,38}$/.test(cleanCid)) ymClientIdCache = cleanCid;
                updateBotCtaLinks();
            });

            /* 5. Промежуточная антибот-цель engaged_b2b_visit (1 раз за сессию) */
            const isBot = typeof navigator !== 'undefined' && navigator && navigator.webdriver === true;
            if (!isBot && safeSessionStorage.getItem(ENGAGED_SESSION_KEY) !== '1') {
                let visMs = 0;
                let visStart = document.visibilityState === 'visible' ? Date.now() : 0;
                let flags = 0;
                let ebvTimer = 0;
                const checkEngaged = () => {
                    if (safeSessionStorage.getItem(ENGAGED_SESSION_KEY) === '1') return;
                    const now = Date.now();
                    if (visStart && document.visibilityState === 'visible') {
                        visMs += Math.max(0, now - visStart);
                        visStart = now;
                    }
                    if (visMs >= 30000 && flags === 3) {
                        safeSessionStorage.setItem(ENGAGED_SESSION_KEY, '1');
                        window.ym(counterId, 'reachGoal', 'engaged_b2b_visit');
                    }
                };
                const armTimer = () => {
                    if (ebvTimer && typeof clearTimeout === 'function') clearTimeout(ebvTimer);
                    ebvTimer = 0;
                    if (visMs < 30000 && document.visibilityState === 'visible' && typeof setTimeout === 'function') {
                        ebvTimer = setTimeout(checkEngaged, 30050 - visMs);
                    }
                };
                const mark = (bit) => {
                    if ((flags & bit) === bit) return;
                    flags |= bit;
                    checkEngaged();
                };
                if (typeof document.addEventListener === 'function') {
                    document.addEventListener('visibilitychange', () => {
                        if (document.visibilityState === 'visible') {
                            if (!visStart) visStart = Date.now();
                            armTimer();
                            checkEngaged();
                        } else if (visStart) {
                            visMs += Math.max(0, Date.now() - visStart);
                            visStart = 0;
                            if (ebvTimer && typeof clearTimeout === 'function') clearTimeout(ebvTimer);
                            ebvTimer = 0;
                        }
                    });
                    ['pointermove', 'wheel', 'keydown'].forEach((ev) => document.addEventListener(ev, () => mark(1), { passive: true }));
                }
                const pathNow = String((window.location && window.location.pathname) || '');
                const nodes = ['#financial-ledger', '#screen-4', '#screen-5'].map((s) => document.querySelector(s)).filter(Boolean);
                if (nodes.length && typeof window.IntersectionObserver === 'function') {
                    const nodeIo = new window.IntersectionObserver((entries) => {
                        if (entries.some((e) => e.isIntersecting)) {
                            nodeIo.disconnect();
                            mark(2);
                        }
                    }, { threshold: 0.1 });
                    nodes.forEach((n) => nodeIo.observe(n));
                } else if (/^\/blog(?:\/|$)/i.test(pathNow)) {
                    const checkBlogScroll = () => {
                        const maxS = Math.max(((document.documentElement && document.documentElement.scrollHeight) || 0) - (window.innerHeight || 0), 1);
                        if ((window.scrollY || 0) / maxS >= 0.5) mark(2);
                    };
                    if (typeof window.addEventListener === 'function') window.addEventListener('scroll', checkBlogScroll, { passive: true });
                    if (typeof document.addEventListener === 'function') {
                        document.addEventListener('input', (e) => {
                            const t = e && e.target;
                            if (t && (typeof t.closest === 'function' ? t.closest('.art-calc') : /^calc-/.test(t.id || ''))) mark(2);
                        });
                    }
                    checkBlogScroll();
                }
                armTimer();
            }
        } catch (_e) {}
    }
})();

/* КОНТУР 3: Липкое оглавление статей ([data-toc]) и живые калькуляторы (a01, a08) */
(function () {
    try {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;

        const fmtRub = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
        const setCalcMessage = (el, prefix, boldText, suffix) => {
            if (typeof document.createElement === 'function' && typeof el.replaceChildren === 'function') {
                const strong = document.createElement('strong');
                strong.textContent = boldText;
                el.replaceChildren(document.createTextNode(prefix), strong, document.createTextNode(suffix));
            } else {
                el.textContent = prefix + boldText + suffix;
            }
        };

        /* 1. Подсветка активного раздела в липком оглавлении */
        const tocLinks = Array.from(document.querySelectorAll('[data-toc] .toc-link') || []);
        if (tocLinks.length && 'IntersectionObserver' in window && typeof window.IntersectionObserver === 'function') {
            const sections = tocLinks.map((a) => (a.getAttribute('href') || '').charAt(0) === '#' ? document.querySelector(a.getAttribute('href')) : null).filter(Boolean);
            if (sections.length) {
                const io = new window.IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) tocLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id));
                    });
                }, { rootMargin: '-20% 0px -65% 0px' });
                sections.forEach((s) => io.observe(s));
            }
        }

        /* 2. Калькулятор a01 (osno_vat_vs_novat): без НДС против НДС 22% */
        const [inNoVat, inVat, inExtra, outBox, outMsg, outDelta] = ['calc-novat', 'calc-vat', 'calc-extra', 'calc-out', 'calc-msg', 'calc-delta'].map((id) => document.getElementById(id));
        if (inNoVat && inVat && inExtra && outBox && outMsg && outDelta) {
            const recalcVat = () => {
                const noVat = Math.max(0, Number(inNoVat.value) || 0);
                const vat = Math.max(0, Number(inVat.value) || 0);
                const extra = Math.max(0, Number(inExtra.value) || 0);
                const netNoVat = noVat + extra;
                const netVat = vat - (vat * 22 / 122);
                const diff = netNoVat - netVat;
                outBox.classList.toggle('is-loss', diff < 0);
                outDelta.textContent = '+' + fmtRub(Math.abs(diff));
                if (diff >= 0) {
                    setCalcMessage(outMsg, 'Для компании на ОСНО выгоднее ', 'счёт с НДС 22%', ' (' + fmtRub(netVat) + ' против ' + fmtRub(netNoVat) + ')');
                } else {
                    setCalcMessage(outMsg, 'В этом расчёте выгоднее ', 'счёт без НДС', ' (' + fmtRub(netNoVat) + ' против ' + fmtRub(netVat) + ')');
                }
            };
            [inNoVat, inVat, inExtra].forEach((el) => el.addEventListener('input', recalcVat));
            recalcVat();
        }

        /* 3. Калькулятор a08 (advance_cost_and_discount): цена заморозки денег в авансе */
        const [inAdvSum, inAdvDays, inAdvRate, outAdvBox, outAdvMsg, outAdvDelta] = ['calc-adv-sum', 'calc-adv-days', 'calc-adv-rate', 'calc-adv-out', 'calc-adv-msg', 'calc-adv-delta'].map((id) => document.getElementById(id));
        if (inAdvSum && inAdvDays && inAdvRate && outAdvBox && outAdvMsg && outAdvDelta) {
            const recalcAdvance = () => {
                const sum = Math.max(0, Number(inAdvSum.value) || 0);
                const days = Math.max(0, Number(inAdvDays.value) || 0);
                const rate = Math.max(0, Number(inAdvRate.value) || 0);
                const cost = sum * (rate / 100) * days / 365;
                const minDiscountPct = rate * days / 365;
                const pctText = minDiscountPct.toFixed(2).replace('.', ',') + '%';
                const daysText = String(Math.round(days));
                outAdvBox.classList.toggle('is-loss', cost > 0);
                outAdvDelta.textContent = cost > 0 ? '-' + fmtRub(cost) : '0 ₽';
                setCalcMessage(outAdvMsg, 'Цена заморозки в авансе за ' + daysText + ' дн. — ' + fmtRub(cost) + '; предоплата окупается со скидки от ', pctText, '');
            };
            [inAdvSum, inAdvDays, inAdvRate].forEach((el) => el.addEventListener('input', recalcAdvance));
            recalcAdvance();
        }
    } catch (_err) {}
})();
