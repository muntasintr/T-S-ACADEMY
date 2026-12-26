/**
 * Tech Seeker Academy V2 — Shared Core Engine
 * Themes (Dark Wave / Light Grid) • Scroll Progress • GSAP Motion + Fallback
 * Aurora Borealis Trail + 30 Glowing Orbiters • Tone.js • Universal Modals
 */
(function () {
    'use strict';

    const TSA = (window.TSA = window.TSA || {});

    // Safe HTML escaper for any dynamic content
    TSA.esc = function (str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    };

    // Safe URL validator (blocks javascript:, vbscript:, data: XSS)
    TSA.safeUrl = function (url, fallback) {
        if (!url) return fallback || '#';
        const s = String(url).trim();
        if (/^(?:javascript|vbscript|data):/i.test(s)) return fallback || '#';
        if (/^(?:https?:|mailto:|tel:|\/|\.\/|\.\.\/|#)/i.test(s)) return s;
        // Plain relative filenames like 2payment.html, shobdo.html, 14.png
        if (/^[a-zA-Z0-9._\-\/% ]+$/.test(s) && !s.includes('..')) return s;
        return fallback || '#';
    };

    // Extract 11-char YouTube Video ID from URL or raw ID
    TSA.extractYouTubeId = function (input) {
        if (!input) return '';
        const s = String(input).trim();
        if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
        const m = s.match(/(?:v=|embed\/|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
        return m ? m[1] : '';
    };

    // Safe Clipboard Copy with fallback
    TSA.copyText = function (text, okMsg) {
        const notify = () => TSA.toast(okMsg || '✓ কপি হয়েছে!');
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(notify).catch(() => fallback(text, notify));
        }
        return fallback(text, notify);

        function fallback(val, cb) {
            try {
                const ta = document.createElement('textarea');
                ta.value = val;
                ta.style.position = 'fixed';
                ta.style.left = '-9999px';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                cb();
            } catch (e) {
                TSA.toast('⚠️ কপি করা যায়নি, ম্যানুয়ালি কপি করুন');
            }
            return Promise.resolve();
        }
    };

    // Toast notification (created lazily if missing)
    TSA.toast = function (msg) {
        let el = document.getElementById('tsaToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'tsaToast';
            el.className = 'tsa-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 2600);
    };

    // Build branded glowing wordmark HTML (TECH=Orange, SEEKER=White, ACADEMY=Cyan)
    TSA.renderBrandLetters = function () {
        const mk = (word, cls, start) =>
            word.split('').map((ch, idx) => `<span class="letter ${cls}" style="--i:${start + idx}">${ch}</span>`).join('');
        return (
            mk('TECH', 'brand-orange', 0) +
            '<span class="mx-0.5 sm:mx-1"></span>' +
            mk('SEEKER', 'brand-white', 4) +
            '<span class="mx-0.5 sm:mx-1"></span>' +
            '<span class="text-spark">' + mk('ACADEMY', 'brand-cyan', 10) + '</span>'
        );
    };

    // Auto Day/Night theme helper (6:00 AM–5:59 PM = Day/Light, 6:00 PM–5:59 AM = Night/Dark)
    TSA.getAutoTheme = function () {
        const h = new Date().getHours();
        return (h >= 6 && h < 18) ? 'light' : 'dark';
    };

    // Theme helper
    TSA.applyTheme = function (id, persist) {
        const mode = id === 'light' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', mode);
        const icon = document.getElementById('themeIcon');
        const label = document.getElementById('themeLabel');
        if (icon) icon.textContent = mode === 'light' ? '☀️' : '🌙';
        if (label) label.textContent = mode === 'light' ? 'Day' : 'Night';
        if (persist) {
            try { localStorage.setItem('tsa_theme', mode); } catch (e) {}
        }
    };

    // Compute relative prefix to site root from tsa-core.js script src (works on file:// & GitHub Pages)
    TSA.getRootPrefix = function () {
        try {
            const scripts = document.querySelectorAll('script[src*="tsa-core.js"]');
            if (scripts.length) {
                const raw = scripts[scripts.length - 1].getAttribute('src') || '';
                return raw.replace(/(?:assets\/js\/)?tsa-core\.js(?:\?.*)?$/, '');
            }
        } catch (e) {}
        return '';
    };

    // Ensure universal modal containers exist
    function ensureModals() {
        if (!document.getElementById('tsaVideoModal')) {
            document.body.insertAdjacentHTML('beforeend', `
                <div id="tsaVideoModal" class="tsa-modal-backdrop" role="dialog" aria-modal="true">
                    <div class="tsa-modal-box max-w-4xl p-4 sm:p-6">
                        <div class="flex items-start justify-between gap-3 mb-3">
                            <h3 id="tsaVideoTitle" class="font-display text-lg sm:text-xl font-extrabold t-text"></h3>
                            <button type="button" data-close-modal="tsaVideoModal" class="btn-outline-adapt w-8 h-8 rounded-full font-bold text-lg leading-none shrink-0">&times;</button>
                        </div>
                        <div class="aspect-w-16 rounded-xl overflow-hidden bg-black border border-white/15">
                            <iframe id="tsaVideoIframe" src="" title="Course Video Player" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
                            <video id="tsaVideoPlayer" controls playsinline class="hidden w-full h-full object-contain bg-black"></video>
                        </div>
                        <div id="tsaLessonList" class="mt-4 grid gap-2"></div>
                    </div>
                </div>
            `);
        }
        if (!document.getElementById('tsaPromptModal')) {
            document.body.insertAdjacentHTML('beforeend', `
                <div id="tsaPromptModal" class="tsa-modal-backdrop" role="dialog" aria-modal="true">
                    <div class="tsa-modal-box max-w-2xl p-5 sm:p-6">
                        <div class="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <span id="tsaPromptBadge" class="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-cyan-300 text-cyan-adapt mb-1.5"></span>
                                <h3 id="tsaPromptTitle" class="font-display text-lg sm:text-xl font-extrabold t-text"></h3>
                            </div>
                            <button type="button" data-close-modal="tsaPromptModal" class="btn-outline-adapt w-8 h-8 rounded-full font-bold text-lg leading-none shrink-0">&times;</button>
                        </div>
                        <p id="tsaPromptDesc" class="text-xs sm:text-sm t-soft mb-3"></p>
                        <pre id="tsaPromptContent" class="prompt-pre whitespace-pre-wrap break-words rounded-xl p-4 text-xs sm:text-sm leading-relaxed bg-[#080B12] border border-white/15 text-slate-100 max-h-72 overflow-y-auto font-mono"></pre>
                        <div class="flex flex-wrap gap-2.5 mt-4">
                            <button type="button" id="tsaCopyPromptBtn" class="glowing-cyan-btn px-5 py-2.5 rounded-xl font-extrabold text-sm">📋 ১-ক্লিকে প্রম্পট কপি করুন</button>
                            <a id="tsaDownloadPromptLink" href="#" target="_blank" rel="noopener" class="hidden glowing-green-btn px-5 py-2.5 rounded-xl font-extrabold text-sm">⬇️ ফাইল ডাউনলোড করুন</a>
                            <button type="button" data-close-modal="tsaPromptModal" class="btn-outline-adapt px-4 py-2.5 rounded-xl font-bold text-sm">বন্ধ করুন</button>
                        </div>
                    </div>
                </div>
            `);
        }
        if (!document.getElementById('tsaCheckoutModal')) {
            const phone = (window.TSA_DATA && window.TSA_DATA.meta && window.TSA_DATA.meta.paymentPhone) || '01774108214';
            document.body.insertAdjacentHTML('beforeend', `
                <div id="tsaCheckoutModal" class="tsa-modal-backdrop" role="dialog" aria-modal="true">
                    <div class="tsa-modal-box max-w-xl p-5 sm:p-6">
                        <div class="flex items-start justify-between gap-3 pb-3 mb-4 border-b t-divider">
                            <div>
                                <p class="text-[11px] font-bold uppercase tracking-wider brand-orange">ম্যানুয়াল অর্ডার (bKash / Nagad / Rocket)</p>
                                <h3 id="tsaCoTitle" class="font-display text-lg sm:text-xl font-extrabold t-text"></h3>
                            </div>
                            <button type="button" data-close-modal="tsaCheckoutModal" class="btn-outline-adapt w-8 h-8 rounded-full font-bold text-lg leading-none shrink-0">&times;</button>
                        </div>
                        <div class="rounded-xl t-subbox p-3.5 mb-3 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p class="text-[10.5px] font-bold uppercase tracking-wider brand-orange">ধাপ ১ • Send Money (Personal)</p>
                                <p class="text-[11px] t-muted">পেমেন্ট পরিমাণ — <strong id="tsaCoPrice" class="brand-orange text-sm"></strong></p>
                                <p id="tsaCoPhone" class="font-display text-2xl font-extrabold tracking-wider t-text">${TSA.esc(phone)}</p>
                            </div>
                            <button type="button" id="tsaCoCopyNum" class="glowing-cyan-btn px-4 py-2 rounded-xl font-bold text-xs">📋 নম্বর কপি</button>
                        </div>
                        <div id="tsaCoNotice" class="hidden rounded-xl p-3 mb-3 text-xs leading-relaxed border border-cyan-400/35 bg-cyan-500/10 t-soft"></div>
                        <p class="text-[11.5px] font-bold brand-cyan mb-2">ধাপ ২ • আপনার তথ্য পূরণ করুন (শুধু লিখলেই অর্ডার শেষ নয়!)</p>
                        <div class="grid sm:grid-cols-2 gap-3 mb-3.5">
                            <div><label class="block text-[11px] t-soft mb-1 font-medium">আপনার নাম *</label><input id="tsaCoName" type="text" class="t-input w-full px-3 py-2 rounded-xl text-sm" placeholder="যেমন: Tanvir Ahmed" /></div>
                            <div id="tsaCoEmailWrap"><label id="tsaCoEmailLabel" class="block text-[11px] t-soft mb-1 font-medium">জিমেইল (ডেলিভারির জন্য) *</label><input id="tsaCoEmail" type="text" class="t-input w-full px-3 py-2 rounded-xl text-sm" placeholder="example@gmail.com" /></div>
                            <div><label class="block text-[11px] t-soft mb-1 font-medium">মোবাইল নম্বর *</label><input id="tsaCoMobile" type="tel" class="t-input w-full px-3 py-2 rounded-xl text-sm" placeholder="01XXXXXXXXX" /></div>
                            <div><label class="block text-[11px] t-soft mb-1 font-medium">পেমেন্ট মাধ্যম</label><select id="tsaCoMethod" class="t-input w-full px-3 py-2 rounded-xl text-sm"><option value="bKash">bKash (বিকাশ)</option><option value="Nagad">Nagad (নগদ)</option><option value="Rocket">Rocket (রকেট)</option></select></div>
                            <div class="sm:col-span-2"><label class="block text-[11px] t-soft mb-1 font-medium">Transaction ID (TrxID) *</label><input id="tsaCoTrx" type="text" class="t-input w-full px-3 py-2 rounded-xl text-sm" placeholder="যেমন: BI74K92XYZ" /></div>
                        </div>
                        <div class="rounded-xl border border-amber-400/45 bg-amber-500/10 p-3 mb-3 font-bangla text-[11.5px] leading-relaxed t-soft">
                            <p class="font-extrabold brand-cyan mb-1">ধাপ ৩ • টাকা পাঠানোর পর অবশ্যই করণীয়:</p>
                            <ul class="list-disc list-inside space-y-1">
                                <li>পেমেন্টের একটি স্পষ্ট <strong class="text-amber-300 text-amber-adapt">স্ক্রিনশট</strong> নিন।</li>
                                <li>তথ্য পূরণ করে <strong class="text-amber-300 text-amber-adapt">"অর্ডার তথ্য কপি করুন"</strong> চাপুন (অথবা সরাসরি WhatsApp বাটন)।</li>
                                <li class="text-emerald-400 text-green-glow font-bold">কপি করা তথ্য + স্ক্রিনশট একসাথে নিচের যেকোনো মাধ্যমে মেসেজ করে পাঠিয়ে দিন!</li>
                            </ul>
                        </div>
                        <div class="grid sm:grid-cols-2 gap-2.5 mb-2.5">
                            <button type="button" id="tsaCoSendWa" class="glowing-green-btn w-full py-2.5 rounded-xl font-extrabold text-sm">💬 WhatsApp-এ অর্ডার পাঠান</button>
                            <button type="button" id="tsaCoCopyOrder" class="btn-outline-adapt w-full py-2.5 rounded-xl font-bold text-sm">📋 অর্ডার তথ্য কপি করুন</button>
                        </div>
                        <div class="grid sm:grid-cols-2 gap-2.5">
                            <a id="tsaCoTg" href="https://t.me/tasints" target="_blank" rel="noopener" class="btn-outline-adapt text-center py-2 rounded-xl text-xs font-semibold">✈️ Telegram-এ মেসেজ</a>
                            <a id="tsaCoMs" href="https://web.facebook.com/messages/t/106696837796420/" target="_blank" rel="noopener" class="btn-outline-adapt text-center py-2 rounded-xl text-xs font-semibold">💙 Messenger-এ মেসেজ</a>
                        </div>
                        <p class="text-[10.5px] t-muted text-center mt-3">অর্ডার করার আগে <a href="${TSA.getRootPrefix()}terms/" target="_blank" rel="noopener" class="brand-cyan underline">Terms &amp; Service</a> দেখে নিন।</p>
                    </div>
                </div>
            `);
        }

        // Delegate backdrop & close buttons once
        if (!ensureModals._bound) {
            ensureModals._bound = true;
            document.addEventListener('click', (e) => {
                const closeBtn = e.target.closest('[data-close-modal]');
                if (closeBtn) {
                    closeModal(closeBtn.getAttribute('data-close-modal'));
                } else if (e.target.classList && e.target.classList.contains('tsa-modal-backdrop')) {
                    closeModal(e.target.id);
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    document.querySelectorAll('.tsa-modal-backdrop.open').forEach(m => closeModal(m.id));
                }
            });
        }
    }

    function closeModal(id) {
        const m = document.getElementById(id);
        if (!m) return;
        m.classList.remove('open');
        if (id === 'tsaVideoModal') {
            const ifr = document.getElementById('tsaVideoIframe');
            if (ifr) ifr.src = '';
            const vid = document.getElementById('tsaVideoPlayer');
            if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
        }
        if (id === 'tsaSkillPreviewModal') {
            const ifr = document.getElementById('tsaSpIframe');
            if (ifr) ifr.src = '';
            const vid = document.getElementById('tsaSpVideo');
            if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
        }
    }

    // Rich Skill / Prompt Preview Modal (Video Preview + Instructions + Buy/Copy Action)
    TSA.openSkillPreview = function (item, onPrimaryAction) {
        ensureModals();
        let modal = document.getElementById('tsaSkillPreviewModal');
        if (!modal) {
            document.body.insertAdjacentHTML('beforeend', `
                <div id="tsaSkillPreviewModal" class="tsa-modal-backdrop" role="dialog" aria-modal="true">
                    <div class="tsa-modal-box max-w-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
                        <div class="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                                    <span id="tsaSpBadge" class="inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/45 brand-cyan"></span>
                                    <span id="tsaSpPrice" class="inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/50 brand-orange"></span>
                                </div>
                                <h3 id="tsaSpTitle" class="font-display text-lg sm:text-xl font-extrabold t-text leading-snug"></h3>
                            </div>
                            <button type="button" data-close-modal="tsaSkillPreviewModal" class="btn-outline-adapt w-8 h-8 rounded-full font-bold text-lg leading-none shrink-0">&times;</button>
                        </div>
                        <p id="tsaSpDesc" class="text-xs sm:text-sm t-soft leading-relaxed mb-4"></p>
                        <div id="tsaSpMediaWrap" class="hidden mb-4">
                            <p class="text-[11px] font-extrabold brand-orange uppercase tracking-wider mb-1.5">🎬 ডেমো ভিডিও (এই স্কিল দিয়ে কী ধরনের ভিডিও হয়)</p>
                            <div class="aspect-w-16 rounded-xl overflow-hidden bg-black border border-white/15">
                                <iframe id="tsaSpIframe" src="" title="Skill Demo Video" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
                                <video id="tsaSpVideo" controls playsinline class="hidden w-full h-full object-contain bg-black"></video>
                            </div>
                        </div>
                        <div id="tsaSpInstWrap" class="hidden rounded-xl t-subbox p-4 mb-4">
                            <p class="text-xs font-extrabold brand-cyan mb-1.5">📋 বিস্তারিত নির্দেশনা ও কী কী থাকছে</p>
                            <div id="tsaSpInst" class="text-xs sm:text-sm t-soft whitespace-pre-line leading-relaxed"></div>
                        </div>
                        <div class="flex flex-wrap gap-2.5 pt-2 border-t t-divider">
                            <button type="button" id="tsaSpActionBtn" class="glowing-orange-btn flex-1 py-2.5 px-5 rounded-xl font-extrabold text-sm font-bangla"></button>
                            <button type="button" data-close-modal="tsaSkillPreviewModal" class="btn-outline-adapt px-4 py-2.5 rounded-xl font-bold text-sm">বন্ধ করুন</button>
                        </div>
                    </div>
                </div>
            `);
            modal = document.getElementById('tsaSkillPreviewModal');
        }
        const isFree = item.tier === 'free';
        document.getElementById('tsaSpBadge').textContent = `${item.type || 'Prompt'} • ${item.category || 'General'}`;
        document.getElementById('tsaSpPrice').textContent = isFree ? 'FREE' : (item.price || '');
        document.getElementById('tsaSpTitle').textContent = item.title || '';
        document.getElementById('tsaSpDesc').textContent = item.description || '';

        const mediaWrap = document.getElementById('tsaSpMediaWrap');
        const ifr = document.getElementById('tsaSpIframe');
        const vid = document.getElementById('tsaSpVideo');
        const sv = String(item.sampleVideoUrl || '').trim();
        const ytId = TSA.extractYouTubeId(sv);
        const gd = sv.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
        if (ytId) {
            vid.pause(); vid.classList.add('hidden'); vid.removeAttribute('src');
            ifr.classList.remove('hidden');
            ifr.src = `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`;
            mediaWrap.classList.remove('hidden');
        } else if (gd) {
            vid.pause(); vid.classList.add('hidden'); vid.removeAttribute('src');
            ifr.classList.remove('hidden');
            ifr.src = `https://drive.google.com/file/d/${gd[1]}/preview`;
            mediaWrap.classList.remove('hidden');
        } else if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(sv)) {
            ifr.src = ''; ifr.classList.add('hidden');
            const safeSrc = TSA.safeUrl(sv, '');
            vid.src = /^(?:https?:|\/|\.\.\/)/.test(safeSrc) ? safeSrc : (TSA.getRootPrefix() + safeSrc);
            vid.classList.remove('hidden');
            mediaWrap.classList.remove('hidden');
        } else {
            ifr.src = ''; vid.pause(); vid.removeAttribute('src');
            mediaWrap.classList.add('hidden');
        }

        const instWrap = document.getElementById('tsaSpInstWrap');
        const instEl = document.getElementById('tsaSpInst');
        const instTxt = String(item.instructions || '').trim();
        if (instTxt) {
            instEl.textContent = instTxt;
            instWrap.classList.remove('hidden');
        } else {
            instEl.textContent = '';
            instWrap.classList.add('hidden');
        }

        const actBtn = document.getElementById('tsaSpActionBtn');
        if (!isFree && item.underMaintenance) {
            actBtn.disabled = true;
            actBtn.className = 'maint-locked-btn flex-1 py-2.5 px-5 rounded-xl font-extrabold text-sm font-bangla';
            actBtn.textContent = '🔧 মেইনটেনেন্সে আছে (লক)';
            actBtn.onclick = null;
        } else {
            actBtn.disabled = false;
            actBtn.className = (isFree ? 'glowing-cyan-btn' : 'glowing-orange-btn') + ' flex-1 py-2.5 px-5 rounded-xl font-extrabold text-sm font-bangla';
            actBtn.textContent = isFree ? '📋 প্রম্পট দেখুন ও কপি করুন' : `💳 এখনই কিনুন (${item.price || ''})`;
            actBtn.onclick = () => {
                closeModal('tsaSkillPreviewModal');
                if (typeof onPrimaryAction === 'function') onPrimaryAction();
            };
        }

        modal.classList.add('open');
    };

    // Universal Video Modal (supports YouTube, Shorts, direct .mp4/.webm, Google Drive preview, or multi-lesson playlist)
    TSA.openVideo = function (videoUrlOrId, title, lessons) {
        ensureModals();
        const modal = document.getElementById('tsaVideoModal');
        const iframe = document.getElementById('tsaVideoIframe');
        const videoEl = document.getElementById('tsaVideoPlayer');
        const titleEl = document.getElementById('tsaVideoTitle');
        const listEl = document.getElementById('tsaLessonList');

        function setMediaSource(src) {
            const s = String(src || '').trim();
            const ytId = TSA.extractYouTubeId(s);
            if (ytId) {
                if (videoEl) { videoEl.pause(); videoEl.classList.add('hidden'); videoEl.removeAttribute('src'); }
                iframe.classList.remove('hidden');
                iframe.src = `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`;
                return;
            }
            // Google Drive share link -> embed preview
            const gd = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
            if (gd) {
                if (videoEl) { videoEl.pause(); videoEl.classList.add('hidden'); videoEl.removeAttribute('src'); }
                iframe.classList.remove('hidden');
                iframe.src = `https://drive.google.com/file/d/${gd[1]}/preview`;
                return;
            }
            // Direct uploaded video (.mp4 / .webm / .mov / relative path)
            if (videoEl && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(s)) {
                iframe.src = '';
                iframe.classList.add('hidden');
                const safeSrc = TSA.safeUrl(s, '');
                const finalSrc = /^(?:https?:|\/|\.\.\/)/.test(safeSrc) ? safeSrc : (TSA.getRootPrefix() + safeSrc);
                videoEl.src = finalSrc;
                videoEl.classList.remove('hidden');
                videoEl.play().catch(() => {});
                return;
            }
            // Fallback: open external link in new tab
            iframe.src = '';
            iframe.classList.remove('hidden');
            if (videoEl) { videoEl.pause(); videoEl.classList.add('hidden'); }
            if (s && /^https?:\/\//i.test(s)) {
                window.open(s, '_blank', 'noopener,noreferrer');
            }
        }

        const firstSrc = (videoUrlOrId && String(videoUrlOrId).trim()) || (lessons && lessons[0] && lessons[0].youtubeId) || '';
        // If fallback external link (not YT/Drive/mp4), open directly without blank modal
        const isEmbeddable = !!TSA.extractYouTubeId(firstSrc) || /drive\.google\.com\/file\/d\//.test(firstSrc) || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(firstSrc);
        if (!isEmbeddable && /^https?:\/\//i.test(firstSrc) && !(Array.isArray(lessons) && lessons.length > 1)) {
            window.open(firstSrc, '_blank', 'noopener,noreferrer');
            return;
        }

        titleEl.textContent = title || 'Video Lesson';
        setMediaSource(firstSrc);

        const activeYt = TSA.extractYouTubeId(firstSrc);
        if (Array.isArray(lessons) && lessons.length > 1) {
            listEl.innerHTML = `<p class="text-xs font-bold brand-cyan uppercase tracking-wider mb-1">কোর্স লেসন (${lessons.length}টি ক্লাস)</p>` +
                lessons.map((l, idx) => {
                    const lid = TSA.extractYouTubeId(l.youtubeId);
                    const active = lid && lid === activeYt ? 'border-cyan-400 bg-cyan-500/10' : '';
                    return `<button type="button" data-play-id="${TSA.esc(lid || l.youtubeId)}" class="tsa-lesson-btn flex items-center justify-between gap-3 w-full text-left px-3.5 py-2.5 rounded-xl t-subbox hover:border-cyan-400/70 transition ${active}">
                        <span class="text-xs sm:text-sm font-semibold t-text"><span class="brand-orange mr-1.5">${idx + 1}.</span>${TSA.esc(l.title)}</span>
                        <span class="text-[11px] font-bold t-muted shrink-0">▶ ${TSA.esc(l.duration || 'Play')}</span>
                    </button>`;
                }).join('');
            listEl.querySelectorAll('.tsa-lesson-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const pid = btn.getAttribute('data-play-id');
                    if (pid) {
                        setMediaSource(pid);
                        listEl.querySelectorAll('.tsa-lesson-btn').forEach(b => b.classList.remove('border-cyan-400', 'bg-cyan-500/10'));
                        btn.classList.add('border-cyan-400', 'bg-cyan-500/10');
                    }
                });
            });
        } else {
            listEl.innerHTML = '';
        }

        modal.classList.add('open');
    };

    // Shared USD -> BDT pricing & profit calculator for Digital Tools
    TSA.calcDigitalToolPricing = function (tool, settings) {
        const t = tool || {};
        const s = settings || {};
        const rate = Math.max(0, Number(s.usdToBdtRate) || 122);
        const roundTo = Math.max(1, Number(s.roundTo) || 1);
        const costUsd = Math.max(0, Number(t.costUsd) || 0);
        const manualBdt = Math.max(0, Number(t.manualPriceBdt) || 0);
        const pType = t.profitType || s.defaultProfitType || 'fixed';
        const pVal = Number(t.profitValue != null && t.profitValue !== '' ? t.profitValue : (s.defaultProfitValue || 0)) || 0;
        const bdtCost = Math.round(costUsd * rate);

        let sellPrice = 0;
        let hasPrice = false;
        let mode = 'unset';

        if (manualBdt > 0) {
            sellPrice = Math.round(manualBdt);
            hasPrice = true;
            mode = 'manual';
        } else if (costUsd > 0) {
            const rawSell = pType === 'percent' ? bdtCost * (1 + pVal / 100) : bdtCost + pVal;
            sellPrice = Math.ceil(rawSell / roundTo) * roundTo;
            hasPrice = true;
            mode = 'auto';
        } else if (Number(t.priceNumber) > 0) {
            sellPrice = Math.round(Number(t.priceNumber));
            hasPrice = true;
            mode = 'legacy';
        }

        const netProfit = hasPrice && costUsd > 0 ? sellPrice - bdtCost : 0;
        const displayPrice = hasPrice
            ? '৳' + sellPrice.toLocaleString('en-US')
            : (t.price && String(t.price).trim() ? String(t.price).trim() : 'দাম জেনে নিন');

        return {
            rate,
            roundTo,
            costUsd,
            bdtCost,
            sellPrice,
            netProfit,
            hasPrice,
            mode,
            displayPrice,
            profitType: pType,
            profitValue: pVal
        };
    };

    // Universal Prompt Viewer & 1-Click Copy Modal
    TSA.openPrompt = function (item) {
        ensureModals();
        const modal = document.getElementById('tsaPromptModal');
        document.getElementById('tsaPromptBadge').textContent = `${item.type || 'Prompt'} • ${item.category || 'Free'}`;
        document.getElementById('tsaPromptTitle').textContent = item.title || '';
        document.getElementById('tsaPromptDesc').textContent = item.description || '';
        const pre = document.getElementById('tsaPromptContent');
        const copyBtn = document.getElementById('tsaCopyPromptBtn');
        const dlLink = document.getElementById('tsaDownloadPromptLink');

        if (item.promptText) {
            pre.textContent = item.promptText;
            pre.classList.remove('hidden');
            copyBtn.classList.remove('hidden');
            copyBtn.onclick = () => TSA.copyText(item.promptText, '✓ প্রম্পট কপি হয়েছে!');
        } else {
            pre.classList.add('hidden');
            copyBtn.classList.add('hidden');
        }
        if (item.downloadUrl) {
            dlLink.href = TSA.safeUrl(item.downloadUrl, '#');
            dlLink.rel = 'noopener noreferrer';
            dlLink.classList.remove('hidden');
        } else {
            dlLink.classList.add('hidden');
        }
        modal.classList.add('open');
    };

    // Universal Smart Manual Checkout Modal (bKash/Nagad/Rocket) with per-tool custom fields
    TSA.openCheckout = function (item) {
        ensureModals();
        const data = TSA.getActiveData ? (TSA.getActiveData() || {}) : (window.TSA_DATA || {});
        const meta = data.meta || {};
        const phone = meta.paymentPhone || '01774108214';
        const waIntl = meta.whatsappNumberIntl || '8801774108214';
        const modal = document.getElementById('tsaCheckoutModal');

        const deliveryType = item.deliveryType || 'gmail_needed';
        const needsExtra = deliveryType !== 'no_info';
        const extraLabel = item.requiredLabel || (deliveryType === 'custom_field' ? 'প্রয়োজনীয় তথ্য *' : 'জিমেইল (ডেলিভারির জন্য) *');
        const extraPlaceholder = item.requiredPlaceholder || (deliveryType === 'custom_field' ? 'তথ্য লিখুন' : 'example@gmail.com');

        document.getElementById('tsaCoTitle').textContent = item.title || 'Order';
        document.getElementById('tsaCoPrice').textContent = item.price || 'দাম জেনে নিন';
        document.getElementById('tsaCoPhone').textContent = phone;
        document.getElementById('tsaCoCopyNum').onclick = () => TSA.copyText(phone, `✓ নম্বর কপি হয়েছে: ${phone}`);

        const emailWrap = document.getElementById('tsaCoEmailWrap');
        const emailLabel = document.getElementById('tsaCoEmailLabel');
        const emailInput = document.getElementById('tsaCoEmail');
        emailInput.value = '';
        if (needsExtra) {
            emailWrap.classList.remove('hidden');
            emailLabel.textContent = extraLabel;
            emailInput.placeholder = extraPlaceholder;
            emailInput.type = deliveryType === 'gmail_needed' ? 'email' : 'text';
        } else {
            emailWrap.classList.add('hidden');
        }

        const notice = document.getElementById('tsaCoNotice');
        const noticeParts = [];
        if (item.duration) noticeParts.push(`<div><strong>⏱️ মেয়াদ:</strong> ${TSA.esc(item.duration)}</div>`);
        if (item.warranty) noticeParts.push(`<div><strong>🛡️ সাপোর্ট/ওয়ারেন্টি:</strong> ${TSA.esc(item.warranty)}</div>`);
        if (deliveryType === 'no_info') {
            noticeParts.push(`<div class="text-emerald-400 font-bold">✅ কোনো Gmail বা পাসওয়ার্ড লাগবে না — পেমেন্ট কনফার্ম হলেই রেডি ডেলিভারি দেওয়া হবে।</div>`);
        } else if (item.requiredNote) {
            noticeParts.push(`<div><strong>📌 প্রয়োজনীয় তথ্য:</strong> ${TSA.esc(item.requiredNote)}</div>`);
        }
        if (Array.isArray(item.rules) && item.rules.length) {
            noticeParts.push(`<ul class="list-disc list-inside mt-1 space-y-0.5">${item.rules.map(r => `<li>${TSA.esc(r)}</li>`).join('')}</ul>`);
        }
        if (noticeParts.length) {
            notice.innerHTML = noticeParts.join('');
            notice.classList.remove('hidden');
        } else {
            notice.innerHTML = '';
            notice.classList.add('hidden');
        }

        const buildMsg = () => {
            const lines = [
                '=== Tech Seeker Academy Order ===',
                'Item: ' + (item.title || '') + (item.price ? ' (' + item.price + ')' : ''),
                'Type: ' + (item.type || 'Digital Product'),
            ];
            if (item.duration) lines.push('Duration: ' + item.duration);
            lines.push('Name: ' + (document.getElementById('tsaCoName').value.trim() || '(not provided)'));
            if (needsExtra) {
                lines.push(extraLabel.replace(/\s*\*$/, '') + ': ' + (emailInput.value.trim() || '(not provided)'));
            } else {
                lines.push('Extra Info: Not required (ready delivery)');
            }
            lines.push('Mobile: ' + (document.getElementById('tsaCoMobile').value.trim() || '(not provided)'));
            lines.push('Method: ' + document.getElementById('tsaCoMethod').value);
            lines.push('TrxID: ' + (document.getElementById('tsaCoTrx').value.trim() || '(not provided)'));
            return lines.join('\n');
        };

        document.getElementById('tsaCoCopyOrder').onclick = () => TSA.copyText(buildMsg(), '✓ অর্ডার তথ্য কপি হয়েছে!');
        document.getElementById('tsaCoTg').href = TSA.safeUrl(meta.supportTelegram, 'https://t.me/tasints');
        document.getElementById('tsaCoMs').href = TSA.safeUrl(meta.supportMessenger, 'https://web.facebook.com/messages/t/106696837796420/');
        document.getElementById('tsaCoTg').onclick = () => TSA.copyText(buildMsg(), '✓ অর্ডার কপি হয়েছে, Telegram-এ পেস্ট করুন');
        document.getElementById('tsaCoMs').onclick = () => TSA.copyText(buildMsg(), '✓ অর্ডার কপি হয়েছে, Messenger-এ পেস্ট করুন');

        document.getElementById('tsaCoSendWa').onclick = () => {
            const n = document.getElementById('tsaCoName').value.trim();
            const em = emailInput.value.trim();
            const ph = document.getElementById('tsaCoMobile').value.trim();
            const tx = document.getElementById('tsaCoTrx').value.trim();
            if (!n || (needsExtra && !em) || !ph || !tx) {
                TSA.toast(needsExtra ? '⚠️ নাম, প্রয়োজনীয় তথ্য, মোবাইল ও TrxID পূরণ করুন!' : '⚠️ নাম, মোবাইল ও TrxID পূরণ করুন!');
                return;
            }
            TSA.copyText(buildMsg(), '✓ WhatsApp ওপেন হচ্ছে...');
            window.open(`https://wa.me/${waIntl}?text=${encodeURIComponent(buildMsg())}`, '_blank', 'noopener,noreferrer');
        };

        modal.classList.add('open');
    };

    // Helper: Get active store data (supports ?preview=1 live draft from admin.html)
    TSA.getActiveData = function () {
        let data = window.TSA_DATA || null;
        try {
            if (new URLSearchParams(window.location.search).get('preview') === '1') {
                const draft = localStorage.getItem('tsa_preview_draft');
                if (draft) {
                    const parsed = JSON.parse(draft);
                    if (parsed && typeof parsed === 'object') data = parsed;
                }
            }
        } catch (e) {}
        return data;
    };

    // Global Under Maintenance Page Lock (for 2payment, uaa-payment, voice-payment, shobdo)
    TSA.applyPageMaintenanceLock = function (itemType, itemId, targetSelector) {
        try {
            const data = TSA.getActiveData();
            if (!data || !Array.isArray(data[itemType])) return false;
            const item = data[itemType].find(x => x && x.id === itemId);
            if (!item || !item.underMaintenance) return false;

            const msg = item.maintenanceMessage || '🔧 এই প্রোডাক্টটি বর্তমানে আপডেট ও মেইনটেনেন্সে আছে — আপডেট শেষ হলেই কেনার অপশন আবার চালু হবে!';
            const meta = data.meta || {};
            const waUrl = TSA.safeUrl(meta.supportWhatsapp, 'https://wa.me/message/K4UWIP55B2XGP1');
            const tgUrl = TSA.safeUrl(meta.supportTelegram, 'https://t.me/tasints');

            // Top floating amber banner right under header
            if (!document.getElementById('tsaTopMaintBanner')) {
                const banner = document.createElement('div');
                banner.id = 'tsaTopMaintBanner';
                banner.className = 'max-w-6xl mx-auto px-4 sm:px-6 pt-4';
                banner.innerHTML = `
                    <div class="maint-notice-box rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="maint-badge shrink-0">🔧 MAINTENANCE</span>
                            <p class="text-xs sm:text-sm font-bold leading-snug">${TSA.esc(msg)}</p>
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition">WhatsApp</a>
                            <a href="${tgUrl}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition">Telegram</a>
                        </div>
                    </div>`;
                const header = document.querySelector('header');
                if (header && header.parentNode) header.parentNode.insertBefore(banner, header.nextSibling);
                else document.body.insertBefore(banner, document.body.firstChild);
            }

            // Frosted lock overlay on checkout panel
            const target = targetSelector ? document.querySelector(targetSelector) : null;
            if (target && !target.querySelector('.maint-lock-overlay')) {
                target.classList.add('maint-lock-wrap');
                target.querySelectorAll('input, select, textarea, button').forEach(el => {
                    el.disabled = true;
                    el.setAttribute('aria-disabled', 'true');
                });
                const overlay = document.createElement('div');
                overlay.className = 'maint-lock-overlay';
                overlay.innerHTML = `
                    <div class="maint-lock-card">
                        <div class="inline-flex mb-3"><span class="maint-badge">🔧 UNDER MAINTENANCE</span></div>
                        <h3 class="font-display text-lg sm:text-xl font-extrabold t-text mb-2">পেমেন্ট সাময়িকভাবে বন্ধ আছে</h3>
                        <p class="text-xs sm:text-sm t-soft leading-relaxed mb-4">${TSA.esc(msg)}</p>
                        <p class="text-[11px] t-muted mb-4">আপডেট কবে শেষ হবে জানতে বা যেকোনো প্রশ্নে সরাসরি যোগাযোগ করুন:</p>
                        <div class="flex flex-wrap justify-center gap-2.5">
                            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="glowing-green-btn px-4 py-2 rounded-xl font-bold text-xs">💬 WhatsApp সাপোর্ট</a>
                            <a href="${tgUrl}" target="_blank" rel="noopener noreferrer" class="glowing-cyan-btn px-4 py-2 rounded-xl font-bold text-xs">✈️ Telegram সাপোর্ট</a>
                            <a href="${TSA.getRootPrefix()}index.html" class="btn-outline-adapt px-4 py-2 rounded-xl font-bold text-xs">← হোমপেজে ফিরুন</a>
                        </div>
                    </div>`;
                target.appendChild(overlay);
            }
            return true;
        } catch (e) {
            return false;
        }
    };

    // Init Scroll Progress, Reveals/GSAP, Tactile Tilt, Aurora + 30 Orbiters, Tone.js
    // Auto-sync rotating Google AI Studio app links on Access Pages from site-data.js
    TSA.applyAppLinks = function () {
        try {
            const data = TSA.getActiveData ? TSA.getActiveData() : window.TSA_DATA;
            const links = (data && data.appLinks) || null;
            if (!links) return;
            document.querySelectorAll('[data-app-link]').forEach(el => {
                const key = el.getAttribute('data-app-link');
                const url = links[key];
                if (url && typeof url === 'string' && url.trim()) {
                    el.setAttribute('href', TSA.safeUrl(url.trim(), el.getAttribute('href') || '#'));
                }
            });
        } catch (e) {}
    };

    TSA.initEffects = function () {
        document.documentElement.classList.add('anim-ready');
        TSA.applyAppLinks();

        // 1. Theme toggle binding (Auto Day/Night if user hasn't picked manually)
        const savedTheme = (() => {
            try {
                const v = localStorage.getItem('tsa_theme');
                if (v === 'light' || v === 'dark') return v;
            } catch (e) {}
            return TSA.getAutoTheme();
        })();
        TSA.applyTheme(savedTheme, false);
        const themeBtn = document.getElementById('themeToggleBtn');
        if (themeBtn && !themeBtn._bound) {
            themeBtn._bound = true;
            themeBtn.addEventListener('click', () => {
                const cur = document.documentElement.getAttribute('data-theme') || 'dark';
                const next = cur === 'dark' ? 'light' : 'dark';
                TSA.applyTheme(next, true);
                if (TSA.toast) TSA.toast(next === 'light' ? '☀️ ডে মোড (সাদা) চালু হয়েছে' : '🌙 নাইট মোড (কালো) চালু হয়েছে');
            });
        }

        // 1.5 Clean 1-Click বাংলা / English Language Switcher (default = বাংলা)
        const langBtn = document.getElementById('langToggleBtn');
        const getActiveLang = () => {
            try {
                if (localStorage.getItem('tsa_lang') === 'en') return 'en';
            } catch (e) {}
            return /(?:^|;\s*)googtrans=\/bn\/en(?:;|$)/.test(document.cookie) ? 'en' : 'bn';
        };
        const setLangCookie = (lang) => {
            const val = lang === 'en' ? '/bn/en' : '';
            const host = location.hostname;
            const exp = lang === 'en' ? '' : '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            document.cookie = `googtrans=${val}; path=/${exp}`;
            if (host && host.includes('.')) {
                document.cookie = `googtrans=${val}; path=/; domain=.${host}${exp}`;
                document.cookie = `googtrans=${val}; path=/; domain=${host}${exp}`;
            }
        };
        const triggerGtCombo = (tries) => {
            const sel = document.querySelector('.goog-te-combo');
            if (sel) {
                sel.value = 'en';
                sel.dispatchEvent(new Event('change'));
                return;
            }
            if (tries > 0) setTimeout(() => triggerGtCombo(tries - 1), 350);
        };
        const loadGoogleTranslate = (autoSwitchEn) => {
            if (!document.getElementById('google_translate_element')) {
                const holder = document.createElement('div');
                holder.id = 'google_translate_element';
                holder.style.display = 'none';
                document.body.appendChild(holder);
            }
            if (document.getElementById('tsa-gt-script')) {
                if (autoSwitchEn) triggerGtCombo(10);
                return;
            }
            window.googleTranslateElementInit = function () {
                if (window.google && window.google.translate) {
                    new window.google.translate.TranslateElement({
                        pageLanguage: 'bn',
                        includedLanguages: 'en,bn',
                        autoDisplay: false
                    }, 'google_translate_element');
                    if (autoSwitchEn) {
                        setTimeout(() => triggerGtCombo(15), 400);
                        // Re-trigger once more after dynamic JS cards render
                        setTimeout(() => triggerGtCombo(5), 1800);
                    }
                }
            };
            const sc = document.createElement('script');
            sc.id = 'tsa-gt-script';
            sc.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
            sc.async = true;
            document.body.appendChild(sc);
        };
        if (getActiveLang() === 'en') {
            setLangCookie('en');
            loadGoogleTranslate(true);
        }
        if (langBtn && !langBtn._bound) {
            langBtn._bound = true;
            langBtn.textContent = getActiveLang() === 'en' ? 'বাং' : 'EN';
            langBtn.addEventListener('click', () => {
                if (getActiveLang() === 'en') {
                    setLangCookie('bn');
                    try { localStorage.setItem('tsa_lang', 'bn'); } catch (e) {}
                    location.reload();
                } else {
                    setLangCookie('en');
                    try { localStorage.setItem('tsa_lang', 'en'); } catch (e) {}
                    langBtn.textContent = 'বাং';
                    loadGoogleTranslate(true);
                }
            });
        }

        // Subtle side-rail + top pill-nav active section tracker
        const railLinks = Array.from(document.querySelectorAll('.side-rail a[href^="#"], .nav-pill-group a[href^="#"]'));
        if (railLinks.length && !railLinks[0]._bound) {
            railLinks[0]._bound = true;
            const updateRail = () => {
                const mid = window.scrollY + window.innerHeight * 0.35;
                let activeId = '';
                railLinks.forEach(a => {
                    const id = a.getAttribute('href').slice(1);
                    const sec = document.getElementById(id);
                    if (sec && sec.offsetTop <= mid) activeId = id;
                });
                railLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + activeId));
            };
            window.addEventListener('scroll', updateRail, { passive: true });
            updateRail();
        }

        // Mobile menu drawer toggle
        const menuBtn = document.getElementById('mobileMenuBtn');
        const mobileNav = document.getElementById('mobileNavDrawer');
        if (menuBtn && mobileNav && !menuBtn._bound) {
            menuBtn._bound = true;
            menuBtn.addEventListener('click', () => mobileNav.classList.toggle('hidden'));
            mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileNav.classList.add('hidden')));
        }

        // 2. Scroll Progress Bar
        const progressBar = document.getElementById('scrollProgress');
        if (progressBar) {
            let ticking = false;
            const upd = () => {
                const sy = window.scrollY || 0;
                const docH = document.documentElement.scrollHeight - window.innerHeight;
                progressBar.style.width = docH > 0 ? `${Math.min(100, (sy / docH) * 100).toFixed(2)}%` : '0%';
                ticking = false;
            };
            window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(upd); ticking = true; } }, { passive: true });
            upd();
        }

        // 3. GSAP + ScrollTrigger — Cinematic Split-Wing Magnetic Snap Reveal
        const applySplitWings = () => {
            ['#softwareGrid', '#digitalToolsGrid', '#skillsGrid', '#freeCoursesGrid', '#popularVideosGrid'].forEach(sel => {
                const kids = Array.from(document.querySelectorAll(`${sel} > article, ${sel} > div`));
                kids.forEach((el, idx) => {
                    el.classList.remove('reveal-3d', 'reveal-left', 'reveal-right');
                    if (sel === '#popularVideosGrid') {
                        el.classList.add(idx % 2 === 0 ? 'reveal-left' : 'reveal-right');
                    } else if (kids.length === 3) {
                        el.classList.add(idx === 0 ? 'reveal-left' : idx === 2 ? 'reveal-right' : 'reveal-3d');
                    } else {
                        const col = idx % 4;
                        el.classList.add(col < 2 ? 'reveal-left' : 'reveal-right');
                    }
                });
            });
            // Mentor card internal split-join (photo left, bio right)
            const mentorParts = document.querySelectorAll('#mentor .grid > div');
            if (mentorParts.length === 2) {
                mentorParts[0].classList.add('reveal-left');
                mentorParts[1].classList.add('reveal-right');
            }
        };
        applySplitWings();

        const revealEls = document.querySelectorAll('.reveal-3d, .reveal-left, .reveal-right');
        if (window.gsap && window.ScrollTrigger) {
            try {
                gsap.registerPlugin(ScrollTrigger);
                document.documentElement.classList.add('gsap-active');
                revealEls.forEach((el) => {
                    const isLeft = el.classList.contains('reveal-left');
                    const isRight = el.classList.contains('reveal-right');
                    const rect = el.getBoundingClientRect();
                    if (rect.top < window.innerHeight * 0.92) {
                        if (isLeft || isRight) {
                            gsap.fromTo(el,
                                { opacity: 0.25, x: isLeft ? -115 : 115, rotateY: isLeft ? 10 : -10, scale: 0.95 },
                                { opacity: 1, x: 0, rotateY: 0, scale: 1, duration: 0.95, ease: 'power3.out', clearProps: 'transform,opacity' }
                            );
                        } else {
                            gsap.fromTo(el, { y: 14, opacity: 0.9 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', clearProps: 'transform,opacity' });
                        }
                        return;
                    }
                    gsap.from(el, {
                        opacity: 0,
                        y: isLeft || isRight ? 16 : 28,
                        x: isLeft ? -135 : isRight ? 135 : 0,
                        rotateY: isLeft ? 12 : isRight ? -12 : 0,
                        rotateX: isLeft || isRight ? 0 : 8,
                        scale: 0.94,
                        duration: 0.88,
                        ease: 'power3.out',
                        clearProps: 'transform,opacity',
                        scrollTrigger: {
                            trigger: el,
                            start: 'top 90%',
                            once: true
                        }
                    });
                });
                document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
                setTimeout(() => ScrollTrigger.refresh(), 450);
            } catch (e) {
                document.documentElement.classList.remove('gsap-active');
                useObserver();
            }
        } else {
            useObserver();
        }

        function useObserver() {
            const io = new IntersectionObserver((entries) => {
                entries.forEach(e => {
                    if (e.isIntersecting) {
                        e.target.classList.add('in-view');
                        io.unobserve(e.target);
                    }
                });
            }, { threshold: 0.05 });
            revealEls.forEach(el => io.observe(el));
        }

        // 4. Cursor Specular Sheen + Gentle Tactile 3D Tilt
        const isFine = window.matchMedia('(pointer: fine)').matches;
        document.querySelectorAll('.studio-card').forEach(card => {
            if (card._tiltBound) return;
            card._tiltBound = true;
            const tilt = card.classList.contains('tilt-card');
            card.addEventListener('mousemove', (e) => {
                if (!isFine || window.innerWidth < 768) return;
                const r = card.getBoundingClientRect();
                const x = e.clientX - r.left, y = e.clientY - r.top;
                card.style.setProperty('--mx', `${x}px`);
                card.style.setProperty('--my', `${y}px`);
                if (tilt) {
                    const rx = ((y / r.height) - 0.5) * -3.5;
                    const ry = ((x / r.width) - 0.5) * 3.5;
                    card.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
                }
            });
            card.addEventListener('mouseleave', () => { if (tilt) card.style.transform = ''; });
        });

        // 5. Restored Beloved Aurora Borealis Trail + 30 Glowing Orbiters with Comet Tails
        const canvas = document.getElementById('combinedCanvas');
        if (canvas && isFine && !canvas._auroraStarted) {
            canvas._auroraStarted = true;
            const ctx = canvas.getContext('2d');
            const rs = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
            rs();
            window.addEventListener('resize', rs);

            const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
            const darkColors = ['#00ffff', '#7df9ff', '#ffffff', '#c0fefc'];
            const lightColors = ['#0284c7', '#ea580c', '#7c3aed'];
            const auroraParticles = [];
            const MAX_AURORA = 160;
            let hue = 120;
            const orbiterParticles = [];
            const numOrbiters = 30;
            let moved = false;

            class AuroraParticle {
                constructor(x, y) {
                    this.x = x; this.y = y;
                    this.size = Math.random() * 2 + 1;
                    this.speedX = Math.random() * 2 - 1;
                    this.speedY = Math.random() * 2 - 1;
                    this.color = `hsl(${hue}, 100%, 55%)`;
                    this.life = 1;
                    this.history = [];
                }
                update() {
                    this.history.unshift({ x: this.x, y: this.y });
                    if (this.history.length > 20) this.history.pop();
                    this.x += this.speedX + (Math.random() - 0.5) * 2;
                    this.y += this.speedY + (Math.random() - 0.5) * 2;
                    this.life -= 0.012;
                }
                draw() {
                    if (this.history.length < 2) return;
                    ctx.beginPath();
                    ctx.moveTo(this.history[0].x, this.history[0].y);
                    for (let i = 1; i < this.history.length; i++) ctx.lineTo(this.history[i].x, this.history[i].y);
                    ctx.lineWidth = this.size;
                    ctx.strokeStyle = this.color;
                    ctx.globalAlpha = Math.max(0, this.life);
                    ctx.stroke();
                    ctx.globalAlpha = 1;
                }
            }

            class OrbiterParticle {
                constructor(index) {
                    this.angle = (index / numOrbiters) * Math.PI * 2;
                    this.radius = 25 + Math.random() * 15;
                    this.x = mouse.x + Math.cos(this.angle) * this.radius;
                    this.y = mouse.y + Math.sin(this.angle) * this.radius;
                    this.size = Math.random() * 2 + 1;
                    this.colorIndex = Math.floor(Math.random() * 4);
                    this.speed = 0.05 + Math.random() * 0.02;
                    this.history = [];
                }
                update() {
                    this.history.unshift({ x: this.x, y: this.y });
                    if (this.history.length > 10) this.history.pop();
                    this.angle += this.speed;
                    this.x += (mouse.x + Math.cos(this.angle) * this.radius - this.x) * 0.1;
                    this.y += (mouse.y + Math.sin(this.angle) * this.radius - this.y) * 0.1;
                }
                draw(palette) {
                    const color = palette[this.colorIndex % palette.length];
                    for (let i = 0; i < this.history.length; i++) {
                        const pos = this.history[i];
                        ctx.beginPath();
                        ctx.arc(pos.x, pos.y, this.size * (1 - i / this.history.length), 0, Math.PI * 2);
                        ctx.fillStyle = color;
                        ctx.globalAlpha = (1 - i / this.history.length) * 0.5;
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                    ctx.fillStyle = color;
                    ctx.shadowColor = color;
                    ctx.shadowBlur = 14;
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            }

            for (let i = 0; i < numOrbiters; i++) orbiterParticles.push(new OrbiterParticle(i));

            window.addEventListener('mousemove', (e) => {
                mouse.x = e.clientX; mouse.y = e.clientY; moved = true;
                for (let i = 0; i < 3; i++) {
                    if (auroraParticles.length >= MAX_AURORA) auroraParticles.shift();
                    auroraParticles.push(new AuroraParticle(mouse.x, mouse.y));
                }
            }, { passive: true });

            (function loop() {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                const isLight = document.documentElement.getAttribute('data-theme') === 'light';
                const palette = isLight ? lightColors : darkColors;
                for (let i = auroraParticles.length - 1; i >= 0; i--) {
                    const p = auroraParticles[i];
                    p.update(); p.draw();
                    if (p.life <= 0) auroraParticles.splice(i, 1);
                }
                if (moved) orbiterParticles.forEach(p => { p.update(); p.draw(palette); });
                hue = (hue + 0.5) % 360;
                requestAnimationFrame(loop);
            })();
        }

        // 6. Tone.js Subtle Audio Feedback (when loaded)
        if (typeof Tone !== 'undefined' && !TSA._audioInit) {
            TSA._audioInit = true;
            let audioOk = false, synth, gearSynth;
            try {
                synth = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.1, sustain: 0.25, release: 0.5 } }).toDestination();
                gearSynth = new Tone.PolySynth(Tone.FMSynth).toDestination();
            } catch (e) {}
            document.body.addEventListener('click', async () => {
                if (!audioOk) { try { await Tone.start(); audioOk = true; } catch (e) {} }
            }, { once: true });
            document.querySelectorAll('.header-title .letter').forEach(l => {
                l.addEventListener('mouseenter', () => { if (audioOk && gearSynth) gearSynth.triggerAttackRelease('C4', '32n'); });
            });
            document.querySelectorAll('.course-link, #askGptBtn, #closeModalBtn').forEach(el => {
                el.addEventListener('click', () => { if (audioOk && synth) synth.triggerAttackRelease('C4', '8n'); });
            });
        }
    };
})();
