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
                const diffRounded = Math.round(netNoVat) - Math.round(netVat);
                outBox.classList.toggle('is-loss', diffRounded < 0);
                outDelta.textContent = (diffRounded === 0 ? '0 ₽' : '+' + fmtRub(Math.abs(diffRounded)));
                if (diffRounded > 0) {
                    setCalcMessage(outMsg, 'Для компании на ОСНО выгоднее ', 'счёт с НДС 22%', ' (' + fmtRub(netVat) + ' против ' + fmtRub(netNoVat) + ')');
                } else if (diffRounded === 0) {
                    setCalcMessage(outMsg, 'В этом расчёте ', 'оба варианта равны по чистой стоимости', ' (' + fmtRub(netVat) + ')');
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
