(() => {
  'use strict';

  const CMS = window.NileTrailsCMS;
  const A = 'assets/';
  const V = 'assets/videos/';
  const IMG = {
    sailing: A + 'nile-sailing.webp',
    temple: A + 'egypt-temple.webp',
    cruise: A + 'nile-cruise.webp'
  };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const p = s => '#/' + (s || '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const extractYoutubeId = (src) => {
    const m = String(src || '').trim().match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/i);
    return m ? m[1] : '';
  };
  const isVideoMediaUrl = (src) => {
    const s = String(src || '').trim();
    if (!s) return false;
    if (/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(s)) return true;
    if (extractYoutubeId(s)) return true;
    if (/^data:video\//i.test(s)) return true;
    return false;
  };
  const safeBgCssImg = (src, fallback = IMG.sailing) => (src && !isVideoMediaUrl(src)) ? src : fallback;
  const liveMediaAttr = (path) => (isLiveEdit() && path) ? ` data-live-media="${esc(path)}"` : '';
  const liveBgMediaAttr = (path, src) => isLiveEdit() ? `${path ? ` data-live-bg-media="${esc(path)}"` : ''} data-bg-src="${esc(src || '')}"` : '';
  const photo = (src, alt, cls = '', eager = false, liveMediaPath = '') => {
    const val = String(src || '').trim();
    const mAttr = liveMediaAttr(liveMediaPath);
    const ytId = extractYoutubeId(val);
    if (ytId) {
      return `<div class="nt-media-yt-wrap ${cls}"${mAttr} data-media-src="${esc(val)}"><iframe class="nt-media-yt" src="https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&modestbranding=1&playsinline=1" frameborder="0" allow="autoplay; encrypted-media" tabindex="-1" title="${esc(alt || 'Video')}"></iframe></div>`;
    }
    if (isVideoMediaUrl(val)) {
      return `<video class="nt-media-video ${cls}"${mAttr} src="${esc(val)}" autoplay muted loop playsinline preload="${eager ? 'auto' : 'metadata'}" aria-label="${esc(alt || 'NileTrails Video')}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${V}hero-main.mp4';}"></video>`;
    }
    const imgFallback = liveMediaPath === 'settings.brandLogo' ? `${A}niletrails-logo.png` : IMG.temple;
    return `<img class="${cls}"${mAttr} src="${esc(val || IMG.sailing)}" alt="${esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="${eager ? 'sync' : 'async'}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${imgFallback}';}">`;
  };

  function applyTheme(st) {
    const th = st?.settings?.theme || {};
    const root = document.documentElement;
    if (th.navy) {
      root.style.setProperty('--navy', th.navy);
      root.style.setProperty('--deep', th.navy);
    } else {
      root.style.removeProperty('--navy');
      root.style.removeProperty('--deep');
    }
    if (th.gold) root.style.setProperty('--gold', th.gold);
    else root.style.removeProperty('--gold');
    if (th.cream) root.style.setProperty('--cream', th.cream);
    else root.style.removeProperty('--cream');

    const fs = Number(th.fontScale);
    if (fs && fs !== 1) root.style.setProperty('--font-scale', String(fs));
    else root.style.removeProperty('--font-scale');

    const rad = Number(th.radius);
    if (!Number.isNaN(rad) && th.radius !== undefined) root.style.setProperty('--radius-base', `${rad}px`);
    else root.style.removeProperty('--radius-base');
  }

  function isPreviewFrame() {
    try { return new URLSearchParams(location.search).get('nt_preview') === '1'; } catch { return false; }
  }

  function isAdminAuthed() {
    return Boolean(window.NileTrailsAdmin?.isAuthed?.() || CMS.isAuthenticated?.());
  }

  function isLiveEdit() {
    return !isPreviewFrame() && isAdminAuthed() && Boolean(window.NileTrailsAdmin?.isEditMode?.());
  }

  function getCurrentRouteScope(rawHash = location.hash) {
    const cleanHash = String(rawHash || '').replace(/^#\/?/, '');
    const qIdx = cleanHash.indexOf('?');
    const pathPart = (qIdx >= 0 ? cleanHash.slice(0, qIdx) : cleanHash).replace(/^\/+|\/+$/g, '') || 'home';
    if (qIdx < 0) return pathPart;
    const qs = new URLSearchParams(cleanHash.slice(qIdx + 1));
    const kept = [];
    const cat = qs.get('category')?.trim().toLowerCase();
    if (cat) kept.push(['category', cat]);
    const prog = qs.get('program')?.trim();
    if (prog) {
      const seg = pathPart.split('/');
      if ((seg[0] === 'nile-cruises' || seg[0] === 'dahabiyas') && seg[1]) {
        const st = CMS.getState();
        const arr = seg[0] === 'nile-cruises' ? (st.cruises || []) : (st.dahabiyas || []);
        const vessel = arr.find(v => v.slug === seg[1]);
        const defSlug = vessel?.programs?.[0]?.slug;
        const defId = vessel?.programs?.[0]?.id;
        if (prog !== defSlug && prog !== defId) kept.push(['program', prog]);
      } else {
        kept.push(['program', prog]);
      }
    }
    const nights = qs.get('nights')?.trim();
    if (nights && (pathPart === 'nile-cruises' || pathPart === 'dahabiyas')) {
      kept.push(['nights', nights]);
    }
    if (!kept.length) return pathPart;
    kept.sort((a, b) => a[0].localeCompare(b[0]));
    return `${pathPart}?${new URLSearchParams(kept).toString()}`;
  }

  function detectCurrentPageType(routeScope = getCurrentRouteScope()) {
    const st = CMS.getState();
    const pathOnly = String(routeScope || '').split('?')[0].replace(/^\/+|\/+$/g, '') || 'home';
    const seg = pathOnly.split('/');
    if (seg[0] === 'page' && seg[1]) {
      const cp = (st.customPages || []).find(p => p.slug === seg[1] || p.id === seg[1]);
      if (cp) return cp.pageType === 'cruise' ? 'cruise' : 'standard';
    }
    const directCp = (st.customPages || []).find(p => p.slug === seg[0]);
    if (directCp) return directCp.pageType === 'cruise' ? 'cruise' : 'standard';
    if ((seg[0] === 'nile-cruises' || seg[0] === 'dahabiyas') && seg[1] && seg[1] !== 'why-sail-by-dahabiya') {
      const arr = seg[0] === 'nile-cruises' ? (st.cruises || []) : (st.dahabiyas || []);
      const v = arr.find(x => x.slug === seg[1] || x.id === seg[1]);
      if (v) return v.pageType === 'standard' ? 'standard' : 'cruise';
    }
    const ovr = st.pageOverrides?.[routeScope];
    if (ovr?.pageType) return ovr.pageType === 'cruise' ? 'cruise' : 'standard';
    return 'standard';
  }

  function buildWhatsAppUrl(text = '') {
    const s = CMS.getState()?.settings || {};
    const digits = String(s.whatsapp || s.contactPhone || '').replace(/[^\d]/g, '');
    if (digits.length < 7) return '';
    return `https://wa.me/${digits}${text ? '?text=' + encodeURIComponent(text) : ''}`;
  }

  function liveTextAttr(path, isHtml = false) {
    if (!isLiveEdit() || !path) return '';
    return ` data-live-text="${esc(path)}"${isHtml ? ' data-live-html="1"' : ''} title="انقر للتعديل المباشر على النص (Enter للحفظ)"`;
  }

  const DEFAULT_SIG_POINTS = [
    '01 / 3, 4 & 7-Night programs with interactive route maps',
    '02 / 15 guided sightseeing places you can add to your journey',
    '03 / Full onboard cruise facilities & private Egyptologist guides'
  ];

  const DEFAULT_HOME_EXPERIENCES = [
    { id: 'exp-1', title: 'Nile Cruises', desc: 'Curated 3, 4 & 7-night programs with onboard facilities & private Egyptologist.', url: 'nile-cruises', image: IMG.cruise },
    { id: 'exp-2', title: 'Dahabiyas', desc: 'Tradition, intimacy and the unhurried art of wind-powered sailing.', url: 'dahabiyas', image: IMG.sailing },
    { id: 'exp-3', title: 'Nubian & the Nile', desc: '15 iconic temples, tombs & Nubian villages with private tour guide.', url: 'beyond-the-nile/nubian-and-the-nile', image: IMG.temple },
    { id: 'exp-4', title: 'Beyond the Nile', desc: 'Cairo, Red Sea, White Desert, Oases and extraordinary stories.', url: 'beyond-the-nile', image: IMG.temple }
  ];

  function getDefaultCabinsForPrice(basePrice = 750) {
    return [
      { id: 'triple-cabin', name: 'Triple Cabin', priceDelta: -20, desc: '3 persons sharing' },
      { id: 'double-cabin', name: 'Double Cabin', priceDelta: 0, desc: '2 persons sharing (Most chosen)' },
      { id: 'single-cabin', name: 'Single Cabin', priceDelta: Math.round((Number(basePrice) || 750) * 0.65), desc: 'Private sole occupancy' },
      { id: 'royal-suite', name: 'Royal Panoramic Suite', priceDelta: 420, desc: 'Upper deck suite with lounge' }
    ];
  }

  const FALLBACK_SAMPLES = {
    'itinerary': { day: 'Day 1', title: 'Day 1 — New Nile Discovery', desc: 'Enjoy guided Nile excursions, onboard lunch and panoramic river sailing.', meals: 'Breakfast · Lunch · Dinner' },
    'facilities': '24-hour reception & panoramic sun deck lounge',
    'included': 'All sightseeing transfers with private Egyptologist guide',
    'excluded': 'International airfare and optional personal extras',
    'cabins': { id: 'deluxe-cabin', name: 'Deluxe Panoramic Cabin', priceDelta: 120, desc: 'Panoramic river view with full-board dining' },
    'routeStops': { stop: 'Luxor / Esna', day: 'Day 1' },
    'faqs': { id: 'faq-new', scope: 'all', question: 'New Frequently Asked Question?', answer: 'Detailed travel answer — click to edit inline.' },
    'signaturePoints': 'Private Egyptologist guide & tailor-made river pacing',
    'addons': { id: 'addon-new', title: 'New Program Extension', category: 'VIP Extension', duration: '1 Day', price: 180, priceUnit: 'per person', summary: 'Tailored extension — click to edit inline.', image: 'assets/egypt-temple.webp', enabled: true, showOnHome: true },
    'sightseeingPlaces': { id: 'sight-new', slug: 'new-excursion', title: 'New Guided Excursion', location: 'Luxor – East Bank', duration: 'Half Day', price: 85, priceUnit: 'person', shortDesc: 'Private guided tour — click to edit inline.', image: 'assets/sight-karnak.jpg', enabled: true },
    'experiences': { id: 'exp-new', title: 'New Nile Experience', desc: 'Explore the river at your own pace.', url: 'nile-cruises', image: 'assets/nile-sailing.webp' },
    'items': { num: '01', title: 'New Featured Experience', desc: 'Click to edit title, image and description — a dedicated link & page are created automatically.', text: 'Click to edit title, image and description.', image: 'assets/nile-sailing.webp' },
    'gallery': { id: 'gal-new', image: 'assets/nile-sailing.webp', caption: 'Onboard View — click to upload or edit photo' }
  };

  function buildDefaultGalleryForBasePath(listPath = '') {
    const cleanBase = String(listPath || '').replace(/\.gallery$/, '');
    const st = CMS.getState();
    let entity = null;
    const m = cleanBase.match(/^(cruises|dahabiyas|journeys|customPages|destinations)\[id=([^\]]+)\]$/);
    if (m) {
      entity = (st[m[1]] || []).find(x => String(x.id) === m[2]) || null;
    }
    const leadImg = (entity?.image && !isVideoMediaUrl(entity.image)) ? entity.image : (cleanBase.startsWith('dahabiyas') ? IMG.sailing : IMG.cruise);
    const title = entity?.title || entity?.name || 'Nile Voyage';
    const rawPool = [
      { image: leadImg, caption: `${title} — Signature View` },
      { image: IMG.cruise, caption: 'Panoramic Nile Cruise & Sun Deck' },
      { image: IMG.sailing, caption: 'Sailing the Nile Between Luxor & Aswan' },
      { image: IMG.temple, caption: 'Guided Temple & Monument Excursions' }
    ];
    const seen = new Set();
    return rawPool.filter(it => {
      const k = String(it.image || '').trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    }).map((it, i) => ({ id: `gal-def-${i + 1}`, image: it.image, caption: it.caption }));
  }

  function getSampleForListPath(listPath, fallbackKey = '', basePrice = 750) {
    if (fallbackKey === 'DEFAULT_FACILITIES') return [...(CMS.DEFAULT_FACILITIES || [FALLBACK_SAMPLES.facilities])];
    if (fallbackKey === 'DEFAULT_GALLERY') return buildDefaultGalleryForBasePath(listPath);
    if (fallbackKey === 'signaturePoints') return [...DEFAULT_SIG_POINTS];
    if (fallbackKey === 'DEFAULT_HOME_EXPERIENCES') return JSON.parse(JSON.stringify(DEFAULT_HOME_EXPERIENCES));
    if (fallbackKey === 'cabins') return getDefaultCabinsForPrice(basePrice);
    const tail = String(listPath || '').split('.').pop();
    return FALLBACK_SAMPLES[fallbackKey] || FALLBACK_SAMPLES[tail] || 'New Element — click to edit';
  }

  function renderTripGallery(entity, basePath = '', eyebrowText = 'ONBOARD & VOYAGE GALLERY') {
    if (!entity) return '';
    const hasCustomGal = Array.isArray(entity.gallery) && entity.gallery.length > 0;
    const rawList = hasCustomGal
      ? entity.gallery
      : buildDefaultGalleryForBasePath(basePath ? `${basePath}.gallery` : '');
    const normalized = rawList.map((item, idx) => {
      if (typeof item === 'string') return { id: `gal-${idx + 1}`, image: item, caption: `${entity.title || entity.name || 'Voyage'} — Photo ${idx + 1}` };
      return {
        id: item?.id || `gal-${idx + 1}`,
        image: item?.image || item?.url || IMG.sailing,
        caption: item?.caption || item?.title || `${entity.title || entity.name || 'Voyage'} — Photo ${idx + 1}`
      };
    });
    if (!normalized.length && !isLiveEdit()) return '';
    const galListPath = basePath ? `${basePath}.gallery` : '';
    const galFallbackKey = hasCustomGal ? '' : 'DEFAULT_GALLERY';
    const countLabel = `${normalized.length} ${normalized.length === 1 ? 'Photo' : 'Photos'}`;
    const lbPayload = JSON.stringify(normalized.map(x => ({ image: x.image, caption: x.caption })));

    const galClass = normalized.length === 1
      ? 'is-one'
      : normalized.length === 2
        ? 'is-two'
        : normalized.length === 3
          ? 'is-three'
          : normalized.length === 4
            ? 'is-four'
            : normalized.length === 5
              ? 'is-mosaic'
              : normalized.length === 6
                ? 'is-six'
                : 'is-grid';
    const hasFeat = normalized.length === 3 || normalized.length === 5 || normalized.length >= 7;

    return `
      <section class="nt-trip-gallery wrap" id="trip-gallery" aria-label="Trip Photo Gallery">
        ${galListPath ? liveActionBar(`معرض صور الرحلة (${normalized.length} صور) — اضغط على أي صورة للتعديل أو الرفع`, [
          { target: `gallery:${basePath}`, label: '🖼 إدارة ورفع صور المعرض (Gallery)', primary: true }
        ]) : ''}
        <div class="nt-gal-head">
          <div>
            ${label(eyebrowText)}
            <h2 class="nt-gal-title">Visual Highlights &amp; <em>Ship Gallery.</em></h2>
          </div>
          <button type="button" class="nt-gal-open-all" data-open-lightbox="0" aria-label="View all ${normalized.length} photos">
            <span>🖼 View All ${esc(countLabel)}</span>
            <span aria-hidden="true">↗</span>
          </button>
        </div>
        <script type="application/json" class="nt-gal-json">${lbPayload.replace(/</g, '\\u003c')}</script>
        <div class="nt-gal-grid ${galClass}">
          ${normalized.map((item, idx) => {
            const mediaPath = galListPath ? `${galListPath}.${idx}.image` : '';
            const capPath = galListPath ? `${galListPath}.${idx}.caption` : '';
            return `
              <figure class="nt-gal-card ${idx === 0 && hasFeat ? 'is-featured' : ''}" data-open-lightbox="${idx}"${galListPath ? liveListAttr(galListPath, 'idx:' + idx, 'صورة معرض', { fallbackKey: galFallbackKey, preview: item.caption }) : ''}>
                <div class="nt-gal-media">
                  ${photo(item.image, item.caption, '', idx < 6, mediaPath)}
                  ${!isLiveEdit() ? '<span class="nt-gal-zoom" aria-hidden="true">⤢</span>' : ''}
                </div>
                <figcaption class="nt-gal-cap"${capPath ? liveTextAttr(capPath) : ''}>${esc(item.caption)}</figcaption>
              </figure>
            `;
          }).join('')}
        </div>
        ${galListPath ? liveListAddBtn(galListPath, 'صورة للمعرض', galFallbackKey) : ''}
      </section>
    `;
  }

  function liveListAttr(listPath, itemKey, kindLabel = 'عنصر', opts = {}) {
    if (!isLiveEdit() || !listPath) return '';
    const extra = opts.fallbackKey ? ` data-live-fallback="${esc(opts.fallbackKey)}"` : '';
    const prev = opts.preview ? ` data-live-preview="${esc(String(opts.preview).slice(0, 56))}"` : '';
    const bp = opts.basePrice ? ` data-live-base-price="${Number(opts.basePrice)}"` : '';
    return ` data-live-list="${esc(listPath)}" data-live-item="${esc(itemKey)}" data-live-kind="${esc(kindLabel)}"${extra}${bp}${prev}`;
  }

  function liveListAddBtn(listPath, kindLabel, fallbackKey = '', basePrice = 750) {
    if (!isLiveEdit() || !listPath) return '';
    return `<div class="nt-live-list-add-wrap"><button type="button" class="nt-live-list-add" data-live-add-list="${esc(listPath)}" data-live-kind="${esc(kindLabel)}"${fallbackKey ? ` data-live-fallback="${esc(fallbackKey)}"` : ''} data-live-base-price="${Number(basePrice) || 750}">+ إضافة ${esc(kindLabel)} جديد من نفس النوع</button></div>`;
  }

  function liveCardCtrl(targetId, labelText = 'تعديل') {
    if (!isLiveEdit() || !targetId) return '';
    return `<button type="button" class="nt-live-card-ctrl" data-live-edit-sec="${esc(targetId)}" title="تحرير متقدم">✏ ${esc(labelText)}</button>`;
  }

  function isSafeTripadvisorUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '';
    try {
      const u = new URL(trimmed);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      if (!/^([a-z0-9-]+\.)*tripadvisor\.[a-z]{2,3}(\.[a-z]{2})?$/i.test(u.hostname)) return '';
      return u.href;
    } catch {
      return '';
    }
  }

  function taOwlBadgeSvg(size = 24) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="flex:0 0 auto"><circle cx="16" cy="16" r="16" fill="#00af87"/><circle cx="11.2" cy="16.2" r="4.3" fill="#fff"/><circle cx="20.8" cy="16.2" r="4.3" fill="#fff"/><circle cx="11.2" cy="16.2" r="2.1" fill="#0d2a3a"/><circle cx="20.8" cy="16.2" r="2.1" fill="#0d2a3a"/><path d="M16 17.8l-1.9 2.9 1.9 2 1.9-2-1.9-2.9z" fill="#0d2a3a"/><path d="M7.5 11.4c2.4-1.5 5.4-2.2 8.5-2.2s6.1.7 8.5 2.2" fill="none" stroke="#0d2a3a" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  }

  function renderTaBubbles(score = 5) {
    const val = Math.min(5, Math.max(0, Number(score) || 0));
    const rounded = Math.round(val * 2) / 2;
    let dots = '';
    for (let i = 1; i <= 5; i++) {
      const cls = rounded >= i ? 'is-full' : (rounded >= i - 0.5 ? 'is-half' : 'is-empty');
      dots += `<span class="ta-bubble ${cls}" aria-hidden="true"></span>`;
    }
    return `<span class="ta-bubbles" role="img" aria-label="${esc(val.toFixed(1))} out of 5 bubbles on Tripadvisor">${dots}</span>`;
  }

  function liveActionBar(titleText, buttons = []) {
    if (!isLiveEdit()) return '';
    return `<div class="nt-live-inline-bar" role="region" aria-label="أدوات الصفحة الحالية">
      <span class="nt-live-badge">✎ ${esc(titleText)}</span>
      <div class="nt-live-actions">
        ${buttons.map(b => `<button type="button" class="nt-live-btn ${b.primary ? 'is-primary' : ''}" data-live-edit-sec="${esc(b.target)}">${esc(b.label)}</button>`).join('')}
      </div>
    </div>`;
  }

  function liveSecWrap(targetId, labelText, innerHtml, opts = {}) {
    if (!isLiveEdit()) return innerHtml;
    const isHomeSec = Boolean(opts.isHomeSec);
    const isHidden = Boolean(opts.isHidden);
    const adminTab = opts.adminTab || '';
    const editAttr = adminTab ? `data-open-admin-tab="${esc(adminTab)}"` : `data-live-edit-sec="${esc(targetId)}"`;
    return `
      <div class="nt-live-sec ${isHidden ? 'is-hidden-sec' : ''}" data-live-sec="${esc(targetId)}">
        <div class="nt-live-sec-bar">
          <span class="nt-live-badge">${isHidden ? '👁 مخفي: ' : '✎ '}${esc(labelText)}</span>
          <div class="nt-live-actions">
            <button type="button" class="nt-live-btn is-primary" ${editAttr}>${adminTab ? '⚙ إدارة' : '✏ تعديل'}</button>
            ${isHomeSec ? `
              <button type="button" class="nt-live-btn" data-live-sec-move="${esc(targetId)}:-1" title="تحريك لأعلى">↑</button>
              <button type="button" class="nt-live-btn" data-live-sec-move="${esc(targetId)}:1" title="تحريك لأسفل">↓</button>
              <button type="button" class="nt-live-btn" data-live-sec-hide="${esc(targetId)}">${isHidden ? '👁 إظهار' : '🙈 إخفاء'}</button>
            ` : ''}
          </div>
        </div>
        ${isHidden ? `<div class="nt-live-hidden-stub">هذا القسم مخفي حالياً عن الزوار — يمكنك إظهاره أو تعديله من الشريط أعلاه.</div>` : innerHtml}
      </div>
    `;
  }
  const button = (text, url, cls = 'btn-primary') => `<a href="${p(url)}" class="button ${cls}">${text}<span aria-hidden="true">↗</span></a>`;
  const arrow = (text, url) => `<a class="text-link" href="${p(url)}">${text}<span aria-hidden="true">↗</span></a>`;
  const label = (txt) => `<span class="eyebrow"><span class="eyebrow-mark"></span>${txt}</span>`;
  const bookmark = (slug) => `<button class="save-button" data-save="${esc(slug)}" title="Save to shortlist" aria-label="Save to shortlist"><span aria-hidden="true">♡</span></button>`;

  const WORLD_COUNTRIES = [
    'United States', 'United Kingdom', 'Germany', 'France', 'Canada', 'Australia', 'Italy', 'Spain',
    'Switzerland', 'Netherlands', 'Belgium', 'Austria', 'Sweden', 'Norway', 'Denmark', 'Ireland',
    'Japan', 'Singapore', 'South Korea', 'Brazil', 'Mexico', 'Argentina', 'India', 'China',
    'New Zealand', 'Portugal', 'Poland', 'Czech Republic', 'Greece', 'United Arab Emirates', 'Saudi Arabia', 'South Africa'
  ];

  const DIAL_CODES = [
    ['+1', 'US/CA +1'], ['+44', 'UK +44'], ['+49', 'DE +49'], ['+33', 'FR +33'],
    ['+39', 'IT +39'], ['+34', 'ES +34'], ['+61', 'AU +61'], ['+41', 'CH +41'],
    ['+31', 'NL +31'], ['+32', 'BE +32'], ['+43', 'AT +43'], ['+46', 'SE +46'],
    ['+47', 'NO +47'], ['+45', 'DK +45'], ['+353', 'IE +353'], ['+81', 'JP +81'],
    ['+65', 'SG +65'], ['+82', 'KR +82'], ['+55', 'BR +55'], ['+52', 'MX +52'],
    ['+91', 'IN +91'], ['+86', 'CN +86'], ['+64', 'NZ +64'], ['+351', 'PT +351'],
    ['+971', 'UAE +971'], ['+966', 'SA +966'], ['+20', 'EG +20'], ['+27', 'ZA +27']
  ];

  // Helper to render silent autoplay looping video background (supports local MP4 or YouTube URL fallback)
  function renderHeroVideoBg(videoSrc, posterImg = IMG.sailing) {
    if (!videoSrc) return '';
    const ytId = extractYoutubeId(videoSrc);
    if (ytId) {
      return `
        <div class="hero-video-wrap" aria-hidden="true">
          <iframe class="hero-yt-iframe" src="https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1" frameborder="0" allow="autoplay; encrypted-media" tabindex="-1"></iframe>
        </div>`;
    }
    const safePoster = safeBgCssImg(posterImg, IMG.sailing);
    return `
      <div class="hero-video-wrap" aria-hidden="true">
        <video class="hero-bg-video" src="${esc(videoSrc)}" autoplay muted loop playsinline preload="auto" poster="${esc(safePoster)}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${V}hero-main.mp4';}else{this.style.display='none';}"></video>
      </div>`;
  }

  function getMenus() {
    const st = CMS.getState();
    const adm = window.NileTrailsAdmin;
    const activeCruises = (st.cruises || []).filter(c => c.enabled !== false);
    const activeDahabiyas = (st.dahabiyas || []).filter(d => d.enabled !== false);
    const activeJourneys = (st.journeys || []).filter(j => j.enabled !== false);
    const activeDestinations = (st.destinations || []).filter(d => d.enabled !== false);
    const customPages = (st.customPages || []).filter(cp => cp.enabled !== false && cp.showInNavbar !== false && cp.navParent !== 'none');

    const topCustomMenus = [];
    customPages.forEach(cp => {
      if (cp.navParent === 'top') {
        const pageUrl = `page/${cp.slug}`;
        const pageLbl = cp.navLabel || cp.title;
        topCustomMenus.push({
          key: cp.slug,
          name: pageLbl,
          url: pageUrl,
          children: adm?.getResolvedMenuChildren ? adm.getResolvedMenuChildren(st, cp.slug) : [[pageLbl, pageUrl]]
        });
      }
    });

    const navLabels = st.settings?.navLabels || {};
    const hiddenSet = new Set(st.settings?.hiddenNavKeys || []);
    const customNavItems = (st.settings?.customNavItems || [])
      .filter(ci => ci && ci.label)
      .map((ci, idx) => {
        const k = ci.key || ('custom-nav-' + idx);
        const resolvedKids = adm?.getResolvedMenuChildren ? adm.getResolvedMenuChildren(st, k) : [[ci.label, ci.url || '']];
        return {
          key: k,
          name: ci.label,
          url: ci.url || (resolvedKids[0]?.[1] || ''),
          children: resolvedKids.length ? resolvedKids : [[ci.label, ci.url || '']]
        };
      });

    const resolveKids = (key, fallbackList) => {
      if (adm?.getResolvedMenuChildren) return adm.getResolvedMenuChildren(st, key);
      return fallbackList;
    };

    const beyondChildren = [
      ['Nubian and the Nile (Sightseeing & Tours)', 'beyond-the-nile/nubian-and-the-nile'],
      ...activeDestinations.filter(d => d.slug !== 'nubian-and-the-nile').map(d => [d.name, 'beyond-the-nile/' + d.slug])
    ];

    const baseMenus = [
      {
        key: 'nile-cruises',
        name: navLabels['nile-cruises'] || 'Nile Cruises',
        url: 'nile-cruises',
        children: resolveKids('nile-cruises', [
          ['Luxury Cruises', 'nile-cruises?category=luxury'],
          ['Deluxe Cruises', 'nile-cruises?category=deluxe'],
          ['Standard Cruises', 'nile-cruises?category=standard']
        ])
      },
      {
        key: 'dahabiyas',
        name: navLabels['dahabiyas'] || 'Dahabiyas',
        url: 'dahabiyas',
        children: resolveKids('dahabiyas', [
          ['Deluxe Dahabiya', 'dahabiyas?category=deluxe'],
          ['Luxury Dahabiya', 'dahabiyas?category=luxury']
        ])
      },
      {
        key: 'journeys',
        name: navLabels['journeys'] || 'Journeys',
        url: 'journeys',
        children: resolveKids('journeys', activeJourneys.map(j => [j.name, 'journeys/' + j.slug]))
      },
      {
        key: 'beyond-the-nile',
        name: navLabels['beyond-the-nile'] || 'Beyond the Nile',
        url: 'beyond-the-nile',
        children: resolveKids('beyond-the-nile', beyondChildren)
      },
      {
        key: 'nile-stories',
        name: navLabels['nile-stories'] || 'Nile Stories',
        url: 'nile-stories',
        children: resolveKids('nile-stories', [
          ['All stories', 'nile-stories'],
          ['Nile Cruise Guide', 'nile-stories?category=nile-cruise-guide'],
          ['Dahabiya Life', 'nile-stories?category=dahabiya-life'],
          ['Travel Tips', 'nile-stories']
        ])
      },
      {
        key: 'about',
        name: navLabels['about'] || 'About',
        url: 'about',
        children: resolveKids('about', [
          ['Our Story', 'about/our-story'],
          ['Why NileTrails', 'about/why-niletrails'],
          ['Our Team', 'about/our-team'],
          ['Travel Information', 'travel-information'],
          ['Contact', 'contact']
        ])
      },
      ...topCustomMenus,
      ...customNavItems
    ];

    return baseMenus.filter(m => !hiddenSet.has(m.key));
  }

  function header() {
    const st = CMS.getState();
    const s = st.settings || {};
    const menus = getMenus();
    const live = isLiveEdit();
    const adm = window.NileTrailsAdmin || {};
    const subMode = adm.getSubMode ? adm.getSubMode() : 'select';
    const dev = adm.getPreviewDevice ? adm.getPreviewDevice() : 'desktop';
    const canUndo = Boolean(adm.canUndo?.());
    const canRedo = Boolean(adm.canRedo?.());
    const logoSrc = s.brandLogo || (A + 'niletrails-logo.png');
    const ta = s.tripadvisor || {};
    const footerTaUrl = (ta.enabled !== false && ta.showInFooter !== false) ? isSafeTripadvisorUrl(ta.url) : '';
    const secText = s.headerSecondaryText || 'Nubian & Nile';
    const secUrl = s.headerSecondaryUrl || 'beyond-the-nile/nubian-and-the-nile';
    const priText = s.headerPrimaryText || 'Plan your journey';
    const priUrl = s.headerPrimaryUrl || 'plan-your-journey';

    const deletedList = Array.isArray(st.deletedElementTypes) ? st.deletedElementTypes : [];
    const curScopeNorm = getCurrentRouteScope();
    const curPageType = detectCurrentPageType(curScopeNorm);

    return `<header class="site-header ${live ? 'is-live-edit' : ''}">
      ${live ? `
        <div class="nt-live-toolbar" role="toolbar" aria-label="أدوات التحرير المباشر المتقدم">
          <div class="nt-live-toolbar-status">
            <strong>● المحرر</strong>
            <div class="nt-live-seg" role="group" aria-label="وضع التفاعل">
              <button type="button" class="nt-live-btn ${subMode === 'select' ? 'is-primary' : ''}" data-live-submode="select" title="اضغط على أي نص للتعديل المباشر أو مرّر على أي عنصر لحذفه/إضافته">🖱 النصوص</button>
              <button type="button" class="nt-live-btn ${subMode === 'elements' ? 'is-primary' : ''}" data-live-submode="elements" title="اختر أي عنصر في الصفحة لحذفه أو إضافة مثله">🧱 حذف/إضافة</button>
              <button type="button" class="nt-live-btn ${subMode === 'browse' ? 'is-primary' : ''}" data-live-submode="browse" title="تنقل بين الصفحات مع إبقاء أزرار ✏">🔗 تصفح</button>
            </div>
            <div class="nt-live-seg" role="group" aria-label="التراجع والإعادة">
              <button type="button" class="nt-live-btn" data-live-undo ${canUndo ? '' : 'disabled'} title="تراجع (Ctrl+Z)">↩ تراجع</button>
              <button type="button" class="nt-live-btn" data-live-redo ${canRedo ? '' : 'disabled'} title="إعادة">↪ إعادة</button>
            </div>
            <div class="nt-live-seg nt-page-type-seg" role="group" aria-label="تحديد نوع الصفحة">
              <button type="button" class="nt-live-btn ${curPageType === 'standard' ? 'is-primary' : ''}" data-live-edit-sec="set-page-type:${esc(curScopeNorm)}:standard" title="تحديد نوع الصفحة: صفحة عادية (محتوى وبلوكات مرنة)">📄 عادية</button>
              <button type="button" class="nt-live-btn ${curPageType === 'cruise' ? 'is-primary' : ''}" data-live-edit-sec="set-page-type:${esc(curScopeNorm)}:cruise" title="تحديد نوع الصفحة: صفحة كروز (برنامج إبحار، أيام، كبائن، أسعار وحجز)">🚢 كروز</button>
              <button type="button" class="nt-live-btn" data-live-edit-sec="page-options:${esc(curScopeNorm)}" title="فتح إعدادات ونوع وخيارات الصفحة الحالية ومكان وضعها في الـ Drop Menu">⚙ خيارات الصفحة</button>
              <button type="button" class="nt-live-btn is-primary" data-live-edit-sec="create:page-wizard" title="إنشاء صفحة جديدة وتحديد مكان وضعها في أي Drop Menu">📄+ صفحة جديدة</button>
            </div>
          </div>
          <div class="nt-live-toolbar-actions">
            <div class="nt-live-seg" role="group" aria-label="معاينة الشاشات">
              <button type="button" class="nt-live-btn ${dev === 'desktop' ? 'is-primary' : ''}" data-live-device="desktop" title="سطح المكتب">🖥</button>
              <button type="button" class="nt-live-btn ${dev === 'tablet' ? 'is-primary' : ''}" data-live-device="tablet" title="تابلت 768px">📲</button>
              <button type="button" class="nt-live-btn ${dev === 'mobile' ? 'is-primary' : ''}" data-live-device="mobile" title="موبايل 390px">📱</button>
            </div>
            <div class="nt-live-pop-anchor">
              <button type="button" class="nt-live-btn" popovertarget="nt-live-outline-pop" id="btn-live-outline">📑 الهيكل</button>
              <div id="nt-live-outline-pop" popover class="nt-live-popover" dir="rtl"></div>
            </div>
            <div class="nt-live-pop-anchor">
              <button type="button" class="nt-live-btn ${deletedList.length ? 'has-badge' : ''}" popovertarget="nt-live-deleted-pop" id="btn-live-deleted" title="إضافة عناصر من نفس نوع العناصر التي تم حذفها">🧩 نفس النوع${deletedList.length ? ` (${deletedList.length})` : ''}</button>
              <div id="nt-live-deleted-pop" popover class="nt-live-popover nt-deleted-pop" dir="rtl">
                <div class="nt-live-pop-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <span>قوالب العناصر المحذوفة (${deletedList.length})</span>
                  ${deletedList.length ? '<button type="button" class="nt-live-btn" data-clear-deleted-types style="padding:2px 8px;font-size:11px">مسح</button>' : ''}
                </div>
                ${deletedList.length ? deletedList.map(tpl => `
                  <div class="nt-deleted-row">
                    <div class="nt-deleted-meta">
                      <b>${esc(tpl.kindLabel || 'عنصر')}</b>
                      ${tpl.previewText ? `<small>${esc(tpl.previewText)}</small>` : ''}
                      <em>${esc(tpl.scope === curScopeNorm ? 'هذه الصفحة' : (tpl.scope || 'عام'))}</em>
                    </div>
                    <button type="button" class="nt-live-btn is-primary" data-add-deleted-type="${esc(tpl.id)}">+ إضافة مثله</button>
                  </div>
                `).join('') : '<p style="margin:8px 6px;font-size:12px;color:#bfd1db;line-height:1.6">احذف أي عنصر في أي صفحة ليُحفظ قالبه هنا وتضيف عناصر جديدة من نفس نوعه في أي وقت.</p>'}
              </div>
            </div>
            <div class="nt-live-pop-anchor">
              <button type="button" class="nt-live-btn is-primary" popovertarget="nt-live-create-pop">+ إضافة ▾</button>
              <div id="nt-live-create-pop" popover class="nt-live-popover" dir="rtl">
                <div class="nt-live-pop-head">إنشاء صفحة أو تعديل القوائم المنسدلة</div>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:page-wizard">📄 إنشاء صفحة جديدة وتحديد الـ Drop Menu الخاص بها</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:page:cruise">🚢 إنشاء صفحة كروز جديدة وتحديد الـ Drop Menu</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="dropmenus-all">☰ تعديل القوائم المنسدلة (Drop Menus) وإضافة روابط</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="page-options:${esc(curScopeNorm)}">⚙ تحديد نوع وخيارات ومكان وضع الصفحة الحالية</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:cruise">🚢 إضافة نايل كروز جديد للأسطول</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:dahabiya">⛵ إضافة ذهبية جديدة للأسطول</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:sight">🏛 إضافة مزار سياحي جديد</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:addon">✨ إضافة Add-on / برنامج ملحق</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="tripadvisorReviews">🦉 ربط وتعديل تقييمات Tripadvisor</button>
                <button type="button" class="nt-live-pop-item" data-live-edit-sec="create:faq:${esc(curScopeNorm)}">❓ إضافة سؤال شائع لهذه الصفحة (FAQ)</button>
              </div>
            </div>
            <button type="button" class="nt-live-btn" data-live-edit-sec="dropmenus-all" title="تعديل القوائم المنسدلة (Drop Menus) وترتيب عناصرها وإضافة صفحات بداخلها">☰ Drop Menu</button>
            <button type="button" class="nt-live-btn" data-live-edit-sec="header">☰ الهيدر</button>
            <button type="button" class="nt-live-btn" data-live-edit-sec="theme">🎨 التصميم</button>
            <button type="button" class="nt-live-btn" data-live-edit-sec="footer">⬇ الفوتر</button>
            <a href="${p('admin')}" class="nt-live-btn">⚙ الإدارة</a>
            <button type="button" class="nt-live-btn is-exit" data-toggle-live-edit="false">✕ إنهاء</button>
          </div>
        </div>
      ` : ''}
      <div class="header-inner wrap">
        <a class="logo" href="${p('')}" aria-label="${esc(s.brandName || 'NileTrails')} homepage">
          ${photo(logoSrc, (s.brandName || 'NileTrails') + ' — Sailing the Nile', '', true, 'settings.brandLogo')}
        </a>
        <nav class="desktop-nav" aria-label="Main navigation">
          ${menus.map(m => {
            const hasNavKey = st.settings?.navLabels && Object.prototype.hasOwnProperty.call(st.settings.navLabels, m.key);
            return `
            <div class="nav-group" data-nav-key="${esc(m.key)}">
              <a class="nav-link" href="${p(m.url)}"><nt-tx${hasNavKey ? liveTextAttr(`settings.navLabels.${m.key}`) : ''}>${esc(m.name)}</nt-tx>${(m.children?.length > 1 || live) ? '<span class="chevron">⌄</span>' : ''}</a>
              ${(m.children?.length || live) ? `
                <div class="mega-menu">
                  <div class="menu-overline">Explore ${esc(m.name)}</div>
                  ${(m.children || []).map(([title, url]) => `<a href="${p(url)}">${esc(title)}<span>↗</span></a>`).join('')}
                  ${live ? `
                    <div class="nt-dropmenu-live-actions" dir="rtl">
                      <button type="button" class="nt-live-btn is-primary" data-live-edit-sec="dropmenu:${esc(m.key)}" title="تعديل عناصر وترتيب القائمة المنسدلة ${esc(m.name)}">✏ تعديل قائمة ${esc(m.name)}</button>
                      <button type="button" class="nt-live-btn" data-live-edit-sec="create:page-in-menu:${esc(m.key)}" title="إنشاء صفحة جديدة ووضعها مباشرة داخل قائمة ${esc(m.name)}">📄 + إضافة صفحة هنا</button>
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>
          `;
          }).join('')}
        </nav>
        <div class="nav-actions">
          ${live ? `<button type="button" class="nt-live-btn is-primary" data-live-edit-sec="header">✏ تعديل الهيدر</button>` : ''}
          ${isAdminAuthed() ? `<a href="${p('admin')}" class="nav-admin-pill" title="Open Admin Control Panel">⚙ Admin CMS</a>` : ''}
          <a href="${p(secUrl)}" class="nav-contact" aria-label="${esc(secText)}"><nt-tx${liveTextAttr('settings.headerSecondaryText')}>${esc(secText)}</nt-tx></a>
          <a href="${p(priUrl)}" class="nav-plan"><nt-tx${liveTextAttr('settings.headerPrimaryText')}>${esc(priText)}</nt-tx> <span>↗</span></a>
          <button type="button" id="menu-toggle" class="menu-toggle" aria-label="Open navigation" aria-expanded="false">☰</button>
        </div>
      </div>
      <div class="mobile-panel" id="mobile-panel" hidden>
        <nav aria-label="Mobile navigation">
          ${menus.map(m => `
            <details>
              <summary>${esc(m.name)}<span>+</span></summary>
              <div class="mobile-links">
                <a href="${p(m.url)}">Overview ↗</a>
                ${(m.children || []).map(([n, u]) => `<a href="${p(u)}">${esc(n)}</a>`).join('')}
              </div>
            </details>
          `).join('')}
          <a class="mobile-contact" href="${p(secUrl)}">${esc(secText)} ↗</a>
          <a class="mobile-contact" href="${p(priUrl)}">${esc(priText)} ↗</a>
          ${isAdminAuthed() ? `
            <a class="mobile-contact" href="${p('admin')}" style="background:var(--gold);color:#092434">⚙ لوحة التحكم (Admin Dashboard)</a>
            <button type="button" class="mobile-contact" data-toggle-live-edit="${live ? 'false' : 'true'}" style="background:#183d52;color:#fff;border:0;width:100%;text-align:left">${live ? '✕ إيقاف التحرير المباشر' : '✏ تحرير الموقع مباشرة'}</button>
          ` : ''}
        </nav>
      </div>
    </header>`;
  }

  function footer() {
    const st = CMS.getState();
    const s = st.settings || {};
    const live = isLiveEdit();
    const footerCustomPages = (st.customPages || []).filter(cp => cp.enabled !== false && cp.showInFooter);
    const bookingsCount = (st.enquiries || []).length;
    const ctaEyebrow = s.footerCtaEyebrow || 'THE NEXT CHAPTER IS YOURS';
    const ctaTitle = s.footerCtaTitle || 'Let the river lead <em>the way.</em>';
    const ctaBtnText = s.footerCtaBtnText || 'Design your journey';
    const ctaBtnUrl = s.footerCtaBtnUrl || 'plan-your-journey';
    const footerAbout = s.footerAbout || 'Thoughtful Nile cruises, curated sailing programs, traditional dahabiya vessels and guided sightseeing through Egypt.';
    const footerConv = s.footerConvText || 'No journey is exactly the same. Select a cruise program, add guided sightseeing & extensions, or tell us what you have in mind.';
    const logoSrc = s.brandLogo || (A + 'niletrails-logo.png');
    const ta = s.tripadvisor || {};
    const footerTaUrl = (ta.enabled !== false && ta.showInFooter !== false) ? isSafeTripadvisorUrl(ta.url) : '';

    const footerHtml = `<footer class="site-footer">
      <div class="wrap">
        <div class="footer-pre">
          <span${liveTextAttr('settings.footerCtaEyebrow')}>${esc(ctaEyebrow)}</span>
          <h2${liveTextAttr('settings.footerCtaTitle', true)}>${ctaTitle}</h2>
          ${button(`<nt-tx${liveTextAttr('settings.footerCtaBtnText')}>${esc(ctaBtnText)}</nt-tx>`, ctaBtnUrl, 'btn-light')}
        </div>
        <div class="footer-grid">
          <div class="footer-intro">
            <div class="footer-logo">${photo(logoSrc, s.brandName || 'NileTrails', '', false, 'settings.brandLogo')}</div>
            <p${liveTextAttr('settings.footerAbout')}>${esc(footerAbout)}</p>
            <small${liveTextAttr('settings.tagline')}>${esc(s.tagline || 'SAILING THE NILE · DISCOVERING EGYPT')}</small>
          </div>
          <div>
            <h4>DISCOVER</h4>
            <a href="${p('nile-cruises')}">Nile Cruises & Programs</a>
            <a href="${p('dahabiyas')}">Dahabiyas</a>
            <a href="${p('beyond-the-nile/nubian-and-the-nile')}">Nubian & the Nile (15 Places)</a>
            <a href="${p('journeys')}">Journeys</a>
            <a href="${p('beyond-the-nile')}">Beyond the Nile</a>
            ${footerCustomPages.map(cp => `<a href="${p('page/' + cp.slug)}">${esc(cp.title)}</a>`).join('')}
          </div>
          <div>
            <h4>EXPLORE MORE</h4>
            <a href="${p('nile-stories')}">Nile Stories</a>
            <a href="${p('about')}">About Us</a>
            <a href="${p('travel-information')}">Travel Information</a>
            <a href="${p('contact')}">Contact</a>
            ${isAdminAuthed() ? `<a href="${p('admin')}" style="color:#e2bd84;font-weight:700">⚙ Admin Control Panel (${bookingsCount})</a>` : ''}
          </div>
          <div>
            <h4>START A CONVERSATION</h4>
            <p${liveTextAttr('settings.footerConvText')}>${esc(footerConv)}</p>
            ${s.contactEmail ? `<p style="font-size:12px;color:#dfbc87;margin-bottom:6px"><a href="mailto:${esc(s.contactEmail)}" style="color:#dfbc87;text-decoration:none">✉ ${esc(s.contactEmail)}</a></p>` : ''}
            ${s.contactPhone ? `<p style="font-size:12px;color:#dfbc87;margin-bottom:6px"><a href="tel:${esc(String(s.contactPhone).replace(/\s+/g, ''))}" style="color:#dfbc87;text-decoration:none">☎ ${esc(s.contactPhone)}</a></p>` : ''}
            ${buildWhatsAppUrl('Hello NileTrails! I would like to enquire about a Nile cruise or Egypt journey.') ? `<p style="font-size:12px;color:#dfbc87;margin-bottom:8px"><a href="${esc(buildWhatsAppUrl('Hello NileTrails! I would like to enquire about a Nile cruise or Egypt journey.'))}" target="_blank" rel="noopener noreferrer" style="color:#dfbc87;text-decoration:none">💬 WhatsApp Concierge ↗</a></p>` : ''}
            ${(s.socialInstagram || s.socialFacebook || footerTaUrl) ? `
              <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:12px">
                ${s.socialInstagram ? `<a href="${esc(s.socialInstagram)}" target="_blank" rel="noopener noreferrer" style="color:#dfbc87">Instagram ↗</a>` : ''}
                ${s.socialFacebook ? `<a href="${esc(s.socialFacebook)}" target="_blank" rel="noopener noreferrer" style="color:#dfbc87">Facebook ↗</a>` : ''}
                ${footerTaUrl ? `<a href="${esc(footerTaUrl)}" target="_blank" rel="noopener noreferrer" class="ta-footer-badge">${taOwlBadgeSvg(18)}<span>Tripadvisor · ${Number(ta.rating || 4.9).toFixed(1)}/5 ↗</span></a>` : ''}
              </div>
            ` : ''}
            ${arrow('Send an enquiry', 'contact')}
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} ${esc(s.brandName || 'NileTrails')}. All rights reserved.</span>
          <span>
            <a href="${p('privacy-policy')}">Privacy</a>
            <a href="${p('terms-and-conditions')}">Terms</a>
            <a href="${p('admin')}" style="opacity:0.55">Staff</a>
            <span class="footer-mark">MADE TO EXPLORE</span>
          </span>
        </div>
      </div>
    </footer>`;

    const pageTitleClean = String(document.title || 'NileTrails').split('|')[0].trim();
    const waInquiryMsg = `Hello NileTrails! I would like to send an inquiry about ${pageTitleClean && pageTitleClean !== 'NileTrails' ? pageTitleClean : 'a Nile Cruise & Egypt Journey'}.`;
    const waFloatHref = buildWhatsAppUrl(waInquiryMsg);
    const waCtaLabel = s.whatsappCtaText || 'Send your inquiry';
    const emailCtaLabel = s.emailCtaText || 'Send an email';
    const hasContactEmail = Boolean(String(s.contactEmail || 'sales@niletrails.com').trim());

    return `
    ${liveSecWrap('footer', 'الفوتر ومعلومات التواصل والسوشيال', footerHtml)}
    ${(waFloatHref || hasContactEmail) && !isPreviewFrame() ? `
      <div class="nt-float-stack ${live ? 'is-live-edit' : ''}" role="region" aria-label="Quick Contact Actions">
        ${hasContactEmail ? `
          <button type="button" class="nt-float-btn nt-email-float" id="nt-open-email-modal" aria-label="${esc(emailCtaLabel)}"${live ? ' data-nt-float-live="1"' : ''}>
            <span class="nt-float-ic nt-email-ic" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
            </span>
            <span class="nt-wa-label"${liveTextAttr('settings.emailCtaText')}>${esc(emailCtaLabel)}</span>
          </button>
        ` : ''}
        ${waFloatHref ? `
          <a class="nt-float-btn nt-wa-float" href="${esc(waFloatHref)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(waCtaLabel)}"${live ? ' data-nt-wa-float-live="1"' : ''}>
            <span class="nt-float-ic nt-wa-ic" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor"><path d="M16.04 3C8.86 3 3.04 8.82 3.04 16c0 2.3.6 4.54 1.74 6.52L3 29l6.65-1.74A12.95 12.95 0 0 0 16.04 29C23.22 29 29.04 23.18 29.04 16S23.22 3 16.04 3zm7.58 18.27c-.32.9-1.85 1.72-2.55 1.82-.65.1-1.48.14-2.38-.15-.55-.17-1.26-.41-2.16-.8-3.8-1.64-6.28-5.47-6.47-5.73-.19-.25-1.54-2.05-1.54-3.91s.98-2.78 1.32-3.16c.35-.38.76-.48 1.01-.48.25 0 .5 0 .72.01.23.01.54-.09.85.65.32.76 1.08 2.63 1.17 2.82.1.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.49-.57.66-.19.19-.39.4-.17.78.22.38.98 1.62 2.11 2.63 1.45 1.29 2.67 1.69 3.05 1.88.38.19.6.16.82-.1.22-.25.95-1.11 1.2-1.49.25-.38.51-.32.85-.19.35.13 2.21 1.04 2.59 1.23.38.19.63.28.73.44.1.16.1.92-.22 1.82z"/></svg>
            </span>
            <span class="nt-wa-label"${liveTextAttr('settings.whatsappCtaText')}>${esc(waCtaLabel)}</span>
          </a>
        ` : ''}
      </div>
    ` : ''}
    ${isAdminAuthed() && s.showAdminBar !== false && !isPreviewFrame() && !live ? `
      <div class="floating-admin-bar" role="region" aria-label="Admin Quick Access">
        <button type="button" class="fab-edit-btn ${live ? 'active' : ''}" data-toggle-live-edit="${live ? 'false' : 'true'}">
          <span>${live ? '✕ إيقاف التحرير المباشر' : '✏ تحرير الموقع مباشرة'}</span>
        </button>
        <a href="${p('admin')}" class="fab-admin-btn">
          <span class="fab-dot"></span>
          <span>لوحة التحكم · Admin CMS</span>
          <small>${bookingsCount} Bookings</small>
        </a>
      </div>
    ` : ''}`;
  }

  function sectionTitle(over, title, sub, action = '') {
    return `<div class="section-header"><div>${label(over)}<h2>${title}</h2>${sub ? `<p class="section-desc">${sub}</p>` : ''}</div>${action}</div>`;
  }

  function pageHero(title, eyebrow, sub, image = IMG.sailing, videoSrc = '', opts = {}) {
    const effVideo = isVideoMediaUrl(videoSrc) ? videoSrc : (isVideoMediaUrl(image) ? image : '');
    const effPoster = safeBgCssImg((videoSrc && !isVideoMediaUrl(videoSrc)) ? videoSrc : image, IMG.sailing);
    const bgPath = opts.bgMediaPath || '';
    const bgSrc = effVideo || ((videoSrc && !isVideoMediaUrl(videoSrc)) ? videoSrc : image) || '';
    return `<section class="page-hero ${effVideo ? 'has-video' : ''}" style="--page-img:url('${effPoster}')"${liveBgMediaAttr(bgPath, bgSrc)}>
      ${effVideo ? renderHeroVideoBg(effVideo, effPoster) : ''}
      <div class="page-hero-shade"></div>
      <div class="wrap page-hero-inner">
        <div class="breadcrumb"><a href="${p('')}">Home</a><span>/</span>${esc(eyebrow)}</div>
        ${label(eyebrow)}
        <h1>${title}</h1>
        <p>${sub}</p>
      </div>
      <span class="hero-index">NILETRAILS / EGYPT</span>
    </section>`;
  }

  // Render a Sightseeing Place Card (Photo or Video + Short Description + Price Box + See More button + Optional Add-to-Journey toggle)
  function renderSightseeingCard(place, opts = {}) {
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    const showAddToggle = Boolean(opts.showAddToggle);
    const eager = Boolean(opts.eager);
    const pageScoped = Boolean(opts.pageScoped);
    const seeMoreUrl = `beyond-the-nile/nubian-and-the-nile/${place.slug}`;
    const imgPath = (!pageScoped && place.id) ? `sightseeingPlaces[id=${place.id}].image` : '';

    return `
      <article class="sight-place-card" data-location="${esc(place.location)}"${!pageScoped ? liveListAttr('sightseeingPlaces', 'id:' + place.id, 'مزار سياحي', { preview: place.title }) : ''}>
        <div class="spc-photo">
          <a href="${p(seeMoreUrl)}">
            ${photo(place.image, place.title, '', eager, imgPath)}
          </a>
          <span class="spc-loc-badge">📍 <nt-tx${!pageScoped ? liveTextAttr(`sightseeingPlaces[id=${place.id}].location`) : ''}>${esc(place.location)}</nt-tx></span>
          ${place.duration ? `<span class="spc-dur-badge">⏱ <nt-tx${!pageScoped ? liveTextAttr(`sightseeingPlaces[id=${place.id}].duration`) : ''}>${esc(place.duration)}</nt-tx></span>` : ''}
          ${!pageScoped ? liveCardCtrl('sight:' + place.id, 'تعديل المزار') : ''}
        </div>
        <div class="spc-body">
          <div class="spc-guide-tag">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg>
            <span>Sightseeing with Private Egyptologist Tour Guide</span>
          </div>
          <h3><a href="${p(seeMoreUrl)}"${!pageScoped ? liveTextAttr(`sightseeingPlaces[id=${place.id}].title`) : ''}>${esc(place.title)}</a></h3>
          <p class="spc-desc"${!pageScoped ? liveTextAttr(`sightseeingPlaces[id=${place.id}].shortDesc`) : ''}>${esc(place.shortDesc || place.highlights)}</p>
          <div class="spc-price-row">
            <div class="spc-price-box">
              <small>GUIDED TOUR PRICE</small>
              <strong>${cur}<span${!pageScoped && place.id ? liveTextAttr(`sightseeingPlaces[id=${place.id}].price`) : ''}>${place.price}</span> <span>/ <nt-tx${!pageScoped ? liveTextAttr(`sightseeingPlaces[id=${place.id}].priceUnit`) : ''}>${esc(place.priceUnit || 'person')}</nt-tx></span></strong>
            </div>
            <div class="spc-actions">
              <a href="${p(seeMoreUrl)}" class="spc-see-more-btn">See More <span>↗</span></a>
              ${showAddToggle ? `
                <label class="spc-add-journey-lbl" for="sight-chk-${esc(place.id)}">
                  <input type="checkbox" id="sight-chk-${esc(place.id)}" class="sight-journey-checkbox" value="${esc(place.id)}" data-sight-title="Sightseeing: ${esc(place.title)} (with Tour Guide)" data-sight-price="${Number(place.price) || 0}" data-sight-unit="${esc(place.priceUnit || 'per person')}">
                  <span class="spc-add-btn-text">+ Add to Journey</span>
                </label>
              ` : `
                <a href="${p(seeMoreUrl + '#book-sightseeing')}" class="spc-book-mini-btn">Book Tour</a>
              `}
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function miniCard(item, kind, eager = false, opts = {}) {
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    const pageScoped = Boolean(opts.pageScoped);
    const isJ = kind === 'journey';
    const isPage = kind === 'custom-page';
    const slug = isPage ? 'page/' + item.slug : isJ ? 'journeys/' + item.slug : kind === 'destination' ? 'beyond-the-nile/' + item.slug : kind === 'story' ? 'nile-stories/' + item.slug : kind === 'dahabiya' ? 'dahabiyas/' + item.slug : 'nile-cruises/' + item.slug;
    const name = isPage ? item.title : isJ || kind === 'destination' ? item.name : item.title;
    const meta = isPage ? (item.heroEyebrow || item.eyebrow || 'Special Collection') : isJ ? item.route : kind === 'destination' ? item.subtitle : kind === 'story' ? item.category : `${item.nights} nights · ${item.route}`;
    const progsCount = Array.isArray(item.programs) ? item.programs.length : 0;
    const progMin = progsCount > 0 ? Math.min(...item.programs.map(pr => Number(pr.basePrice) || 9999)) : null;
    const minPrice = (Number(item.basePrice) > 0) ? Number(item.basePrice) : progMin;
    const collKey = kind === 'cruise' ? 'cruises' : kind === 'dahabiya' ? 'dahabiyas' : isPage ? 'customPages' : isJ ? 'journeys' : kind === 'destination' ? 'destinations' : 'stories';
    const cardTarget = (kind === 'cruise' || kind === 'dahabiya') ? `vessel:${item.id}` : isPage ? `page:${item.id}` : `collection:${collKey}:${item.id || item.slug}`;
    const cardKindMap = { cruise: 'نايل كروز', dahabiya: 'ذهبية شراعية', journey: 'رحلة متكاملة', destination: 'وجهة سياحية', story: 'مقال نيلي', 'custom-page': 'صفحة مخصصة' };
    const titlePath = (!pageScoped && item.id) ? `${collKey}[id=${item.id}].${isPage || kind === 'cruise' || kind === 'dahabiya' || kind === 'story' ? 'title' : 'name'}` : '';
    const subPath = (!pageScoped && item.id) ? `${collKey}[id=${item.id}].${isPage ? 'heroSub' : 'sub'}` : '';
    const mediaPath = (!pageScoped && item.id) ? `${collKey}[id=${item.id}].${isPage ? 'heroImage' : 'image'}` : '';
    const pricePath = (!pageScoped && item.id) ? `${collKey}[id=${item.id}].basePrice` : '';

    return `<article class="collection-card"${!pageScoped ? liveListAttr(collKey, 'id:' + (item.id || item.slug), cardKindMap[kind] || 'بطاقة', { preview: name }) : ''}>
      <a class="card-photo" href="${p(slug)}">
        ${photo(item.image || item.heroImage, name, '', eager, mediaPath)}
        ${progsCount > 0 ? `<span class="card-prog-badge">${progsCount} Programs (3N · 4N · 7N)</span>` : ''}
        <span class="card-hover">View itinerary, facilities & book ↗</span>
        ${!pageScoped ? liveCardCtrl(cardTarget, isPage ? 'تعديل الصفحة' : 'تعديل') : ''}
      </a>
      <div class="card-content">
        <div class="card-topline">
          <span${!pageScoped && item.id && item.tag ? liveTextAttr(`${collKey}[id=${item.id}].tag`) : ''}>${esc(item.tag || item.homeCardTag || meta)}</span>
          ${!isJ && kind !== 'destination' && kind !== 'story' && !isPage ? bookmark(item.slug) : ''}
        </div>
        <a href="${p(slug)}"><h3${liveTextAttr(titlePath)}>${esc(name)}</h3></a>
        <p class="card-meta">${esc(meta)}</p>
        ${kind === 'cruise' || kind === 'dahabiya' ? `<p class="card-excerpt"${liveTextAttr(subPath)}>${esc(item.sub)}</p>` : ''}
        ${isPage ? `<p class="card-excerpt"${liveTextAttr(subPath)}>${esc(item.heroSub || item.subtitle || '')}</p>` : ''}
        ${progsCount > 0 ? `
          <div class="card-programs-preview">
            <small>AVAILABLE SAILING PROGRAMS:</small>
            <ul>
              ${item.programs.slice(0, 3).map(pr => `<li><a href="${p(slug + '?program=' + pr.slug)}">◈ <nt-tx${!pageScoped && item.id && pr.id ? liveTextAttr(`${collKey}[id=${item.id}].programs[id=${pr.id}].${pr.tabLabel !== undefined ? 'tabLabel' : 'duration'}`) : ''}>${esc(pr.tabLabel || pr.duration)}</nt-tx> — <nt-tx${!pageScoped && item.id && pr.id ? liveTextAttr(`${collKey}[id=${item.id}].programs[id=${pr.id}].${pr.tabSub !== undefined ? 'tabSub' : 'route'}`) : ''}>${esc(pr.tabSub || pr.route)}</nt-tx></a></li>`).join('')}
            </ul>
          </div>
        ` : ''}
        <div class="card-footer">
          <span>${minPrice ? `From <strong>${cur}<span${liveTextAttr(pricePath)}>${minPrice}</span></strong> / person` : (kind === 'cruise' || kind === 'dahabiya' ? 'Tailored quotation' : kind === 'journey' ? 'Designed around you' : 'Discover more')}</span>
          <a href="${p(slug)}" aria-label="Explore ${esc(name)}">↗</a>
        </div>
      </div>
    </article>`;
  }

  function experienceCard(image, n, name, text, href, classname = '', eager = false, expId = '') {
    const titlePath = expId ? `homeConfig.experiences[id=${expId}].title` : '';
    const descPath = expId ? `homeConfig.experiences[id=${expId}].desc` : '';
    const mediaPath = expId ? `homeConfig.experiences[id=${expId}].image` : '';
    const hasCustomArray = Array.isArray(CMS.getState().homeConfig?.experiences) && CMS.getState().homeConfig.experiences.length > 0;
    return `<a class="experience-tile ${classname}" href="${p(href)}"${expId ? liveListAttr('homeConfig.experiences', 'id:' + expId, 'بطاقة تجربة (صورة ولينك)', { fallbackKey: hasCustomArray ? '' : 'DEFAULT_HOME_EXPERIENCES', preview: name }) : ''}><div class="tile-image">${photo(image, name, '', eager, mediaPath)}</div><div class="tile-shade"></div>${liveCardCtrl('experiences', 'تعديل الكارت')}<div class="tile-top">0${n}<span>EXPERIENCE</span></div><div class="tile-bottom"><h3${liveTextAttr(titlePath)}>${name}</h3><p${liveTextAttr(descPath)}>${text}</p><span>Explore this way <b>↗</b></span></div></a>`;
  }

  function home() {
    const st = CMS.getState();
    const hc = st.homeConfig || {};
    const live = isLiveEdit();
    const cur = st.settings?.currencySymbol || '$';
    const featuredCruises = [
      ...(st.cruises || []).filter(c => c.enabled !== false && c.showOnHome),
      ...(st.dahabiyas || []).filter(d => d.enabled !== false && d.showOnHome)
    ];
    const homeCustomPages = (st.customPages || []).filter(cp => cp.enabled !== false && cp.showOnHome);
    const homeAddons = (st.addons || []).filter(a => a.enabled !== false && a.showOnHome);
    const activeStories = (st.stories || []).filter(s => s.enabled !== false);
    const sightseeing = (st.sightseeingPlaces || []).filter(s => s.enabled !== false);
    const rawHeroMedia = (hc.heroVideo !== undefined && hc.heroVideo !== '')
      ? hc.heroVideo
      : (isVideoMediaUrl(hc.heroImage) ? hc.heroImage : (hc.heroVideo === '' ? '' : V + 'hero-main.mp4'));
    const heroVideoSrc = isVideoMediaUrl(rawHeroMedia) ? rawHeroMedia : '';
    const experiencesList = (Array.isArray(hc.experiences) && hc.experiences.length) ? hc.experiences : DEFAULT_HOME_EXPERIENCES;
    const sigPoints = Array.isArray(hc.signaturePoints) ? hc.signaturePoints : DEFAULT_SIG_POINTS;

    const sectionRenderers = {
      search: () => `
        <div class="search-wrap wrap">
          <form id="quick-search" class="search-bar" aria-label="Find an experience">
            <div class="search-caption"><em style="font-style:normal"${liveTextAttr('homeConfig.searchCaption')}>${esc(hc.searchCaption || 'DISCOVER YOUR WAY')}</em><span${liveTextAttr('homeConfig.searchQuestion')}>${esc(hc.searchQuestion || 'Where shall we take you?')}</span></div>
            <label for="quick-type">EXPERIENCE
              <select id="quick-type" name="type">
                <option value="nile-cruises">Nile Cruises & Programs</option>
                <option value="dahabiyas">Dahabiyas</option>
                <option value="beyond-the-nile/nubian-and-the-nile">Nubian & the Nile Sightseeing</option>
                <option value="journeys">Tailor-Made Journeys</option>
              </select>
            </label>
            <label for="quick-style">TRAVEL STYLE
              <select id="quick-style" name="style">
                <option value="">All styles</option>
                <option value="luxury">Luxury</option>
                <option value="deluxe">Deluxe</option>
                <option value="standard">Standard</option>
              </select>
            </label>
            <label for="quick-nights">TIME ON THE NILE
              <select id="quick-nights" name="nights">
                <option value="">Any duration</option>
                <option value="3">3 nights (Aswan → Luxor)</option>
                <option value="4">4 nights (Luxor → Aswan)</option>
                <option value="7">7 nights (Round Trip)</option>
              </select>
            </label>
            <button class="search-button" type="submit"><nt-tx${liveTextAttr('homeConfig.searchBtnText')}>${esc(hc.searchBtnText || 'Discover')}</nt-tx> <span>↗</span></button>
          </form>
        </div>`,
      intro: () => `
        <section class="intro-band">
          <div class="wrap intro-band-inner">
            <div>${label(`<span${liveTextAttr('homeConfig.introEyebrow')}>${esc(hc.introEyebrow || 'THE NILETRAILS PHILOSOPHY')}</span>`)}<h2${liveTextAttr('homeConfig.introTitle', true)}>${hc.introTitle || 'More than seeing Egypt.<br><em>Feeling its rhythm.</em>'}</h2></div>
            <div><p${liveTextAttr('homeConfig.introBody')}>${esc(hc.introBody || 'Every Nile cruise and dahabiya features curated 3, 4 & 7-night programs, full onboard facilities, private Egyptologist sightseeing tours, and seamless add-on extensions across Egypt.')}</p>${arrow(`<nt-tx${liveTextAttr('homeConfig.introLinkText')}>${esc(hc.introLinkText || 'Explore Nubian & the Nile Sightseeing')}</nt-tx>`, hc.introLinkUrl || 'beyond-the-nile/nubian-and-the-nile')}</div>
          </div>
        </section>`,
      experiences: () => `
        <section class="experience-section wrap section-space">
          ${sectionTitle(`<span${liveTextAttr('homeConfig.expEyebrow')}>${esc(hc.expEyebrow || 'DISCOVER YOUR WAY')}</span>`, `<nt-tx${liveTextAttr('homeConfig.expTitle', true)}>${hc.expTitle || 'One river. <em>Many ways to wonder.</em>'}</nt-tx>`, `<nt-tx${liveTextAttr('homeConfig.expSub')}>${esc(hc.expSub || 'Choose how you want to experience Egypt — then select your sailing program, guided sightseeing and custom add-ons.')}</nt-tx>`)}
          <div class="experience-layout">
            ${experiencesList.map((exp, idx) => experienceCard(exp.image || IMG.sailing, idx + 1, esc(exp.title), esc(exp.desc), exp.url || 'nile-cruises', idx === 0 ? 'tile-large' : '', true, exp.id || '')).join('')}
          </div>
          ${liveListAddBtn('homeConfig.experiences', 'بطاقة تجربة (صورة ولينك)', Array.isArray(hc.experiences) && hc.experiences.length ? '' : 'DEFAULT_HOME_EXPERIENCES')}
        </section>`,
      featuredCruises: () => featuredCruises.length ? `
        <section class="featured-section section-space">
          <div class="wrap">
            ${sectionTitle(`<span${liveTextAttr('homeConfig.cruisesEyebrow')}>${esc(hc.cruisesEyebrow || 'THE NILE COLLECTION & PROGRAMS')}</span>`, `<nt-tx${liveTextAttr('homeConfig.cruisesTitle', true)}>${hc.cruisesTitle || 'The journey begins <em>on the water.</em>'}</nt-tx>`, `<nt-tx${liveTextAttr('homeConfig.cruisesSub')}>${esc(hc.cruisesSub || 'Select any vessel below to view its 3, 4 & 7-night programs, route map, cruise facilities, guided sightseeing add-ons and booking form.')}</nt-tx>`, arrow('View all Nile Cruises', 'nile-cruises'))}
            <div class="card-grid three">
              ${featuredCruises.slice(0, 6).map(x => miniCard(x, x.kind || 'cruise', true)).join('')}
            </div>
            ${liveListAddBtn('cruises', 'نايل كروز')}
          </div>
        </section>` : '',
      sightseeingHome: () => sightseeing.length ? `
        <section class="wrap section-space">
          ${sectionTitle(`<span${liveTextAttr('homeConfig.sightEyebrow')}>${esc(hc.sightEyebrow || 'BEYOND THE NILE · NUBIAN AND THE NILE')}</span>`, `<nt-tx${liveTextAttr('homeConfig.sightTitle', true)}>${hc.sightTitle || 'Main Places to Visit <em>During a Nile Cruise.</em>'}</nt-tx>`, `<nt-tx${liveTextAttr('homeConfig.sightSub')}>${esc(hc.sightSub || 'Explore the iconic temples, royal tombs and Nubian heritage sites between Luxor and Aswan — each can be added to your journey with a private Egyptologist tour guide.')}</nt-tx>`, arrow('View All 15 Places in Nubian & the Nile', 'beyond-the-nile/nubian-and-the-nile'))}
          <div class="sight-cards-grid">
            ${sightseeing.slice(0, 6).map(pl => renderSightseeingCard(pl, { showAddToggle: false, eager: true })).join('')}
          </div>
          ${liveListAddBtn('sightseeingPlaces', 'مزار سياحي')}
          <div style="text-align:center;margin-top:32px">
            ${button(`<nt-tx${liveTextAttr('homeConfig.sightBtnText')}>${esc(hc.sightBtnText || 'Explore All 15 Sightseeing Places & Prices')}</nt-tx>`, 'beyond-the-nile/nubian-and-the-nile', 'btn-gold')}
          </div>
        </section>` : '',
      customPagesHome: () => homeCustomPages.length ? `
        <section class="wrap section-space">
          ${sectionTitle(`<span${liveTextAttr('homeConfig.customPagesEyebrow')}>${esc(hc.customPagesEyebrow || 'CURATED COLLECTIONS')}</span>`, `<span${liveTextAttr('homeConfig.customPagesTitle', true)}>${hc.customPagesTitle || 'Special <em>experiences.</em>'}</span>`, 'Explore dedicated pages and custom collections created for your journey.')}
          <div class="card-grid ${homeCustomPages.length === 1 ? 'two' : 'three'}">
            ${homeCustomPages.map(cp => miniCard(cp, 'custom-page', true)).join('')}
          </div>
        </section>` : '',
      signature: () => `
        <section class="signature-section">
          <div class="signature-image">${photo(hc.signatureImage || IMG.sailing, 'Traditional dahabiya sailing on the Nile', '', true, 'homeConfig.signatureImage')}</div>
          <div class="signature-copy">
            ${label(`<span${liveTextAttr('homeConfig.signatureEyebrow')}>${esc(hc.signatureEyebrow || 'A DIFFERENT WAY TO TRAVEL')}</span>`)}
            <h2${liveTextAttr('homeConfig.signatureTitle', true)}>${hc.signatureTitle || 'Let the days<br><em>unfold naturally.</em>'}</h2>
            <p${liveTextAttr('homeConfig.signatureBody')}>${esc(hc.signatureBody || 'There is something transformative about travelling at the pace of the river. Wake to quiet mornings, linger over the landscape and customize your voyage with guided sightseeing and seamless extensions.')}</p>
            <div class="signature-points">
              ${sigPoints.map((pt, idx) => `<span${liveTextAttr(`homeConfig.signaturePoints.${idx}`)}${liveListAttr('homeConfig.signaturePoints', 'idx:' + idx, 'نقطة تميز', { fallbackKey: Array.isArray(hc.signaturePoints) ? '' : 'signaturePoints', preview: pt })}>${esc(pt)}</span>`).join('')}
              ${liveListAddBtn('homeConfig.signaturePoints', 'نقطة تميز', Array.isArray(hc.signaturePoints) ? '' : 'signaturePoints')}
            </div>
            ${button(`<nt-tx${liveTextAttr('homeConfig.signatureBtnText')}>${esc(hc.signatureBtnText || 'Discover Dahabiya Sailing')}</nt-tx>`, hc.signatureBtnUrl || 'dahabiyas', 'btn-outline')}
          </div>
        </section>`,
      featuredAddons: () => homeAddons.length ? `
        <section class="wrap section-space">
          ${sectionTitle(`<span${liveTextAttr('homeConfig.addonsEyebrow')}>${esc(hc.addonsEyebrow || 'ENHANCE YOUR VOYAGE')}</span>`, `<nt-tx${liveTextAttr('homeConfig.addonsTitle', true)}>${hc.addonsTitle || 'Popular Add-ons & <em>Program Extensions.</em>'}</nt-tx>`, `<nt-tx${liveTextAttr('homeConfig.addonsSub')}>${esc(hc.addonsSub || 'When booking any cruise program, you can effortlessly attach these multi-day extensions and signature experiences.')}</nt-tx>`)}
          <div class="card-grid three">
            ${homeAddons.map(ad => `
              <article class="collection-card addon-home-card"${liveListAttr('addons', 'id:' + ad.id, 'إضافة برنامج', { preview: ad.title })}>
                <div class="card-photo">
                  ${photo(ad.image, ad.title, '', true, `addons[id=${ad.id}].image`)}
                  <span class="card-prog-badge"${liveTextAttr(`addons[id=${ad.id}].duration`)}>${esc(ad.duration)}</span>
                  ${liveCardCtrl('addon:' + ad.id, 'تعديل الإضافة')}
                </div>
                <div class="card-content">
                  <div class="card-topline"><span${liveTextAttr(`addons[id=${ad.id}].category`)}>${esc(ad.category)}</span><strong>+${cur}<span${liveTextAttr(`addons[id=${ad.id}].price`)}>${ad.price}</span> <small${liveTextAttr(`addons[id=${ad.id}].priceUnit`)}>${esc(ad.priceUnit)}</small></strong></div>
                  <h3${liveTextAttr(`addons[id=${ad.id}].title`)}>${esc(ad.title)}</h3>
                  <p class="card-excerpt"${liveTextAttr(`addons[id=${ad.id}].summary`)}>${esc(ad.summary)}</p>
                  <div class="card-footer">
                    <span>Available as Add-on in Cruise Programs</span>
                    <a href="${p('nile-cruises')}" aria-label="Choose a cruise to add ${esc(ad.title)}">↗</a>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
          ${liveListAddBtn('addons', 'إضافة برنامج')}
        </section>` : '',
      journeysFeature: () => `
        <section class="journey-feature">
          <div class="wrap journey-feature-inner">
            <div class="journey-feature-intro">
              ${label(`<span${liveTextAttr('homeConfig.journeysEyebrow')}>${esc(hc.journeysEyebrow || 'GO BEYOND THE ORDINARY')}</span>`)}
              <h2${liveTextAttr('homeConfig.journeysTitle', true)}>${hc.journeysTitle || 'Egypt is a story.<br><em>Make it yours.</em>'}</h2>
              <p${liveTextAttr('homeConfig.journeysBody')}>${esc(hc.journeysBody || 'Our Journeys are not rigid packages. They are thoughtful starting points for the experiences, landscapes and connections you want to make.')}</p>
              ${button(`<nt-tx${liveTextAttr('homeConfig.journeysBtnText')}>${esc(hc.journeysBtnText || 'Explore Journeys')}</nt-tx>`, hc.journeysBtnUrl || 'journeys', 'btn-gold')}
            </div>
            <div class="journey-feature-tiles">
              <a href="${p(hc.journeysCard1Url || 'journeys/classic-nile-journey')}" class="journey-feature-card">${photo(hc.journeysCard1Image || IMG.temple, hc.journeysCard1Title || 'Classic Nile Journey', '', false, 'homeConfig.journeysCard1Image')}${liveCardCtrl('journeysFeature', 'تعديل الكارت')}<div><small${liveTextAttr('homeConfig.journeysCard1Sub')}>${esc(hc.journeysCard1Sub || '01 / THE ESSENTIALS')}</small><h3${liveTextAttr('homeConfig.journeysCard1Title')}>${esc(hc.journeysCard1Title || 'Classic Nile Journey')}</h3><span>Discover the route ↗</span></div></a>
              <a href="${p(hc.journeysCard2Url || 'beyond-the-nile/nubian-and-the-nile')}" class="journey-feature-card lower">${photo(hc.journeysCard2Image || IMG.sailing, hc.journeysCard2Title || 'Nubian & the Nile Sightseeing', '', false, 'homeConfig.journeysCard2Image')}${liveCardCtrl('journeysFeature', 'تعديل الكارت')}<div><small${liveTextAttr('homeConfig.journeysCard2Sub')}>${esc(hc.journeysCard2Sub || '02 / BEYOND THE NILE')}</small><h3${liveTextAttr('homeConfig.journeysCard2Title')}>${esc(hc.journeysCard2Title || 'Nubian & the Nile Sightseeing')}</h3><span>Explore 15 iconic places ↗</span></div></a>
            </div>
          </div>
        </section>`,
      tripadvisorReviews: () => {
        const ta = st.settings?.tripadvisor || {};
        const safeTaUrl = isSafeTripadvisorUrl(ta.url);
        const taRevs = Array.isArray(ta.reviews) ? ta.reviews : [];
        if (!live && (ta.enabled === false || (!safeTaUrl && !taRevs.length))) return '';
        const scoreVal = Math.min(5, Math.max(1, Number(ta.rating || 4.9)));
        const countVal = Number(ta.reviewCount || taRevs.length || 0);
        const bizName = ta.businessName || st.settings?.brandName || 'NileTrails';

        return `
        <section class="ta-reviews-section section-space">
          <div class="wrap">
            <div class="ta-reviews-head">
              <div class="ta-reviews-copy">
                ${label(`<span${liveTextAttr('settings.tripadvisor.eyebrow')}>${esc(ta.eyebrow || 'VERIFIED GUEST VOICES · TRIPADVISOR')}</span>`)}
                <h2${liveTextAttr('settings.tripadvisor.title', true)}>${ta.title || 'Rated by Travelers <em>on Tripadvisor.</em>'}</h2>
                <p class="section-desc"${liveTextAttr('settings.tripadvisor.subtitle')}>${esc(ta.subtitle || 'Authentic Nile cruise & dahabiya experiences shared directly by guests from around the world.')}</p>
              </div>
              ${ta.showRatingSummary !== false ? `
                <div class="ta-summary-card">
                  <div class="ta-summary-brand">
                    ${taOwlBadgeSvg(32)}
                    <div>
                      <small>TRIPADVISOR VERIFIED PROFILE</small>
                      <strong${liveTextAttr('settings.tripadvisor.businessName')}>${esc(bizName)}</strong>
                    </div>
                  </div>
                  <div class="ta-summary-score">
                    <span class="ta-score-num">${scoreVal.toFixed(1)}</span>
                    <div>
                      ${renderTaBubbles(scoreVal)}
                      <small>${countVal > 0 ? `Based on <b>${countVal.toLocaleString()}</b> reviews` : 'Official Tripadvisor Traveler Rating'}</small>
                    </div>
                  </div>
                  <div class="ta-summary-actions">
                    ${safeTaUrl ? `<a href="${esc(safeTaUrl)}" target="_blank" rel="noopener noreferrer" class="button btn-gold ta-cta-btn">Read Reviews on Tripadvisor <span>↗</span></a>` : ''}
                    ${live ? `<button type="button" class="nt-live-btn is-primary" data-live-edit-sec="tripadvisorReviews">${safeTaUrl ? '✏ تعديل رابط ومراجعة التقييمات' : '🦉 ربط حساب Tripadvisor الآن'}</button>` : ''}
                  </div>
                </div>
              ` : ''}
            </div>

            ${live && !safeTaUrl ? `
              <div class="ta-live-notice" dir="rtl">
                <div>
                  <strong>🦉 لم يتم ربط رابط حساب Tripadvisor بعد</strong>
                  <span>أدخل رابط صفحتك على Tripadvisor لجلب التقييمات وعرض شارة التوثيق للزوار تلقائياً.</span>
                </div>
                <button type="button" class="nt-live-btn is-primary" data-live-edit-sec="tripadvisorReviews">🔗 إضافة رابط Tripadvisor الآن</button>
              </div>
            ` : ''}

            ${taRevs.length ? `
              <div class="ta-reviews-grid">
                ${taRevs.slice(0, 6).map((rv, idx) => {
                  const rvUrl = isSafeTripadvisorUrl(rv.url) || safeTaUrl;
                  const initials = String(rv.author || 'TR').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'TR';
                  return `
                  <article class="ta-review-card">
                    <div class="ta-review-top">
                      ${renderTaBubbles(rv.rating || 5)}
                      <span class="ta-verified-pill">${taOwlBadgeSvg(14)} Tripadvisor</span>
                    </div>
                    <h3${liveTextAttr(`settings.tripadvisor.reviews.${idx}.title`)}>${esc(rv.title || 'Unforgettable Nile Voyage')}</h3>
                    <blockquote class="ta-quote"${liveTextAttr(`settings.tripadvisor.reviews.${idx}.text`)}>“${esc(rv.text || '')}”</blockquote>
                    <div class="ta-review-foot">
                      <div class="ta-reviewer">
                        <span class="ta-avatar" aria-hidden="true">${esc(initials)}</span>
                        <div>
                          <strong${liveTextAttr(`settings.tripadvisor.reviews.${idx}.author`)}>${esc(rv.author || 'Verified Traveler')}</strong>
                          <small>${esc([rv.location, rv.date].filter(Boolean).join(' · ') || 'Tripadvisor Guest')}</small>
                        </div>
                      </div>
                      ${rvUrl ? `<a href="${esc(rvUrl)}" target="_blank" rel="noopener noreferrer" class="ta-ext-link" aria-label="Read review by ${esc(rv.author || 'Traveler')} on Tripadvisor">Read on Tripadvisor ↗</a>` : ''}
                    </div>
                  </article>
                `;
                }).join('')}
              </div>
            ` : (safeTaUrl ? `
              <div class="ta-direct-banner">
                <div class="ta-direct-info">
                  ${taOwlBadgeSvg(40)}
                  <div>
                    <h3>Verified ${esc(bizName)} Guest Reviews on Tripadvisor</h3>
                    <p>Explore genuine ratings, traveler photos, and verified cruise feedback directly on our official Tripadvisor page.</p>
                  </div>
                </div>
                <a href="${esc(safeTaUrl)}" target="_blank" rel="noopener noreferrer" class="button btn-primary">Explore Tripadvisor Reviews <span>↗</span></a>
              </div>
            ` : '')}
          </div>
        </section>`;
      },
      storiesSection: () => activeStories.length ? `
        <section class="stories-section wrap section-space">
          ${sectionTitle(`<span${liveTextAttr('homeConfig.storiesEyebrow')}>${esc(hc.storiesEyebrow || 'FROM THE JOURNAL')}</span>`, `<nt-tx${liveTextAttr('homeConfig.storiesTitle', true)}>${hc.storiesTitle || 'Stories worth <em>taking with you.</em>'}</nt-tx>`, `<nt-tx${liveTextAttr('homeConfig.storiesSub')}>${esc(hc.storiesSub || 'Guides, ideas and inspiration for seeing Egypt with fresh eyes.')}</nt-tx>`, arrow('Visit Nile Stories', 'nile-stories'))}
          <div class="story-row">
            ${activeStories.slice(0, 3).map(s => `<a href="${p('nile-stories/' + s.slug)}" class="story-tile"${liveListAttr('stories', 'id:' + s.id, 'مقال نيلي', { preview: s.title })}>${photo(s.image, s.title, '', false, `stories[id=${s.id}].image`)}${liveCardCtrl('collection:stories:' + s.id, 'تعديل المقال')}<div><span${liveTextAttr(`stories[id=${s.id}].category`)}>${esc(s.category)}</span><h3${liveTextAttr(`stories[id=${s.id}].title`)}>${esc(s.title)}</h3><small>Read the story ↗</small></div></a>`).join('')}
          </div>
          ${liveListAddBtn('stories', 'مقال نيلي')}
        </section>` : '',
      closingBanner: () => {
        const closingSrc = hc.closingImage || IMG.temple;
        const closingVid = isVideoMediaUrl(closingSrc) ? closingSrc : '';
        return `
        <section class="closing-banner ${closingVid ? 'has-video' : ''}" style="--closing-img:url('${safeBgCssImg(closingSrc, IMG.temple)}')"${liveBgMediaAttr('homeConfig.closingImage', closingSrc)}>
          ${closingVid ? `${renderHeroVideoBg(closingVid, IMG.temple)}<div class="closing-banner-shade"></div>` : ''}
          <div class="wrap">
            <div>
              ${label(`<span${liveTextAttr('homeConfig.closingEyebrow')}>${esc(hc.closingEyebrow || 'MADE FOR YOUR MOMENTS')}</span>`)}
              <h2${liveTextAttr('homeConfig.closingTitle', true)}>${hc.closingTitle || 'Where will your<br><em>story take you?</em>'}</h2>
              <p${liveTextAttr('homeConfig.closingBody')}>${esc(hc.closingBody || 'Tell us the places you dream about. We will help design the journey that feels right for you.')}</p>
              ${button(`<nt-tx${liveTextAttr('homeConfig.closingBtnText')}>${esc(hc.closingBtnText || 'Plan Your Journey')}</nt-tx>`, hc.closingBtnUrl || 'plan-your-journey', 'btn-gold')}
            </div>
          </div>
        </section>`;
      }
    };

    const allSections = hc.sections || hc.sectionsOrder || [];
    const sectionsToRender = live ? allSections : allSections.filter(s => s.enabled !== false);

    const heroBgImg = safeBgCssImg(!heroVideoSrc && rawHeroMedia ? rawHeroMedia : hc.heroImage, IMG.sailing);
    const heroBgVal = rawHeroMedia || hc.heroImage || IMG.sailing;
    const heroHtml = `<section class="hero-home ${heroVideoSrc ? 'has-video' : ''}" style="--hero-img:url('${heroBgImg}')"${liveBgMediaAttr(hc.heroVideo !== '' ? 'homeConfig.heroVideo' : 'homeConfig.heroImage', heroBgVal)}>
      ${heroVideoSrc ? renderHeroVideoBg(heroVideoSrc, heroBgImg) : ''}
      <div class="hero-gradient"></div>
      <div class="wrap hero-home-inner">
        <div class="hero-copy">
          ${label(`<span${liveTextAttr('homeConfig.heroEyebrow')}>${esc(hc.heroEyebrow || 'TRAVEL DEEPER. SAIL SLOWER.')}</span>`)}
          <h1${liveTextAttr('homeConfig.heroTitle', true)}>${hc.heroTitle || 'Find your <em>Egypt</em><br>along the Nile.'}</h1>
          <p${liveTextAttr('homeConfig.heroSub')}>${esc(hc.heroSub || 'From timeless river cruises to intimate dahabiyas and journeys shaped entirely around you.')}</p>
          <div class="hero-buttons">
            ${button(`<nt-tx${liveTextAttr('homeConfig.primaryBtnText')}>${esc(hc.primaryBtnText || 'Explore the Nile')}</nt-tx>`, hc.primaryBtnUrl || 'nile-cruises', 'btn-gold')}
            ${button(`<nt-tx${liveTextAttr('homeConfig.secondaryBtnText')}>${esc(hc.secondaryBtnText || 'Nubian & the Nile Sightseeing')}</nt-tx>`, hc.secondaryBtnUrl || 'beyond-the-nile/nubian-and-the-nile', 'btn-glass')}
          </div>
        </div>
        <div class="hero-vertical">NILETRAILS — SAILING THE NILE</div>
        <div class="hero-foot">
          <div class="hero-down">↓ <span>SCROLL TO EXPLORE</span></div>
          <div class="hero-foot-text">SILENT AUTOPLAY CINEMA · LUXOR TO ASWAN</div>
        </div>
      </div>
    </section>`;

    return `${liveSecWrap('hero', 'واجهة البداية الرئيسية (Hero & Video)', heroHtml)}
    ${sectionsToRender.map(sec => {
      const html = sectionRenderers[sec.id] ? sectionRenderers[sec.id]() : '';
      if (!html && sec.enabled !== false) return '';
      return liveSecWrap(sec.id, sec.label || sec.id, html, {
        isHomeSec: true,
        isHidden: sec.enabled === false
      });
    }).join('')}`;
  }

  function matchesTierFilter(itemTier, selectedCat) {
    const cat = String(selectedCat || '').trim().toLowerCase();
    if (!cat) return true;
    const tier = String(itemTier || '').trim().toLowerCase();
    if (cat === 'standard' || cat === 'superior') {
      return tier === 'standard' || tier === 'superior';
    }
    return tier === cat;
  }

  function filterBar(type, selected = '') {
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    let cat = (selected || qs.get('category') || '').toLowerCase();
    if (cat === 'superior') cat = 'standard';
    const nightsSel = qs.get('nights') || '';
    let opts = type === 'cruise' ? ['Luxury', 'Deluxe', 'Standard'] : ['Deluxe', 'Luxury'];
    return `<div class="filters-wrap">
      <div class="filters-top">
        <div><span class="filter-title">FIND YOUR ${type === 'cruise' ? 'CRUISE & PROGRAM' : 'DAHABIYA & PROGRAM'}</span><p>Choose the experience that feels right for you.</p></div>
        <button type="button" id="reset-filters">Reset filters ↺</button>
      </div>
      <div class="filters-fields">
        <label for="filter-category">TRAVEL STYLE
          <select id="filter-category">
            <option value="">All styles</option>
            ${opts.map(x => `<option value="${x.toLowerCase()}" ${cat === x.toLowerCase() ? 'selected' : ''}>${x}</option>`).join('')}
          </select>
        </label>
        <label for="filter-route">ROUTE
          <select id="filter-route">
            <option value="">All routes</option>
            <option value="Luxor → Aswan">Luxor → Aswan</option>
            <option value="Aswan → Luxor">Aswan → Luxor</option>
            <option value="Tailor-made">Tailor-made</option>
          </select>
        </label>
        <label for="filter-duration">DURATION
          <select id="filter-duration">
            <option value="">Any duration</option>
            ${[3, 4, 5, 7].map(n => `<option value="${n}" ${nightsSel === String(n) ? 'selected' : ''}>${n} nights</option>`).join('')}
          </select>
        </label>
        <label for="filter-sort">SORT BY
          <select id="filter-sort">
            <option value="default">Recommended</option>
            <option value="duration-asc">Shortest first</option>
            <option value="duration-desc">Longest first</option>
          </select>
        </label>
      </div>
    </div>`;
  }

  function listings(type) {
    const st = CMS.getState();
    let cruise = type === 'cruise';
    let arr = (cruise ? st.cruises : st.dahabiyas).filter(x => x.enabled !== false);
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    const initCat = (qs.get('category') || '').trim().toLowerCase();
    const initNight = (qs.get('nights') || '').trim();
    const initialArr = arr.filter(x => {
      const progs = Array.isArray(x.programs) ? x.programs : [];
      const catOk = matchesTierFilter(x.tier, initCat);
      const nightOk = !initNight || String(x.nights) === initNight || progs.some(pr => String(pr.nights) === initNight);
      return catOk && nightOk;
    });
    let title = cruise ? 'Nile Cruises' : 'Dahabiyas';
    let subtitle = cruise ? 'Each cruise offers 3, 4 & 7-night sailing programs, onboard facilities, guided sightseeing add-ons and flexible cabin tiers.' : 'The quieter, more intimate way to discover the Nile — complete with tailored sailing programs and private Egyptologist guides.';
    let vid = cruise ? V + 'hero-cruise-1.mp4' : V + 'hero-dahabiya-1.mp4';

    return `${pageHero(title, cruise ? 'NILE CRUISES & PROGRAMS' : 'DAHABIYAS & PROGRAMS', subtitle, cruise ? IMG.cruise : IMG.sailing, vid)}
      <section class="list-intro wrap">
        <div>${label(cruise ? 'THE NILE CRUISE COLLECTION' : 'THE DAHABIYA COLLECTION')}<h2>${cruise ? 'Find the sailing that <em>suits you.</em>' : 'A slower rhythm. <em>A deeper connection.</em>'}</h2></div>
        <p>${cruise ? 'Select any cruise below to inspect its 3, 4 & 7-night itineraries, onboard facilities, guided sightseeing places you can add to your journey, and our international guest booking form.' : 'More than a boat, a dahabiya is a different way of seeing Egypt: smaller in scale, connected to tradition and beautifully close to the river.'}</p>
      </section>
      <section class="wrap listing-section">
        ${liveActionBar(`إدارة قائمة ${cruise ? 'الكروزات' : 'الذهبيات'} مباشرة`, [
          { target: cruise ? 'create:cruise' : 'create:dahabiya', label: cruise ? '+ إضافة نايل كروز جديد' : '+ إضافة ذهبية جديدة', primary: true }
        ])}
        ${filterBar(type)}
        <div class="results-head">
          <p id="results-count">${initialArr.length} experience${initialArr.length === 1 ? '' : 's'} to explore</p>
          <p>Select a vessel to view its detailed sailing programs, facilities & sightseeing add-ons.</p>
        </div>
        <div class="card-grid three" id="results-grid">${initialArr.length ? initialArr.map(x => miniCard(x, type)).join('') : '<div class="no-results">No exact matches. Try adjusting your filters, or ask us to find a tailored option.</div>'}</div>
        <div class="help-banner">
          <div>${label('NEED A SECOND OPINION?')}<h3>Not sure which ${cruise ? 'cruise program' : 'dahabiya program'} is right for you?</h3><p>Tell us a little about your plans. We will help you compare the possibilities.</p></div>
          ${button('Ask a Travel Designer', 'plan-your-journey', 'btn-outline')}
        </div>
      </section>`;
  }

  // Render Cruise / Dahabiya Detail Page styled after https://nilecruisetrips.com/to_book/a-sara-nile-cruise/#itinerary
  function detail(type, slug) {
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    const isCruise = type === 'cruise';
    const list = isCruise ? (st.cruises || []) : (st.dahabiyas || []);
    const vessel = list.find(v => v.slug === slug);
    if (!vessel || (!isLiveEdit() && vessel.enabled === false)) return notfound();

    const back = isCruise ? 'nile-cruises' : 'dahabiyas';
    const programs = Array.isArray(vessel.programs) && vessel.programs.length ? vessel.programs : [];
    const qs = new URLSearchParams(location.hash.split('?')[1] || '');
    const requestedProgSlug = qs.get('program') || '';
    const activeProg = programs.find(pr => pr.slug === requestedProgSlug || pr.id === requestedProgSlug) || programs[0];
    if (!activeProg) return '<section class="wrap section-space"><p>No programs configured for this vessel yet.</p></section>';

    const rawHeroMedia = activeProg.heroVideo || vessel.heroVideo || (isVideoMediaUrl(vessel.image) ? vessel.image : (isCruise ? V + 'hero-cruise-1.mp4' : V + 'hero-dahabiya-1.mp4'));
    const heroVideo = isVideoMediaUrl(rawHeroMedia) ? rawHeroMedia : '';
    const vColl = isCruise ? 'cruises' : 'dahabiyas';
    const vPath = `${vColl}[id=${vessel.id}]`;
    const progPath = `${vPath}.programs[id=${activeProg.id}]`;
    const hasProgFacs = Array.isArray(activeProg.facilities);
    const hasVesselFacs = Boolean(!hasProgFacs && Array.isArray(vessel.facilities));
    const facBase = hasProgFacs ? `${progPath}.facilities` : (hasVesselFacs ? `${vPath}.facilities` : `${vPath}.facilities`);
    const facFallbackKey = hasProgFacs || hasVesselFacs ? '' : 'DEFAULT_FACILITIES';
    const facilities = hasProgFacs ? activeProg.facilities : (hasVesselFacs ? vessel.facilities : CMS.DEFAULT_FACILITIES);
    const sightseeingPlaces = (st.sightseeingPlaces || []).filter(s => s.enabled !== false);
    const addonsIdSet = new Set((st.addons || []).map(a => a.id));
    const availableAddons = CMS.getAvailableAddonsForProgram(activeProg.id, activeProg.allowedAddonIds);
    const programExtensions = availableAddons.filter(a => a.type === 'program-extension');
    const excursionsAndVip = availableAddons.filter(a => a.type !== 'program-extension');

    const hasProgCabins = Array.isArray(activeProg.cabins);
    const cabins = hasProgCabins ? activeProg.cabins : getDefaultCabinsForPrice(activeProg.basePrice);

    const hasRouteStops = Array.isArray(activeProg.routeStops);
    const routeStops = hasRouteStops
      ? activeProg.routeStops
      : (activeProg.itinerary || []).map((it, idx) => ({
          stop: it.stop || (it.title ? it.title.split('—')[0].replace(/Arrival at|Arrival in/i, '').trim().slice(0, 18) : `Stop ${idx + 1}`),
          day: it.day || `Day ${idx + 1}`
        }));

    const basePrice = Number(activeProg.basePrice) || 750;
    const summerTriple = activeProg.pricingSeasons?.summer?.triple || Math.round(basePrice * 0.96);
    const summerDouble = activeProg.pricingSeasons?.summer?.double || basePrice;
    const summerSingle = activeProg.pricingSeasons?.summer?.single || Math.round(basePrice * 1.65);
    const winterTriple = activeProg.pricingSeasons?.winter?.triple || Math.round(basePrice * 1.15);
    const winterDouble = activeProg.pricingSeasons?.winter?.double || Math.round(basePrice * 1.18);
    const winterSingle = activeProg.pricingSeasons?.winter?.single || Math.round(basePrice * 1.9);

    const vesselPoster = safeBgCssImg(!heroVideo && rawHeroMedia ? rawHeroMedia : vessel.image, IMG.cruise);
    const curScope = getCurrentRouteScope();
    const cs = vessel.cruiseSections || {};

    // If admin switched this vessel page's type to a Standard Content Page ('standard')
    if (vessel.pageType === 'standard') {
      return `
        ${pageHero(`<span${liveTextAttr(`${vPath}.title`)}>${esc(vessel.title)}</span>`, `${esc(vessel.tier || '5-STAR')} ${isCruise ? 'NILE CRUISE' : 'DAHABIYA'}`, `<span${liveTextAttr(`${vPath}.sub`)}>${esc(vessel.sub)}</span>`, vesselPoster, heroVideo, { bgMediaPath: `${progPath}.heroVideo` })}
        ${liveActionBar(`تحرير الصفحة (وضع الصفحة العادية 📄): ${vessel.title}`, [
          { target: `set-page-type:${curScope}:cruise`, label: '🚢 تحويل إلى صفحة كروز متكاملة (Cruise Page)', primary: true },
          { target: `page-options:${curScope}`, label: '⚙ خيارات وبلوكات الصفحة' },
          { target: `vessel:${vessel.id}`, label: `✏ بيانات المركب (${cur}${vessel.basePrice || activeProg.basePrice})` }
        ])}
        ${renderTripGallery(vessel, vPath, isCruise ? 'NILE CRUISE PHOTO GALLERY' : 'DAHABIYA PHOTO GALLERY')}
        <section class="about-split wrap section-space" id="overview">
          <div class="about-image">${photo(vessel.image || IMG.cruise, vessel.title, '', false, `${vPath}.image`)}</div>
          <div>
            ${label(`5-STAR ${esc((vessel.tier || 'LUXURY').toUpperCase())} · ${esc(activeProg.duration || '')}`)}
            <h2${liveTextAttr(`${progPath}.title`, true)}>${esc(activeProg.title)}</h2>
            <p${liveTextAttr(`${progPath}.summary`)}>${esc(activeProg.summary)}</p>
            <div style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap">
              ${button('Plan & Book This Voyage', 'plan-your-journey', 'btn-gold')}
              ${button('Contact Our Concierge', 'contact', 'btn-outline')}
            </div>
          </div>
        </section>
        ${renderPageBlocksList(vessel.blocks || [], vPath, vessel.title, vessel.tier, vessel.image)}
      `;
    }

    return `
      <!-- CINEMATIC SILENT AUTOPLAY VIDEO HERO FOR THIS CRUISE & PROGRAM -->
      <section class="nct-hero ${heroVideo ? 'has-video' : ''}" style="--page-img:url('${vesselPoster}')"${liveBgMediaAttr(`${progPath}.heroVideo`, rawHeroMedia)}>
        ${heroVideo ? renderHeroVideoBg(heroVideo, vesselPoster) : ''}
        <div class="nct-hero-shade"></div>
        <div class="wrap nct-hero-inner">
          <div class="breadcrumb">
            <a href="${p('')}">Home</a><span>/</span>
            <a href="${p(back)}">${isCruise ? 'Nile Cruises' : 'Dahabiyas'}</a><span>/</span>
            ${esc(vessel.title)}
          </div>
          <div class="nct-hero-badges">
            <span class="nct-badge-gold">★★★★★ 5-Star <nt-tx${liveTextAttr(`${vPath}.tier`)}>${esc(vessel.tier)}</nt-tx> ${isCruise ? 'Nile Cruise' : 'Dahabiya'}</span>
            <span class="nct-badge-glass">⏱ <nt-tx${liveTextAttr(`${progPath}.duration`)}>${esc(activeProg.duration)}</nt-tx></span>
            <span class="nct-badge-glass">📍 <nt-tx${liveTextAttr(`${progPath}.route`)}>${esc(activeProg.route)}</nt-tx></span>
            <span class="nct-badge-glass">🔇 Autoplay HD Cruise Preview</span>
          </div>
          <h1><span${liveTextAttr(`${vPath}.title`)}>${esc(vessel.title)}</span></h1>
          <p class="nct-hero-sub"><span${liveTextAttr(`${progPath}.title`)}>${esc(activeProg.title)}</span> — <span${liveTextAttr(`${vPath}.sub`)}>${esc(vessel.sub)}</span></p>
        </div>
      </section>
      ${liveActionBar(`تحرير مباشر (صفحة كروز 🚢): ${vessel.title}`, [
        { target: `vessel:${vessel.id}`, label: `✏ تعديل المركب & السعر الأساسي (${cur}${vessel.basePrice || activeProg.basePrice})`, primary: true },
        { target: `program:${vessel.id}:${activeProg.id}`, label: `✏ تعديل البرنامج (${activeProg.tabLabel || activeProg.nights + 'N'})` },
        { target: `page-options:${curScope}`, label: '⚙ نوع وخيارات الصفحة (🚢 كروز ⇄ 📄 عادية)' },
        { target: `create:program:${vessel.id}`, label: '+ إضافة برنامج جديد' }
      ])}

      ${renderTripGallery(vessel, vPath, isCruise ? 'NILE CRUISE PHOTO GALLERY' : 'DAHABIYA PHOTO GALLERY')}

      <!-- STICKY SECTION JUMP BAR (like nilecruisetrips.com) -->
      ${cs.subnav !== false ? `<nav class="nct-subnav" aria-label="Cruise sections">` : `<nav class="nct-subnav" aria-label="Cruise sections" hidden>`}
        <div class="wrap nct-subnav-inner">
          <a href="#overview" class="nct-sublink" data-scroll-to="overview">Overview</a>
          <a href="#itinerary" class="nct-sublink active" data-scroll-to="itinerary">The Journey (Itinerary)</a>
          <a href="#facilities" class="nct-sublink" data-scroll-to="facilities">Cruise Facilities</a>
          <a href="#sightseeing" class="nct-sublink" data-scroll-to="sightseeing">Sightseeing with Tour Guide</a>
          <a href="#pricing" class="nct-sublink" data-scroll-to="pricing">Pricing & Cabins</a>
          <a href="#included" class="nct-sublink" data-scroll-to="included">What's Included</a>
          <a href="#booking-form-anchor" class="nct-sublink nct-sublink-cta" data-scroll-to="booking-form-anchor">Customize & Book Now ↗</a>
        </div>
      </nav>

      <!-- MAIN TWO-COLUMN NCT LAYOUT -->
      <section class="wrap nct-layout" id="program-workspace"
        data-base-price="${basePrice}"
        data-summer-double="${summerDouble}"
        data-winter-double="${winterDouble}"
        data-summer-triple="${summerTriple}"
        data-winter-triple="${winterTriple}"
        data-summer-single="${summerSingle}"
        data-winter-single="${winterSingle}"
        data-active-season="summer"
        data-currency="${esc(cur)}">
        <!-- LEFT MAIN ARTICLE -->
        <article class="nct-main">

          <!-- 1. ABOUT & 4 ICON HIGHLIGHTS -->
          <section class="nct-sect" id="overview">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>About <nt-tx${liveTextAttr(`${vPath}.title`)}>${esc(vessel.title)}</nt-tx></h2>
            <div class="nct-prose">
              <p${liveTextAttr(`${progPath}.summary`)}>${esc(activeProg.summary)}</p>
              <p>Onboard <strong>${esc(vessel.title)}</strong>, panoramic river-view cabins, a sun deck and swimming pool, a panoramic lounge bar, spa & massage services, and a full-board restaurant serving Egyptian and international cuisine create a seamless setting between Luxor and Aswan. Every program includes a licensed Egyptologist tour guide and private air-conditioned shore transfers.</p>
            </div>

            <div class="nct-highlights">
              <div class="nct-hl">
                <div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg></div>
                <b>Egyptologist</b>
                <small>Guide on board</small>
              </div>
              <div class="nct-hl">
                <div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 13h18M5 13 7 5h10l2 8M7 18h.01M17 18h.01"/></svg></div>
                <b>Full Board</b>
                <small>All meals included</small>
              </div>
              <div class="nct-hl">
                <div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg></div>
                <b>Luxor ↔ Aswan</b>
                <small>Scenic sailing</small>
              </div>
              <div class="nct-hl">
                <div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 3 7v6c0 5 3.8 8.4 9 9 5.2-.6 9-4 9-9V7z"/><path d="m9 12 2 2 4-4"/></svg></div>
                <b>Free WiFi</b>
                <small>On board</small>
              </div>
            </div>
          </section>

          <!-- 2. THE JOURNEY / ITINERARY (with nilecruisetrips.com Tabs + Route Map + Day Cards) -->
          <section class="nct-sect" id="itinerary">
            <div class="nct-sect-head-row">
              <h2 class="nct-sect-h"><span class="nct-bar"></span>The Journey — Choose Your Program</h2>
              <span class="nct-dep-pill">🗓 <nt-tx${liveTextAttr(`${progPath}.departureDays`)}>${esc(activeProg.departureDays || 'Weekly & Private Departures')}</nt-tx></span>
            </div>

            <!-- Journey Program Tabs (3 Nights / 4 Nights / 7 Nights / Custom) -->
            <div class="nct-jtabs" role="tablist" aria-label="Choose Sailing Program">
              ${programs.map((prog, idx) => {
                const isAct = prog.id === activeProg.id;
                const tabTitle = prog.tabLabel || `${prog.nights} Nights`;
                const tabSub = prog.tabSub || prog.route;
                const tp = `${vPath}.programs[id=${prog.id}]`;
                return `
                  <button type="button" class="nct-jtab ${isAct ? 'active' : ''}" data-prog-switch="${esc(prog.slug)}" role="tab" aria-selected="${isAct}"${liveListAttr(`${vPath}.programs`, 'id:' + prog.id, 'برنامج كروز', { preview: tabTitle })}>
                    <span${liveTextAttr(`${tp}.${prog.tabLabel !== undefined ? 'tabLabel' : 'duration'}`)}>${esc(tabTitle)}</span>
                    <small${liveTextAttr(`${tp}.${prog.tabSub !== undefined ? 'tabSub' : 'route'}`)}>${esc(tabSub)}</small>
                    <em class="nct-jtab-price">From ${cur}<span${liveTextAttr(`${tp}.basePrice`)}>${prog.basePrice}</span> pp</em>
                  </button>
                `;
              }).join('')}
            </div>

            <!-- Interactive Route Map Stops -->
            <div class="nct-route-map">
              <div class="nct-route-stops">
                <div class="nct-route-line"></div>
                ${routeStops.map((rs, idx) => `
                  <button type="button" class="nct-rstop ${idx === 0 ? 'on' : ''}" data-day-jump="${idx}"${hasRouteStops ? liveListAttr(`${progPath}.routeStops`, 'idx:' + idx, 'محطة خط سير', { preview: rs.stop }) : ''}>
                    <span class="nct-rs-dot"></span>
                    <span class="nct-rs-name"${hasRouteStops ? liveTextAttr(`${progPath}.routeStops.${idx}.stop`) : ''}>${esc(rs.stop)}</span>
                    <span class="nct-rs-day"${hasRouteStops ? liveTextAttr(`${progPath}.routeStops.${idx}.day`) : ''}>${esc(rs.day)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- Day-by-Day Cards -->
            <div class="nct-days">
              ${(activeProg.itinerary || []).map((item, idx) => {
                const dayNum = String(item.day || '').replace(/[^0-9]/g, '') || (idx + 1);
                const meals = item.meals || (idx === 0 ? 'Lunch · Dinner' : idx === (activeProg.itinerary.length - 1) ? 'Breakfast' : 'Breakfast · Lunch · Dinner');
                const dayPath = `${progPath}.itinerary.${idx}`;
                return `
                  <article class="nct-daycard ${idx === 0 ? 'hot' : ''}" id="nct-day-${idx}"${liveListAttr(`${progPath}.itinerary`, 'idx:' + idx, 'بطاقة يوم برنامج', { preview: item.title })}>
                    <div class="nct-dc-num">
                      <small>Day</small>
                      <b>${esc(dayNum)}</b>
                    </div>
                    <div class="nct-dc-body">
                      <h4${liveTextAttr(`${dayPath}.title`)}>${esc(item.title)}</h4>
                      <div class="nct-dc-text">
                        <p${liveTextAttr(`${dayPath}.desc`)}>${esc(item.desc)}</p>
                      </div>
                      <div class="nct-dc-meals-row">
                        <span class="nct-dc-meals">
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 2v7c0 1.1.9 2 2 2s2-.9 2-2V2M5 2v9m6-9v20m4-12c0-3 1-5 3-5v17"/></svg>
                          <nt-tx${liveTextAttr(`${dayPath}.meals`)}>${esc(meals)}</nt-tx>
                        </span>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
            ${liveListAddBtn(`${progPath}.itinerary`, 'يوم في البرنامج')}
          </section>

          <!-- 3. CRUISE FACILITIES (Mandatory in every program) -->
          <section class="nct-sect" id="facilities">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Cruise Facilities & Onboard Amenities</h2>
            <p class="nct-sect-sub">Every program aboard <strong>${esc(vessel.title)}</strong> includes full access to our 5-star onboard facilities and cabin amenities:</p>
            <ul class="nct-facs">
              ${facilities.map((fac, idx) => `
                <li${liveListAttr(facBase, 'idx:' + idx, 'مرفق كروز', { fallbackKey: facFallbackKey, preview: fac })}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg>
                  <span${liveTextAttr(`${facBase}.${idx}`)}>${esc(fac)}</span>
                </li>
              `).join('')}
            </ul>
            ${liveListAddBtn(facBase, 'مرفق كروز', facFallbackKey)}
          </section>

          <!-- 4. SIGHTSEEING WITH TOUR GUIDE — CAN ADD TO YOUR JOURNEY (Mandatory in every program) -->
          <section class="nct-sect" id="sightseeing">
            <div class="nct-sect-head-row">
              <div>
                <h2 class="nct-sect-h"><span class="nct-bar"></span>Sightseeing with Tour Guide — Can Add to Your Journey</h2>
                <p class="nct-sect-sub">Main places to visit during your Nile cruise between Luxor, Esna, Edfu, Kom Ombo, Aswan, Abu Simbel and Nubia. Click <strong>"+ Add to Journey"</strong> to attach any guided tour to your reservation, or click <strong>"See More"</strong> to view the full monument & excursion page in <em>Beyond the Nile → Nubian and the Nile</em>.</p>
              </div>
              <a href="${p('beyond-the-nile/nubian-and-the-nile')}" class="button btn-outline" style="white-space:nowrap">Open Nubian & the Nile Hub ↗</a>
            </div>

            <!-- Filter Pills by Location -->
            <div class="sight-filter-pills" id="prog-sight-filters">
              <button type="button" class="sight-pill active" data-sight-loc="all">All 15 Places (${sightseeingPlaces.length})</button>
              <button type="button" class="sight-pill" data-sight-loc="Luxor – East Bank">Luxor – East Bank</button>
              <button type="button" class="sight-pill" data-sight-loc="Luxor – West Bank">Luxor – West Bank</button>
              <button type="button" class="sight-pill" data-sight-loc="Luxor – North">Dendera & Abydos</button>
              <button type="button" class="sight-pill" data-sight-loc="Esna,Edfu,Kom Ombo">Esna · Edfu · Kom Ombo</button>
              <button type="button" class="sight-pill" data-sight-loc="Aswan,Aswan – Abu Simbel,Aswan Nuba">Aswan · Abu Simbel · Nubia</button>
            </div>

            <div class="sight-cards-grid prog-sight-grid" id="prog-sight-grid">
              ${sightseeingPlaces.map(pl => renderSightseeingCard(pl, { showAddToggle: true, pageScoped: true })).join('')}
            </div>
          </section>

          <!-- 5. PRICING & SEASONAL CABIN CARDS (like nilecruisetrips.com) -->
          <section class="nct-sect" id="pricing">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Pricing — <nt-tx${liveTextAttr(`${progPath}.title`)}>${esc(activeProg.title)}</nt-tx></h2>
            <div class="nct-price-ctrl">
              <span class="nct-seg-label">Season</span>
              <div class="nct-seg" id="nct-seg-season">
                <button type="button" class="on" data-season="summer">May – Aug (Summer)</button>
                <button type="button" class="" data-season="winter">Sep – Apr (Peak Season)</button>
              </div>
              <span class="nct-seg-label" style="margin-left:auto">Program Duration</span>
              <div class="nct-seg">
                ${programs.map(pr => `
                  <button type="button" class="${pr.id === activeProg.id ? 'on' : ''}" data-prog-switch="${esc(pr.slug)}">${esc(pr.tabLabel || pr.nights + ' Nights')}</button>
                `).join('')}
              </div>
            </div>

            <div class="nct-pcards">
              <div class="nct-pcard" data-select-cabin="Triple Cabin" role="button" tabindex="0" aria-label="Select Triple Cabin">
                <div class="nct-pc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h18v10H3zM3 11h18M7 7V5h10v2"/></svg></div>
                <h4>Triple Cabin</h4>
                <div class="nct-pc-sub">3 persons sharing</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="triple" data-prog-path="${esc(progPath)}" data-summer="${summerTriple}" data-winter="${winterTriple}"${liveTextAttr(`${progPath}.pricingSeasons.summer.triple`)}>${summerTriple}</span><span> /pp</span></div>
                <div class="nct-pc-note">per person, full board</div>
              </div>
              <div class="nct-pcard pop is-selected" data-select-cabin="Double Cabin" role="button" tabindex="0" aria-label="Select Double Cabin">
                <span class="nct-pop-tag">MOST POPULAR</span>
                <div class="nct-pc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h18v10H3zM3 11h18"/></svg></div>
                <h4>Double Cabin</h4>
                <div class="nct-pc-sub">2 persons sharing</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="double" data-prog-path="${esc(progPath)}" data-summer="${summerDouble}" data-winter="${winterDouble}"${liveTextAttr(`${progPath}.pricingSeasons.summer.double`)}>${summerDouble}</span><span> /pp</span></div>
                <div class="nct-pc-note">most chosen by couples</div>
              </div>
              <div class="nct-pcard" data-select-cabin="Single Cabin" role="button" tabindex="0" aria-label="Select Single Cabin">
                <div class="nct-pc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16v10H4zM4 11h16"/></svg></div>
                <h4>Single Cabin</h4>
                <div class="nct-pc-sub">Private occupancy</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="single" data-prog-path="${esc(progPath)}" data-summer="${summerSingle}" data-winter="${winterSingle}"${liveTextAttr(`${progPath}.pricingSeasons.summer.single`)}>${summerSingle}</span><span> /pp</span></div>
                <div class="nct-pc-note">sole-use supplement included</div>
              </div>
            </div>
          </section>

          <!-- 6. WHAT'S INCLUDED / NOT INCLUDED & PRICE POLICY -->
          <section class="nct-sect" id="included">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>What’s Included</h2>
            <div class="nct-ie-grid">
              <div class="nct-ie-card inc">
                <h3>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-5"/></svg>
                  Included in Program
                </h3>
                <ul>
                  ${(activeProg.included || []).map((inc, idx) => `
                    <li${liveListAttr(`${progPath}.included`, 'idx:' + idx, 'بند مشمول', { preview: inc })}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span${liveTextAttr(`${progPath}.included.${idx}`)}>${esc(inc)}</span></li>
                  `).join('')}
                </ul>
                ${liveListAddBtn(`${progPath}.included`, 'بند مشمول')}
              </div>
              <div class="nct-ie-card exc">
                <h3>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>
                  Not Included (Can Add Above)
                </h3>
                <ul>
                  ${(activeProg.excluded || []).map((exc, idx) => `
                    <li${liveListAttr(`${progPath}.excluded`, 'idx:' + idx, 'بند غير مشمول', { preview: exc })}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6 6 18"/></svg><span${liveTextAttr(`${progPath}.excluded.${idx}`)}>${esc(exc)}</span></li>
                  `).join('')}
                </ul>
                ${liveListAddBtn(`${progPath}.excluded`, 'بند غير مشمول')}
              </div>
            </div>
          </section>

          <section class="nct-sect" id="policy">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Price & Children Policy</h2>
            <details class="nct-pol" open>
              <summary>Rates, Children Discounts & Peak Periods</summary>
              <div class="nct-pol-body">
                <ul>
                  <li>Prices are quoted in <strong>${esc(st.settings?.currency || 'USD')}</strong> per person and valid through 2026 / 2027 (except Christmas, New Year & Easter peak supplements).</li>
                  <li><strong>Children Policy:</strong> Ages 0–5.99 Free of charge · Ages 6–11.99 enjoy 50% of the adult rate when sharing parents' cabin · 12+ years charged as adult.</li>
                  <li><strong>Flexible Cancellation:</strong> Full refund if an official travel warning is issued; flexible date changes up to 30 days prior to sailing.</li>
                </ul>
              </div>
            </details>
          </section>

          <!-- 7. FULL INTERNATIONAL GUEST BOOKING & ADD-ONS CUSTOMIZER FORM -->
          <section class="nct-sect foreign-booking-section" id="booking-form-anchor">
            <div class="fb-header">
              ${label('INTERNATIONAL GUEST RESERVATION & ADD-ONS')}
              <h3>Book <em><nt-tx${liveTextAttr(`${progPath}.title`)}>${esc(activeProg.title)}</nt-tx></em> & Customize Your Journey</h3>
              <p>Complete your foreign traveller details below. Any <strong>Sightseeing with Tour Guide</strong> tours you ticked above, plus any <strong>Other Program Extensions</strong> selected below, are automatically calculated into your package.</p>
            </div>

            <form id="program-booking-form" method="POST" action="#/submit-booking" novalidate>
              <input type="hidden" name="vesselSlug" value="${esc(vessel.slug)}">
              <input type="hidden" name="vesselTitle" value="${esc(vessel.title)}">
              <input type="hidden" name="programId" value="${esc(activeProg.id)}">
              <input type="hidden" name="programSlug" value="${esc(activeProg.slug)}">
              <input type="hidden" name="programTitle" value="${esc(activeProg.title)}">

              <!-- STEP 01: CABIN & DATES -->
              <fieldset class="fb-fieldset">
                <legend><span>01</span> Select Cabin Category, Sailing Date & Travellers</legend>
                <div class="cabin-selector-grid">
                  ${cabins.map((cb, idx) => `
                    <label class="cabin-radio-card" for="cabin-${esc(cb.id || idx)}"${liveListAttr(`${progPath}.cabins`, 'idx:' + idx, 'فئة كابينة', { fallbackKey: hasProgCabins ? '' : 'cabins', basePrice: activeProg.basePrice, preview: cb.name })}>
                      <input type="radio" id="cabin-${esc(cb.id || idx)}" name="cabinName" value="${esc(cb.name)}" data-cabin-delta="${Number(cb.priceDelta) || 0}" ${idx === 1 || (idx === 0 && cabins.length === 1) ? 'checked' : ''}>
                      <div class="cabin-card-top">
                        <strong${liveTextAttr(`${progPath}.cabins.${idx}.name`)}>${esc(cb.name)}</strong>
                        <span class="cabin-price-tag">${Number(cb.priceDelta) > 0 ? `+${cur}<span${liveTextAttr(`${progPath}.cabins.${idx}.priceDelta`)}>${cb.priceDelta}</span> pp` : Number(cb.priceDelta) < 0 ? `${cur}<span${liveTextAttr(`${progPath}.cabins.${idx}.priceDelta`)}>${cb.priceDelta}</span> pp` : `Standard (${cur}<span${liveTextAttr(`${progPath}.basePrice`)}>${basePrice}</span> pp)`}</span>
                      </div>
                      <small${liveTextAttr(`${progPath}.cabins.${idx}.desc`)}>${esc(cb.desc || '')}</small>
                    </label>
                  `).join('')}
                </div>
                ${liveListAddBtn(`${progPath}.cabins`, 'فئة كابينة', hasProgCabins ? '' : 'cabins', activeProg.basePrice)}

                <div class="three-fields" style="margin-top:20px">
                  <div class="field-group">
                    <label for="bf-checkin">Preferred Check-in Date *</label>
                    <input type="date" id="bf-checkin" name="checkInDate" required>
                  </div>
                  <div class="field-group">
                    <label for="bf-flex">Date Flexibility</label>
                    <select id="bf-flex" name="dateFlexibility">
                      <option value="Exact dates">Exact dates required</option>
                      <option value="Flexible (±3 days)" selected>Flexible (±3 days)</option>
                      <option value="Flexible within month">Flexible within month</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-bed">Cabin Bed Arrangement</label>
                    <select id="bf-bed" name="bedConfig">
                      <option value="King / Double Bed">King / Large Double Bed</option>
                      <option value="Twin Beds (2 Separate Beds)">Twin Beds (2 Separate Beds)</option>
                      <option value="Triple Cabin">Triple Cabin (3 Beds)</option>
                      <option value="Connecting / Multiple Cabins">Multiple Cabins</option>
                    </select>
                  </div>
                </div>

                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-adults">Adults (12+ yrs) *</label>
                    <select id="bf-adults" name="adults">
                      ${[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map(n => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} Adult${n > 1 ? 's' : ''}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-children">Children (6–11 yrs · 50% rate)</label>
                    <select id="bf-children" name="children">
                      ${[0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n} ${n === 1 ? 'Child' : 'Children'}</option>`).join('')}
                    </select>
                  </div>
                </div>
              </fieldset>

              <!-- STEP 02: ADD-ONS & OTHER PROGRAMS -->
              <fieldset class="fb-fieldset">
                <legend><span>02</span> Add Other Programs & VIP Extensions</legend>
                <p class="fieldset-intro">Attach pre/post-cruise programs (Cairo & Pyramids, Red Sea, White Desert, Linked Cruise Programs) or VIP services to your journey:</p>

                ${programExtensions.length ? `
                  <div class="addon-group-heading">
                    <span>✦ OTHER PROGRAMS (PRE / POST-CRUISE EXTENSIONS)</span>
                    <small>Combine your cruise with Cairo, Red Sea, Desert or another program</small>
                  </div>
                  <div class="addons-checkbox-grid">
                    ${programExtensions.map(ad => `
                      <label class="addon-select-card" for="addon-chk-${esc(ad.id)}">
                        <input type="checkbox" id="addon-chk-${esc(ad.id)}" name="addons" value="${esc(ad.id)}" data-addon-title="${esc(ad.title)}" data-addon-price="${ad.price}" data-addon-unit="${esc(ad.priceUnit)}">
                        <div class="addon-card-photo">${photo(ad.image, ad.title)}<span class="addon-dur-badge">${esc(ad.duration)}</span></div>
                        <div class="addon-card-info">
                          <div class="addon-card-top">
                            <span class="addon-cat">${esc(ad.category)}</span>
                            <strong class="addon-price">+${cur}${ad.price} <small>${esc(ad.priceUnit)}</small></strong>
                          </div>
                          <h4>${esc(ad.title)}</h4>
                          <p>${esc(ad.summary)}</p>
                          <span class="addon-check-indicator"><i class="chk-box"></i> Add this program to my journey</span>
                        </div>
                      </label>
                    `).join('')}
                  </div>
                ` : ''}

                ${excursionsAndVip.length ? `
                  <div class="addon-group-heading" style="margin-top:24px">
                    <span>✦ VIP SERVICES & SIGNATURE UPGRADES</span>
                    <small>Flights, balloons & fast-track airport concierge</small>
                  </div>
                  <div class="addons-checkbox-grid">
                    ${excursionsAndVip.map(ad => `
                      <label class="addon-select-card" for="addon-chk-${esc(ad.id)}">
                        <input type="checkbox" id="addon-chk-${esc(ad.id)}" name="addons" value="${esc(ad.id)}" data-addon-title="${esc(ad.title)}" data-addon-price="${ad.price}" data-addon-unit="${esc(ad.priceUnit)}">
                        <div class="addon-card-photo">${photo(ad.image, ad.title)}<span class="addon-dur-badge">${esc(ad.duration)}</span></div>
                        <div class="addon-card-info">
                          <div class="addon-card-top">
                            <span class="addon-cat">${esc(ad.category)}</span>
                            <strong class="addon-price">+${cur}${ad.price} <small>${esc(ad.priceUnit)}</small></strong>
                          </div>
                          <h4>${esc(ad.title)}</h4>
                          <p>${esc(ad.summary)}</p>
                          <span class="addon-check-indicator"><i class="chk-box"></i> Add to my booking</span>
                        </div>
                      </label>
                    `).join('')}
                  </div>
                ` : ''}
              </fieldset>

              <!-- STEP 03: FOREIGN GUEST DETAILS -->
              <fieldset class="fb-fieldset">
                <legend><span>03</span> International Traveller Details</legend>
                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-name">Full Name (as on Passport) *</label>
                    <input type="text" id="bf-name" name="clientName" autocomplete="name" required placeholder="e.g. Charlotte Vance">
                  </div>
                  <div class="field-group">
                    <label for="bf-email">Email Address *</label>
                    <input type="email" id="bf-email" name="clientEmail" autocomplete="email" required placeholder="you@example.com">
                  </div>
                </div>

                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-phone">WhatsApp / Phone Number (with Country Code) *</label>
                    <div class="nct-phone-combo">
                      <select id="bf-dial-code" name="dialCode" aria-label="Country Dialing Code">
                        ${DIAL_CODES.map(([code, lbl]) => `<option value="${code}">${lbl}</option>`).join('')}
                      </select>
                      <input type="tel" id="bf-phone" name="clientPhone" autocomplete="tel" required placeholder="7700 900077">
                    </div>
                  </div>
                  <div class="field-group">
                    <label for="bf-country">Nationality / Country of Residence *</label>
                    <input type="text" id="bf-country" name="nationality" list="world-countries-list" autocomplete="country-name" required placeholder="Select or type your country...">
                    <datalist id="world-countries-list">
                      ${WORLD_COUNTRIES.map(c => `<option value="${c}"></option>`).join('')}
                    </datalist>
                  </div>
                </div>

                <div class="three-fields">
                  <div class="field-group">
                    <label for="bf-passport">Passport & Egypt Entry Visa</label>
                    <select id="bf-passport" name="passportReady">
                      <option value="Valid Passport (>6 months)">Passport valid (>6 months)</option>
                      <option value="Need Egypt Visa on Arrival Assist">Need Visa on Arrival assistance</option>
                      <option value="Applying for Egypt e-Visa">Applying for Egypt e-Visa</option>
                      <option value="Passport renewal in progress">Passport renewal in progress</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-dietary">Dietary Requirements</label>
                    <select id="bf-dietary" name="dietary">
                      <option value="No restrictions">No dietary restrictions</option>
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Vegan">Vegan</option>
                      <option value="Gluten-Free / Celiac">Gluten-Free / Celiac</option>
                      <option value="Dairy-Free">Dairy-Free</option>
                      <option value="Nut / Shellfish Allergy">Nut / Shellfish Allergy</option>
                      <option value="Halal">Halal</option>
                      <option value="Kosher">Kosher</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-occasion">Tour Guide Language & Occasion</label>
                    <select id="bf-occasion" name="occasion">
                      <option value="English-Speaking Egyptologist Guide">English-Speaking Egyptologist Guide</option>
                      <option value="German-Speaking Egyptologist Guide">German-Speaking Egyptologist Guide</option>
                      <option value="French-Speaking Egyptologist Guide">French-Speaking Egyptologist Guide</option>
                      <option value="Spanish-Speaking Egyptologist Guide">Spanish-Speaking Egyptologist Guide</option>
                      <option value="Italian-Speaking Egyptologist Guide">Italian-Speaking Egyptologist Guide</option>
                      <option value="Honeymoon / Anniversary Celebration">Honeymoon / Anniversary Celebration</option>
                    </select>
                  </div>
                </div>

                <div class="field-group">
                  <label for="bf-transfer">Arrival & Airport Pickup Preference</label>
                  <select id="bf-transfer" name="flightTransfer">
                    <option value="Yes — Arrange complimentary private airport pickup">Yes — Arrange private airport / station pickup upon arrival</option>
                    <option value="Already in Egypt — Pickup from my hotel in Luxor/Aswan">Already in Egypt — Pick me up from my hotel</option>
                    <option value="Need Domestic Flights from Cairo included">Include Domestic Flights from/to Cairo</option>
                  </select>
                </div>

                <div class="field-group">
                  <label for="bf-notes">Special Requests or Questions for Your Travel Designer</label>
                  <textarea id="bf-notes" name="notes" rows="3" placeholder="Share flight details, children's ages, mobility preferences or custom sightseeing wishes..."></textarea>
                </div>

                <label class="check-field" for="bf-consent">
                  <input type="checkbox" id="bf-consent" name="consent" required checked>
                  <span>I agree to receive my tailored itinerary and booking confirmation via Email & WhatsApp. No immediate online payment is charged. *</span>
                </label>

                <div id="bf-error-msg" class="planner-error" role="alert" aria-live="polite"></div>

                <div class="bf-submit-bar">
                  <div class="bf-submit-total">
                    <span>ESTIMATED TOTAL PACKAGE</span>
                    <strong id="bf-inline-total">${cur}${(basePrice * 2).toLocaleString()}</strong>
                    <small id="bf-inline-sub">For 2 Adults · All taxes & transfers included</small>
                  </div>
                  <button type="submit" id="bf-submit-btn" class="button btn-gold">
                    Send Booking Inquiry <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </fieldset>
            </form>
            <div id="bf-success-box" hidden></div>
          </section>

        </article>

        <!-- RIGHT STICKY BOOKING & LIVE SUMMARY SIDEBAR (like nilecruisetrips.com) -->
        <aside class="nct-aside-sticky">
          <div class="nct-bookcard" id="live-price-card" aria-live="polite">
            <div class="nct-bc-top">
              <div class="nct-bc-top-row">
                <div class="nct-bc-from" id="bc-top-label">LIVE PACKAGE PRICE</div>
                <span class="nct-bc-season-pill" id="bc-season-pill">May – Aug</span>
              </div>
              <div class="nct-bc-price" id="bc-top-price">${cur}${(basePrice * 2).toLocaleString()} <span>total · ${cur}${basePrice}/pp</span></div>
              <div class="nct-bc-breakdown-mini" id="bc-top-breakdown" data-vessel-label="${isCruise ? 'Cruise' : 'Dahabiya'}">${isCruise ? 'Cruise' : 'Dahabiya'} ${cur}${(basePrice * 2).toLocaleString()} · 0 Extras Added</div>
              <div class="nct-bc-rate"><span class="stars">★★★★★</span> Rated 5.0 · Private Egyptologist Included</div>
            </div>

            <div class="nct-bc-body">
              <div class="nct-bc-prog-box">
                <small>ACTIVE PROGRAM</small>
                <strong id="sum-prog-title">${esc(activeProg.title)}</strong>
                <span>${esc(activeProg.duration)} · ${esc(activeProg.route)}</span>
              </div>

              <!-- Quick Program Switcher in Sidebar -->
              <div class="nct-bc-prog-pills">
                ${programs.map(pr => `
                  <button type="button" class="${pr.id === activeProg.id ? 'active' : ''}" data-prog-switch="${esc(pr.slug)}">
                    ${esc(pr.tabLabel || pr.nights + 'N')}
                  </button>
                `).join('')}
              </div>

              <dl class="live-summary-dl">
                <div><dt>Season</dt><dd id="sum-season-name">May – Aug (Summer)</dd></div>
                <div><dt>Cabin</dt><dd id="sum-cabin-name">Double Cabin</dd></div>
                <div><dt>Travellers</dt><dd id="sum-guests">2 Adults</dd></div>
                <div><dt>${isCruise ? 'Cruise' : 'Dahabiya'} Only</dt><dd id="sum-base-calc">${cur}${basePrice} × 2 = ${cur}${(basePrice * 2).toLocaleString()}</dd></div>
              </dl>

              <div class="sum-addons-box">
                <div class="sum-addons-head">
                  <span class="sum-addons-label">ADDED SIGHTSEEING & EXTENSIONS (<strong id="sum-extras-count">0</strong>):</span>
                  <strong class="sum-extras-sub" id="sum-extras-subtotal">${cur}0</strong>
                </div>
                <ul id="sum-addons-list">
                  <li class="empty-addon-note">Tick any Sightseeing Tour or Program Add-on on the left to add it to your journey.</li>
                </ul>
              </div>

              <div class="sum-total-band">
                <span>ESTIMATED TOTAL</span>
                <strong id="sum-grand-total">${cur}${(basePrice * 2).toLocaleString()}</strong>
              </div>

              <a href="#booking-form-anchor" class="button btn-gold nct-bc-btn" data-scroll-to="booking-form-anchor">
                Complete Booking Form <span>↓</span>
              </a>
              <a href="#sightseeing" class="button btn-outline nct-bc-btn-sec" data-scroll-to="sightseeing">
                + Add Guided Sightseeing
              </a>

              <div class="nct-bc-trust">
                <span>✓ Free cancellation up to 45 days</span>
                <span>✓ Licensed private Egyptologist</span>
                <span>✓ 24/7 WhatsApp concierge support</span>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <section class="wrap related-section">
        ${sectionTitle('CONTINUE EXPLORING', 'Other ways to <em>sail the Nile.</em>')}
        <div class="card-grid three">
          ${list.filter(i => i.slug !== slug && i.enabled !== false).slice(0, 3).map(i => miniCard(i, type, false, { pageScoped: true })).join('')}
        </div>
      </section>
    `;
  }

  // Dedicated Page: Beyond the Nile -> "Nubian and the Nile" Hub + Individual Sightseeing Excursion Detail Page
  function nubianAndTheNilePage(placeSlug = '') {
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    const places = (st.sightseeingPlaces || []).filter(p => p.enabled !== false);

    // If a specific sightseeing place slug is requested (when customer clicks "See More")
    if (placeSlug) {
      const place = places.find(pl => pl.slug === placeSlug || pl.id === placeSlug);
      if (!place) return notfound();

      const otherPlaces = places.filter(pl => pl.slug !== place.slug);
      const allCruises = (st.cruises || []).filter(c => c.enabled !== false).slice(0, 3);

      const sightHeroPoster = safeBgCssImg(place.image, IMG.temple);
      const sightHeroVid = isVideoMediaUrl(place.image) ? place.image : (V + 'hero-dahabiya-2.mp4');
      return `
        <section class="nct-hero has-video" style="--page-img:url('${sightHeroPoster}')"${liveBgMediaAttr(`sightseeingPlaces[id=${place.id}].image`, place.image)}>
          ${renderHeroVideoBg(sightHeroVid, sightHeroPoster)}
          <div class="nct-hero-shade"></div>
          <div class="wrap nct-hero-inner">
            <div class="breadcrumb">
              <a href="${p('')}">Home</a><span>/</span>
              <a href="${p('beyond-the-nile')}">Beyond the Nile</a><span>/</span>
              <a href="${p('beyond-the-nile/nubian-and-the-nile')}">Nubian and the Nile</a><span>/</span>
              ${esc(place.title)}
            </div>
            <div class="nct-hero-badges">
              <span class="nct-badge-gold">📍 <nt-tx${liveTextAttr(`sightseeingPlaces[id=${place.id}].location`)}>${esc(place.location)}</nt-tx></span>
              <span class="nct-badge-glass">⏱ <nt-tx${liveTextAttr(`sightseeingPlaces[id=${place.id}].duration`)}>${esc(place.duration || 'Half Day Guided Tour')}</nt-tx></span>
              <span class="nct-badge-glass">🏛 Private Egyptologist Included</span>
            </div>
            <h1><span${liveTextAttr(`sightseeingPlaces[id=${place.id}].title`)}>${esc(place.title)}</span></h1>
            <p class="nct-hero-sub"${liveTextAttr(`sightseeingPlaces[id=${place.id}].highlights`)}>${esc(place.highlights)}</p>
          </div>
        </section>
        ${liveActionBar(`تحرير المزار: ${place.title}`, [
          { target: `sight:${place.id}`, label: '✏ تعديل تفاصيل وسعر وصورة المزار', primary: true },
          { target: 'create:sight', label: '+ إضافة مزار جديد' }
        ])}

        <section class="wrap nct-layout" style="padding-top:48px">
          <article class="nct-main">
            <div class="sight-detail-cover">
              ${photo(place.image, place.title, '', false, `sightseeingPlaces[id=${place.id}].image`)}
              <div class="sight-detail-price-pill">
                <small>GUIDED EXCURSION PRICE</small>
                <strong>${cur}<span${liveTextAttr(`sightseeingPlaces[id=${place.id}].price`)}>${place.price}</span> <span>/ <nt-tx${liveTextAttr(`sightseeingPlaces[id=${place.id}].priceUnit`)}>${esc(place.priceUnit || 'per person')}</nt-tx></span></strong>
              </div>
            </div>

            <section class="nct-sect">
              <h2 class="nct-sect-h"><span class="nct-bar"></span>About This Sightseeing Excursion & Monument</h2>
              <div class="nct-prose">
                <p class="lead" style="font-size:18px;color:#173241;font-weight:500"${liveTextAttr(`sightseeingPlaces[id=${place.id}].highlights`)}>${esc(place.highlights)}</p>
                <p${liveTextAttr(`sightseeingPlaces[id=${place.id}].fullOverview`)}>${esc(place.fullOverview || place.shortDesc || place.highlights)}</p>
              </div>
            </section>

            <section class="nct-sect">
              <h2 class="nct-sect-h"><span class="nct-bar"></span>Guided Tour Itinerary & What You Will See</h2>
              <div class="nct-days">
                ${(place.itinerarySteps || [
                  `Pickup from your Nile cruise or hotel in ${place.location} by private air-conditioned vehicle.`,
                  `Guided exploration of ${place.title} with your licensed Egyptologist tour guide.`,
                  `Free time for photography and questions before returning comfortably to your cruise.`
                ]).map((step, i) => `
                  <article class="nct-daycard ${i === 0 ? 'hot' : ''}">
                    <div class="nct-dc-num"><small>Step</small><b>0${i + 1}</b></div>
                    <div class="nct-dc-body">
                      <div class="nct-dc-text"><p${Array.isArray(place.itinerarySteps) ? liveTextAttr(`sightseeingPlaces[id=${place.id}].itinerarySteps.${i}`) : ''}>${esc(step)}</p></div>
                    </div>
                  </article>
                `).join('')}
              </div>
            </section>

            <section class="nct-sect">
              <h2 class="nct-sect-h"><span class="nct-bar"></span>What’s Included in This Guided Visit</h2>
              <ul class="nct-facs">
                <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span>Private licensed Egyptologist tour guide in your chosen language</span></li>
                <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span>Official monument & temple entrance ticket to ${esc(place.title)}</span></li>
                <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span>Private air-conditioned transfer (and motorboat where applicable) from/to your Nile cruise</span></li>
                <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span>Complimentary chilled bottled mineral water & all local taxes</span></li>
              </ul>
            </section>

            <!-- Direct Booking / Add to Journey Form for this Sightseeing Excursion -->
            <section class="nct-sect foreign-booking-section" id="book-sightseeing">
              <div class="fb-header">
                ${label('BOOK THIS SIGHTSEEING TOUR OR ADD TO YOUR CRUISE')}
                <h3>Reserve <em>${esc(place.title)}</em> with Private Tour Guide</h3>
                <p>Book this guided sightseeing tour as a standalone excursion or attach it to your Nile Cruise program. You can also tick additional monuments below.</p>
              </div>

              <form id="sightseeing-booking-form" class="contact-form" style="padding:0;border:0;background:transparent">
                <input type="hidden" name="primaryPlaceTitle" value="${esc(place.title)}">
                <input type="hidden" name="primaryPlacePrice" value="${Number(place.price) || 55}">

                <div class="two-fields">
                  <label>Full Name (as on Passport) *<input type="text" name="clientName" required placeholder="Your full name"></label>
                  <label>Email Address *<input type="email" name="clientEmail" required placeholder="you@example.com"></label>
                </div>
                <div class="two-fields">
                  <label>WhatsApp / Phone (with Country Code) *<input type="tel" name="clientPhone" required placeholder="e.g. +44 7700 900077"></label>
                  <label>Nationality / Country *<input type="text" name="nationality" list="sight-countries" required placeholder="Your country"><datalist id="sight-countries">${WORLD_COUNTRIES.map(c => `<option value="${c}"></option>`).join('')}</datalist></label>
                </div>
                <div class="three-fields">
                  <label>Preferred Tour Date *<input type="date" name="checkInDate" required></label>
                  <label>Number of Guests<select name="adults" id="sight-guests">${[1,2,3,4,5,6,8,10].map(n => `<option value="${n}" ${n===2?'selected':''}>${n} Guest${n>1?'s':''}</option>`).join('')}</select></label>
                  <label>Preferred Guide Language<select name="guideLang"><option>English</option><option>German</option><option>French</option><option>Spanish</option><option>Italian</option></select></label>
                </div>
                <label>Combine with a Nile Cruise Program (Optional)
                  <select name="linkedCruise">
                    <option value="Standalone Sightseeing Excursion">Book as Standalone Guided Excursion (or add to existing booking)</option>
                    ${(st.cruises || []).map(c => `<option value="${esc(c.title)}">Add to ${esc(c.title)} (${c.nights} Nights)</option>`).join('')}
                    ${(st.dahabiyas || []).map(d => `<option value="${esc(d.title)}">Add to ${esc(d.title)} (${d.nights} Nights)</option>`).join('')}
                  </select>
                </label>

                <div style="margin:18px 0">
                  <strong style="display:block;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8c6839;margin-bottom:10px">+ ADD MORE SIGHTSEEING PLACES along the Nile:</strong>
                  <div class="planner-addons-mini">
                    ${otherPlaces.map(op => `
                      <label class="check-field">
                        <input type="checkbox" name="extraSightseeing" value="${esc(op.title)}" data-extra-price="${Number(op.price) || 0}">
                        <span><strong>${esc(op.title)}</strong> (${esc(op.location)} · +${cur}${op.price} pp)</span>
                      </label>
                    `).join('')}
                  </div>
                </div>

                <label>Notes / Hotel or Cruise Ship Name<textarea name="notes" rows="3" placeholder="Tell us your hotel or cruise ship name, or any special requests..."></textarea></label>

                <div class="bf-submit-bar" style="margin-top:18px">
                  <div class="bf-submit-total">
                    <span>GUIDED TOUR TOTAL</span>
                    <strong id="sight-form-total">${cur}${(Number(place.price) || 55) * 2}</strong>
                    <small id="sight-form-sub">For 2 Guests · Private Egyptologist & Tickets Included</small>
                  </div>
                  <button type="submit" class="button btn-gold">Confirm Sightseeing Reservation <span>↗</span></button>
                </div>
              </form>
              <div id="sight-booking-success" hidden></div>
            </section>
          </article>

          <aside class="nct-aside-sticky">
            <div class="nct-bookcard">
              <div class="nct-bc-top">
                <div class="nct-bc-from">Guided Sightseeing Rate</div>
                <div class="nct-bc-price">${cur}<span${liveTextAttr(`sightseeingPlaces[id=${place.id}].price`)}>${place.price}</span> <span>/ <nt-tx${liveTextAttr(`sightseeingPlaces[id=${place.id}].priceUnit`)}>${esc(place.priceUnit || 'person')}</nt-tx></span></div>
                <div class="nct-bc-rate"><span class="stars">★★★★★</span> Private Egyptologist & Tickets</div>
              </div>
              <div class="nct-bc-body">
                <dl class="live-summary-dl">
                  <div><dt>Location</dt><dd>${esc(place.location)}</dd></div>
                  <div><dt>Monument</dt><dd>${esc(place.title)}</dd></div>
                  <div><dt>Duration</dt><dd>${esc(place.duration || 'Half Day')}</dd></div>
                  <div><dt>Tour Guide</dt><dd>Licensed Private Egyptologist</dd></div>
                </dl>
                <a href="#book-sightseeing" class="button btn-gold nct-bc-btn" data-scroll-to="book-sightseeing">Book This Excursion <span>↓</span></a>
                <a href="${p('nile-cruises')}" class="button btn-outline nct-bc-btn-sec">Add to a Nile Cruise Program ↗</a>
                <a href="${p('beyond-the-nile/nubian-and-the-nile')}" class="text-link" style="display:block;text-align:center;margin-top:14px">← Back to All 15 Places in Nubian & the Nile</a>
              </div>
            </div>
          </aside>
        </section>

        <section class="wrap section-space">
          ${sectionTitle('MORE PLACES IN NUBIAN & THE NILE', 'Explore other <em>guided monuments.</em>')}
          <div class="sight-cards-grid">
            ${otherPlaces.slice(0, 6).map(pl => renderSightseeingCard(pl, { showAddToggle: false, pageScoped: true })).join('')}
          </div>
        </section>
      `;
    }

    // Main Hub Page: #/beyond-the-nile/nubian-and-the-nile
    return `
      <section class="nct-hero has-video" style="--page-img:url('${IMG.sailing}')">
        ${renderHeroVideoBg(V + 'hero-dahabiya-1.mp4', IMG.sailing)}
        <div class="nct-hero-shade"></div>
        <div class="wrap nct-hero-inner">
          <div class="breadcrumb">
            <a href="${p('')}">Home</a><span>/</span>
            <a href="${p('beyond-the-nile')}">Beyond the Nile</a><span>/</span>
            Nubian and the Nile
          </div>
          <div class="nct-hero-badges">
            <span class="nct-badge-gold">BEYOND THE NILE · NUBIAN AND THE NILE</span>
            <span class="nct-badge-glass">15 Iconic Monuments & Nubian Villages</span>
            <span class="nct-badge-glass">Private Egyptologist Tour Guides</span>
          </div>
          <h1>Nubian and the Nile — Main Places to Visit</h1>
          <p class="nct-hero-sub">Discover the monumental temples, royal tombs and vibrant Nubian communities between Luxor, Esna, Edfu, Kom Ombo, Aswan and Abu Simbel. Browse each place below, view its guided price, and click <strong>"See More"</strong> for full trip details and booking.</p>
        </div>
      </section>

      <section class="wrap section-space">
        ${liveActionBar('إدارة المزارات السياحية (Nubian & the Nile)', [
          { target: 'create:sight', label: '+ إضافة مزار سياحي جديد هنا', primary: true }
        ])}
        ${sectionTitle('SIGHTSEEING WITH TOUR GUIDE', 'Main Places to Visit <em>During a Nile Cruise.</em>', 'Filter by region along the Nile or click "See More" on any monument card to read the full excursion itinerary, inclusions and book.')}

        <!-- Filter Pills -->
        <div class="sight-filter-pills" id="hub-sight-filters">
          <button type="button" class="sight-pill active" data-sight-loc="all">All 15 Places (${places.length})</button>
          <button type="button" class="sight-pill" data-sight-loc="Luxor – East Bank">Luxor – East Bank</button>
          <button type="button" class="sight-pill" data-sight-loc="Luxor – West Bank">Luxor – West Bank</button>
          <button type="button" class="sight-pill" data-sight-loc="Luxor – North">Luxor – Dendera & Abydos</button>
          <button type="button" class="sight-pill" data-sight-loc="Esna,Edfu,Kom Ombo">Esna · Edfu · Kom Ombo</button>
          <button type="button" class="sight-pill" data-sight-loc="Aswan,Aswan – Abu Simbel,Aswan Nuba">Aswan · Abu Simbel · Nubia</button>
        </div>

        <!-- Visual Cards Grid (Photo + Short Definition + Price Box + See More Button) -->
        <div class="sight-cards-grid" id="hub-sight-grid">
          ${places.map(pl => renderSightseeingCard(pl, { showAddToggle: false })).join('')}
        </div>
      </section>

      <!-- Complete Reference Table of Main Places to Visit During a Nile Cruise -->
      <section class="wrap section-space" style="padding-top:0">
        <div class="nct-table-card">
          <div class="nct-table-head">
            ${label('QUICK REFERENCE GUIDE')}
            <h2>Main Places to Visit During a Nile Cruise <em>At a Glance</em></h2>
            <p>All 15 historic locations from Luxor to Aswan, Abu Simbel and Nubia with private Egyptologist tour guide pricing.</p>
          </div>
          <div class="nct-table-scroll">
            <table class="nct-places-table">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Places to Visit</th>
                  <th>Highlights</th>
                  <th>Guided Price</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${places.map(pl => `
                  <tr>
                    <td><span class="tbl-loc-badge">📍 <nt-tx${liveTextAttr(`sightseeingPlaces[id=${pl.id}].location`)}>${esc(pl.location)}</nt-tx></span></td>
                    <td><strong${liveTextAttr(`sightseeingPlaces[id=${pl.id}].title`)}>${esc(pl.title)}</strong></td>
                    <td${liveTextAttr(`sightseeingPlaces[id=${pl.id}].highlights`)}>${esc(pl.highlights)}</td>
                    <td><strong class="tbl-price">${cur}<span${liveTextAttr(`sightseeingPlaces[id=${pl.id}].price`)}>${pl.price}</span></strong> <small>/ <nt-tx${liveTextAttr(`sightseeingPlaces[id=${pl.id}].priceUnit`)}>${esc(pl.priceUnit || 'pp')}</nt-tx></small></td>
                    <td><a href="${p('beyond-the-nile/nubian-and-the-nile/' + pl.slug)}" class="tbl-seemore-link">See More ↗</a></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderPageBlocksList(blocks, basePath, pageTitle = '', pageEyebrow = 'EXPLORE', pageHeroImage = IMG.sailing) {
    if (!Array.isArray(blocks) || !blocks.length) return '';
    const st = CMS.getState();
    const allVessels = [...(st.cruises || []), ...(st.dahabiyas || [])].filter(v => v.enabled !== false);

    return blocks.map((blk, bIdx) => {
      const bPath = `${basePath}.blocks.${bIdx}`;
      switch (blk.type) {
        case 'text-image':
          return `<section class="about-split wrap section-space">
            <div class="about-image">${photo(blk.image || pageHeroImage || IMG.sailing, blk.heading || pageTitle, '', false, `${bPath}.image`)}</div>
            <div>
              ${blk.eyebrow ? label(`<span${liveTextAttr(`${bPath}.eyebrow`)}>${esc(blk.eyebrow)}</span>`) : ''}
              <h2${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || esc(pageTitle)}</h2>
              <p${liveTextAttr(`${bPath}.body`)}>${esc(blk.body || '')}</p>
            </div>
          </section>`;
        case 'cards-grid':
          return `<section class="wrap section-space">
            ${sectionTitle(esc(blk.eyebrow || 'HIGHLIGHTS'), `<span${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Key Highlights'}</span>`)}
            <div class="card-grid three">
              ${(blk.items || []).map((it, idx) => {
                const itUrl = it.url || ('page/' + (window.NileTrailsAdmin?.slugify?.(it.title) || ('card-' + (idx + 1))));
                return `
                <article class="collection-card"${liveListAttr(`${bPath}.items`, 'idx:' + idx, 'بطاقة صورة ولينك', { preview: it.title })}>
                  <a class="card-photo" href="${p(itUrl)}">
                    ${photo(it.image || pageHeroImage || IMG.sailing, it.title || '', '', false, `${bPath}.items.${idx}.image`)}
                    <span class="card-hover">Open page ↗</span>
                  </a>
                  <div class="card-content">
                    <div class="card-topline"><span>0${idx + 1}</span></div>
                    <a href="${p(itUrl)}"><h3${liveTextAttr(`${bPath}.items.${idx}.title`)}>${esc(it.title)}</h3></a>
                    <p class="card-excerpt"${liveTextAttr(`${bPath}.items.${idx}.${it.desc !== undefined ? 'desc' : 'text'}`)}>${esc(it.desc || it.text || '')}</p>
                    <div class="card-footer">
                      <span>Explore details</span>
                      <a href="${p(itUrl)}" aria-label="Explore ${esc(it.title)}">↗</a>
                    </div>
                  </div>
                </article>
              `;}).join('')}
            </div>
            ${liveListAddBtn(`${bPath}.items`, 'بطاقة صورة ولينك')}
          </section>`;
        case 'cta-banner':
          return `<section class="wrap section-space" style="text-align:center">
            ${sectionTitle(esc(blk.eyebrow || 'TAILOR-MADE DISCOVERY'), `<span${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Plan Your Journey'}</span>`, `<nt-tx${liveTextAttr(`${bPath}.body`)}>${esc(blk.body || '')}</nt-tx>`)}
            ${button(`<nt-tx${blk.btnText ? liveTextAttr(`${bPath}.btnText`) : ''}>${esc(blk.btnText || 'Plan Your Journey')}</nt-tx>`, blk.btnUrl || 'plan-your-journey', 'btn-gold')}
          </section>`;
        case 'editorial':
          return `<section class="wrap section-space">
            <div class="editorial-lede">
              ${label(`<nt-tx${blk.eyebrow ? liveTextAttr(`${bPath}.eyebrow`) : ''}>${esc(blk.eyebrow || pageEyebrow || 'NILETRAILS')}</nt-tx>`)}
              <h2${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || esc(pageTitle)}</h2>
              <p${liveTextAttr(`${bPath}.body`)}>${esc(blk.body || '')}</p>
              ${(blk.ctaText || blk.btnText) ? `<div style="margin-top:28px">${button(`<nt-tx${liveTextAttr(`${bPath}.${blk.ctaText !== undefined ? 'ctaText' : 'btnText'}`)}>${esc(blk.ctaText || blk.btnText)}</nt-tx>`, blk.ctaUrl || blk.btnUrl || 'nile-cruises', 'btn-gold')}</div>` : ''}
            </div>
          </section>`;
        case 'highlights':
          return `<section class="wrap section-space" style="padding-top:20px">
            ${sectionTitle(esc(blk.eyebrow || 'HIGHLIGHTS'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'What makes this <em>special.</em>'}</nt-tx>`)}
            <div class="three-notes">
              ${(blk.items || []).map((it, idx) => `
                <div${liveListAttr(`${bPath}.items`, 'idx:' + idx, 'ميزة بارزة', { preview: it.title })}>
                  <b>${esc(it.num || '0' + (idx + 1))}</b>
                  <h3${liveTextAttr(`${bPath}.items.${idx}.title`)}>${esc(it.title)}</h3>
                  <p${liveTextAttr(`${bPath}.items.${idx}.${it.text !== undefined ? 'text' : 'desc'}`)}>${esc(it.text || it.desc || '')}</p>
                </div>
              `).join('')}
            </div>
            ${liveListAddBtn(`${bPath}.items`, 'ميزة بارزة')}
          </section>`;
        case 'cruise-itinerary':
          return `<section class="wrap section-space">
            ${sectionTitle(esc(blk.eyebrow || 'SAILING ITINERARY'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Day-by-Day <em>Nile Program</em>'}</nt-tx>`)}
            <div class="nct-days">
              ${(blk.items || []).map((it, idx) => `
                <article class="nct-daycard ${idx === 0 ? 'hot' : ''}"${liveListAttr(`${bPath}.items`, 'idx:' + idx, 'يوم برنامج', { preview: it.title })}>
                  <div class="nct-dc-num"><small>Day</small><b>0${idx + 1}</b></div>
                  <div class="nct-dc-body">
                    <h4${liveTextAttr(`${bPath}.items.${idx}.title`)}>${esc(it.title)}</h4>
                    <div class="nct-dc-text"><p${liveTextAttr(`${bPath}.items.${idx}.${it.desc !== undefined ? 'desc' : 'text'}`)}>${esc(it.desc || it.text || '')}</p></div>
                  </div>
                </article>
              `).join('')}
            </div>
            ${liveListAddBtn(`${bPath}.items`, 'يوم برنامج')}
          </section>`;
        case 'cruise-pricing':
          return `<section class="wrap section-space">
            ${sectionTitle(esc(blk.eyebrow || 'RATES & CABIN TIERS'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Seasonal <em>Cabin Pricing</em>'}</nt-tx>`)}
            <div class="three-notes">
              ${(blk.items || []).map((it, idx) => `
                <div class="nct-pcard ${idx === 1 ? 'pop' : ''}" style="text-align:start;padding:24px"${liveListAttr(`${bPath}.items`, 'idx:' + idx, 'فئة تسعير', { preview: it.title })}>
                  <h3${liveTextAttr(`${bPath}.items.${idx}.title`)} style="font-size:22px;margin:0 0 8px">${esc(it.title)}</h3>
                  <p${liveTextAttr(`${bPath}.items.${idx}.${it.desc !== undefined ? 'desc' : 'text'}`)} style="margin:0">${esc(it.desc || it.text || '')}</p>
                </div>
              `).join('')}
            </div>
            ${liveListAddBtn(`${bPath}.items`, 'فئة تسعير')}
          </section>`;
        case 'programs-showcase': {
          const picked = (blk.cruiseSlugs && blk.cruiseSlugs.length)
            ? allVessels.filter(v => blk.cruiseSlugs.includes(v.slug))
            : allVessels.slice(0, 3);
          return `<section class="featured-section section-space">
            <div class="wrap">
              ${sectionTitle(esc(blk.eyebrow || 'FEATURED CRUISES & PROGRAMS'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Curated <em>Sailing Programs.</em>'}</nt-tx>`, esc(blk.sub || ''))}
              <div class="card-grid three">
                ${picked.map(v => miniCard(v, v.kind || 'cruise', false, { pageScoped: true })).join('')}
              </div>
            </div>
          </section>`;
        }
        case 'addons-showcase': {
          const places = (st.sightseeingPlaces || []).filter(a => a.enabled !== false);
          return `<section class="wrap section-space">
            ${sectionTitle(esc(blk.eyebrow || 'SIGHTSEEING & ADD-ONS'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Customize with <em>Guided Tours.</em>'}</nt-tx>`, esc(blk.sub || ''))}
            <div class="sight-cards-grid">
              ${places.slice(0, 6).map(pl => renderSightseeingCard(pl, { showAddToggle: false, pageScoped: true })).join('')}
            </div>
          </section>`;
        }
        case 'faq':
          return `<section class="wrap section-space">
            ${sectionTitle(esc(blk.eyebrow || 'FREQUENTLY ASKED QUESTIONS'), `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Good to <em>know.</em>'}</nt-tx>`)}
            <div class="accordion travel-accordion">
              ${(blk.items || []).map((it, idx) => `
                <details ${idx === 0 ? 'open' : ''}${liveListAttr(`${bPath}.items`, 'idx:' + idx, 'سؤال مخصص', { preview: it.q || it.title })}>
                  <summary><b class="faq-q-text"${liveTextAttr(`${bPath}.items.${idx}.${it.q !== undefined ? 'q' : 'title'}`)}>${esc(it.q || it.title)}</b><span>+</span></summary>
                  <p${liveTextAttr(`${bPath}.items.${idx}.${it.a !== undefined ? 'a' : 'desc'}`)}>${esc(it.a || it.desc || '')}</p>
                </details>
              `).join('')}
            </div>
            ${liveListAddBtn(`${bPath}.items`, 'سؤال مخصص')}
          </section>`;
        case 'booking-form':
          return `<section class="wrap section-space" style="text-align:center">
            ${sectionTitle('READY TO SAIL?', `<nt-tx${liveTextAttr(`${bPath}.heading`, true)}>${blk.heading || 'Reserve Your Program'}</nt-tx>`, esc(blk.sub || ''))}
            ${button('Explore Nile Cruises & Book Program', 'nile-cruises', 'btn-gold')}
          </section>`;
        default:
          return '';
      }
    }).join('');
  }

  function renderCruisePageForObject(page, basePath, editTargetId, curScope) {
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    window.NileTrailsAdmin?.ensureCustomPageCruiseDefaults?.(page);
    const cs = page.cruiseSections || {};
    const basePrice = Number(page.basePrice) || 890;
    const summerTriple = Math.round(basePrice * 0.96);
    const summerDouble = basePrice;
    const summerSingle = Math.round(basePrice * 1.65);
    const winterTriple = Math.round(basePrice * 1.15);
    const winterDouble = Math.round(basePrice * 1.18);
    const winterSingle = Math.round(basePrice * 1.9);

    const rawHeroMedia = page.heroVideo || (isVideoMediaUrl(page.heroImage) ? page.heroImage : (V + 'hero-cruise-1.mp4'));
    const heroVideo = isVideoMediaUrl(rawHeroMedia) ? rawHeroMedia : '';
    const heroPoster = safeBgCssImg(!heroVideo && rawHeroMedia ? rawHeroMedia : (page.heroImage || page.image || IMG.cruise), IMG.cruise);

    const itinerary = Array.isArray(page.itinerary) && page.itinerary.length ? page.itinerary : [
      { day: 'Day 1', stop: 'Luxor', title: 'Embarkation in Luxor — Karnak & Luxor Temples', desc: 'VIP meet & assist, embarkation and guided East Bank temple visits.', meals: 'Lunch · Dinner' },
      { day: 'Day 2', stop: 'West Bank & Edfu', title: 'Valley of the Kings, Hatshepsut & Sail across Esna Lock', desc: 'Morning West Bank royal tombs tour followed by scenic afternoon Nile sailing.', meals: 'Breakfast · Lunch · Dinner' },
      { day: 'Day 3', stop: 'Edfu & Kom Ombo', title: 'Temple of Horus in Edfu & Double Temple of Kom Ombo', desc: 'Guided visits to Horus Temple at Edfu and Sobek Temple at Kom Ombo.', meals: 'Breakfast · Lunch · Dinner' },
      { day: 'Day 4', stop: 'Aswan', title: 'Aswan High Dam, Philae Island Temple & Disembarkation', desc: 'Explore Philae Island Temple and High Dam before check-out.', meals: 'Breakfast' }
    ];
    const routeStops = Array.isArray(page.routeStops) && page.routeStops.length
      ? page.routeStops
      : itinerary.map((it, idx) => ({ stop: it.stop || `Stop ${idx + 1}`, day: it.day || `Day ${idx + 1}` }));
    const facilities = Array.isArray(page.facilities) && page.facilities.length ? page.facilities : (CMS.DEFAULT_FACILITIES || []);
    const included = Array.isArray(page.included) && page.included.length ? page.included : [
      'Meet & assist upon arrival and departure with private AC transfers',
      `Full-board 5-star accommodation aboard ${page.title}`,
      'Licensed private Egyptologist tour guide for all shore excursions',
      'All monument entrance tickets mentioned in the itinerary'
    ];
    const excluded = Array.isArray(page.excluded) && page.excluded.length ? page.excluded : [
      'International airfare',
      'Optional sightseeing excursions (can be ticked above)',
      'Personal expenses, beverages & crew tipping'
    ];
    const cabins = Array.isArray(page.cabins) && page.cabins.length ? page.cabins : getDefaultCabinsForPrice(basePrice);
    const sightseeingPlaces = (st.sightseeingPlaces || []).filter(s => s.enabled !== false);
    const availableAddons = (st.addons || []).filter(a => a.enabled !== false);
    const programExtensions = availableAddons.filter(a => a.type === 'program-extension');
    const excursionsAndVip = availableAddons.filter(a => a.type !== 'program-extension');

    return `
      <section class="nct-hero ${heroVideo ? 'has-video' : ''}" style="--page-img:url('${heroPoster}')"${liveBgMediaAttr(`${basePath}.heroVideo`, rawHeroMedia)}>
        ${heroVideo ? renderHeroVideoBg(heroVideo, heroPoster) : ''}
        <div class="nct-hero-shade"></div>
        <div class="wrap nct-hero-inner">
          <div class="breadcrumb">
            <a href="${p('')}">Home</a><span>/</span>
            <a href="${p('nile-cruises')}">Nile Cruises & Programs</a><span>/</span>
            ${esc(page.title)}
          </div>
          <div class="nct-hero-badges">
            <span class="nct-badge-gold">★★★★★ 5-Star <nt-tx${liveTextAttr(`${basePath}.tier`)}>${esc(page.tier || 'Luxury')}</nt-tx> Nile Cruise</span>
            <span class="nct-badge-glass">⏱ <nt-tx${liveTextAttr(`${basePath}.duration`)}>${esc(page.duration || '5 Days / 4 Nights')}</nt-tx></span>
            <span class="nct-badge-glass">📍 <nt-tx${liveTextAttr(`${basePath}.route`)}>${esc(page.route || 'Luxor → Aswan')}</nt-tx></span>
            <span class="nct-badge-glass">🔇 Autoplay HD Cruise Preview</span>
          </div>
          <h1><span${liveTextAttr(`${basePath}.title`)}>${esc(page.title)}</span></h1>
          <p class="nct-hero-sub"><span${liveTextAttr(`${basePath}.heroSub`)}>${esc(page.heroSub || page.subtitle || page.summary || '')}</span></p>
        </div>
      </section>
      ${liveActionBar(`تحرير صفحة كروز (Cruise Page 🚢): ${page.title}`, [
        { target: editTargetId, label: `✏ إعدادات وتفاصيل صفحة الكروز (${cur}${basePrice})`, primary: true },
        { target: `set-page-type:${curScope}:standard`, label: '📄 تحويل إلى صفحة عادية (Standard Page)' },
        { target: 'create:page:cruise', label: '+ صفحة كروز جديدة 🚢' }
      ])}

      ${renderTripGallery(page, basePath, 'CRUISE PHOTO GALLERY')}

      ${cs.subnav !== false ? `
      <nav class="nct-subnav" aria-label="Cruise sections">
        <div class="wrap nct-subnav-inner">
          <a href="#overview" class="nct-sublink" data-scroll-to="overview">Overview</a>
          ${cs.itinerary !== false ? '<a href="#itinerary" class="nct-sublink active" data-scroll-to="itinerary">The Journey (Itinerary)</a>' : ''}
          ${cs.facilities !== false ? '<a href="#facilities" class="nct-sublink" data-scroll-to="facilities">Cruise Facilities</a>' : ''}
          ${cs.sightseeing !== false ? '<a href="#sightseeing" class="nct-sublink" data-scroll-to="sightseeing">Sightseeing with Tour Guide</a>' : ''}
          ${cs.pricing !== false ? '<a href="#pricing" class="nct-sublink" data-scroll-to="pricing">Pricing & Cabins</a>' : ''}
          ${cs.included !== false ? '<a href="#included" class="nct-sublink" data-scroll-to="included">What\'s Included</a>' : ''}
          ${cs.booking !== false ? '<a href="#booking-form-anchor" class="nct-sublink nct-sublink-cta" data-scroll-to="booking-form-anchor">Customize & Book Now ↗</a>' : ''}
        </div>
      </nav>` : ''}

      <section class="wrap nct-layout" id="program-workspace"
        data-base-price="${basePrice}"
        data-summer-double="${summerDouble}"
        data-winter-double="${winterDouble}"
        data-summer-triple="${summerTriple}"
        data-winter-triple="${winterTriple}"
        data-summer-single="${summerSingle}"
        data-winter-single="${winterSingle}"
        data-active-season="summer"
        data-currency="${esc(cur)}">
        <article class="nct-main">
          <section class="nct-sect" id="overview">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>About <nt-tx${liveTextAttr(`${basePath}.title`)}>${esc(page.title)}</nt-tx></h2>
            <div class="nct-prose">
              <p${liveTextAttr(`${basePath}.summary`)}>${esc(page.summary || page.heroSub || '')}</p>
            </div>
            ${cs.highlights !== false ? `
            <div class="nct-highlights">
              <div class="nct-hl"><div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg></div><b>Egyptologist</b><small>Guide on board</small></div>
              <div class="nct-hl"><div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 13h18M5 13 7 5h10l2 8M7 18h.01M17 18h.01"/></svg></div><b>Full Board</b><small>All meals included</small></div>
              <div class="nct-hl"><div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg></div><b>Luxor ↔ Aswan</b><small>Scenic sailing</small></div>
              <div class="nct-hl"><div class="nct-hl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 3 7v6c0 5 3.8 8.4 9 9 5.2-.6 9-4 9-9V7z"/><path d="m9 12 2 2 4-4"/></svg></div><b>Free WiFi</b><small>On board</small></div>
            </div>` : ''}
          </section>

          ${cs.itinerary !== false ? `
          <section class="nct-sect" id="itinerary">
            <div class="nct-sect-head-row">
              <h2 class="nct-sect-h"><span class="nct-bar"></span>The Journey — Day-by-Day Itinerary</h2>
              <span class="nct-dep-pill">🗓 <nt-tx${liveTextAttr(`${basePath}.departureDays`)}>${esc(page.departureDays || 'Weekly & Private Departures')}</nt-tx></span>
            </div>
            <div class="nct-route-map">
              <div class="nct-route-stops">
                <div class="nct-route-line"></div>
                ${routeStops.map((rs, idx) => `
                  <button type="button" class="nct-rstop ${idx === 0 ? 'on' : ''}" data-day-jump="${idx}">
                    <span class="nct-rs-dot"></span>
                    <span class="nct-rs-name">${esc(rs.stop)}</span>
                    <span class="nct-rs-day">${esc(rs.day)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
            <div class="nct-days">
              ${itinerary.map((item, idx) => {
                const dayNum = String(item.day || '').replace(/[^0-9]/g, '') || (idx + 1);
                const meals = item.meals || 'Breakfast · Lunch · Dinner';
                const dayPath = `${basePath}.itinerary.${idx}`;
                return `
                  <article class="nct-daycard ${idx === 0 ? 'hot' : ''}" id="nct-day-${idx}"${liveListAttr(`${basePath}.itinerary`, 'idx:' + idx, 'بطاقة يوم برنامج', { preview: item.title })}>
                    <div class="nct-dc-num"><small>Day</small><b>${esc(dayNum)}</b></div>
                    <div class="nct-dc-body">
                      <h4${liveTextAttr(`${dayPath}.title`)}>${esc(item.title)}</h4>
                      <div class="nct-dc-text"><p${liveTextAttr(`${dayPath}.desc`)}>${esc(item.desc)}</p></div>
                      <div class="nct-dc-meals-row">
                        <span class="nct-dc-meals">
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 2v7c0 1.1.9 2 2 2s2-.9 2-2V2M5 2v9m6-9v20m4-12c0-3 1-5 3-5v17"/></svg>
                          <nt-tx${liveTextAttr(`${dayPath}.meals`)}>${esc(meals)}</nt-tx>
                        </span>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
            ${liveListAddBtn(`${basePath}.itinerary`, 'يوم في البرنامج')}
          </section>` : ''}

          ${cs.facilities !== false ? `
          <section class="nct-sect" id="facilities">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Cruise Facilities & Onboard Amenities</h2>
            <p class="nct-sect-sub">Every sailing aboard <strong>${esc(page.title)}</strong> includes full access to our 5-star onboard facilities and cabin amenities:</p>
            <ul class="nct-facs">
              ${facilities.map((fac, idx) => `
                <li${liveListAttr(`${basePath}.facilities`, 'idx:' + idx, 'مرفق كروز', { preview: fac })}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg>
                  <span${liveTextAttr(`${basePath}.facilities.${idx}`)}>${esc(fac)}</span>
                </li>
              `).join('')}
            </ul>
            ${liveListAddBtn(`${basePath}.facilities`, 'مرفق كروز')}
          </section>` : ''}

          ${cs.sightseeing !== false ? `
          <section class="nct-sect" id="sightseeing">
            <div class="nct-sect-head-row">
              <div>
                <h2 class="nct-sect-h"><span class="nct-bar"></span>Sightseeing with Tour Guide — Can Add to Your Journey</h2>
                <p class="nct-sect-sub">Tick <strong>"+ Add to Journey"</strong> on any monument below to attach guided excursions to your cruise package.</p>
              </div>
              <a href="${p('beyond-the-nile/nubian-and-the-nile')}" class="button btn-outline" style="white-space:nowrap">Open Nubian & the Nile Hub ↗</a>
            </div>
            <div class="sight-filter-pills" id="prog-sight-filters">
              <button type="button" class="sight-pill active" data-sight-loc="all">All Places (${sightseeingPlaces.length})</button>
              <button type="button" class="sight-pill" data-sight-loc="Luxor – East Bank">Luxor – East Bank</button>
              <button type="button" class="sight-pill" data-sight-loc="Luxor – West Bank">Luxor – West Bank</button>
              <button type="button" class="sight-pill" data-sight-loc="Esna,Edfu,Kom Ombo">Esna · Edfu · Kom Ombo</button>
              <button type="button" class="sight-pill" data-sight-loc="Aswan,Aswan – Abu Simbel,Aswan Nuba">Aswan · Abu Simbel · Nubia</button>
            </div>
            <div class="sight-cards-grid prog-sight-grid" id="prog-sight-grid">
              ${sightseeingPlaces.map(pl => renderSightseeingCard(pl, { showAddToggle: true, pageScoped: true })).join('')}
            </div>
          </section>` : ''}

          ${cs.pricing !== false ? `
          <section class="nct-sect" id="pricing">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Pricing — <nt-tx${liveTextAttr(`${basePath}.title`)}>${esc(page.title)}</nt-tx></h2>
            <div class="nct-price-ctrl">
              <span class="nct-seg-label">Season</span>
              <div class="nct-seg" id="nct-seg-season">
                <button type="button" class="on" data-season="summer">May – Aug (Summer)</button>
                <button type="button" class="" data-season="winter">Sep – Apr (Peak Season)</button>
              </div>
            </div>
            <div class="nct-pcards">
              <div class="nct-pcard" data-select-cabin="Triple Cabin" role="button" tabindex="0">
                <h4>Triple Cabin</h4>
                <div class="nct-pc-sub">3 persons sharing</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="triple" data-prog-path="${esc(basePath)}" data-summer="${summerTriple}" data-winter="${winterTriple}"${liveTextAttr(`${basePath}.pricingSeasons.summer.triple`)}>${summerTriple}</span><span> /pp</span></div>
                <div class="nct-pc-note">per person, full board</div>
              </div>
              <div class="nct-pcard pop is-selected" data-select-cabin="Double Cabin" role="button" tabindex="0">
                <span class="nct-pop-tag">MOST POPULAR</span>
                <h4>Double Cabin</h4>
                <div class="nct-pc-sub">2 persons sharing</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="double" data-prog-path="${esc(basePath)}" data-summer="${summerDouble}" data-winter="${winterDouble}"${liveTextAttr(`${basePath}.pricingSeasons.summer.double`)}>${summerDouble}</span><span> /pp</span></div>
                <div class="nct-pc-note">most chosen by couples</div>
              </div>
              <div class="nct-pcard" data-select-cabin="Single Cabin" role="button" tabindex="0">
                <h4>Single Cabin</h4>
                <div class="nct-pc-sub">Private occupancy</div>
                <div class="nct-pc-price">${cur}<span class="nct-pv" data-tier="single" data-prog-path="${esc(basePath)}" data-summer="${summerSingle}" data-winter="${winterSingle}"${liveTextAttr(`${basePath}.pricingSeasons.summer.single`)}>${summerSingle}</span><span> /pp</span></div>
                <div class="nct-pc-note">sole-use supplement included</div>
              </div>
            </div>
          </section>` : ''}

          ${cs.included !== false ? `
          <section class="nct-sect" id="included">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>What’s Included</h2>
            <div class="nct-ie-grid">
              <div class="nct-ie-card inc">
                <h3>Included in Program</h3>
                <ul>
                  ${included.map((inc, idx) => `
                    <li${liveListAttr(`${basePath}.included`, 'idx:' + idx, 'بند مشمول', { preview: inc })}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span${liveTextAttr(`${basePath}.included.${idx}`)}>${esc(inc)}</span></li>
                  `).join('')}
                </ul>
                ${liveListAddBtn(`${basePath}.included`, 'بند مشمول')}
              </div>
              <div class="nct-ie-card exc">
                <h3>Not Included (Can Add Above)</h3>
                <ul>
                  ${excluded.map((exc, idx) => `
                    <li${liveListAttr(`${basePath}.excluded`, 'idx:' + idx, 'بند غير مشمول', { preview: exc })}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6 6 18"/></svg><span${liveTextAttr(`${basePath}.excluded.${idx}`)}>${esc(exc)}</span></li>
                  `).join('')}
                </ul>
                ${liveListAddBtn(`${basePath}.excluded`, 'بند غير مشمول')}
              </div>
            </div>
          </section>` : ''}

          ${cs.policy !== false ? `
          <section class="nct-sect" id="policy">
            <h2 class="nct-sect-h"><span class="nct-bar"></span>Price & Children Policy</h2>
            <details class="nct-pol" open>
              <summary>Rates, Children Discounts & Peak Periods</summary>
              <div class="nct-pol-body">
                <ul>
                  <li>Prices are quoted in <strong>${esc(st.settings?.currency || 'USD')}</strong> per person and valid through 2026 / 2027.</li>
                  <li><strong>Children Policy:</strong> Ages 0–5.99 Free of charge · Ages 6–11.99 enjoy 50% of the adult rate · 12+ years charged as adult.</li>
                  <li><strong>Flexible Cancellation:</strong> Flexible date changes up to 30 days prior to sailing.</li>
                </ul>
              </div>
            </details>
          </section>` : ''}

          ${cs.booking !== false ? `
          <section class="nct-sect foreign-booking-section" id="booking-form-anchor">
            <div class="fb-header">
              ${label('INTERNATIONAL GUEST RESERVATION & ADD-ONS')}
              <h3>Book <em><nt-tx${liveTextAttr(`${basePath}.title`)}>${esc(page.title)}</nt-tx></em> & Customize Your Journey</h3>
              <p>Complete your traveller details below. Any Sightseeing tours ticked above or extensions selected below are automatically calculated into your package.</p>
            </div>
            <form id="program-booking-form" method="POST" action="#/submit-booking" novalidate>
              <input type="hidden" name="vesselSlug" value="${esc(page.slug)}">
              <input type="hidden" name="vesselTitle" value="${esc(page.title)}">
              <input type="hidden" name="programId" value="${esc(page.id || page.slug)}">
              <input type="hidden" name="programSlug" value="${esc(page.slug)}">
              <input type="hidden" name="programTitle" value="${esc(page.title)}">

              <fieldset class="fb-fieldset">
                <legend><span>01</span> Select Cabin Category, Sailing Date & Travellers</legend>
                <div class="cabin-selector-grid">
                  ${cabins.map((cb, idx) => `
                    <label class="cabin-radio-card" for="cabin-${esc(cb.id || idx)}"${liveListAttr(`${basePath}.cabins`, 'idx:' + idx, 'فئة كابينة', { preview: cb.name })}>
                      <input type="radio" id="cabin-${esc(cb.id || idx)}" name="cabinName" value="${esc(cb.name)}" data-cabin-delta="${Number(cb.priceDelta) || 0}" ${idx === 1 || (idx === 0 && cabins.length === 1) ? 'checked' : ''}>
                      <div class="cabin-card-top">
                        <strong${liveTextAttr(`${basePath}.cabins.${idx}.name`)}>${esc(cb.name)}</strong>
                        <span class="cabin-price-tag">${Number(cb.priceDelta) > 0 ? `+${cur}<span${liveTextAttr(`${basePath}.cabins.${idx}.priceDelta`)}>${cb.priceDelta}</span> pp` : Number(cb.priceDelta) < 0 ? `${cur}<span${liveTextAttr(`${basePath}.cabins.${idx}.priceDelta`)}>${cb.priceDelta}</span> pp` : `Standard (${cur}<span${liveTextAttr(`${basePath}.basePrice`)}>${basePrice}</span> pp)`}</span>
                      </div>
                      <small${liveTextAttr(`${basePath}.cabins.${idx}.desc`)}>${esc(cb.desc || '')}</small>
                    </label>
                  `).join('')}
                </div>
                <div class="three-fields" style="margin-top:20px">
                  <div class="field-group">
                    <label for="bf-checkin">Preferred Check-in Date *</label>
                    <input type="date" id="bf-checkin" name="checkInDate" required>
                  </div>
                  <div class="field-group">
                    <label for="bf-flex">Date Flexibility</label>
                    <select id="bf-flex" name="dateFlexibility">
                      <option value="Exact dates">Exact dates required</option>
                      <option value="Flexible (±3 days)" selected>Flexible (±3 days)</option>
                      <option value="Flexible within month">Flexible within month</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-bed">Cabin Bed Arrangement</label>
                    <select id="bf-bed" name="bedConfig">
                      <option value="King / Double Bed">King / Large Double Bed</option>
                      <option value="Twin Beds (2 Separate Beds)">Twin Beds (2 Separate Beds)</option>
                      <option value="Triple Cabin">Triple Cabin (3 Beds)</option>
                    </select>
                  </div>
                </div>
                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-adults">Adults (12+ yrs) *</label>
                    <select id="bf-adults" name="adults">
                      ${[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map(n => `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} Adult${n > 1 ? 's' : ''}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field-group">
                    <label for="bf-children">Children (6–11 yrs · 50% rate)</label>
                    <select id="bf-children" name="children">
                      ${[0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n} ${n === 1 ? 'Child' : 'Children'}</option>`).join('')}
                    </select>
                  </div>
                </div>
              </fieldset>

              ${(programExtensions.length || excursionsAndVip.length) ? `
              <fieldset class="fb-fieldset">
                <legend><span>02</span> Add Other Programs & VIP Extensions</legend>
                <div class="addons-checkbox-grid">
                  ${[...programExtensions, ...excursionsAndVip].slice(0, 4).map(ad => `
                    <label class="addon-select-card" for="addon-chk-${esc(ad.id)}">
                      <input type="checkbox" id="addon-chk-${esc(ad.id)}" name="addons" value="${esc(ad.id)}" data-addon-title="${esc(ad.title)}" data-addon-price="${ad.price}" data-addon-unit="${esc(ad.priceUnit)}">
                      <div class="addon-card-photo">${photo(ad.image, ad.title)}<span class="addon-dur-badge">${esc(ad.duration)}</span></div>
                      <div class="addon-card-info">
                        <div class="addon-card-top">
                          <span class="addon-cat">${esc(ad.category)}</span>
                          <strong class="addon-price">+${cur}${ad.price} <small>${esc(ad.priceUnit)}</small></strong>
                        </div>
                        <h4>${esc(ad.title)}</h4>
                        <p>${esc(ad.summary)}</p>
                        <span class="addon-check-indicator"><i class="chk-box"></i> Add to my booking</span>
                      </div>
                    </label>
                  `).join('')}
                </div>
              </fieldset>` : ''}

              <fieldset class="fb-fieldset">
                <legend><span>03</span> International Traveller Details</legend>
                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-name">Full Name (as on Passport) *</label>
                    <input type="text" id="bf-name" name="clientName" required placeholder="e.g. Charlotte Vance">
                  </div>
                  <div class="field-group">
                    <label for="bf-email">Email Address *</label>
                    <input type="email" id="bf-email" name="clientEmail" required placeholder="you@example.com">
                  </div>
                </div>
                <div class="two-fields">
                  <div class="field-group">
                    <label for="bf-phone">WhatsApp / Mobile Number *</label>
                    <div class="phone-input-group">
                      <select name="dialCode" id="bf-dial" aria-label="Country Dial Code">
                        ${DIAL_CODES.map(([code, lbl]) => `<option value="${code}">${lbl}</option>`).join('')}
                      </select>
                      <input type="tel" id="bf-phone" name="clientPhone" required placeholder="7700 900077">
                    </div>
                  </div>
                  <div class="field-group">
                    <label for="bf-country">Nationality / Country *</label>
                    <input type="text" id="bf-country" name="nationality" list="country-list-dl" required placeholder="Select or type your country">
                    <datalist id="country-list-dl">${WORLD_COUNTRIES.map(c => `<option value="${c}"></option>`).join('')}</datalist>
                  </div>
                </div>
                <div class="field-group">
                  <label for="bf-notes">Special Requests or Flight Details</label>
                  <textarea id="bf-notes" name="notes" rows="3" placeholder="Tell us about any special occasions, dietary needs or arrival details..."></textarea>
                </div>
              </fieldset>

              <div class="bf-error-msg" id="bf-error-msg" role="alert" hidden></div>
              <div class="bf-submit-bar">
                <div class="bf-submit-total">
                  <span>ESTIMATED PACKAGE TOTAL</span>
                  <strong id="bf-inline-total">${cur}${(basePrice * 2).toLocaleString()}</strong>
                  <small id="bf-inline-sub">2 Adults · Double Cabin · Full Board & Guided Tours</small>
                </div>
                <button type="submit" class="button btn-gold bf-submit-btn">
                  Request Reservation & Travel Dossier <span>↗</span>
                </button>
              </div>
            </form>
            <div id="bf-success-box" class="bf-success-box" hidden></div>
          </section>` : ''}
        </article>

        ${cs.booking !== false ? `
        <aside class="nct-aside-sticky" aria-label="Live Price Summary & Quick Booking">
          <div class="nct-bookcard">
            <div class="nct-bc-top">
              <div class="nct-bc-from">Starting Rate (<span id="bc-season-pill">May – Aug</span>)</div>
              <div class="nct-bc-price" id="bc-top-price">${cur}${(basePrice * 2).toLocaleString()} <span>total · ${cur}${basePrice}/pp</span></div>
              <div class="nct-bc-rate"><span class="stars">★★★★★</span> 4.9 / 5 Guest Rating</div>
            </div>
            <div class="nct-bc-body">
              <div class="nct-bc-prog-title" id="sum-prog-title">${esc(page.title)}</div>
              <dl class="live-summary-dl">
                <div><dt>Season</dt><dd id="sum-season-name">May – Aug (Summer)</dd></div>
                <div><dt>Cabin</dt><dd id="sum-cabin-name">Double Cabin</dd></div>
                <div><dt>Travellers</dt><dd id="sum-guests">2 Adults</dd></div>
                <div><dt>Cruise Only</dt><dd id="sum-base-calc">${cur}${basePrice} × 2 = ${cur}${(basePrice * 2).toLocaleString()}</dd></div>
              </dl>
              <div class="sum-addons-box">
                <div class="sum-addons-head">
                  <span class="sum-addons-label">ADDED SIGHTSEEING & EXTENSIONS (<strong id="sum-extras-count">0</strong>):</span>
                  <strong class="sum-extras-sub" id="sum-extras-subtotal">${cur}0</strong>
                </div>
                <ul id="sum-addons-list">
                  <li class="empty-addon-note">Tick any Sightseeing Tour or Program Add-on on the left to add it to your journey.</li>
                </ul>
              </div>
              <div class="sum-total-band">
                <span>ESTIMATED TOTAL</span>
                <strong id="sum-grand-total">${cur}${(basePrice * 2).toLocaleString()}</strong>
              </div>
              <a href="#booking-form-anchor" class="button btn-gold nct-bc-btn" data-scroll-to="booking-form-anchor">Complete Booking Form <span>↓</span></a>
              ${cs.sightseeing !== false ? '<a href="#sightseeing" class="button btn-outline nct-bc-btn-sec" data-scroll-to="sightseeing">+ Add Guided Sightseeing</a>' : ''}
            </div>
          </div>
        </aside>` : ''}
      </section>
      ${renderPageBlocksList(page.blocks || [], basePath, page.title, page.heroEyebrow || 'EXPLORE', page.heroImage)}
      ${renderLivePageAddBlockBar(curScope)}
    `;
  }

  function renderLivePageAddBlockBar(curScope) {
    if (!isLiveEdit() || !curScope || curScope.startsWith('admin')) return '';
    return liveActionBar('إضافة قسم جديد في هذه الصفحة مباشرة (Live Section Builder)', [
      { target: `add-page-block:${curScope}:cards-grid`, label: '🖼🔗 + شبكة كروت (صور وروابط)', primary: true },
      { target: `add-page-block:${curScope}:text-image`, label: '📝 + نص وصورة / فيديو' },
      { target: `add-page-block:${curScope}:cruise-itinerary`, label: '📅 + جدول أيام كروز' },
      { target: `add-page-block:${curScope}:cruise-pricing`, label: '💲 + بطاقات أسعار كروز' },
      { target: `add-page-block:${curScope}:highlights`, label: '✦ + شريط مميزات' },
      { target: `add-page-block:${curScope}:cta-banner`, label: '📣 + بانر زر وإجراء CTA' }
    ]);
  }

  function customPageView(slug) {
    const st = CMS.getState();
    const page = (st.customPages || []).find(cp => cp.slug === slug && (isLiveEdit() || cp.enabled !== false));
    if (!page) return notfound();

    const curScope = getCurrentRouteScope();
    if (page.pageType === 'cruise') {
      const cruiseHtml = renderCruisePageForObject(page, `customPages[id=${page.id}]`, `page:${page.id}`, curScope);
      return liveSecWrap(`page:${page.id}`, `صفحة كروز مخصصة 🚢: ${page.title}`, cruiseHtml);
    }

    const pageEyebrow = page.heroEyebrow || page.eyebrow || 'EXPLORE';
    const pageSub = page.heroSub || page.subtitle || '';

    const html = `${pageHero(`<span${liveTextAttr(`customPages[id=${page.id}].title`)}>${esc(page.title)}</span>`, esc(pageEyebrow), `<span${liveTextAttr(`customPages[id=${page.id}].heroSub`)}>${esc(pageSub)}</span>`, page.heroImage || IMG.sailing, isVideoMediaUrl(page.heroImage) ? page.heroImage : (page.heroVideo || V + 'hero-cruise-2.mp4'), { bgMediaPath: `customPages[id=${page.id}].heroImage` })}
      ${liveActionBar(`تحرير صفحة عادية (Standard Page 📄): ${page.title}`, [
        { target: `page:${page.id}`, label: '✏ تعديل الصفحة وإدارة البلوكات', primary: true },
        { target: `set-page-type:${curScope}:cruise`, label: '🚢 تحويل إلى صفحة كروز (Cruise Page)' },
        { target: 'create:page:standard', label: '+ صفحة عادية جديدة 📄' },
        { target: 'create:page:cruise', label: '+ صفحة كروز جديدة 🚢' }
      ])}
      ${renderPageBlocksList(page.blocks || [], `customPages[id=${page.id}]`, page.title, pageEyebrow, page.heroImage)}
      ${renderLivePageAddBlockBar(curScope)}`;
    return liveSecWrap(`page:${page.id}`, `صفحة مخصصة: ${page.title}`, html);
  }

  function journeyListing() {
    const st = CMS.getState();
    const journeys = (st.journeys || []).filter(j => j.enabled !== false);
    return `${pageHero('Journeys', 'JOURNEYS', 'Not a fixed package. A more meaningful way to experience Egypt.', IMG.temple, V + 'hero-cruise-3.mp4')}<section class="wrap section-space"><div class="editorial-lede">${label('HOW WE TRAVEL')}<h2>Begin with an idea.<br><em>Make the journey yours.</em></h2><p>Our Journeys bring together Egypt’s most compelling places with the Nile at the centre. Each concept is a starting point to be adjusted to your time, interests and travel style.</p></div><div class="journeys-list">${journeys.map((j, i) => `<a class="journey-row" href="${p('journeys/' + j.slug)}"><span class="row-num">0${i + 1}</span><div class="journey-thumb">${photo(j.image, j.name, '', false, j.id ? `journeys[id=${j.id}].image` : '')}${liveCardCtrl(`collection:journeys:${j.id || j.slug}`, 'تعديل')}</div><div><span class="overline">${esc(j.tag)}</span><h3${liveTextAttr(j.id ? `journeys[id=${j.id}].name` : '')}>${esc(j.name)}</h3><p${liveTextAttr(j.id ? `journeys[id=${j.id}].route` : '')}>${esc(j.route)}</p></div><span class="row-arrow">↗</span></a>`).join('')}</div></section>`;
  }

  function journeyDetail(j) {
    const st = CMS.getState();
    const journeys = (st.journeys || []).filter(x => x.enabled !== false);
    const jPath = j.id ? `journeys[id=${j.id}]` : '';
    return `${pageHero(`<span${liveTextAttr(jPath ? `${jPath}.name` : '')}>${esc(j.name)}</span>`, 'TAILOR-MADE JOURNEY', `<span${liveTextAttr(jPath ? `${jPath}.route` : '')}>${esc(j.route)}</span>`, j.image, isVideoMediaUrl(j.image) ? j.image : V + 'hero-cruise-2.mp4', { bgMediaPath: jPath ? `${jPath}.image` : '' })}${liveActionBar(`تحرير برنامج الرحلة: ${j.name}`, [{ target: `collection:journeys:${j.id || j.slug}`, label: '✏ تعديل هذه الرحلة', primary: true }])}${renderTripGallery(j, jPath, 'JOURNEY PHOTO GALLERY')}<section class="wrap journey-detail section-space"><div class="editorial-lede">${label('A JOURNEY TO MAKE YOUR OWN')}<h2>Explore more, <em>your way.</em></h2><p${liveTextAttr(jPath ? `${jPath}.summary` : '')}>${esc(j.summary)} We can adapt the pace, accommodation, Nile sailing experience and extensions to suit you.</p></div><div class="journey-details-grid"><div><h3>The journey at a glance</h3><div class="route-steps">${j.route.split(' · ').map((r, i) => `<div><span>0${i + 1}</span><strong>${esc(r)}</strong></div>`).join('')}</div><h3>Shape this experience around you</h3><p>Prefer longer on the river? Want time for a different part of Egypt? Each route is a suggested direction — not a rigid departure or fixed tour.</p></div><aside class="journey-aside"><h3>Your route. Your rhythm.</h3><p>Our travel designer will help turn this journey concept into a personalised itinerary.</p>${button('Customise This Journey', `plan-your-journey?interest=journey&experience=${j.slug}`, 'btn-gold')}</aside></div></section><section class="wrap related-section">${sectionTitle('KEEP DISCOVERING', 'More ideas, <em>more possibilities.</em>')}<div class="card-grid three">${journeys.filter(x => x.slug !== j.slug).slice(0, 3).map(x => miniCard(x, 'journey', false, { pageScoped: true })).join('')}</div></section>`;
  }

  function destinationsPage() {
    const st = CMS.getState();
    const destinations = (st.destinations || []).filter(d => d.enabled !== false);
    const places = (st.sightseeingPlaces || []).filter(p => p.enabled !== false);
    return `${pageHero('Beyond the Nile', 'DESTINATIONS & NUBIAN HERITAGE', 'Explore Nubian and the Nile sightseeing, Cairo, the Red Sea and Egypt’s Western Desert.', IMG.temple, V + 'hero-dahabiya-2.mp4')}
      <section class="wrap section-space">
        ${liveActionBar('إدارة المزارات والوجهات', [{ target: 'create:sight', label: '+ إضافة مزار سياحي جديد', primary: true }])}
        ${sectionTitle('FEATURED SECTION · NUBIAN AND THE NILE', 'Main Places to Visit <em>During a Nile Cruise.</em>', 'Discover the 15 iconic temples, tombs and Nubian villages along the Nile with private Egyptologist tour guides and transparent pricing.', button('Open Nubian & the Nile (All 15 Places)', 'beyond-the-nile/nubian-and-the-nile', 'btn-gold'))}
        <div class="sight-cards-grid">
          ${places.slice(0, 6).map(pl => renderSightseeingCard(pl, { showAddToggle: false, pageScoped: true })).join('')}
        </div>
      </section>
      <section class="wrap section-space" style="padding-top:0">
        ${sectionTitle('DISCOVER EGYPT', 'Where will curiosity <em>take you?</em>', 'From Nubia and the Nile to Cairo, Alexandria, the Red Sea and the quiet beauty of the desert.')}
        <div class="destination-grid">
          ${destinations.map((d, i) => `<a href="${p('beyond-the-nile/' + d.slug)}" class="destination-tile ${i === 0 ? 'destination-feature' : ''}">${photo(d.image, d.name, '', false, d.id ? `destinations[id=${d.id}].image` : '')}${liveCardCtrl(`collection:destinations:${d.id || d.slug}`, 'تعديل')}<div><small>0${i + 1} / BEYOND THE NILE</small><h3${liveTextAttr(d.id ? `destinations[id=${d.id}].name` : '')}>${esc(d.name)}</h3><span>${esc(d.subtitle)} ↗</span></div></a>`).join('')}
        </div>
      </section>`;
  }

  function destinationDetail(d) {
    if (d.slug === 'nubian-and-the-nile' || d.isNubianHub) {
      return nubianAndTheNilePage('');
    }
    const st = CMS.getState();
    const journeys = (st.journeys || []).filter(j => j.enabled !== false);
    const selected = journeys.filter(j => j.route.toLowerCase().includes(d.name.split(' ')[0].toLowerCase())).slice(0, 2);
    return `${pageHero(`<span${liveTextAttr(d.id ? `destinations[id=${d.id}].name` : '')}>${esc(d.name)}</span>`, 'BEYOND THE NILE', esc(d.subtitle), d.image, isVideoMediaUrl(d.image) ? d.image : V + 'hero-cruise-3.mp4', { bgMediaPath: d.id ? `destinations[id=${d.id}].image` : '' })}${liveActionBar(`تحرير الوجهة: ${d.name}`, [{ target: `collection:destinations:${d.id || d.slug}`, label: '✏ تعديل هذه الوجهة', primary: true }])}${renderTripGallery(d, d.id ? `destinations[id=${d.id}]` : '', 'DESTINATION PHOTO GALLERY')}<section class="wrap section-space"><div class="editorial-lede">${label('DISCOVER THIS DESTINATION')}<h2>Every place has <em>a story.</em></h2><p${liveTextAttr(d.id ? `destinations[id=${d.id}].desc` : '')}>${esc(d.desc)}</p></div><div class="destination-detail-columns"><article><h3>Discover</h3><p>Explore the landscape, local culture and experiences that make ${esc(d.name)} distinctive. Travel details can be adjusted to your pace and interests.</p><h3>Experiences</h3><p>History, nature, food and local encounters can all add a richer perspective to your journey.</p><h3>Stay & travel</h3><p>Accommodation and transport recommendations will be matched to your travel dates and preferences.</p><h3>Suggested Journeys</h3><div class="related-journey-list">${(selected.length ? selected : journeys.slice(0, 2)).map(j => `<a href="${p('journeys/' + j.slug)}">${esc(j.name)}<span>↗</span></a>`).join('')}</div></article><aside class="destination-photo">${photo(IMG.sailing, 'Sailing on the Nile')}<div>Make this a part of your journey.${button('Plan Your Journey', 'plan-your-journey', 'btn-gold')}</div></aside></div></section>`;
  }

  function storyList() {
    const st = CMS.getState();
    const stories = (st.stories || []).filter(s => s.enabled !== false);
    const c = new URLSearchParams(location.hash.split('?')[1] || '').get('category') || '';
    let arr = stories.filter(s => !c || s.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') === c);
    return `${pageHero('Nile Stories', 'NILE STORIES', 'A journal of places, people and the journeys in between.', IMG.temple)}<section class="wrap section-space">${sectionTitle('THE NILETRAILS JOURNAL', 'A little more <em>Egypt.</em>', 'Travel inspiration, useful ideas and glimpses of life along the river.')}<div class="pill-row"><a class="pill ${!c ? 'active' : ''}" href="${p('nile-stories')}">All Stories</a>${['Nile Cruise Guide', 'Dahabiya Life', 'Egypt Travel Guide', 'Temples & Tombs'].map(x => `<a class="pill ${c === x.toLowerCase().replace(/[^a-z0-9]+/g, '-') ? 'active' : ''}" href="${p('nile-stories?category=' + x.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">${x}</a>`).join('')}</div><div class="story-grid">${arr.map(s => `<a href="${p('nile-stories/' + s.slug)}" class="story-feature">${photo(s.image, s.title, '', false, s.id ? `stories[id=${s.id}].image` : '')}${liveCardCtrl(`collection:stories:${s.id || s.slug}`, 'تعديل المقال')}<div><small>${esc(s.category)} / ${esc(s.date)}</small><h3${liveTextAttr(s.id ? `stories[id=${s.id}].title` : '')}>${esc(s.title)}</h3><p${liveTextAttr(s.id ? `stories[id=${s.id}].excerpt` : '')}>${esc(s.summary || s.excerpt)}</p><span>Read story ↗</span></div></a>`).join('')}</div>${arr.length ? '' : '<div class="no-results">No articles in this category yet.</div>'}</section>`;
  }

  function storyDetail(s) {
    return `${liveActionBar(`تحرير المقال: ${s.title}`, [{ target: `collection:stories:${s.id || s.slug}`, label: '✏ تعديل المقال والصورة', primary: true }])}<article class="story-detail"><div class="wrap story-heading"><div class="breadcrumb dark"><a href="${p('')}">Home</a> / <a href="${p('nile-stories')}">Nile Stories</a> / ${esc(s.category)}</div>${label(esc(s.category))}<h1${liveTextAttr(s.id ? `stories[id=${s.id}].title` : '')}>${esc(s.title)}</h1><p${liveTextAttr(s.id ? `stories[id=${s.id}].summary` : '')}>${esc(s.summary || s.excerpt)}</p></div><div class="story-cover">${photo(s.image, s.title, '', false, s.id ? `stories[id=${s.id}].image` : '')}</div><div class="story-reading"><p class="article-lead">${esc(s.summary || s.excerpt)}</p><p>Every journey begins with curiosity. The Nile invites you to discover a culture and landscape that have shaped travellers for generations — whether from the deck of a traditional sailing vessel or during a carefully planned journey on land.</p><h2>Travel with a sense of discovery</h2><p>Think about your own pace, the places you most want to see and the experiences that are meaningful to you. The best itinerary is not always the busiest; there is beauty in allowing time for the unexpected.</p><h2>Make space for the moments</h2><p>A thoughtful Nile journey leaves room for the river, for local stories and for those small details that make travel memorable. Our team can help shape your experience around what matters to you.</p><div class="article-note"><b>Planning your own journey?</b><span>Start a conversation with a NileTrails travel designer.</span>${arrow('Plan Your Journey', 'plan-your-journey')}</div></div></article>`;
  }

  function about(page = '') {
    const spAll = CMS.getState().staticPages || {};
    if (page === 'our-team') {
      const pData = spAll['our-team'] || {};
      const html = `${pageHero(`<span${liveTextAttr('staticPages.our-team.title')}>${esc(pData.title || 'Our Team')}</span>`, esc(pData.eyebrow || 'ABOUT NILETRAILS'), `<span${liveTextAttr('staticPages.our-team.subtitle')}>${esc(pData.subtitle || 'Real people who care about how you experience Egypt.')}</span>`, pData.heroImage || IMG.temple, pData.heroVideo || '', { bgMediaPath: 'staticPages.our-team.heroImage' })}<section class="wrap section-space editorial-lede">${label(esc(pData.sectionEyebrow || 'THE PEOPLE BEHIND THE JOURNEYS'))}<h2${liveTextAttr('staticPages.our-team.heading', true)}>${pData.heading || 'Travel is <em>personal.</em>'}</h2><p${liveTextAttr('staticPages.our-team.body1')}>${esc(pData.body1 || 'We believe thoughtful journeys begin with people who listen. Our team profiles and verified credentials will be published once confirmed by NileTrails.')}</p>${pData.body2 ? `<p${liveTextAttr('staticPages.our-team.body2')}>${esc(pData.body2)}</p>` : ''}${button(esc(pData.ctaText || 'Meet your travel designer'), pData.ctaUrl || 'contact', 'btn-outline')}</section>`;
      return liveSecWrap('static:our-team', 'تحرير صفحة: Our Team', html);
    }
    if (page === 'why-niletrails') {
      const pData = spAll['why-niletrails'] || {};
      const html = `${pageHero(`<span${liveTextAttr('staticPages.why-niletrails.title')}>${esc(pData.title || 'Why NileTrails')}</span>`, esc(pData.eyebrow || 'ABOUT NILETRAILS'), `<span${liveTextAttr('staticPages.why-niletrails.subtitle')}>${esc(pData.subtitle || 'Thoughtful choices, memorable experiences, genuine discovery.')}</span>`, pData.heroImage || IMG.sailing, pData.heroVideo || '', { bgMediaPath: 'staticPages.why-niletrails.heroImage' })}<section class="wrap section-space editorial-lede">${label(esc(pData.sectionEyebrow || 'WHAT WE BELIEVE'))}<h2${liveTextAttr('staticPages.why-niletrails.heading', true)}>${pData.heading || 'Thoughtful travel,<br><em>beautifully considered.</em>'}</h2><p${liveTextAttr('staticPages.why-niletrails.body1')}>${esc(pData.body1 || 'From choosing the right style of Nile sailing to connecting your favourite destinations, we focus on experiences that feel personal, unhurried and full of meaning.')}</p>${pData.body2 ? `<p${liveTextAttr('staticPages.why-niletrails.body2')}>${esc(pData.body2)}</p>` : ''}<div class="three-notes"><div><b>01</b><h3>River-led experiences</h3><p>The Nile connects our cruises, dahabiyas and journeys.</p></div><div><b>02</b><h3>Choice without pressure</h3><p>A range of travel styles, not a single definition of luxury.</p></div><div><b>03</b><h3>Designed around you</h3><p>Your interests and your pace shape the journey.</p></div></div></section>`;
      return liveSecWrap('static:why-niletrails', 'تحرير صفحة: Why NileTrails', html);
    }
    const pData = spAll['our-story'] || {};
    const html = `${pageHero(`<span${liveTextAttr('staticPages.our-story.title')}>${esc(pData.title || (page === 'our-story' ? 'Our Story' : 'About NileTrails'))}</span>`, esc(pData.eyebrow || 'ABOUT NILETRAILS'), `<span${liveTextAttr('staticPages.our-story.subtitle')}>${esc(pData.subtitle || 'A different perspective on Egypt, with the river at its heart.')}</span>`, pData.heroImage || IMG.sailing, pData.heroVideo || '', { bgMediaPath: 'staticPages.our-story.heroImage' })}<section class="about-split wrap section-space"><div class="about-image">${photo(pData.sideImage || IMG.temple, 'Egyptian temple at golden hour', '', false, 'staticPages.our-story.sideImage')}</div><div>${label(esc(pData.sectionEyebrow || 'WHY WE EXIST'))}<h2${liveTextAttr('staticPages.our-story.heading', true)}>${pData.heading || 'Egypt is more than a place to visit.<br><em>It is a journey to feel.</em>'}</h2><p${liveTextAttr('staticPages.our-story.body1')}>${esc(pData.body1 || 'NileTrails is built around a simple idea: the most memorable travel happens when people, place and pace come together.')}</p>${pData.body2 !== '' ? `<p${liveTextAttr('staticPages.our-story.body2')}>${esc(pData.body2 || 'Our focus begins with the Nile — its remarkable landscapes, timeless cultures and the many ways to experience them — then extends across Egypt through thoughtfully designed journeys.')}</p>` : ''}${button(esc(pData.ctaText || 'Why Travel With Us'), pData.ctaUrl || 'about/why-niletrails', 'btn-outline')}</div></section><section class="belief-section wrap">${sectionTitle('THE NILETRAILS APPROACH', 'Our approach to <em>exploring Egypt.</em>')}<div class="three-notes"><div><b>01</b><h3>Rooted in the Nile</h3><p>The river is our starting point, not the limit of what you can discover.</p></div><div><b>02</b><h3>Different ways to sail</h3><p>From comfortable cruises to traditional dahabiyas and private experiences.</p></div><div><b>03</b><h3>Personal from the start</h3><p>A journey designed around your interests, schedule and aspirations.</p></div></div></section>`;
    return liveSecWrap('static:our-story', 'تحرير صفحة: Our Story / About', html);
  }

  function travelInfo() {
    const pData = (CMS.getState().staticPages || {})['travel-information'] || {};
    const html = `${pageHero(`<span${liveTextAttr('staticPages.travel-information.title')}>${esc(pData.title || 'Travel Information')}</span>`, esc(pData.eyebrow || 'BEFORE YOU GO'), `<span${liveTextAttr('staticPages.travel-information.subtitle')}>${esc(pData.subtitle || 'Thoughtful planning for a more enjoyable journey.')}</span>`, pData.heroImage || IMG.temple, pData.heroVideo || '', { bgMediaPath: 'staticPages.travel-information.heroImage' })}<section class="wrap section-space"><div class="editorial-lede">${label(esc(pData.sectionEyebrow || 'PREPARE FOR EGYPT'))}<h2${liveTextAttr('staticPages.travel-information.heading', true)}>${pData.heading || 'A little preparation.<br><em>A lot more discovery.</em>'}</h2><p${liveTextAttr('staticPages.travel-information.body1')}>${esc(pData.body1 || 'These are general planning topics rather than legal or visa advice. Always verify current entry requirements, health guidance and travel conditions with official sources before departure.')}</p></div><div class="accordion travel-accordion">${[['When to visit', 'Egypt’s climate varies by region and season. Your ideal travel period depends on your preferred activities and tolerance for heat.'], ['Visas and entry', 'Entry requirements depend on your nationality and passport. Check the current requirements with official Egyptian authorities or your consulate.'], ['Packing for the Nile', 'Comfortable layers, sun protection, sensible walking shoes and respect for local customs are good starting points.'], ['Cruise routes and timings', 'Schedules, navigation conditions, vessel availability and sightseeing arrangements can vary. Confirm your departure details before booking.'], ['Travelling with family', 'Share the ages and interests of your group when enquiring so the pace and experience can be tailored.']].map(([a, b], i) => `<details ${i === 0 ? 'open' : ''}><summary>${a}<span>+</span></summary><p>${b}</p></details>`).join('')}</div></section>`;
    return liveSecWrap('static:travel-information', 'تحرير صفحة: Travel Information', html);
  }

  function contact() {
    const pData = (CMS.getState().staticPages || {})['contact'] || {};
    const html = `${pageHero(`<span${liveTextAttr('staticPages.contact.title')}>${esc(pData.title || 'Start a Conversation')}</span>`, esc(pData.eyebrow || 'CONTACT US'), `<span${liveTextAttr('staticPages.contact.subtitle')}>${esc(pData.subtitle || 'Tell us what you imagine. We’ll help shape the journey.')}</span>`, pData.heroImage || IMG.sailing, pData.heroVideo || '', { bgMediaPath: 'staticPages.contact.heroImage' })}<section class="wrap contact-layout section-space"><div class="contact-copy">${label(esc(pData.sectionEyebrow || 'WE WOULD LOVE TO HEAR FROM YOU'))}<h2${liveTextAttr('staticPages.contact.heading', true)}>${pData.heading || 'Every great journey<br><em>starts here.</em>'}</h2><p${liveTextAttr('staticPages.contact.body1')}>${esc(pData.body1 || 'Whether you know exactly how you want to travel or are still exploring the possibilities, share a few details and let us start planning together.')}</p><div class="contact-note"><b>What happens next?</b><p${liveTextAttr('staticPages.contact.body2')}>${esc(pData.body2 || 'We review your preferences, discuss the possibilities and help you refine the right direction for your trip.')}</p></div></div><form id="contact-form" class="contact-form"><h3>Send an enquiry</h3><div class="two-fields"><label>Full name *<input name="name" autocomplete="name" required placeholder="Your full name"></label><label>Email address *<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label></div><div class="two-fields"><label>Nationality / Country<input name="nationality" list="contact-countries" placeholder="Your country"><datalist id="contact-countries">${WORLD_COUNTRIES.map(c => `<option value="${c}"></option>`).join('')}</datalist></label><label>Phone / WhatsApp<input name="phone" type="tel" autocomplete="tel" placeholder="+44 / +1 ..."></label></div><div class="two-fields"><label>Interested in<select name="interest"><option>Nile Cruises & Programs</option><option>Dahabiyas</option><option>Nubian & the Nile Sightseeing</option><option>Journeys</option><option>Custom Add-ons Package</option></select></label><label>Travel period<input type="month" name="period"></label></div><label>Your message *<textarea name="message" required rows="5" placeholder="Tell us a little about your ideas..."></textarea></label><label class="check-field"><input type="checkbox" required> I agree to be contacted about my enquiry. *</label><div id="contact-feedback" class="form-feedback" role="status"></div><button class="button btn-gold" type="submit">Send Enquiry <span>↗</span></button></form></section>`;
    return liveSecWrap('static:contact', 'تحرير صفحة: Contact Us', html);
  }

  function plan() {
    let qs = new URLSearchParams(location.hash.split('?')[1] || '');
    let type = qs.get('interest') || '';
    const st = CMS.getState();
    const addons = (st.addons || []).filter(a => a.enabled !== false);
    const places = (st.sightseeingPlaces || []).filter(p => p.enabled !== false);
    const cur = st.settings?.currencySymbol || '$';

    return `${pageHero('Plan Your Journey', 'TAILOR-MADE EGYPT', 'A journey entirely your own begins with a conversation.', IMG.sailing, V + 'hero-main.mp4')}<section class="wrap planner-layout section-space"><div class="planner-intro">${label('MAKE IT PERSONAL')}<h2>Dream it.<br><em>We will help design it.</em></h2><p>Tell us what you love, where you hope to go and how you like to travel. We will use your preferences to shape the beginning of your NileTrails experience.</p><div class="planner-benefits"><div><b>01</b><span>Choose your way to travel & sightseeing</span></div><div><b>02</b><span>Share your travel preferences</span></div><div><b>03</b><span>Tell us how to reach you</span></div></div></div><div class="planner-card"><div class="planner-progress"><span id="step-label">STEP 01 OF 03</span><div><i class="dot active"></i><i class="dot"></i><i class="dot"></i></div></div><form id="planner-form"><div class="plan-step" data-step="1"><h3>What kind of journey are you imagining?</h3><p>Start with the experiences that interest you most.</p><div class="choice-grid"><label class="choice"><input type="radio" name="interest" value="cruise" ${type === 'cruise' || !type ? 'checked' : ''} required><span>◈</span><b>Nile Cruise Program</b><small>3, 4 or 7-Night river exploration</small></label><label class="choice"><input type="radio" name="interest" value="dahabiya" ${type === 'dahabiya' ? 'checked' : ''}><span>△</span><b>Dahabiya Sailing</b><small>Traditional, intimate sailing</small></label><label class="choice"><input type="radio" name="interest" value="journey" ${type === 'journey' ? 'checked' : ''}><span>✧</span><b>Egypt Journey</b><small>Places, people and discovery</small></label><label class="choice"><input type="radio" name="interest" value="unsure" ${type === 'unsure' ? 'checked' : ''}><span>○</span><b>Help Me Choose</b><small>We’ll explore ideas together</small></label></div><div class="two-fields"><label>Destinations of interest<input name="destinations" placeholder="e.g. Luxor, Aswan, Abu Simbel, Nubian Village"></label><label>Approximate duration<select name="duration"><option value="">I’m flexible</option><option>3 Nights (Aswan → Luxor)</option><option>4 Nights (Luxor → Aswan)</option><option>7 Nights (Round Trip)</option><option>10–14 Nights (Cairo + Nile)</option></select></label></div></div><div class="plan-step" data-step="2" hidden><h3>Select Sightseeing with Tour Guide & Add-ons</h3><p>Choose any guided sightseeing places or extension programs you would like to include.</p><div class="two-fields"><label>Expected travel month<input type="month" name="month"></label><label>Number of travellers<select name="travellers"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5–8</option><option>9+</option></select></label></div><div class="two-fields"><label>Preferred comfort level<select name="comfort"><option>Open to suggestions</option><option>Luxury</option><option>Deluxe</option><option>Superior</option></select></label><label>Dietary requirements<select name="dietary"><option>No restrictions</option><option>Vegetarian / Vegan</option><option>Gluten-Free</option><option>Halal / Kosher</option><option>Other allergies</option></select></label></div><label>Sightseeing with Tour Guide & Program Add-ons</label><div class="planner-addons-mini">${places.map(pl => `<label class="check-field"><input type="checkbox" name="planAddons" value="Sightseeing: ${esc(pl.title)}"> <span><strong>${esc(pl.title)}</strong> (${esc(pl.location)} · +${cur}${pl.price})</span></label>`).join('')}${addons.map(a => `<label class="check-field"><input type="checkbox" name="planAddons" value="${esc(a.title)}"> <span><strong>${esc(a.title)}</strong> (${esc(a.duration)} · +${cur}${a.price})</span></label>`).join('')}</div><label>What matters most to you?<textarea name="notes" rows="3" placeholder="Interests, travel style, special occasions or anything you’d love to experience..."></textarea></label></div><div class="plan-step" data-step="3" hidden><h3>Where can we reach you?</h3><p>We’ll use these details only to respond to your travel enquiry.</p><div class="two-fields"><label>Full name *<input name="name" autocomplete="name" required placeholder="Your full name"></label><label>Email address *<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label></div><div class="two-fields"><label>Nationality / Country *<input name="country" list="plan-countries" autocomplete="country-name" required placeholder="Country of residence"><datalist id="plan-countries">${WORLD_COUNTRIES.map(c => `<option value="${c}"></option>`).join('')}</datalist></label><label>Phone / WhatsApp *<input name="phone" autocomplete="tel" type="tel" required placeholder="Include country code (e.g. +44...)"></label></div><label class="check-field"><input name="consent" type="checkbox" required> I consent to being contacted about this enquiry. *</label></div><div class="planner-error" id="planner-error" role="alert"></div><div class="planner-actions"><button type="button" id="plan-back" class="button btn-muted" hidden><span>←</span> Back</button><button type="button" id="plan-next" class="button btn-gold">Continue <span>↗</span></button><button type="submit" id="plan-send" class="button btn-gold" hidden>Submit Enquiry <span>↗</span></button></div><div class="planner-success" id="planner-success" hidden></div></form></div></section>`;
  }

  function legal(t) {
    const privacy = t === 'privacy';
    const key = privacy ? 'privacy-policy' : 'terms-and-conditions';
    const pData = (CMS.getState().staticPages || {})[key] || {};
    const html = `${pageHero(`<span${liveTextAttr(`staticPages.${key}.title`)}>${esc(pData.title || (privacy ? 'Privacy Policy' : 'Terms & Conditions'))}</span>`, esc(pData.eyebrow || (privacy ? 'PRIVACY' : 'TERMS')), `<span${liveTextAttr(`staticPages.${key}.subtitle`)}>${esc(pData.subtitle || 'Information about the website and its services.')}</span>`, pData.heroImage || IMG.temple, pData.heroVideo || '', { bgMediaPath: `staticPages.${key}.heroImage` })}<section class="wrap legal-body section-space"><h2${liveTextAttr(`staticPages.${key}.heading`, true)}>${pData.heading || 'Publication Information'}</h2><p${liveTextAttr(`staticPages.${key}.body1`)}>${esc(pData.body1 || `This page is reserved for NileTrails’ reviewed ${privacy ? 'privacy policy' : 'booking and website terms'}.`)}</p>${pData.body2 ? `<p${liveTextAttr(`staticPages.${key}.body2`)}>${esc(pData.body2)}</p>` : ''}${button('Contact NileTrails', 'contact', 'btn-outline')}</section>`;
    return liveSecWrap('static:' + key, 'تحرير صفحة: ' + (privacy ? 'Privacy Policy' : 'Terms & Conditions'), html);
  }

  function whyDahabiya() {
    const pData = (CMS.getState().staticPages || {})['why-dahabiya'] || {};
    const html = `${pageHero(`<span${liveTextAttr('staticPages.why-dahabiya.title')}>${esc(pData.title || 'Why Sail by Dahabiya?')}</span>`, esc(pData.eyebrow || 'THE DAHABIYA EXPERIENCE'), `<span${liveTextAttr('staticPages.why-dahabiya.subtitle')}>${esc(pData.subtitle || 'Experience the Nile the traditional way — slowly, intimately and with care.')}</span>`, pData.heroImage || IMG.sailing, pData.heroVideo || V + 'hero-dahabiya-1.mp4', { bgMediaPath: 'staticPages.why-dahabiya.heroImage' })}<section class="about-split wrap section-space"><div class="about-image">${photo(pData.sideImage || IMG.sailing, 'Sailing dahabiya on Nile', '', false, 'staticPages.why-dahabiya.sideImage')}</div><div>${label(esc(pData.sectionEyebrow || 'THE ART OF SLOW TRAVEL'))}<h2${liveTextAttr('staticPages.why-dahabiya.heading', true)}>${pData.heading || 'Less rushing.<br><em>More remembering.</em>'}</h2><p${liveTextAttr('staticPages.why-dahabiya.body1')}>${esc(pData.body1 || 'For travellers who enjoy quieter moments, smaller vessels and a stronger connection to the river, the dahabiya offers an inspiring alternative to a conventional Nile cruise.')}</p>${pData.body2 !== '' ? `<p${liveTextAttr('staticPages.why-dahabiya.body2')}>${esc(pData.body2 || 'Explore luxury, deluxe and private sailing styles — then personalise the experience around you.')}</p>` : ''}${button(esc(pData.ctaText || 'Explore the Collection'), pData.ctaUrl || 'dahabiyas', 'btn-outline')}</div></section>`;
    return liveSecWrap('static:why-dahabiya', 'تحرير صفحة: Why Dahabiya', html);
  }

  function notfound() {
    return `<section class="notfound wrap"><span>404</span><h1>A different route awaits.</h1><p>That page isn’t part of this journey. Return to the NileTrails homepage.</p>${button('Back to Home', '', 'btn-primary')}</section>`;
  }

  function renderPageFaqSection(scope = 'all', exactScope = '') {
    const st = CMS.getState();
    const pageScope = exactScope || getCurrentRouteScope();
    const pageScopeBase = String(pageScope || '').split('?')[0];
    const allEnabled = (st.faqs || CMS.DEFAULT_FAQS || []).filter(f => f && f.enabled !== false);
    if (!allEnabled.length) return isLiveEdit() ? `<section class="faq-section wrap section-space" id="page-faq">${liveListAddBtn('faqs', 'سؤال شائع')}</section>` : '';

    const seen = new Set();
    const picked = [];
    const pushItem = (item) => {
      if (!item || seen.has(item.id)) return;
      seen.add(item.id);
      picked.push(item);
    };

    // 1. Exact page-specific FAQs first (e.g. nile-cruises?category=deluxe or nile-cruises/sonesta-star-goddess-5-luxury-cruise)
    allEnabled.filter(f => f.scope === pageScope).forEach(pushItem);
    // 1b. Base vessel/page FAQs across any program tab (?program=...)
    if (pageScopeBase && pageScopeBase !== pageScope) {
      allEnabled.filter(f => f.scope === pageScopeBase).forEach(pushItem);
    }
    const ownedCount = picked.length;
    // 2. Section FAQs next (only if section scope differs from exact pageScope)
    if (scope && scope !== 'all' && scope !== pageScope && scope !== pageScopeBase) {
      allEnabled.filter(f => f.scope === scope).forEach(pushItem);
    }
    // 3. Global FAQs next
    allEnabled.filter(f => !f.scope || f.scope === 'all').forEach(pushItem);
    // 4. Never pull custom FAQs from other specific pages as fallback
    if (picked.length < 4) {
      allEnabled.filter(f => !f.scope || f.scope === 'all' || f.scope === scope || f.scope === pageScope || (pageScopeBase && f.scope === pageScopeBase)).forEach(pushItem);
    }

    const visibleFaqs = picked.slice(0, Math.max(7, ownedCount));
    if (!visibleFaqs.length) return '';

    const scopeLabels = {
      home: 'NILE CRUISES & DAHABIYAS · FAQ',
      'nile-cruises': 'NILE CRUISES · FREQUENTLY ASKED QUESTIONS',
      dahabiyas: 'DAHABIYA SAILING · FREQUENTLY ASKED QUESTIONS',
      sightseeing: 'SIGHTSEEING & NUBIAN EXCURSIONS · FAQ',
      journeys: 'TAILORED EGYPT JOURNEYS · FAQ'
    };

    return `
      <section class="faq-section accordion wrap section-space" id="page-faq" aria-labelledby="page-faq-heading">
        ${liveActionBar(`الأسئلة الشائعة (${pageScopeBase || pageScope})`, [
          { target: `create:faq:${pageScopeBase || pageScope}`, label: '+ إضافة سؤال جديد لهذه الصفحة', primary: true }
        ])}
        <div class="faq-header-row">
          <div>
            ${label(scopeLabels[scope] || 'FREQUENTLY ASKED QUESTIONS')}
            <h2 id="page-faq-heading">Everything you need to know<br><em>before you set sail.</em></h2>
          </div>
          <button type="button" class="button btn-outline faq-toggle-all-btn" id="faq-toggle-all" aria-expanded="false">
            <span class="faq-expand-lbl">Expand All</span>
            <span class="faq-collapse-lbl">Collapse All</span>
          </button>
        </div>
        <div class="faq-list">
          ${visibleFaqs.map((faq, idx) => {
            const isOwned = faq.scope === pageScope || (pageScopeBase && faq.scope === pageScopeBase);
            return `
            <details class="faq-item"${idx === 0 ? ' open' : ''}${isOwned ? liveListAttr('faqs', 'id:' + faq.id, 'سؤال شائع', { preview: faq.question }) : ''}>
              <summary><b class="faq-q-text"${isOwned ? liveTextAttr(`faqs[id=${faq.id}].question`) : ''}>${esc(faq.question)}</b>${isLiveEdit() ? `<button type="button" class="nt-live-faq-edit" data-live-edit-sec="faq:${esc(faq.id)}:${esc(pageScopeBase || pageScope)}">✏ تعديل</button>` : ''}</summary>
              <div class="faq-answer"><p${isOwned ? liveTextAttr(`faqs[id=${faq.id}].answer`) : ''}>${esc(faq.answer)}</p></div>
            </details>`;
          }).join('')}
        </div>
        ${liveListAddBtn('faqs', 'سؤال شائع')}
      </section>
    `;
  }

  const UTX_SKIP_SELECTOR = [
    '.nt-live-toolbar', '.nt-live-sec-bar', '.nt-live-inline-bar', '.nt-live-popover',
    '.nt-live-card-ctrl', '.nt-live-faq-edit', '.nt-live-hidden-stub', '.floating-admin-bar',
    '.nt-live-list-add-wrap', '.nt-live-list-add', '#nt-el-studio-bar', '#nt-el-inspector',
    '.nt-preview-stage', '.nt-preview-bezel', '.adm-shell', 'dialog',
    'script', 'style', 'noscript', 'svg', 'path', 'img', 'video', 'iframe',
    'input', 'textarea', 'select', 'option', 'datalist',
    '#bc-top-label', '#bc-season-pill', '#bc-top-price', '#bc-top-breakdown',
    '#sum-prog-title', '#sum-season-name', '#sum-cabin-name', '#sum-guests',
    '#sum-base-calc', '#sum-extras-count', '#sum-extras-subtotal', '#sum-addons-list', '#sum-grand-total',
    '#bf-inline-total', '#bf-inline-sub', '#sight-form-total', '#sight-form-sub',
    '#results-count', '#step-label', '#planner-error', '#bf-error-msg', '#contact-feedback',
    '.nct-pv', '.spc-add-btn-text', '.save-button', '#menu-toggle', '.nct-dc-num b',
    '.addon-price', '.spc-price-box strong'
  ].join(',');

  const UTX_ATOMIC_TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'LI', 'BLOCKQUOTE', 'DT', 'DD', 'FIGCAPTION', 'LEGEND']);
  const UTX_PURE_INLINE_TAGS = new Set(['EM', 'STRONG', 'B', 'I', 'U', 'SMALL', 'MARK', 'BR']);

  function utxHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function isMeaningfulUtxText(str) {
    const t = String(str || '').replace(/\s+/g, ' ').trim();
    if (t.length < 2) return false;
    if (/^[↗↙↖↘→←↑↓×✕✓✔•·/|\-+*:,.()[\]★☆♡♥\d\s$€£%]+$/.test(t)) return false;
    return /[A-Za-z\u0600-\u06FF\u00C0-\u024F]/.test(t);
  }

  function sanitizeLiveHtml(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html ?? '');
    const scrub = (node) => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType !== 1) return;
        const tag = ch.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
          ch.remove();
          return;
        }
        [...ch.attributes].forEach(attr => {
          if (/^on/i.test(attr.name) || (attr.name === 'href' && /^\s*javascript:/i.test(attr.value))) {
            ch.removeAttribute(attr.name);
          }
        });
        scrub(ch);
      });
    };
    scrub(tpl.content);
    return tpl.innerHTML.trim();
  }

  function syncToolbarHistoryButtons() {
    const adm = window.NileTrailsAdmin;
    $$('[data-live-undo]').forEach(b => { b.disabled = !adm?.canUndo?.(); });
    $$('[data-live-redo]').forEach(b => { b.disabled = !adm?.canRedo?.(); });
  }

  function applyAndDecorateUniversalText(rootEl, forceLive) {
    if (!rootEl) return;
    const overrides = CMS.getState().textOverrides || {};
    const live = forceLive !== undefined ? forceLive : isLiveEdit();
    const routeScope = getCurrentRouteScope();
    const occCounts = new Map();

    const getRegion = (el) => {
      if (el.closest('header.site-header')) return 'header';
      if (el.closest('footer.site-footer')) return 'footer';
      return routeScope;
    };

    const getLandmarkId = (el, region) => {
      const domEl = el.closest('[data-nt-dom-id]');
      if (domEl && domEl.dataset.ntDomId) return domEl.dataset.ntDomId;
      const lm = el.closest('[id]');
      if (lm && lm.id && lm.id !== 'app' && lm.id !== 'main') return lm.id;
      return region;
    };

    const nextUtxKey = (hostEl, sourceText) => {
      const region = getRegion(hostEl);
      const landmark = getLandmarkId(hostEl, region);
      const norm = String(sourceText || '').replace(/\s+/g, ' ').trim();
      const base = `${region}::${landmark}::h_${utxHash(norm)}`;
      const count = occCounts.get(base) || 0;
      occCounts.set(base, count + 1);
      return `${base}_${count}`;
    };

    const isPureAtomicInlineBlock = (el) => {
      if (!UTX_ATOMIC_TAGS.has(el.tagName)) return false;
      if (el.querySelector('[data-live-text], [data-utx-key]')) return false;
      const kids = el.querySelectorAll('*');
      for (const ch of kids) {
        if (!UTX_PURE_INLINE_TAGS.has(ch.tagName)) return false;
      }
      return true;
    };

    const walk = (node) => {
      if (!node || node.nodeType !== 1) return;
      if (node.matches(UTX_SKIP_SELECTOR) || node.hasAttribute('data-live-text') || node.hasAttribute('data-utx-key')) return;

      if (isPureAtomicInlineBlock(node)) {
        const rawTxt = node.textContent;
        if (!isMeaningfulUtxText(rawTxt)) return;
        const key = nextUtxKey(node, rawTxt);
        const hasInlineTags = node.children.length > 0;
        if (overrides[key] !== undefined) {
          if (hasInlineTags || /<(em|strong|b|i|u|small|br)\b/i.test(overrides[key])) {
            node.innerHTML = sanitizeLiveHtml(overrides[key]);
          } else {
            node.textContent = overrides[key];
          }
        }
        if (live) {
          node.dataset.utxKey = key;
          if (hasInlineTags) node.dataset.utxHtml = '1';
          if (!node.title) node.title = 'انقر للتعديل المباشر على النص (Enter للحفظ)';
        }
        return;
      }

      const childNodes = [...node.childNodes];
      for (const ch of childNodes) {
        if (ch.nodeType === 1) {
          walk(ch);
        } else if (ch.nodeType === 3) {
          const val = ch.nodeValue;
          if (!isMeaningfulUtxText(val)) continue;
          const lead = (val.match(/^\s*/) || [''])[0];
          const trail = (val.match(/\s*$/) || [''])[0];
          const core = val.trim();
          const key = nextUtxKey(node, core);
          const resolved = overrides[key] !== undefined ? String(overrides[key]) : core;
          if (live) {
            const tx = document.createElement('nt-tx');
            tx.dataset.utxKey = key;
            tx.title = 'انقر للتعديل المباشر على النص (Enter للحفظ)';
            tx.textContent = resolved;
            const frag = document.createDocumentFragment();
            if (lead) frag.appendChild(document.createTextNode(lead));
            frag.appendChild(tx);
            if (trail) frag.appendChild(document.createTextNode(trail));
            ch.replaceWith(frag);
          } else if (overrides[key] !== undefined) {
            ch.nodeValue = lead + resolved + trail;
          }
        }
      }
    };

    walk(rootEl);

    // Sync any page-scoped sightseeing or addon price text overrides into checkbox data attributes for the live calculator
    $$('.sight-place-card', rootEl).forEach(card => {
      const priceEl = card.querySelector('.spc-price-box strong');
      const chk = card.querySelector('.sight-journey-checkbox');
      if (priceEl && chk) {
        const m = priceEl.textContent.match(/\d+(?:\.\d+)?/);
        if (m) chk.dataset.sightPrice = m[0];
      }
    });
    $$('.addon-select-card', rootEl).forEach(card => {
      const priceEl = card.querySelector('.addon-price');
      const chk = card.querySelector('input[name="addons"]');
      if (priceEl && chk) {
        const m = priceEl.textContent.match(/\d+(?:\.\d+)?/);
        if (m) chk.dataset.addonPrice = m[0];
      }
    });
  }

  function startInlineTextEdit(el, opts = {}) {
    if (!el || !isLiveEdit() || el.isContentEditable) return false;
    const adm = window.NileTrailsAdmin;
    const path = el.dataset.liveText || '';
    const utxKey = el.dataset.utxKey || '';
    if (!path && !utxKey) return false;
    const isHtml = el.dataset.liveHtml === '1' || el.dataset.utxHtml === '1';
    const origContent = isHtml ? el.innerHTML : el.textContent;

    if (opts.pinStudio !== false) {
      const targetContainer = resolveEditableElement(el) || el;
      showElementStudioFor(targetContainer, true);
    }

    el.contentEditable = 'true';
    el.classList.add('nt-live-editing-now');
    el.focus();

    let editDone = false;
    const finishEdit = async (commit) => {
      if (editDone) return;
      editDone = true;
      el.removeEventListener('blur', onBlur);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('keyup', onKeyUp);
      el.contentEditable = 'false';
      el.classList.remove('nt-live-editing-now');
      if (!commit) {
        if (isHtml) el.innerHTML = origContent;
        else el.textContent = origContent;
        return;
      }
      const rawNext = isHtml ? sanitizeLiveHtml(el.innerHTML) : el.textContent.trim();
      if (rawNext !== String(origContent).trim() && rawNext.length > 0) {
        const savePromise = path
          ? adm?.saveInlinePath?.(path, rawNext, null)
          : (utxKey ? adm?.saveTextOverride?.(utxKey, rawNext, null) : null);
        if (path) {
          $$('[data-live-text]', $('#app')).forEach(other => {
            if (other === el || other.dataset.liveText !== path) return;
            if (isHtml) other.innerHTML = rawNext;
            else other.textContent = rawNext;
          });
        }
        syncToolbarHistoryButtons();
        await savePromise;

        if (!path && utxKey) {
          // 1. If edited price inside a page-scoped sightseeing or addon card, sync its calculator data attribute
          const sightCard = el.closest('.sight-place-card');
          if (sightCard && el.closest('.spc-price-box')) {
            const chk = sightCard.querySelector('.sight-journey-checkbox');
            const m = String(rawNext).match(/\d+(?:\.\d+)?/);
            if (chk && m) {
              chk.dataset.sightPrice = m[0];
              document.getElementById('program-workspace')?.dispatchEvent(new CustomEvent('niletrails:recalc'));
            }
          }
          const addonCard = el.closest('.addon-select-card');
          if (addonCard && el.closest('.addon-price')) {
            const chk = addonCard.querySelector('input[name="addons"]');
            const m = String(rawNext).match(/\d+(?:\.\d+)?/);
            if (chk && m) {
              chk.dataset.addonPrice = m[0];
              document.getElementById('program-workspace')?.dispatchEvent(new CustomEvent('niletrails:recalc'));
            }
          }

          // 2. If edited title/heading of an element with an image & link (or linked card), auto-update its link & target page with the same name
          const linkHost = el.closest('a[href], [data-nt-auto-link], .nt-blk-imglink, .experience-tile, .collection-card, .story-tile, .journey-feature-card, .sight-place-card, article, figure');
          const anchors = linkHost ? (linkHost.tagName === 'A' ? [linkHost] : [...linkHost.querySelectorAll('a[href]')]) : [];
          const isHeadingForLink = anchors.length > 0 && !el.closest('.spc-price-box, .addon-price, .card-footer') && (
            el.matches('h1, h2, h3, h4, h5, h6, strong, b, .nt-imglink-title') ||
            (el.closest('a[href]') && !linkHost.querySelector('h1, h2, h3, h4, h5, h6'))
          );
          if (isHeadingForLink && !anchors[0].dataset?.ntCustomHref) {
            const curHref = anchors[0].getAttribute('href') || '';
            if (!/^(https?:|mailto:|tel:|javascript:)/i.test(curHref)) {
              const oldSlugMatch = curHref.match(/#\/page\/([^/?#]+)/);
              const oldSlug = oldSlugMatch ? oldSlugMatch[1] : '';
              const domHost = el.closest('[data-nt-dom-id]');
              const reg = resolveDomRegionForEl(linkHost);
              const linkTargetSels = reg?.root ? anchors.map(a => JSON.stringify(buildDomDescriptor(a, reg.root))).filter(Boolean) : [];
              const mediaInfo = findPrimaryMedia(linkHost);
              const descEl = linkHost.querySelector('p');
              const syncRes = await adm?.syncDomLinkAndCustomPage?.({
                regionKey: reg?.key || getCurrentRouteScope(),
                domId: domHost?.dataset?.ntDomId || '',
                oldSlug,
                linkTargetSels,
                title: el.textContent.trim(),
                image: mediaInfo?.src || '',
                desc: descEl?.textContent?.trim() || ''
              });
              if (syncRes?.href) {
                anchors.forEach(a => a.setAttribute('href', syncRes.href));
              }
            }
          }
        }

        syncToolbarHistoryButtons();
        if (path && /(\.|^)(price|basePrice|priceDelta|nights|double|triple|single|title|name|tabLabel)$/i.test(path)) {
          captureStudioRestoreState(studioTrackedEl || el);
          route({ preserveScroll: true });
          return;
        }
      } else if (!rawNext.length) {
        if (isHtml) el.innerHTML = origContent;
        else el.textContent = origContent;
      }
      if (studioLocked && studioTrackedEl?.isConnected) {
        showElementStudioFor(studioTrackedEl, true);
      }
    };

    const onBlur = () => finishEdit(true);
    const onKey = (ke) => {
      ke.stopPropagation();
      if (ke.key === 'Escape') {
        ke.preventDefault();
        finishEdit(false);
        el.blur();
      } else if (ke.key === 'Enter' && !ke.shiftKey) {
        ke.preventDefault();
        finishEdit(true);
        el.blur();
      }
    };
    const onKeyUp = (ke) => {
      if (ke.key === ' ' && el.closest('button, summary')) {
        ke.preventDefault();
      }
      ke.stopPropagation();
    };

    el.addEventListener('blur', onBlur);
    el.addEventListener('keydown', onKey);
    el.addEventListener('keyup', onKeyUp);
    return true;
  }

  function enableInlineEditingIn(containerEl) {
    if (!containerEl || !isLiveEdit()) return;
    const adm = window.NileTrailsAdmin;
    const subMode = adm?.getSubMode ? adm.getSubMode() : 'select';

    $$('[data-live-text], [data-utx-key]', containerEl).forEach(el => {
      if (el.dataset.ntBoundInline === '1') return;
      el.dataset.ntBoundInline = '1';

      const activateEditor = (e) => {
        if (e.target.closest('button.nt-live-card-ctrl, button.nt-live-faq-edit')) return;
        if (e.type === 'click' && el.isContentEditable) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (e.type !== (subMode === 'select' ? 'click' : 'dblclick')) return;
        e.preventDefault();
        e.stopPropagation();
        startInlineTextEdit(el, { pinStudio: true });
      };

      el.addEventListener('click', activateEditor);
      if (subMode === 'browse' || subMode === 'elements') {
        el.addEventListener('dblclick', activateEditor);
      }
    });
  }

  /* =======================================================================
     UNIVERSAL ELEMENT DELETE & ADD-SAME-TYPE ENGINE (domEdits + Inspector)
     ======================================================================= */
  const LIVE_CHROME_SEL = '.nt-live-sec-bar, .nt-live-inline-bar, .nt-live-card-ctrl, .nt-live-faq-edit, .nt-live-list-add-wrap, .nt-live-toolbar, .nt-live-popover, #nt-el-studio-bar, #nt-el-inspector';
  const SHELL_PROTECTED_SEL = 'html, body, #app, main, header.site-header, .header-inner, .logo, footer.site-footer, .nt-live-sec, .hero-video-wrap, .nct-hero-shade, .tile-shade, .hero-gradient';

  function isLiveChromeElement(el) {
    return Boolean(el && el.nodeType === 1 && el.matches?.(LIVE_CHROME_SEL));
  }

  function getSemanticChildren(parent) {
    if (!parent) return [];
    const out = [];
    for (const ch of parent.children) {
      if (isLiveChromeElement(ch)) continue;
      if (ch.classList?.contains('nt-live-sec')) {
        for (const inner of ch.children) {
          if (!isLiveChromeElement(inner)) out.push(inner);
        }
      } else {
        out.push(ch);
      }
    }
    return out;
  }

  function getSemanticParent(el) {
    if (!el || !el.parentElement) return null;
    if (el.parentElement.classList?.contains('nt-live-sec')) {
      return el.parentElement.parentElement;
    }
    return el.parentElement;
  }

  function resolveDomRegionRoot(regionKey) {
    if (regionKey === 'header') return $('#app > header.site-header > .header-inner');
    if (regionKey === 'footer') return $('#app > footer.site-footer');
    return $('#app > main#main');
  }

  function resolveDomRegionForEl(el) {
    const hdr = $('#app > header.site-header > .header-inner');
    if (hdr && hdr.contains(el)) return { key: 'header', root: hdr };
    const ftr = $('#app > footer.site-footer');
    if (ftr && ftr.contains(el)) return { key: 'footer', root: ftr };
    return { key: getCurrentRouteScope(), root: $('#app > main#main') };
  }

  function buildDomDescriptor(el, regionRoot) {
    if (!el || !regionRoot || !regionRoot.contains(el)) return null;
    if (el.dataset?.ntDomId) return { domId: el.dataset.ntDomId, insertIndex: getSemanticChildren(getSemanticParent(el)).indexOf(el) };
    const steps = [];
    let cur = el;
    let anchorId = '';
    let anchorDomId = '';
    while (cur && cur !== regionRoot) {
      if (cur !== el && cur.dataset?.ntDomId) {
        anchorDomId = cur.dataset.ntDomId;
        break;
      }
      if (cur !== el && cur.id && cur.id !== 'app' && cur.id !== 'main' && regionRoot.querySelectorAll('#' + CSS.escape(cur.id)).length === 1) {
        anchorId = cur.id;
        break;
      }
      const pNode = getSemanticParent(cur);
      if (!pNode) break;
      const kids = getSemanticChildren(pNode);
      const idx = kids.indexOf(cur);
      if (idx < 0) return null;
      steps.unshift({ idx, tag: cur.tagName });
      cur = pNode;
    }
    const parentKids = getSemanticChildren(getSemanticParent(el));
    if (anchorDomId) {
      return { domId: anchorDomId, steps, insertIndex: Math.max(0, parentKids.indexOf(el)) };
    }
    return { anchorId, steps, insertIndex: Math.max(0, parentKids.indexOf(el)) };
  }

  function resolveDomTarget(regionRoot, rawSel) {
    if (!regionRoot || !rawSel) return null;
    let desc;
    try { desc = typeof rawSel === 'string' ? JSON.parse(rawSel) : rawSel; } catch { return null; }
    if (!desc) return null;
    if (desc.isRoot) return regionRoot;
    let cur = null;
    if (desc.domId) {
      cur = regionRoot.querySelector(`[data-nt-dom-id="${CSS.escape(desc.domId)}"]`);
      if (!cur || !desc.steps || !desc.steps.length) return cur;
    } else {
      cur = desc.anchorId ? regionRoot.querySelector('#' + CSS.escape(desc.anchorId)) : regionRoot;
    }
    if (!cur) return null;
    for (const step of (desc.steps || [])) {
      const kids = getSemanticChildren(cur);
      let next = kids[step.idx];
      if (!next && step.tag) next = kids.find(k => k.tagName === step.tag);
      if (!next) return null;
      cur = next;
    }
    return cur;
  }

  function parseInsertIndex(rawSel) {
    try {
      const d = typeof rawSel === 'string' ? JSON.parse(rawSel) : rawSel;
      return Number.isInteger(d?.insertIndex) ? d.insertIndex : -1;
    } catch { return -1; }
  }

  function sanitizeElementTemplateHtml(el) {
    const clone = el.cloneNode(true);
    clone.classList?.remove('nt-el-hover-target', 'nt-el-locked-target', 'nt-live-editing-now', 'nt-live-flash');
    $$(LIVE_CHROME_SEL, clone).forEach(n => n.remove());
    $$('script, iframe, object, embed', clone).forEach(n => n.remove());
    $$('nt-tx', clone).forEach(tx => {
      tx.replaceWith(document.createTextNode(tx.textContent));
    });
    const stripNodeAttrs = (node) => {
      if (node.nodeType !== 1) return;
      [...node.attributes].forEach(attr => {
        if (/^on/i.test(attr.name) || (attr.name === 'href' && /^\s*javascript:/i.test(attr.value))) {
          node.removeAttribute(attr.name);
        }
      });
      ['data-utx-key', 'data-utx-html', 'data-live-text', 'data-live-html', 'data-live-list', 'data-live-item',
       'data-live-kind', 'data-live-fallback', 'data-live-preview', 'data-live-base-price',
       'data-live-media', 'data-live-bg-media', 'data-bg-src', 'data-media-src',
       'data-nt-bound-inline', 'data-nt-sec-bound', 'data-nt-dom-id', 'contenteditable', 'spellcheck'].forEach(a => node.removeAttribute(a));
      if (node.getAttribute('title')?.includes('انقر للتعديل')) node.removeAttribute('title');
      [...node.children].forEach(stripNodeAttrs);
    };
    stripNodeAttrs(clone);
    return clone.outerHTML;
  }

  function createElementFromTemplate(html, newId) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '').trim();
    const el = tpl.content.firstElementChild;
    if (!el) return null;
    const suffix = String(newId || Date.now()).slice(-5);
    if (el.id) el.id = `${el.id}-${suffix}`;
    $$('[id]', el).forEach(child => { child.id = `${child.id}-${suffix}`; });
    el.dataset.ntDomId = newId;
    return el;
  }

  const ALLOWED_DOM_STYLE_PROPS = new Set([
    'color', 'backgroundColor', 'fontSize', 'fontWeight', 'fontFamily', 'textAlign', 'padding',
    'borderRadius', 'opacity', 'display', 'letterSpacing', 'lineHeight',
    'marginTop', 'marginBottom', 'borderColor', 'borderWidth', 'borderStyle', 'border',
    'boxShadow', 'maxWidth', 'height', 'minHeight', 'objectFit', 'aspectRatio', 'backdropFilter'
  ]);
  const ALLOWED_DOM_ATTR_NAMES = new Set(['src', 'alt', 'href', 'target', 'rel']);

  function applyDomMediaSwap(t, nextSrc, nextAlt) {
    if (!t || !t.parentElement) return t;
    const val = String(nextSrc || '').trim();
    if (!val) return t;
    if (t.matches?.('.page-hero, .hero-home, .nct-hero, .closing-banner')) {
      t.dataset.bgSrc = val;
      const oldWrap = t.querySelector(':scope > .hero-video-wrap');
      if (oldWrap) oldWrap.remove();
      if (isVideoMediaUrl(val)) {
        t.classList.add('has-video');
        const tmp = document.createElement('div');
        tmp.innerHTML = renderHeroVideoBg(val, IMG.sailing).trim();
        const wrap = tmp.firstElementChild;
        if (wrap) t.prepend(wrap);
        const v = wrap?.querySelector('video');
        if (v) { v.muted = true; v.play().catch(() => {}); }
      } else {
        t.classList.remove('has-video');
        const cssVar = t.classList.contains('hero-home') ? '--hero-img'
          : (t.classList.contains('closing-banner') ? '--closing-img' : '--page-img');
        t.style.setProperty(cssVar, `url('${val.replace(/'/g, '%27')}')`);
      }
      return t;
    }

    if (!t.matches?.('img, video, .nt-media-yt-wrap')) {
      t.setAttribute('src', val);
      return t;
    }

    const baseClasses = [...(t.classList || [])].filter(c => c !== 'nt-media-video' && c !== 'nt-media-yt-wrap');
    const altText = nextAlt !== undefined
      ? String(nextAlt || '')
      : (t.getAttribute('alt') || t.getAttribute('aria-label') || '');
    const styleCss = t.style?.cssText || '';
    const domId = t.dataset?.ntDomId || '';
    const liveMediaPath = t.dataset?.liveMedia || '';

    const ytId = extractYoutubeId(val);
    let nextNode;
    if (ytId) {
      nextNode = document.createElement('div');
      nextNode.className = ['nt-media-yt-wrap', ...baseClasses].join(' ').trim();
      nextNode.dataset.mediaSrc = val;
      nextNode.innerHTML = `<iframe class="nt-media-yt" src="https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&modestbranding=1&playsinline=1" frameborder="0" allow="autoplay; encrypted-media" tabindex="-1" title="${esc(altText || 'Video')}"></iframe>`;
    } else if (isVideoMediaUrl(val)) {
      nextNode = document.createElement('video');
      nextNode.className = ['nt-media-video', ...baseClasses].join(' ').trim();
      nextNode.src = val;
      nextNode.autoplay = true;
      nextNode.muted = true;
      nextNode.loop = true;
      nextNode.playsInline = true;
      nextNode.setAttribute('autoplay', '');
      nextNode.setAttribute('muted', '');
      nextNode.setAttribute('loop', '');
      nextNode.setAttribute('playsinline', '');
      nextNode.preload = 'metadata';
      if (altText) nextNode.setAttribute('aria-label', altText);
    } else {
      nextNode = document.createElement('img');
      if (baseClasses.length) nextNode.className = baseClasses.join(' ');
      nextNode.src = val;
      nextNode.alt = altText;
      nextNode.loading = 'lazy';
    }
    if (styleCss) nextNode.style.cssText = styleCss;
    if (domId) nextNode.dataset.ntDomId = domId;
    if (liveMediaPath) nextNode.dataset.liveMedia = liveMediaPath;
    t.replaceWith(nextNode);
    if (nextNode.tagName === 'VIDEO') {
      nextNode.muted = true;
      nextNode.play().catch(() => {});
    }
    return nextNode;
  }

  function placeDomInsertedNode(regionRoot, op, newEl) {
    const anchor = op.targetSel ? resolveDomTarget(regionRoot, op.targetSel) : null;
    if (anchor && !anchor.matches?.(SHELL_PROTECTED_SEL)) {
      const anchorHost = anchor.parentElement?.classList?.contains('nt-live-sec') ? anchor.parentElement : anchor;
      if (op.op === 'insert_before') anchorHost.before(newEl);
      else anchorHost.after(newEl);
      return true;
    }
    const parentNode = op.parentSel ? resolveDomTarget(regionRoot, op.parentSel) : null;
    if (!parentNode) return false;
    const kids = getSemanticChildren(parentNode);
    const idx = parseInsertIndex(op.targetSel);
    if (idx >= 0 && idx < kids.length) {
      const slot = kids[idx].parentElement?.classList?.contains('nt-live-sec') ? kids[idx].parentElement : kids[idx];
      slot.before(newEl);
    } else if (kids.length > 0) {
      const last = kids[kids.length - 1];
      const tail = last.parentElement?.classList?.contains('nt-live-sec') ? last.parentElement : last;
      tail.after(newEl);
    } else {
      parentNode.prepend(newEl);
    }
    return true;
  }

  function applyDomEdits(appRoot) {
    const st = CMS.getState();
    const editsByRegion = st.domEdits;
    if (!editsByRegion || typeof editsByRegion !== 'object') return;
    const scope = getCurrentRouteScope();
    if (scope.startsWith('admin')) return;
    const liveNow = isLiveEdit();
    const pairs = [
      ['header', resolveDomRegionRoot('header')],
      [scope, resolveDomRegionRoot(scope)],
      ['footer', resolveDomRegionRoot('footer')]
    ];
    for (const [regionKey, regionRoot] of pairs) {
      const ops = editsByRegion[regionKey];
      if (!regionRoot || !Array.isArray(ops) || !ops.length) continue;
      for (const op of ops) {
        if (op.op === 'delete') {
          const t = resolveDomTarget(regionRoot, op.targetSel);
          if (t && !t.matches?.(SHELL_PROTECTED_SEL)) {
            const semWrap = t.parentElement?.classList?.contains('nt-live-sec') ? t.parentElement : null;
            t.remove();
            if (semWrap && getSemanticChildren(semWrap).length === 0) semWrap.hidden = true;
          }
        } else if (op.op === 'insert_after' || op.op === 'insert_before' || op.op === 'insert_template') {
          const newEl = createElementFromTemplate(op.html, op.newId || ('nt-el-' + op.id));
          if (newEl) placeDomInsertedNode(regionRoot, op, newEl);
        } else if (op.op === 'set_style') {
          const t = resolveDomTarget(regionRoot, op.targetSel);
          if (t && op.styles && typeof op.styles === 'object') {
            for (const [k, v] of Object.entries(op.styles)) {
              if (!ALLOWED_DOM_STYLE_PROPS.has(k)) continue;
              if (k === 'display' && v === 'none' && liveNow) {
                t.dataset.ntLiveHidden = '1';
                t.classList.add('nt-el-live-hidden');
              } else {
                if (k === 'display' && v !== 'none') {
                  delete t.dataset.ntLiveHidden;
                  t.classList.remove('nt-el-live-hidden');
                }
                t.style[k] = String(v ?? '');
              }
            }
          }
        } else if (op.op === 'set_attr') {
          let t = resolveDomTarget(regionRoot, op.targetSel);
          if (t && op.attrs && typeof op.attrs === 'object') {
            if ('src' in op.attrs) {
              const rawSrc = String(op.attrs.src || '').trim();
              if (rawSrc && !/^\s*javascript:/i.test(rawSrc)) {
                t = applyDomMediaSwap(t, rawSrc, op.attrs.alt);
              }
            }
            for (const [k, v] of Object.entries(op.attrs)) {
              if (k === 'src') continue;
              if (!ALLOWED_DOM_ATTR_NAMES.has(k)) continue;
              if (k === 'href' && /^\s*javascript:/i.test(String(v || ''))) continue;
              if (v === '' || v === null || v === undefined) {
                t.removeAttribute(k);
              } else {
                t.setAttribute(k, String(v));
                if (k === 'alt' && t.tagName === 'VIDEO') t.setAttribute('aria-label', String(v));
              }
            }
          }
        } else if (op.op === 'move_sibling') {
          const t = resolveDomTarget(regionRoot, op.targetSel);
          if (!t || t.matches?.(SHELL_PROTECTED_SEL)) continue;
          const semP = getSemanticParent(t);
          if (!semP) continue;
          const kids = getSemanticChildren(semP);
          const idx = kids.indexOf(t);
          const delta = Number(op.delta) > 0 ? 1 : -1;
          const nextIdx = idx + delta;
          if (idx >= 0 && nextIdx >= 0 && nextIdx < kids.length && nextIdx !== idx) {
            const slot = t.parentElement?.classList?.contains('nt-live-sec') ? t.parentElement : t;
            const peer = kids[nextIdx];
            const peerHost = peer.parentElement?.classList?.contains('nt-live-sec') ? peer.parentElement : peer;
            if (delta < 0) peerHost.before(slot);
            else peerHost.after(slot);
            t.dataset.ntMovedOp = op.id;
          }
        }
      }
    }
  }

  function getDomTargetPayload(el) {
    if (!el) return null;
    const reg = resolveDomRegionForEl(el);
    if (!reg || !reg.root) return null;
    const desc = buildDomDescriptor(el, reg.root);
    if (!desc) return null;
    const targetSel = JSON.stringify(desc);
    const semP = getSemanticParent(el);
    const parentSel = JSON.stringify(semP === reg.root ? { isRoot: true } : buildDomDescriptor(semP, reg.root));
    return { regionKey: reg.key, root: reg.root, targetSel, parentSel };
  }

  function inferElementKindLabel(el) {
    if (!el) return 'عنصر';
    if (el.dataset?.liveKind) return el.dataset.liveKind;
    if (el.matches('.nct-hl')) return 'بطاقة ميزة';
    if (el.matches('.nct-pcard')) return 'بطاقة تسعير';
    if (el.matches('.nct-pol')) return 'صندوق سياسة';
    if (el.matches('.field-group, .contact-form label')) return 'حقل نموذج';
    if (el.matches('.three-notes > div, .planner-benefits > div')) return 'بطاقة ملاحظة';
    if (el.matches('a.button, button, .btn-gold, .btn-outline, .btn-glass')) return 'زر إجراء';
    if (el.matches('a')) return 'رابط';
    if (el.matches('h1, h2, h3, h4, h5, h6')) return 'عنوان';
    if (el.matches('p')) return 'فقرة نصية';
    if (el.matches('li')) return 'بند قائمة';
    if (el.matches('article')) return 'بطاقة عنصر';
    if (el.matches('section')) return el.hasAttribute('data-live-bg-media') ? 'خلفية القسم (صورة/فيديو)' : 'قسم كامل';
    if (el.matches('video, .nt-media-video, .nt-media-yt-wrap')) return 'فيديو';
    if (el.matches('.photo-frame, figure, img')) return 'صورة / وسائط';
    if (el.matches('hr')) return 'فاصل';
    return `عنصر ${el.tagName.toLowerCase()}`;
  }

  const EL_INLINE_LEAF_SEL = 'nt-tx, span:not(.signature-points > span), em, strong, b, i, u, small, svg, path, circle, rect, line, polygon';
  const EL_SEMANTIC_BLOCK_SEL = 'img, video, .nt-media-yt-wrap, .spc-photo, .card-photo, .tile-image, .signature-image, .about-image, .story-cover, .destination-photo, [data-live-media], [data-live-bg-media], h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, a, button, label.cabin-radio-card, label.addon-select-card, label.field-group, label.spc-add-journey-lbl, label.check-field, div.nct-hl, div.nct-pcard, div.nct-dc-meals-row, .eyebrow, .photo-frame, article, details, figure, section, hr, div.field-group, div.three-notes > div, div.planner-benefits > div';

  function resolveEditableElement(rawTarget) {
    if (!rawTarget) return null;
    const start = rawTarget.nodeType === 1 ? rawTarget : rawTarget.parentElement;
    if (!start || !$('#app')?.contains(start)) return null;
    if (start.closest(LIVE_CHROME_SEL) || start.closest('dialog, .adm-shell, #cms-toast')) return null;
    let el = start;
    if (el.matches?.('.tile-shade, .nct-hero-shade, .page-hero-shade, .hero-gradient, .closing-banner-shade, .hero-video-wrap, .hero-bg-video')) {
      const host = el.closest('.hero-home, .nct-hero, .page-hero, .closing-banner, .tile, .experience-tile, [data-live-bg-media]');
      if (host && $('#app').contains(host)) el = host;
    }
    if (el.matches(EL_INLINE_LEAF_SEL) && !el.hasAttribute('data-live-item') && !el.hasAttribute('data-live-media')) {
      const parentItem = el.closest('[data-live-item]');
      const sem = el.closest(EL_SEMANTIC_BLOCK_SEL);
      el = (sem && $('#app').contains(sem)) ? sem : (parentItem || el);
    }
    if (el.matches(SHELL_PROTECTED_SEL)) return null;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
      el = el.closest('.field-group, label') || el.parentElement;
    }
    if (!el || el.matches(SHELL_PROTECTED_SEL) || !$('#app')?.contains(el)) return null;
    return el;
  }

  function getFallbackDataForElement(el) {
    const key = el?.dataset?.liveFallback || '';
    if (!key) return undefined;
    return getSampleForListPath(el.dataset.liveList, key, el.dataset.liveBasePrice || 750);
  }

  const BRAND_COLOR_SWATCHES = ['#0d2a3a', '#c7a36a', '#1c3948', '#21784e', '#fcfaf6', '#ffffff', '#b91c1c'];
  const INSERT_BLOCK_PRESETS = [
    { key: 'image-link', icon: '🖼🔗', label: 'صورة ولينك (صفحة)', html: '<a href="#/page/new-linked-card" class="experience-tile nt-blk-imglink" data-nt-auto-link="1" style="display:block;min-height:280px;margin:14px 0;text-decoration:none"><div class="tile-image"><img src="assets/nile-sailing.webp" alt="بطاقة جديدة" loading="lazy"></div><div class="tile-shade"></div><div class="tile-top">NEW<span>EXPERIENCE</span></div><div class="tile-bottom"><h3>بطاقة جديدة — انقر لتسميتها</h3><p>وصف مختصر — يتم إنشاء رابط وصفحة خاصة بنفس الاسم تلقائياً.</p><span>Explore this way <b>↗</b></span></div></a>' },
    { key: 'heading', icon: 'H', label: 'عنوان رئيسي', html: '<h3 class="nt-blk-heading" style="margin:12px 0;font-family:var(--serif);color:var(--navy)">عنوان جديد قابل للتعديل</h3>' },
    { key: 'subheading', icon: 'H4', label: 'عنوان فرعي', html: '<h4 class="nt-blk-subheading" style="margin:8px 0;font-family:var(--serif);color:#1c3948;font-size:20px">عنوان فرعي للتوضيح</h4>' },
    { key: 'paragraph', icon: '¶', label: 'فقرة نصية', html: '<p class="nt-blk-para" style="margin:10px 0;line-height:1.7">فقرة نصية جديدة — انقر للتعديل المباشر وإضافة تفاصيل الرحلة أو المزايا.</p>' },
    { key: 'button', icon: '🔘', label: 'زر ذهبي', html: '<a href="#/plan-your-journey" class="button btn-gold nt-blk-btn" style="margin:8px 0">استكشف التفاصيل<span aria-hidden="true">↗</span></a>' },
    { key: 'whatsapp-btn', icon: '💬', label: 'زر واتساب', html: '<a href="https://wa.me/201020885735" target="_blank" rel="noopener" class="button btn-outline nt-blk-wa" style="margin:8px 0;border-color:#21784e;color:#21784e">💬 تواصل عبر واتساب</a>' },
    { key: 'badge', icon: '🏷', label: 'شارة مميزة', html: '<span class="eyebrow nt-blk-badge" style="margin:6px 0"><span class="eyebrow-mark"></span>شارة مميزة جديدة</span>' },
    { key: 'card', icon: '📦', label: 'بطاقة ميزة', html: '<div class="nct-hl nt-blk-card"><div class="nct-hl-icon">✦</div><b>ميزة إضافية جديدة</b><small>وصف مختصر يوضح قيمة التجربة للزائر.</small></div>' },
    { key: 'image', icon: '🖼', label: 'صورة / إطار', html: '<figure class="photo-frame nt-blk-img" style="margin:14px 0"><img src="assets/nile-sailing.webp" alt="Nile Sailing Media" loading="lazy"></figure>' },
    { key: 'video', icon: '🎬', label: 'فيديو سينمائي', html: '<figure class="photo-frame nt-blk-vid" style="margin:14px 0"><video class="nt-media-video" src="assets/hero-nile-cruise.mp4" autoplay muted loop playsinline preload="metadata" style="width:100%;border-radius:14px;display:block"></video></figure>' },
    { key: 'two-cols', icon: '◫', label: 'عمودان متجاوران', html: '<div class="nt-blk-cols" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin:16px 0"><div style="padding:18px;background:#fcfaf6;border:1px solid rgba(199,163,106,0.3);border-radius:14px"><h4 style="margin:0 0 8px;font-family:var(--serif)">العمود الأول</h4><p style="margin:0;color:#475569">تفاصيل أو مزايا العمود الأول قابلة للتعديل المباشر.</p></div><div style="padding:18px;background:#fcfaf6;border:1px solid rgba(199,163,106,0.3);border-radius:14px"><h4 style="margin:0 0 8px;font-family:var(--serif)">العمود الثاني</h4><p style="margin:0;color:#475569">تفاصيل أو مزايا العمود الثاني قابلة للتعديل المباشر.</p></div></div>' },
    { key: 'price-box', icon: '💲', label: 'بطاقة سعر كروز', html: '<div class="nct-pcard nt-blk-price" style="margin:12px 0"><span class="nct-pcard-tag">Standard Suite</span><h4>كابينة أو باقة خاصة</h4><div class="nct-pcard-price">$850 <small>للشخص</small></div><p>إقامة كاملة مع الوجبات والرحلات الإرشادية.</p></div>' },
    { key: 'itinerary-day', icon: '📅', label: 'يوم برنامج كروز', html: '<article class="nct-day-card nt-blk-day" style="margin:12px 0"><div class="nct-dc-badge"><span class="nct-dc-lbl">اليوم</span><strong class="nct-dc-num">01</strong></div><div class="nct-dc-body"><div class="nct-dc-head"><h4>الأقصر — الصعود وزيارة الكرنك</h4><span class="nct-dc-meals">الغداء، العشاء</span></div><p>التسجيل على متن الباخرة، الغداء، ثم جولة خاصة في معبد الكرنك والأقصر.</p></div></article>' },
    { key: 'checklist', icon: '✓', label: 'قائمة مزايا ✓', html: '<ul class="nct-list-yes nt-blk-list" style="margin:12px 0;padding:16px 24px;background:#fcfaf6;border-radius:12px"><li>إقامة فاخرة شاملة جميع الوجبات</li><li>مرشد سياحي خاص (Egyptologist)</li><li>انتقالات خاصة مكيفة</li></ul>' },
    { key: 'faq-item', icon: '❓', label: 'سؤال وجواب', html: '<details class="faq-item nt-blk-faq" open style="margin:10px 0;padding:14px 18px;background:#fff;border:1px solid #e2e8f0;border-radius:12px"><summary style="font-weight:700;cursor:pointer">سؤال شائع جديد — انقر لتعديله؟</summary><p style="margin:10px 0 0;color:#475569">اكتب الإجابة التفصيلية هنا لمساعدة ضيوف الرحلة.</p></details>' },
    { key: 'divider', icon: '➖', label: 'فاصل ذهبي', html: '<hr class="nt-blk-divider" style="border:0;border-top:1px solid rgba(199,163,106,0.45);margin:18px 0">' }
  ];

  let studioTrackedEl = null;
  let studioLocked = false;
  let studioHoverTimer = null;
  let pendingRestoreStudio = null;

  function rgbToHex(rgb) {
    if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '';
    const m = String(rgb).match(/\d+/g);
    if (!m || m.length < 3) return '';
    return '#' + m.slice(0, 3).map(n => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')).join('');
  }

  function getMediaNodeSrc(node) {
    if (!node) return '';
    if (node.dataset?.liveBgMedia !== undefined || node.dataset?.bgSrc !== undefined) return node.dataset.bgSrc || '';
    if (node.classList?.contains('nt-media-yt-wrap')) return node.dataset.mediaSrc || '';
    if (node.tagName === 'VIDEO') return node.getAttribute('src') || node.querySelector('source')?.getAttribute('src') || '';
    if (node.tagName === 'IMG') return node.getAttribute('src') || '';
    return '';
  }

  function findPrimaryMedia(el) {
    if (!el) return null;
    if (el.hasAttribute?.('data-live-bg-media') || el.matches?.('.page-hero, .hero-home, .nct-hero, .closing-banner')) {
      return {
        node: el,
        isBg: true,
        livePath: el.dataset?.liveBgMedia || '',
        src: el.dataset?.bgSrc || '',
        alt: ''
      };
    }
    if (el.matches?.('img, video, .nt-media-yt-wrap')) {
      return {
        node: el,
        isBg: false,
        livePath: el.dataset?.liveMedia || '',
        src: getMediaNodeSrc(el),
        alt: el.getAttribute('alt') || el.getAttribute('aria-label') || ''
      };
    }
    if (el.matches('section, article.page-shell')) return null;
    const node = el.querySelector('[data-live-media], img, video, .nt-media-yt-wrap');
    if (node) {
      return {
        node,
        isBg: false,
        livePath: node.dataset?.liveMedia || '',
        src: getMediaNodeSrc(node),
        alt: node.getAttribute('alt') || node.getAttribute('aria-label') || ''
      };
    }
    const bgNode = el.querySelector('[data-live-bg-media]');
    if (bgNode) {
      return {
        node: bgNode,
        isBg: true,
        livePath: bgNode.dataset?.liveBgMedia || '',
        src: bgNode.dataset?.bgSrc || '',
        alt: ''
      };
    }
    return null;
  }

  function renderInspectorThumbHtml(src) {
    const val = String(src || '').trim();
    const ytId = extractYoutubeId(val);
    if (ytId) {
      return `<div class="nt-insp-thumb is-yt">▶ فيديو YouTube (${esc(ytId)})</div>`;
    }
    if (isVideoMediaUrl(val)) {
      return `<video class="nt-insp-thumb" src="${esc(val)}" autoplay muted loop playsinline controls preload="metadata"></video>`;
    }
    return `<img class="nt-insp-thumb" src="${esc(val || IMG.sailing)}" alt="">`;
  }

  function findPrimaryLink(el) {
    if (!el) return null;
    if (el.tagName === 'A') return el;
    const up = el.closest('a');
    if (up && $('#app')?.contains(up)) return up;
    if (!el.matches('section')) {
      const links = el.querySelectorAll('a');
      if (links.length === 1) return links[0];
    }
    return null;
  }

  function findPrimaryTextNode(el) {
    if (!el) return null;
    if (el.matches('[data-live-text], [data-utx-key]')) return el;
    return el.querySelector('[data-live-text], [data-utx-key]');
  }

  function getLiveMinTop(forEl) {
    const hdr = document.querySelector('.site-header');
    if (hdr && !hdr.contains(forEl)) {
      const hb = hdr.getBoundingClientRect().bottom;
      const sub = document.querySelector('.nct-subnav');
      if (sub && !sub.contains(forEl)) {
        const sb = sub.getBoundingClientRect();
        if (sb.top <= hb + 4 && getComputedStyle(sub).position === 'sticky') {
          return Math.max(8, sb.bottom + 4);
        }
      }
      return Math.max(8, hb + 4);
    }
    return 8;
  }

  function positionFloatingOverlay(panel, anchorRect, opts = {}) {
    if (!panel || !anchorRect) return;
    panel.style.maxHeight = '';
    const pw = panel.offsetWidth || 280;
    const ph = panel.offsetHeight || 36;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const minTop = opts.minTop ?? 8;
    const gap = opts.gap ?? 6;
    let topPos;
    let leftPos;
    if (opts.preferAbove) {
      const aboveTop = anchorRect.top - ph - gap;
      if (aboveTop >= minTop) {
        topPos = aboveTop;
      } else {
        const belowTop = anchorRect.bottom + gap;
        if (belowTop + ph <= vh - 8) topPos = belowTop;
        else if (opts.insideFallback) topPos = Math.max(minTop, Math.min(anchorRect.top + gap, vh - ph - 8));
        else topPos = Math.max(minTop, Math.min(vh - ph - 8, belowTop));
      }
      leftPos = Math.max(8, Math.min(vw - pw - 8, anchorRect.right - pw));
    } else {
      if (opts.preferSide) {
        const rightFit = vw - anchorRect.right - gap >= pw + 8;
        const leftFit = anchorRect.left - gap >= pw + 8;
        if (rightFit || leftFit) {
          leftPos = rightFit ? anchorRect.right + gap : anchorRect.left - pw - gap;
          const maxH = Math.max(200, vh - minTop - 10);
          panel.style.maxHeight = `${maxH}px`;
          const usedH = Math.min(ph, maxH);
          topPos = Math.max(minTop, Math.min(vh - usedH - 8, anchorRect.top));
          panel.style.top = `${Math.round(topPos)}px`;
          panel.style.left = `${Math.round(leftPos)}px`;
          return;
        }
      }
      const belowSpace = Math.max(0, vh - (anchorRect.bottom + gap) - 8);
      const aboveSpace = Math.max(0, anchorRect.top - gap - minTop);
      if (belowSpace >= ph || belowSpace >= 220 || belowSpace >= aboveSpace) {
        panel.style.maxHeight = `${Math.max(180, belowSpace)}px`;
        topPos = anchorRect.bottom + gap;
      } else {
        const capped = Math.max(180, aboveSpace);
        panel.style.maxHeight = `${capped}px`;
        topPos = Math.max(minTop, anchorRect.top - gap - Math.min(ph, capped));
      }
      leftPos = Math.max(8, Math.min(vw - pw - 8, anchorRect.right - pw));
    }
    panel.style.top = `${Math.round(Math.max(minTop, topPos))}px`;
    panel.style.left = `${Math.round(leftPos)}px`;
  }

  function positionElementInspector(insp, el, bar) {
    if (!insp || insp.hidden || !el) return;
    const anchor = bar && !bar.hidden ? bar.getBoundingClientRect() : el.getBoundingClientRect();
    positionFloatingOverlay(insp, anchor, {
      preferAbove: false,
      preferSide: true,
      minTop: getLiveMinTop(el),
      gap: 10
    });
  }

  function isPointInHoverBridge(cx, cy, trackedEl, bar) {
    if (!bar || bar.hidden) return false;
    const b = bar.getBoundingClientRect();
    if (cx >= b.left - 16 && cx <= b.right + 16 && cy >= b.top - 18 && cy <= b.bottom + 18) return true;
    if (!trackedEl || !trackedEl.isConnected) return false;
    const t = trackedEl.getBoundingClientRect();
    const minX = Math.max(t.left, b.left) - 12;
    const maxX = Math.min(t.right, b.right) + 12;
    const minY = Math.min(t.bottom, b.bottom) - 6;
    const maxY = Math.max(t.top, b.top) + 6;
    return minX <= maxX && cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
  }

  function hideElementInspector() {
    const insp = document.getElementById('nt-el-inspector');
    if (insp) insp.hidden = true;
    const inspBtn = document.getElementById('nt-el-insp-btn');
    if (inspBtn) {
      inspBtn.classList.remove('is-active');
      inspBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function hideElementStudioBar() {
    if (studioTrackedEl) {
      studioTrackedEl.classList?.remove('nt-el-hover-target', 'nt-el-locked-target');
      studioTrackedEl = null;
    }
    studioLocked = false;
    hideElementInspector();
    const bar = document.getElementById('nt-el-studio-bar');
    if (bar) bar.hidden = true;
  }

  function captureStudioRestoreState(el, overrides = {}) {
    const insp = document.getElementById('nt-el-inspector');
    const wasInspOpen = Boolean(insp && !insp.hidden);
    const tab = insp?.dataset?.activeTab || 'style';
    if (overrides.clear) {
      pendingRestoreStudio = null;
      return;
    }
    const base = el ? getDomTargetPayload(el) : null;
    pendingRestoreStudio = {
      regionKey: base?.regionKey || '',
      targetSel: overrides.targetSel ?? base?.targetSel ?? '',
      domId: overrides.domId ?? el?.dataset?.ntDomId ?? '',
      movedOpId: overrides.movedOpId || '',
      listPath: overrides.listPath ?? el?.dataset?.liveList ?? '',
      listIdx: overrides.listIdx,
      openInspector: overrides.openInspector ?? wasInspOpen,
      activeTab: overrides.activeTab || tab
    };
  }

  function ensureElementInspector() {
    let insp = document.getElementById('nt-el-inspector');
    if (insp) return insp;
    insp = document.createElement('div');
    insp.id = 'nt-el-inspector';
    insp.className = 'nt-el-inspector';
    insp.dir = 'rtl';
    insp.hidden = true;
    document.body.appendChild(insp);
    return insp;
  }

  const INSPECTOR_STYLE_PRESETS = {
    'luxury-gold': { backgroundColor: '#c7a36a', color: '#0d2a3a', borderRadius: '14px', padding: '14px', fontWeight: '700', border: '1px solid #b48a4e' },
    'royal-navy': { backgroundColor: '#0d2a3a', color: '#fcfaf6', borderRadius: '16px', padding: '18px', border: '1px solid rgba(199,163,106,0.4)' },
    'warm-cream': { backgroundColor: '#fcfaf6', color: '#0d2a3a', borderRadius: '14px', padding: '18px', border: '1px solid rgba(199,163,106,0.35)' },
    'gold-outline': { backgroundColor: 'transparent', border: '2px solid #c7a36a', borderRadius: '14px', padding: '14px' },
    'elevated-card': { backgroundColor: '#ffffff', borderRadius: '18px', padding: '20px', boxShadow: '0 16px 38px rgba(13,42,58,0.14)', border: '1px solid rgba(13,42,58,0.08)' },
    'glass-pill': { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: '999px', padding: '10px', boxShadow: '0 8px 24px rgba(13,42,58,0.10)', border: '1px solid rgba(199,163,106,0.35)' }
  };

  function openElementInspector(el, initialTab = 'style') {
    if (!el || !el.isConnected) return;
    const insp = ensureElementInspector();
    const adm = window.NileTrailsAdmin;
    const cs = getComputedStyle(el);
    const kind = inferElementKindLabel(el);
    const mediaInfo = findPrimaryMedia(el);
    const linkEl = findPrimaryLink(el);
    const hasMedia = Boolean(mediaInfo || linkEl);
    const tab = (initialTab === 'media' && !hasMedia) ? 'style' : initialTab;
    insp.dataset.activeTab = tab;

    const fontPx = Math.max(10, Math.min(96, parseInt(cs.fontSize, 10) || 16));
    const padPx = Math.max(0, Math.min(72, parseInt(el.style.padding || cs.paddingTop, 10) || 0));
    const radPx = Math.max(0, Math.min(48, parseInt(cs.borderRadius, 10) || 0));
    const opPct = Math.max(10, Math.min(100, Math.round((parseFloat(cs.opacity ?? 1) || 1) * 100)));
    const lhVal = Math.max(10, Math.min(26, Math.round(((parseFloat(el.style.lineHeight) || (parseInt(cs.lineHeight, 10) / fontPx) || 1.5)) * 10)));
    const mbPx = Math.max(0, Math.min(80, parseInt(el.style.marginBottom || cs.marginBottom, 10) || 0));
    const curColor = rgbToHex(cs.color) || '#0d2a3a';
    const curBg = rgbToHex(cs.backgroundColor) || '#ffffff';
    const curAlign = cs.textAlign || 'start';
    const curWeight = Number(cs.fontWeight) || 400;
    const curFont = el.style.fontFamily || '';
    const st = CMS.getState();
    const customPagesList = Array.isArray(st?.customPages) ? st.customPages : [];

    insp.innerHTML = `
      <div class="nt-insp-head">
        <strong>🎨 خصائص: ${esc(kind)}</strong>
        <div class="nt-insp-tabs" role="tablist">
          <button type="button" class="${tab === 'style' ? 'is-on' : ''}" data-insp-tab="style">تنسيق</button>
          ${hasMedia ? `<button type="button" class="${tab === 'media' ? 'is-on' : ''}" data-insp-tab="media">${mediaInfo ? 'صورة / فيديو' : 'رابط'}</button>` : ''}
          <button type="button" class="${tab === 'insert' ? 'is-on' : ''}" data-insp-tab="insert">+ إدراج</button>
        </div>
        <button type="button" class="nt-insp-close" data-insp-close title="إغلاق اللوحة">✕</button>
      </div>
      <div class="nt-insp-body" data-insp-panel="style" ${tab === 'style' ? '' : 'hidden'}>
        <div class="nt-insp-row">
          <label>✨ قوالب تصميم جاهزة بنقرة واحدة</label>
          <div class="nt-insp-pills" style="flex-wrap:wrap;gap:4px">
            <button type="button" data-insp-preset="luxury-gold" title="خلفية ذهبية فاخرة">✨ ذهبي فاخر</button>
            <button type="button" data-insp-preset="royal-navy" title="خلفية كحلي ملكي">⚓ كحلي ملكي</button>
            <button type="button" data-insp-preset="warm-cream" title="بطاقة كريمي دافئة">📜 كريمي دافئ</button>
            <button type="button" data-insp-preset="gold-outline" title="إطار ذهبي أنيق">▭ إطار ذهبي</button>
            <button type="button" data-insp-preset="elevated-card" title="بطاقة بيضاء بظل بارز">💎 بطاقة بارزة</button>
            <button type="button" data-insp-preset="glass-pill" title="شارة زجاجية دائرية">🫧 شارة دائرية</button>
          </div>
        </div>
        <div class="nt-insp-row">
          <label>نوع الخط وحجمه السريع (<span id="nt-insp-fs-val">${fontPx}px</span>)</label>
          <div class="nt-insp-pills" style="margin-bottom:6px;flex-wrap:wrap">
            <button type="button" class="${curFont.includes('serif') ? 'is-on' : ''}" data-insp-style-btn="fontFamily" data-val="var(--serif)">كلاسيكي Serif</button>
            <button type="button" class="${curFont.includes('sans') ? 'is-on' : ''}" data-insp-style-btn="fontFamily" data-val="var(--sans)">عصري Sans</button>
            <button type="button" class="${!curFont ? 'is-on' : ''}" data-insp-style-btn="fontFamily" data-val="">افتراضي</button>
            <span class="nt-insp-sep">|</span>
            ${[14, 18, 24, 32, 44].map(sz => `<button type="button" class="${fontPx === sz ? 'is-on' : ''}" data-insp-style-btn="fontSize" data-val="${sz}px">${sz}</button>`).join('')}
          </div>
          <input type="range" min="10" max="88" value="${fontPx}" data-insp-style-range="fontSize" data-unit="px" data-val-out="#nt-insp-fs-val">
        </div>
        <div class="nt-insp-row">
          <label>وزن الخط والمحاذاة</label>
          <div class="nt-insp-pills">
            <button type="button" class="${curWeight < 550 ? 'is-on' : ''}" data-insp-style-btn="fontWeight" data-val="400">عادي</button>
            <button type="button" class="${curWeight >= 550 && curWeight < 680 ? 'is-on' : ''}" data-insp-style-btn="fontWeight" data-val="600">متوسط</button>
            <button type="button" class="${curWeight >= 680 ? 'is-on' : ''}" data-insp-style-btn="fontWeight" data-val="700">عريض</button>
            <span class="nt-insp-sep">|</span>
            <button type="button" class="${curAlign === 'right' ? 'is-on' : ''}" data-insp-style-btn="textAlign" data-val="right" title="يمين">⇥</button>
            <button type="button" class="${curAlign === 'center' ? 'is-on' : ''}" data-insp-style-btn="textAlign" data-val="center" title="وسط">↔</button>
            <button type="button" class="${curAlign === 'left' ? 'is-on' : ''}" data-insp-style-btn="textAlign" data-val="left" title="يسار">⇤</button>
          </div>
        </div>
        <div class="nt-insp-row">
          <label>لون النص</label>
          <div class="nt-insp-swatches">
            ${BRAND_COLOR_SWATCHES.map(c => `<button type="button" class="nt-swatch ${curColor === c ? 'is-on' : ''}" style="background:${c}" data-insp-swatch="color" data-val="${c}" title="${c}"></button>`).join('')}
            <input type="color" value="${curColor}" data-insp-color="color" title="اختر أي لون">
          </div>
        </div>
        <div class="nt-insp-row">
          <label>لون الخلفية</label>
          <div class="nt-insp-swatches">
            <button type="button" class="nt-swatch is-clear" data-insp-swatch="backgroundColor" data-val="transparent" title="شفاف">∅</button>
            ${BRAND_COLOR_SWATCHES.map(c => `<button type="button" class="nt-swatch ${curBg === c ? 'is-on' : ''}" style="background:${c}" data-insp-swatch="backgroundColor" data-val="${c}" title="${c}"></button>`).join('')}
            <input type="color" value="${curBg}" data-insp-color="backgroundColor" title="اختر أي خلفية">
          </div>
        </div>
        <div class="nt-insp-row">
          <label>الإطار والظل (Border & Shadow)</label>
          <div class="nt-insp-pills" style="flex-wrap:wrap;gap:4px">
            <button type="button" data-insp-style-btn="border" data-val="none">بدون إطار</button>
            <button type="button" data-insp-style-btn="border" data-val="1px solid #c7a36a">إطار ذهبي</button>
            <button type="button" data-insp-style-btn="border" data-val="1px solid #0d2a3a">إطار كحلي</button>
            <button type="button" data-insp-style-btn="border" data-val="1px solid #e2e8f0">إطار خفيف</button>
            <span class="nt-insp-sep">|</span>
            <button type="button" data-insp-style-btn="boxShadow" data-val="none">بدون ظل</button>
            <button type="button" data-insp-style-btn="boxShadow" data-val="0 6px 18px rgba(13,42,58,0.09)">ظل ناعم</button>
            <button type="button" data-insp-style-btn="boxShadow" data-val="0 16px 38px rgba(13,42,58,0.18)">ظل عميق</button>
          </div>
        </div>
        <div class="nt-insp-row">
          <label>مساحة داخلية (<span id="nt-insp-pad-val">${padPx}px</span>)</label>
          <input type="range" min="0" max="64" value="${padPx}" data-insp-style-range="padding" data-unit="px" data-val-out="#nt-insp-pad-val">
        </div>
        <div class="nt-insp-row">
          <label>تباعد أسفل العنصر (<span id="nt-insp-mb-val">${mbPx}px</span>)</label>
          <input type="range" min="0" max="80" value="${mbPx}" data-insp-style-range="marginBottom" data-unit="px" data-val-out="#nt-insp-mb-val">
        </div>
        <div class="nt-insp-row">
          <label>ارتفاع السطر (<span id="nt-insp-lh-val">${(lhVal / 10).toFixed(1)}</span>)</label>
          <input type="range" min="10" max="24" value="${lhVal}" data-insp-style-range="lineHeight" data-unit="" data-scale="0.1" data-val-out="#nt-insp-lh-val">
        </div>
        <div class="nt-insp-row">
          <label>استدارة الحواف (<span id="nt-insp-rad-val">${radPx}px</span>)</label>
          <input type="range" min="0" max="44" value="${radPx}" data-insp-style-range="borderRadius" data-unit="px" data-val-out="#nt-insp-rad-val">
        </div>
        <div class="nt-insp-row">
          <label>الشفافية (<span id="nt-insp-op-val">${opPct}%</span>)</label>
          <input type="range" min="15" max="100" value="${opPct}" data-insp-style-range="opacity" data-unit="%" data-scale="0.01" data-val-out="#nt-insp-op-val">
        </div>
        <div class="nt-insp-foot">
          <button type="button" class="nt-insp-reset" data-insp-reset-style>↺ استعادة التنسيق الأصلي</button>
        </div>
      </div>

      ${hasMedia ? `
      <div class="nt-insp-body" data-insp-panel="media" ${tab === 'media' ? '' : 'hidden'}>
        ${mediaInfo ? `
          <div class="nt-insp-row">
            <label>${mediaInfo.isBg ? 'خلفية القسم (صورة أو فيديو)' : 'الوسائط الحالية (صورة أو فيديو)'}</label>
            <div id="nt-insp-preview-wrap">${renderInspectorThumbHtml(mediaInfo.src)}</div>
            <label style="margin-top:6px">اختر من مكتبة الموقع (صور أو فيديو جاهز)</label>
            <select id="nt-insp-media-preset">
              <option value="">— اختر صورة أو فيديو من المكتبة —</option>
              <optgroup label="🎬 فيديوهات جاهزة (Videos)">
                ${(adm?.PRESET_VIDEOS || []).map(([lbl, u]) => `<option value="${esc(u)}" ${mediaInfo.src === u ? 'selected' : ''}>🎬 ${esc(lbl)}</option>`).join('')}
              </optgroup>
              <optgroup label="🖼 صور الموقع (Images)">
                ${(adm?.PRESET_IMAGES || []).map(([lbl, u]) => `<option value="${esc(u)}" ${mediaInfo.src === u ? 'selected' : ''}>🖼 ${esc(lbl)}</option>`).join('')}
              </optgroup>
            </select>
            <label style="margin-top:6px">أو ضع رابط صورة / فيديو / YouTube</label>
            <input type="text" id="nt-insp-img-src" value="${esc(mediaInfo.src)}" placeholder="assets/... أو https://... أو رابط يوتيوب">
            ${mediaInfo.isBg ? '' : `
              <label style="margin-top:6px">وصف توضيحي (Alt)</label>
              <input type="text" id="nt-insp-img-alt" value="${esc(mediaInfo.alt)}" placeholder="وصف مختصر للصورة أو الفيديو">
              <label style="margin-top:6px">طريقة عرض وأبعاد الوسائط (Object Fit & Ratio)</label>
              <div class="nt-insp-pills" style="flex-wrap:wrap;gap:4px">
                <button type="button" data-insp-media-style="objectFit" data-val="cover">ملء (Cover)</button>
                <button type="button" data-insp-media-style="objectFit" data-val="contain">احتواء كامل (Contain)</button>
                <span class="nt-insp-sep">|</span>
                <button type="button" data-insp-media-style="aspectRatio" data-val="">تلقائي</button>
                <button type="button" data-insp-media-style="aspectRatio" data-val="16/9">16:9</button>
                <button type="button" data-insp-media-style="aspectRatio" data-val="4/3">4:3</button>
                <button type="button" data-insp-media-style="aspectRatio" data-val="1/1">1:1</button>
              </div>
            `}
            <div class="nt-insp-media-btns">
              <input type="file" id="nt-insp-file" accept="image/*,video/mp4,video/webm,video/quicktime,.mov,.m4v,.ogv" hidden>
              <button type="button" id="nt-insp-upload-btn">📤 رفع صورة / فيديو</button>
              <button type="button" class="is-save" id="nt-insp-save-img">حفظ الوسائط ✓</button>
            </div>
          </div>
        ` : ''}
        ${linkEl ? `
          <div class="nt-insp-row">
            <label>وجهة الرابط (URL)</label>
            <input type="text" id="nt-insp-href" value="${esc(linkEl.getAttribute('href') || '')}" placeholder="#/nile-cruises أو https://...">
            <select id="nt-insp-route-pick">
              <option value="">— اختر صفحة جاهزة من الموقع —</option>
              <optgroup label="صفحات رئيسية">
                <option value="#/">الصفحة الرئيسية</option>
                <option value="#/nile-cruises">صفحة النايل كروز</option>
                <option value="#/dahabiyas">صفحة الدهبيات</option>
                <option value="#/beyond-the-nile/nubian-and-the-nile">المزارات السياحية (Nubian & the Nile)</option>
                <option value="#/journeys">برامج الرحلات</option>
                <option value="#/plan-your-journey">خطط رحلتك (Plan Your Journey)</option>
                <option value="#/nile-stories">القصص والمقالات</option>
                <option value="#/about/our-story">من نحن</option>
                <option value="#/contact">تواصل معنا</option>
              </optgroup>
              ${customPagesList.length ? `
                <optgroup label="الصفحات المخصصة وصفحات الكروز">
                  ${customPagesList.map(p => `<option value="#/page/${esc(p.slug)}">${p.pageType === 'cruise' ? '🚢' : '📄'} ${esc(p.title)}</option>`).join('')}
                </optgroup>
              ` : ''}
            </select>
            <label class="nt-insp-chk"><input type="checkbox" id="nt-insp-blank" ${linkEl.getAttribute('target') === '_blank' ? 'checked' : ''}> فتح في نافذة جديدة</label>
            <div class="nt-insp-media-btns">
              <a class="nt-insp-open-url" href="${esc(linkEl.getAttribute('href') || '#/')}">↗ زيارة</a>
              <button type="button" class="is-save" id="nt-insp-save-link">حفظ الرابط ✓</button>
            </div>
          </div>
        ` : ''}
      </div>` : ''}

      <div class="nt-insp-body" data-insp-panel="insert" ${tab === 'insert' ? '' : 'hidden'}>
        <div class="nt-insp-row">
          <label>مكان الإدراج بالنسبة للعنصر المحدد</label>
          <div class="nt-insp-pills">
            <button type="button" class="is-on" data-insp-pos="after">⬇ بعد العنصر</button>
            <button type="button" data-insp-pos="before">⬆ قبل العنصر</button>
          </div>
        </div>
        <div class="nt-insp-blocks">
          ${INSERT_BLOCK_PRESETS.map(b => `<button type="button" data-insp-insert="${b.key}"><span>${b.icon}</span><small>${b.label}</small></button>`).join('')}
        </div>
      </div>
    `;

    insp.hidden = false;
    const inspBtn = document.getElementById('nt-el-insp-btn');
    if (inspBtn) {
      inspBtn.classList.add('is-active');
      inspBtn.setAttribute('aria-pressed', 'true');
    }
    const bar = document.getElementById('nt-el-studio-bar');
    positionElementInspector(insp, el, bar);

    const commitStyle = async (stylesObj, reset = false, targetNode = el, activeTab = 'style') => {
      const payload = getDomTargetPayload(targetNode);
      if (!payload) return;
      captureStudioRestoreState(el, { openInspector: true, activeTab });
      await adm?.recordDomStyle?.({
        regionKey: payload.regionKey,
        targetSel: payload.targetSel,
        styles: stylesObj,
        reset
      }, () => route({ preserveScroll: true }));
    };

    $$('[data-insp-tab]', insp).forEach(tb => {
      tb.addEventListener('click', () => openElementInspector(el, tb.dataset.inspTab));
    });
    $('[data-insp-close]', insp)?.addEventListener('click', () => hideElementInspector());

    $$('[data-insp-preset]', insp).forEach(pb => {
      pb.addEventListener('click', () => {
        const presetStyles = INSPECTOR_STYLE_PRESETS[pb.dataset.inspPreset];
        if (presetStyles) commitStyle(presetStyles);
      });
    });

    $$('[data-insp-media-style]', insp).forEach(mb => {
      mb.addEventListener('click', () => {
        const targetMediaNode = mediaInfo?.node || el;
        commitStyle({ [mb.dataset.inspMediaStyle]: mb.dataset.val }, false, targetMediaNode, 'media');
      });
    });

    $$('[data-insp-style-range]', insp).forEach(rng => {
      const prop = rng.dataset.inspStyleRange;
      const unit = rng.dataset.unit || '';
      const scale = Number(rng.dataset.scale) || 1;
      const outEl = $(rng.dataset.valOut, insp);
      rng.addEventListener('input', () => {
        const raw = Number(rng.value);
        const formatted = scale === 1 ? `${raw}${unit}` : String((raw * scale).toFixed(scale === 0.1 ? 1 : 2));
        if (outEl) outEl.textContent = scale === 0.1 ? formatted : `${raw}${unit}`;
        el.style[prop] = formatted;
        showElementStudioFor(el, true);
      });
      rng.addEventListener('change', () => {
        const raw = Number(rng.value);
        const val = scale === 1 ? `${raw}${unit}` : String((raw * scale).toFixed(scale === 0.1 ? 1 : 2));
        commitStyle({ [prop]: val });
      });
    });

    $$('[data-insp-style-btn]', insp).forEach(b => {
      b.addEventListener('click', () => commitStyle({ [b.dataset.inspStyleBtn]: b.dataset.val }));
    });
    $$('[data-insp-swatch]', insp).forEach(sw => {
      sw.addEventListener('click', () => commitStyle({ [sw.dataset.inspSwatch]: sw.dataset.val }));
    });
    $$('[data-insp-color]', insp).forEach(cp => {
      cp.addEventListener('input', () => { el.style[cp.dataset.inspColor] = cp.value; });
      cp.addEventListener('change', () => commitStyle({ [cp.dataset.inspColor]: cp.value }));
    });
    $('[data-insp-reset-style]', insp)?.addEventListener('click', () => commitStyle({}, true));

    const routePick = $('#nt-insp-route-pick', insp);
    if (routePick) {
      routePick.addEventListener('change', () => {
        if (routePick.value) $('#nt-insp-href', insp).value = routePick.value;
      });
    }
    const presetPick = $('#nt-insp-media-preset', insp);
    const previewWrap = $('#nt-insp-preview-wrap', insp);
    const srcInput = $('#nt-insp-img-src', insp);
    if (presetPick && srcInput) {
      presetPick.addEventListener('change', () => {
        if (!presetPick.value) return;
        srcInput.value = presetPick.value;
        if (previewWrap) previewWrap.innerHTML = renderInspectorThumbHtml(presetPick.value);
      });
    }
    if (srcInput) {
      srcInput.addEventListener('input', () => {
        if (previewWrap) previewWrap.innerHTML = renderInspectorThumbHtml(srcInput.value.trim());
      });
    }

    const uploadBtn = $('#nt-insp-upload-btn', insp);
    const fileInput = $('#nt-insp-file', insp);
    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', async () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        uploadBtn.disabled = true;
        uploadBtn.textContent = '⏳ جاري الرفع...';
        try {
          const url = await adm?.uploadMediaFile?.(f);
          if (url) {
            if (srcInput) srcInput.value = url;
            if (previewWrap) previewWrap.innerHTML = renderInspectorThumbHtml(url);
            $('#nt-insp-save-img', insp)?.click();
          }
        } catch (err) {
          adm?.showToast?.(err.message || 'فشل رفع الملف', 'error');
        } finally {
          uploadBtn.disabled = false;
          uploadBtn.textContent = '📤 رفع صورة / فيديو';
        }
      });
    }

    $('#nt-insp-save-img', insp)?.addEventListener('click', async () => {
      if (!mediaInfo) return;
      const srcVal = $('#nt-insp-img-src', insp)?.value?.trim();
      const altVal = $('#nt-insp-img-alt', insp)?.value?.trim();
      if (!srcVal) return;
      const isVid = isVideoMediaUrl(srcVal);
      if (mediaInfo.livePath) {
        captureStudioRestoreState(el, { openInspector: true, activeTab: 'media' });
        await adm?.recordDomAttr?.({
          livePath: mediaInfo.livePath,
          liveVal: srcVal,
          toastMsg: isVid ? 'تم تغيير الوسائط إلى فيديو بنجاح ✓' : 'تم تحديث الصورة بنجاح ✓'
        }, () => route({ preserveScroll: true }));
        return;
      }
      const payload = getDomTargetPayload(mediaInfo.node);
      if (!payload) return;
      captureStudioRestoreState(el, { openInspector: true, activeTab: 'media' });
      const nextAttrs = { src: srcVal };
      if (!mediaInfo.isBg && altVal !== undefined) nextAttrs.alt = altVal;
      await adm?.recordDomAttr?.({
        regionKey: payload.regionKey,
        targetSel: payload.targetSel,
        attrs: nextAttrs,
        toastMsg: isVid ? 'تم تغيير الوسائط إلى فيديو بنجاح ✓' : 'تم تحديث الصورة بنجاح ✓'
      }, () => route({ preserveScroll: true }));
    });

    $('#nt-insp-save-link', insp)?.addEventListener('click', async () => {
      if (!linkEl) return;
      const hrefVal = $('#nt-insp-href', insp).value.trim();
      const blank = $('#nt-insp-blank', insp)?.checked;
      const payload = getDomTargetPayload(linkEl);
      if (!payload) return;
      captureStudioRestoreState(el, { openInspector: true, activeTab: 'media' });
      await adm?.recordDomAttr?.({
        regionKey: payload.regionKey,
        targetSel: payload.targetSel,
        attrs: { href: hrefVal || '#/', target: blank ? '_blank' : '', rel: blank ? 'noopener noreferrer' : '' },
        toastMsg: 'تم تحديث الرابط بنجاح ✓'
      }, () => route({ preserveScroll: true }));
    });

    let insertPos = 'after';
    $$('[data-insp-pos]', insp).forEach(pb => {
      pb.addEventListener('click', () => {
        insertPos = pb.dataset.inspPos;
        $$('[data-insp-pos]', insp).forEach(x => x.classList.toggle('is-on', x === pb));
      });
    });

    $$('[data-insp-insert]', insp).forEach(bi => {
      bi.addEventListener('click', async () => {
        const preset = INSERT_BLOCK_PRESETS.find(x => x.key === bi.dataset.inspInsert);
        if (!preset) return;
        const payload = getDomTargetPayload(el);
        if (!payload) return;
        await adm?.recordDomDuplicate?.({
          regionKey: payload.regionKey,
          targetSel: payload.targetSel,
          parentSel: payload.parentSel,
          position: insertPos,
          kindLabel: preset.label,
          cleanHtml: preset.html
        }, (edit) => {
          captureStudioRestoreState(el, { domId: edit?.newId || '', targetSel: edit?.newId ? JSON.stringify({ domId: edit.newId }) : '', openInspector: false });
          route({ preserveScroll: true });
        });
      });
    });
  }

  function ensureElementStudioBar() {
    let bar = document.getElementById('nt-el-studio-bar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'nt-el-studio-bar';
    bar.className = 'nt-el-studio-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'شريط تحرير العنصر المحدد');
    bar.dir = 'rtl';
    bar.hidden = true;
    bar.innerHTML = `
      <span class="nt-el-pin" id="nt-el-pin-lbl">👁 معاينة</span>
      <span class="nt-el-kind" id="nt-el-kind-lbl">عنصر</span>
      <button type="button" data-el-act="edit-text" id="nt-el-text-btn" title="تعديل النص مباشرة">✏️ نص</button>
      <button type="button" data-el-act="edit-image" id="nt-el-img-btn" hidden title="تغيير أو رفع صورة أو فيديو">🖼 وسائط</button>
      <button type="button" data-el-act="edit-link" id="nt-el-link-btn" hidden title="تعديل الرابط">🔗 رابط</button>
      <button type="button" data-el-act="open-link" id="nt-el-open-link-btn" hidden title="فتح الصفحة المرتبطة بهذا العنصر لتعديلها">↗ فتح الرابط</button>
      <button type="button" data-el-act="inspect" id="nt-el-insp-btn" aria-pressed="false" title="تنسيق الألوان والخط وإضافة عناصر">🎨 تنسيق</button>
      <button type="button" data-el-act="move-up" id="nt-el-up-btn" title="تحريك لأعلى/للخلف">▲</button>
      <button type="button" data-el-act="move-down" id="nt-el-down-btn" title="تحريك لأسفل/للأمام">▼</button>
      <button type="button" data-el-act="list-item" id="nt-el-list-btn" hidden title="تحديد البطاقة الكاملة">⬆ البطاقة</button>
      <button type="button" data-el-act="parent" title="تحديد العنصر الأب">⬆ الأب</button>
      <button type="button" data-el-act="duplicate" title="إضافة عنصر جديد من نفس النوع">+ مثله</button>
      <button type="button" data-el-act="add-img-link" id="nt-el-add-imglink-btn" title="إضافة عنصر صورة ولينك (ينشئ رابطاً وصفحة بنفس اسمه تلقائياً)">+ صورة ولينك</button>
      <button type="button" data-el-act="toggle-hide" id="nt-el-hide-btn" title="إخفاء أو إظهار العنصر للزوار">👁</button>
      <button type="button" class="is-danger" data-el-act="delete" title="حذف هذا العنصر">🗑 حذف</button>
      <button type="button" class="is-close" data-el-act="unlock" id="nt-el-close-btn" title="إلغاء التثبيت (Esc)" aria-label="إلغاء التحديد">✕</button>
    `;
    document.body.appendChild(bar);

    bar.addEventListener('mouseenter', () => clearTimeout(studioHoverTimer));
    bar.addEventListener('mouseleave', () => {
      if (!studioLocked) {
        studioHoverTimer = setTimeout(hideElementStudioBar, 260);
      }
    });

    bar.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-el-act]');
      if (!btn || !studioTrackedEl) return;
      e.preventDefault();
      e.stopPropagation();
      const act = btn.dataset.elAct;
      const adm = window.NileTrailsAdmin;

      if (act === 'unlock') {
        hideElementStudioBar();
        return;
      }

      if (act === 'parent') {
        const up = getSemanticParent(studioTrackedEl);
        if (up && !up.matches(SHELL_PROTECTED_SEL) && $('#app')?.contains(up)) {
          showElementStudioFor(up, true);
          const insp = document.getElementById('nt-el-inspector');
          if (insp && !insp.hidden) openElementInspector(up, insp.dataset.activeTab || 'style');
        } else {
          adm?.showToast?.('هذا أعلى عنصر قابل للتحديد', 'error');
        }
        return;
      }

      if (act === 'list-item') {
        const card = studioTrackedEl.closest('[data-live-item]');
        if (card) {
          showElementStudioFor(card, true);
          const insp = document.getElementById('nt-el-inspector');
          if (insp && !insp.hidden) openElementInspector(card, insp.dataset.activeTab || 'style');
        }
        return;
      }

      const target = studioTrackedEl;
      const elKind = inferElementKindLabel(target);

      if (act === 'edit-text') {
        const tx = findPrimaryTextNode(target);
        if (tx) {
          showElementStudioFor(target, true);
          startInlineTextEdit(tx, { pinStudio: true });
        } else {
          adm?.showToast?.('لا يوجد نص قابل للتحرير داخل هذا العنصر', 'error');
        }
        return;
      }

      if (act === 'edit-image' || act === 'edit-link') {
        showElementStudioFor(target, true);
        openElementInspector(target, 'media');
        return;
      }

      if (act === 'open-link') {
        const lnk = findPrimaryLink(target);
        const href = lnk?.getAttribute('href') || '';
        if (href) {
          hideElementStudioBar();
          if (href.startsWith('#')) location.hash = href;
          else window.open(href, '_blank', 'noopener');
        }
        return;
      }

      if (act === 'add-img-link') {
        const preset = INSERT_BLOCK_PRESETS.find(x => x.key === 'image-link') || INSERT_BLOCK_PRESETS[0];
        const payload = getDomTargetPayload(target);
        if (!payload || !preset) return;
        await adm?.recordDomDuplicate?.({
          regionKey: payload.regionKey,
          targetSel: payload.targetSel,
          parentSel: payload.parentSel,
          position: 'after',
          kindLabel: preset.label,
          cleanHtml: preset.html
        }, (edit) => {
          if (edit?.newId) captureStudioRestoreState(target, { domId: edit.newId, targetSel: JSON.stringify({ domId: edit.newId }) });
          route({ preserveScroll: true });
        });
        return;
      }

      if (act === 'inspect') {
        showElementStudioFor(target, true);
        const insp = document.getElementById('nt-el-inspector');
        if (insp && !insp.hidden) hideElementInspector();
        else openElementInspector(target, 'style');
        return;
      }

      if (act === 'toggle-hide') {
        const payload = getDomTargetPayload(target);
        if (!payload) return;
        const isHid = target.dataset.ntLiveHidden === '1' || target.style.display === 'none';
        captureStudioRestoreState(target);
        await adm?.recordDomStyle?.({
          regionKey: payload.regionKey,
          targetSel: payload.targetSel,
          styles: { display: isHid ? '' : 'none' },
          toastMsg: isHid ? 'تم إظهار العنصر للزوار ✓' : 'تم إخفاء العنصر عن الزوار ✓'
        }, () => route({ preserveScroll: true }));
        return;
      }

      if (act === 'move-up' || act === 'move-down') {
        const delta = act === 'move-up' ? -1 : 1;
        if (target.dataset?.liveList && target.dataset?.liveItem) {
          const listPath = target.dataset.liveList;
          const fb = getFallbackDataForElement(target);
          await adm?.moveListItem?.(listPath, target.dataset.liveItem, delta, { kindLabel: elKind, fallbackData: fb }, (nextIdx) => {
            captureStudioRestoreState(target, { listPath, listIdx: nextIdx });
            route({ preserveScroll: true });
          });
        } else {
          const payload = getDomTargetPayload(target);
          if (!payload) return;
          const res = await adm?.recordDomMove?.({
            regionKey: payload.regionKey,
            targetSel: payload.targetSel,
            delta
          });
          if (res) {
            const ops = CMS.getState()?.domEdits?.[payload.regionKey] || [];
            const lastOp = ops[ops.length - 1];
            captureStudioRestoreState(target, { movedOpId: lastOp?.id || '' });
            route({ preserveScroll: true });
          }
        }
        return;
      }

      if (act === 'duplicate') {
        if (target.dataset?.liveList && target.dataset?.liveItem) {
          const fb = getFallbackDataForElement(target);
          await adm?.addListItemOfType?.(target.dataset.liveList, target.dataset.liveItem, {
            kindLabel: elKind,
            fallbackData: fb,
            sampleItem: getSampleForListPath(target.dataset.liveList, target.dataset.liveFallback, target.dataset.liveBasePrice)
          }, () => route({ preserveScroll: true }));
        } else {
          const payload = getDomTargetPayload(target);
          if (!payload) return;
          const cleanHtml = sanitizeElementTemplateHtml(target);
          await adm?.recordDomDuplicate?.({
            regionKey: payload.regionKey,
            targetSel: payload.targetSel,
            parentSel: payload.parentSel,
            kindLabel: elKind,
            cleanHtml
          }, (edit) => {
            if (edit?.newId) captureStudioRestoreState(target, { domId: edit.newId, targetSel: JSON.stringify({ domId: edit.newId }) });
            route({ preserveScroll: true });
          });
        }
        return;
      }

      if (act === 'delete') {
        captureStudioRestoreState(null, { clear: true });
        hideElementStudioBar();
        if (target.dataset?.liveList && target.dataset?.liveItem) {
          const fb = getFallbackDataForElement(target);
          const tpl = await adm?.deleteListItem?.(target.dataset.liveList, target.dataset.liveItem, {
            scope: getCurrentRouteScope(),
            kindLabel: elKind,
            previewText: target.dataset.livePreview || target.textContent?.trim()?.slice(0, 56),
            fallbackData: fb
          }, () => route({ preserveScroll: true }));
          if (tpl) {
            adm?.showActionToast?.(`تم حذف "${elKind}"`, `+ إضافة ${elKind} من نفس النوع`, () => {
              adm.addElementFromDeletedType(tpl.id, () => route({ preserveScroll: true }));
            });
          }
        } else {
          const payload = getDomTargetPayload(target);
          if (!payload) return;
          const cleanHtml = sanitizeElementTemplateHtml(target);
          const tpl = await adm?.recordDomDelete?.({
            regionKey: payload.regionKey,
            scope: getCurrentRouteScope(),
            targetSel: payload.targetSel,
            parentSel: payload.parentSel,
            kindLabel: elKind,
            tagName: target.tagName,
            previewText: target.textContent?.replace(/\s+/g, ' ').trim().slice(0, 56),
            cleanHtml
          }, () => route({ preserveScroll: true }));
          if (tpl) {
            adm?.showActionToast?.(`تم حذف "${elKind}"`, `+ إضافة ${elKind} من نفس النوع`, () => {
              adm.addElementFromDeletedType(tpl.id, () => route({ preserveScroll: true }));
            });
          }
        }
      }
    });

    return bar;
  }

  function showElementStudioFor(el, lockState = false) {
    if (!el || !el.isConnected || el.matches(SHELL_PROTECTED_SEL)) return;
    clearTimeout(studioHoverTimer);
    if (studioTrackedEl && studioTrackedEl !== el) {
      studioTrackedEl.classList?.remove('nt-el-hover-target', 'nt-el-locked-target');
      const insp = document.getElementById('nt-el-inspector');
      if (insp && !insp.hidden && lockState) openElementInspector(el, insp.dataset.activeTab || 'style');
    }
    studioTrackedEl = el;
    studioLocked = Boolean(lockState);
    el.classList?.add(studioLocked ? 'nt-el-locked-target' : 'nt-el-hover-target');
    el.classList?.remove(studioLocked ? 'nt-el-hover-target' : 'nt-el-locked-target');

    const bar = ensureElementStudioBar();
    bar.classList.toggle('is-locked', studioLocked);
    const pinLbl = $('#nt-el-pin-lbl', bar);
    if (pinLbl) pinLbl.textContent = studioLocked ? '📌 مثبّت' : '👁 معاينة';

    const kindLbl = $('#nt-el-kind-lbl', bar);
    if (kindLbl) kindLbl.textContent = inferElementKindLabel(el);

    const imgBtn = $('#nt-el-img-btn', bar);
    if (imgBtn) imgBtn.hidden = !findPrimaryMedia(el);
    const primaryLnk = findPrimaryLink(el);
    const linkBtn = $('#nt-el-link-btn', bar);
    if (linkBtn) linkBtn.hidden = !primaryLnk;
    const openLinkBtn = $('#nt-el-open-link-btn', bar);
    if (openLinkBtn) openLinkBtn.hidden = !primaryLnk;
    const textBtn = $('#nt-el-text-btn', bar);
    if (textBtn) textBtn.hidden = !Boolean(el.textContent?.trim());
    const delBtn = $('[data-el-act="delete"]', bar);
    if (delBtn) delBtn.hidden = (el.dataset?.liveMedia === 'settings.brandLogo');

    const hideBtn = $('#nt-el-hide-btn', bar);
    if (hideBtn) {
      const isHid = el.dataset.ntLiveHidden === '1' || el.style.display === 'none';
      hideBtn.textContent = isHid ? '👁‍🗨' : '👁';
      hideBtn.title = isHid ? 'إظهار العنصر للزوار' : 'إخفاء العنصر عن الزوار';
    }

    const semP = getSemanticParent(el);
    const kids = semP ? getSemanticChildren(semP) : [];
    const idx = kids.indexOf(el);
    const upBtn = $('#nt-el-up-btn', bar);
    const dnBtn = $('#nt-el-down-btn', bar);
    if (upBtn) upBtn.disabled = idx <= 0;
    if (dnBtn) dnBtn.disabled = idx < 0 || idx >= kids.length - 1;

    const listBtn = $('#nt-el-list-btn', bar);
    const listCard = el.closest('[data-live-item]');
    if (listBtn) {
      if (listCard && listCard !== el) {
        listBtn.hidden = false;
        listBtn.textContent = `⬆ ${listCard.dataset.liveKind || 'البطاقة'}`;
      } else {
        listBtn.hidden = true;
      }
    }

    bar.hidden = false;
    positionFloatingOverlay(bar, el.getBoundingClientRect(), {
      preferAbove: true,
      minTop: getLiveMinTop(el),
      insideFallback: true
    });

    const insp = document.getElementById('nt-el-inspector');
    if (insp && !insp.hidden) {
      positionElementInspector(insp, el, bar);
    }
  }

  const SELECT_MODE_PASSTHROUGH_SEL = 'input, select, textarea, option, [data-scroll-to], [data-day-jump], [data-prog-switch], #nct-seg-season button, .sight-pill, #faq-toggle-all, summary, [data-save], .cabin-radio-card, .addon-select-card, button[type="submit"], [data-live-add-list], [data-live-edit-sec]';

  function initElementStudioEvents() {
    if (window._ntElStudioEventsBound) return;
    window._ntElStudioEventsBound = true;

    document.addEventListener('mousemove', (e) => {
      if (!isLiveEdit() || getCurrentRouteScope().startsWith('admin')) {
        hideElementStudioBar();
        return;
      }
      const adm = window.NileTrailsAdmin;
      if (adm?.getPreviewDevice?.() !== 'desktop') return;
      const subMode = adm?.getSubMode ? adm.getSubMode() : 'select';
      if (subMode === 'browse' || studioLocked || document.activeElement?.isContentEditable) return;

      const bar = document.getElementById('nt-el-studio-bar');
      if (e.target.closest?.('#nt-el-studio-bar, #nt-el-inspector') || isPointInHoverBridge(e.clientX, e.clientY, studioTrackedEl, bar)) {
        clearTimeout(studioHoverTimer);
        return;
      }
      const cand = resolveEditableElement(e.target);
      if (cand) {
        showElementStudioFor(cand, false);
      } else {
        clearTimeout(studioHoverTimer);
        studioHoverTimer = setTimeout(() => {
          if (!studioLocked) hideElementStudioBar();
        }, 280);
      }
    }, { passive: true });

    document.addEventListener('click', (e) => {
      if (!isLiveEdit() || getCurrentRouteScope().startsWith('admin')) return;
      const adm = window.NileTrailsAdmin;
      const subMode = adm?.getSubMode ? adm.getSubMode() : 'select';
      if (subMode === 'browse') return;
      if (e.target.closest?.(LIVE_CHROME_SEL) || e.target.closest?.('dialog, .adm-shell, #cms-toast')) return;

      if (!$('#app')?.contains(e.target)) {
        if (studioLocked) hideElementStudioBar();
        return;
      }

      const cand = resolveEditableElement(e.target);
      if (subMode === 'select') {
        if (e.target.closest?.('[data-live-text], [data-utx-key]')) return;
        if (e.target.closest?.(SELECT_MODE_PASSTHROUGH_SEL) && !e.target.matches?.('img, video, .nt-media-yt-wrap')) return;
        if (e.target.closest?.('header.site-header nav a') && !cand?.classList?.contains('button')) return;
        if (!cand) {
          if (studioLocked) hideElementStudioBar();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        showElementStudioFor(cand, true);
        return;
      }

      if (!cand) {
        if (studioLocked) hideElementStudioBar();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      showElementStudioFor(cand, true);
    }, true);

    document.addEventListener('dblclick', (e) => {
      if (!isLiveEdit() || getCurrentRouteScope().startsWith('admin')) return;
      const adm = window.NileTrailsAdmin;
      const subMode = adm?.getSubMode ? adm.getSubMode() : 'select';
      if (subMode !== 'elements') return;
      if (e.target.closest?.(LIVE_CHROME_SEL) || e.target.closest?.('dialog, .adm-shell, #cms-toast')) return;
      const cand = resolveEditableElement(e.target);
      if (!cand) return;
      const tx = findPrimaryTextNode(cand);
      if (tx) {
        e.preventDefault();
        e.stopPropagation();
        showElementStudioFor(cand, true);
        startInlineTextEdit(tx, { pinStudio: true });
      }
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isLiveEdit()) {
        const insp = document.getElementById('nt-el-inspector');
        if (insp && !insp.hidden) {
          hideElementInspector();
          return;
        }
        if (studioLocked && !document.activeElement?.isContentEditable) {
          hideElementStudioBar();
        }
      }
    });

    const syncTrackedPos = () => {
      if (studioTrackedEl && studioTrackedEl.isConnected && !document.getElementById('nt-el-studio-bar')?.hidden) {
        showElementStudioFor(studioTrackedEl, studioLocked);
      }
    };
    window.addEventListener('scroll', syncTrackedPos, { passive: true });
    window.addEventListener('resize', syncTrackedPos, { passive: true });
  }

  function route(opts = {}) {
    const keepScroll = Boolean(opts && opts.preserveScroll);
    const savedY = keepScroll ? window.scrollY : 0;
    const restoreReq = keepScroll ? pendingRestoreStudio : null;
    pendingRestoreStudio = null;
    hideElementStudioBar();
    const st = CMS.getState();
    applyTheme(st);
    const raw = location.hash.replace(/^#\/?/, '').split('?')[0].replace(/^\/+|\/+$/g, '');
    const seg = raw ? raw.split('/') : [];
    let body = '', title = 'Sailing the Nile';

    if (seg[0] === 'admin') {
      if (window.NileTrailsAdmin) {
        document.title = 'Admin Dashboard | ' + (st.settings?.brandName || 'NileTrails');
        window.NileTrailsAdmin.renderAdmin('#app');
        if (CMS.isAuthenticated()) {
          CMS.sync().then(() => {
            if (location.hash.startsWith('#/admin')) window.NileTrailsAdmin.renderAdmin('#app', { preserveScroll: true });
          });
        }
        return;
      }
    }

    switch (seg[0] || '') {
      case '':
        body = home();
        title = 'Sailing the Nile';
        break;
      case 'nile-cruises': {
        const crObj = seg[1] ? (st.cruises || []).find(v => v.slug === seg[1]) : null;
        body = seg[1] ? detail('cruise', seg[1]) : listings('cruise');
        title = crObj?.title || 'Nile Cruises & Programs';
        break;
      }
      case 'dahabiyas': {
        const dhObj = (seg[1] && seg[1] !== 'why-sail-by-dahabiya') ? (st.dahabiyas || []).find(v => v.slug === seg[1]) : null;
        body = seg[1] ? (seg[1] === 'why-sail-by-dahabiya' ? whyDahabiya() : detail('dahabiya', seg[1])) : listings('dahabiya');
        title = seg[1] === 'why-sail-by-dahabiya' ? 'Why Sail by Dahabiya' : (dhObj?.title || 'Dahabiyas & Programs');
        break;
      }
      case 'journeys': {
        let j = (st.journeys || []).find(x => x.slug === seg[1] && (isLiveEdit() || x.enabled !== false));
        body = seg[1] ? (j ? journeyDetail(j) : notfound()) : journeyListing();
        title = j?.name || 'Journeys';
        break;
      }
      case 'beyond-the-nile': {
        if (seg[1] === 'nubian-and-the-nile') {
          body = nubianAndTheNilePage(seg[2] || '');
          title = seg[2] ? 'Sightseeing Excursion | Nubian and the Nile' : 'Nubian and the Nile — Main Places to Visit';
        } else {
          let d = (st.destinations || []).find(x => x.slug === seg[1] && (isLiveEdit() || x.enabled !== false));
          body = seg[1] ? (d ? destinationDetail(d) : notfound()) : destinationsPage();
          title = d?.name || 'Beyond the Nile';
        }
        break;
      }
      case 'nile-stories': {
        let s = (st.stories || []).find(x => x.slug === seg[1] && (isLiveEdit() || x.enabled !== false));
        body = seg[1] ? (s ? storyDetail(s) : notfound()) : storyList();
        title = s?.title || 'Nile Stories';
        break;
      }
      case 'page':
        body = seg[1] ? customPageView(seg[1]) : notfound();
        title = (st.customPages || []).find(cp => cp.slug === seg[1])?.title || 'Page';
        break;
      case 'about':
        body = about(seg[1] || '');
        title = 'About NileTrails';
        break;
      case 'plan-your-journey':
        body = plan();
        title = 'Plan Your Journey';
        break;
      case 'contact':
        body = contact();
        title = 'Contact';
        break;
      case 'travel-information':
        body = travelInfo();
        title = 'Travel Information';
        break;
      case 'privacy-policy':
        body = legal('privacy');
        title = 'Privacy Policy';
        break;
      case 'terms-and-conditions':
        body = legal('terms');
        title = 'Terms & Conditions';
        break;
      default: {
        const cpMatch = (st.customPages || []).find(cp => cp.slug === seg[0] && (isLiveEdit() || cp.enabled !== false));
        if (cpMatch) {
          body = customPageView(cpMatch.slug);
          title = cpMatch.title;
        } else {
          body = notfound();
          title = 'Page Not Found';
        }
      }
    }

    const curScopeForOvr = getCurrentRouteScope();
    const pageOvr = st.pageOverrides?.[curScopeForOvr];
    const isNativeCustomOrVessel = seg[0] === 'page'
      || ((seg[0] === 'nile-cruises' || seg[0] === 'dahabiyas') && seg[1] && seg[1] !== 'why-sail-by-dahabiya')
      || (st.customPages || []).some(cp => cp.slug === seg[0]);
    if (!isNativeCustomOrVessel && pageOvr) {
      if (pageOvr.pageType === 'cruise') {
        body = renderCruisePageForObject(pageOvr, `pageOverrides.${curScopeForOvr}`, `page-options:${curScopeForOvr}`, curScopeForOvr);
      } else if (Array.isArray(pageOvr.blocks) && pageOvr.blocks.length) {
        body += renderPageBlocksList(pageOvr.blocks, `pageOverrides.${curScopeForOvr}`, pageOvr.title, pageOvr.heroEyebrow, pageOvr.heroImage);
      }
    }

    const faqScopeMap = {
      '': 'home',
      'nile-cruises': 'nile-cruises',
      'dahabiyas': 'dahabiyas',
      'beyond-the-nile': 'sightseeing',
      'journeys': 'journeys',
      'nile-stories': 'nile-stories',
      'about': 'about',
      'plan-your-journey': 'plan',
      'contact': 'contact',
      'travel-information': 'travel-info'
    };
    const faqScope = faqScopeMap[seg[0] || ''] || 'all';
    const adm = window.NileTrailsAdmin;
    const previewDev = isLiveEdit() && adm?.getPreviewDevice ? adm.getPreviewDevice() : 'desktop';

    document.title = title + ' | ' + (st.settings?.brandName || 'NileTrails');
    if (previewDev !== 'desktop') {
      const previewUrl = `${location.pathname}?nt_preview=1${location.hash || '#/'}`;
      $('#app').innerHTML = header() + `
        <main id="main" class="nt-preview-stage">
          <div class="nt-preview-device is-${esc(previewDev)}">
            <div class="nt-preview-bezel">
              <span>${previewDev === 'mobile' ? '📱 معاينة الهاتف الحقيقية (390px Mobile)' : '📲 معاينة التابلت الحقيقية (768px Tablet)'}</span>
              <div style="display:flex;gap:6px">
                <button type="button" class="nt-live-btn" data-live-edit-sec="theme">🎨 التصميم</button>
                <button type="button" class="nt-live-btn is-primary" data-live-device="desktop">✕ العودة للمحرر</button>
              </div>
            </div>
            <iframe class="nt-preview-iframe" title="NileTrails Live Device Preview" src="${esc(previewUrl)}"></iframe>
          </div>
        </main>`;
    } else {
      $('#app').innerHTML = header() + `<main id="main">${body}${renderPageFaqSection(faqScope)}</main>` + footer();
      applyDomEdits($('#app'));
      applyAndDecorateUniversalText($('#app'));
    }
    bind();
    if (keepScroll) window.scrollTo(0, savedY);
    if (restoreReq && isLiveEdit() && previewDev === 'desktop') {
      let restoredEl = null;
      const rRoot = resolveDomRegionRoot(restoreReq.regionKey);
      if (restoreReq.domId && rRoot) {
        restoredEl = rRoot.querySelector(`[data-nt-dom-id="${CSS.escape(restoreReq.domId)}"]`);
      } else if (restoreReq.movedOpId && rRoot) {
        restoredEl = rRoot.querySelector(`[data-nt-moved-op="${CSS.escape(restoreReq.movedOpId)}"]`);
      } else if (restoreReq.listPath && Number.isInteger(restoreReq.listIdx)) {
        const listEls = $$(`[data-live-list="${CSS.escape(restoreReq.listPath)}"][data-live-item]`, $('#app'));
        restoredEl = listEls[restoreReq.listIdx] || null;
      } else if (restoreReq.targetSel && rRoot) {
        restoredEl = resolveDomTarget(rRoot, restoreReq.targetSel);
      }
      if (restoredEl && !restoredEl.matches?.(SHELL_PROTECTED_SEL)) {
        showElementStudioFor(restoredEl, true);
        if (restoreReq.openInspector) {
          openElementInspector(restoredEl, restoreReq.activeTab || 'style');
        }
      }
    }
  }

  function bindProgramBookingForm() {
    const workspace = $('#program-workspace');
    const form = $('#program-booking-form');
    if (!workspace || !form) return;

    const basePrice = Number(workspace.dataset.basePrice) || 750;
    const cur = workspace.dataset.currency || '$';
    let lastGrandTotal = null;

    const dateInput = $('#bf-checkin', form);
    const todayStr = new Date().toISOString().split('T')[0];
    if (dateInput) {
      dateInput.min = todayStr;
      if (!dateInput.value) {
        const d = new Date();
        d.setDate(d.getDate() + 14);
        dateInput.value = d.toISOString().split('T')[0];
      }
      dateInput.addEventListener('change', () => {
        const m = Number(String(dateInput.value || '').split('-')[1]);
        if (!m) return;
        const autoSeason = (m >= 5 && m <= 8) ? 'summer' : 'winter';
        workspace.dataset.activeSeason = autoSeason;
        $$('#nct-seg-season button').forEach(b => b.classList.toggle('on', b.dataset.season === autoSeason));
        $$('.nct-pv').forEach(pv => {
          const val = pv.getAttribute('data-' + autoSeason);
          if (val) pv.textContent = val;
        });
        recalculateSummary(true);
      });
    }

    function getSeasonRates(season) {
      const s = season === 'winter' ? 'winter' : 'summer';
      return {
        season: s,
        doubleRate: Number(workspace.dataset[s + 'Double']) || basePrice,
        tripleRate: Number(workspace.dataset[s + 'Triple']) || Math.round(basePrice * 0.96),
        singleRate: Number(workspace.dataset[s + 'Single']) || Math.round(basePrice * 1.65)
      };
    }

    const cabinKey = (s) => {
      const l = String(s || '').toLowerCase();
      if (l.includes('triple')) return 'triple';
      if (l.includes('single')) return 'single';
      if (l.includes('double')) return 'double';
      return l.trim();
    };

    function recalculateSummary(animatePulse = false) {
      const activeSeason = workspace.dataset.activeSeason === 'winter' ? 'winter' : 'summer';
      const rates = getSeasonRates(activeSeason);
      const checkedCabin = $('input[name="cabinName"]:checked', form);
      const cabinDelta = Number(checkedCabin?.dataset.cabinDelta) || 0;
      const cabinName = workspace.dataset.overrideCabin || checkedCabin?.value || 'Double Cabin';
      const adults = Number($('#bf-adults', form)?.value) || 2;
      const children = Number($('#bf-children', form)?.value) || 0;

      // Sync visual selection states between Step 01 radios and Pricing cards
      const selectedKey = cabinKey(cabinName);
      $$('.cabin-radio-card', form).forEach(lbl => {
        const inp = lbl.querySelector('input[type="radio"]');
        lbl.classList.toggle('is-selected', Boolean(inp && inp.checked && !workspace.dataset.overrideCabin));
      });
      $$('.nct-pcard[data-select-cabin]', workspace).forEach(card => {
        const cardKey = cabinKey(card.dataset.selectCabin);
        card.classList.toggle('is-selected', cardKey === selectedKey);
      });

      const checkedId = String(checkedCabin?.id || '').toLowerCase();
      const lowerCabin = cabinName.toLowerCase();
      let ratePerAdult = rates.doubleRate + cabinDelta;
      if (workspace.dataset.overrideCabin) {
        if (lowerCabin.includes('triple')) ratePerAdult = rates.tripleRate;
        else if (lowerCabin.includes('single')) ratePerAdult = rates.singleRate;
        else if (lowerCabin.includes('double')) ratePerAdult = rates.doubleRate;
      } else if (checkedId === 'cabin-triple-cabin' || (lowerCabin.includes('triple') && cabinDelta <= 0)) {
        ratePerAdult = rates.tripleRate;
      } else if (checkedId === 'cabin-single-cabin') {
        ratePerAdult = rates.singleRate;
      } else if (checkedId === 'cabin-double-cabin' && cabinDelta === 0) {
        ratePerAdult = rates.doubleRate;
      }

      const guestMultiplier = adults + (children * 0.5);
      const baseTotal = Math.round(ratePerAdult * guestMultiplier);

      // Combine both Program Add-ons checkboxes AND Sightseeing with Tour Guide checkboxes!
      const checkedAddons = $$('input[name="addons"]:checked', form);
      const checkedSightseeing = $$('.sight-journey-checkbox:checked', workspace);

      let addonsTotal = 0;
      const addonsHtml = [];
      const allSelectedItems = [];

      checkedSightseeing.forEach(chk => {
        const sTitle = chk.dataset.sightTitle || 'Sightseeing Tour';
        const sPrice = Number(chk.dataset.sightPrice) || 0;
        const sUnit = chk.dataset.sightUnit || 'per person';
        const itemCost = sUnit.includes('booking') ? sPrice : Math.round(sPrice * guestMultiplier);
        addonsTotal += itemCost;
        addonsHtml.push(`
          <li>
            <span>🏛 ${esc(sTitle)}</span>
            <span class="sum-item-actions">
              <strong>+${cur}${itemCost.toLocaleString()}</strong>
              <button type="button" class="sum-remove-btn" data-remove-chk="${esc(chk.id)}" title="Remove ${esc(sTitle)}" aria-label="Remove ${esc(sTitle)}">×</button>
            </span>
          </li>
        `);
        allSelectedItems.push({ id: chk.value, title: sTitle, price: sPrice });
      });

      checkedAddons.forEach(chk => {
        const aTitle = chk.dataset.addonTitle || 'Add-on';
        const aPrice = Number(chk.dataset.addonPrice) || 0;
        const aUnit = chk.dataset.addonUnit || 'per person';
        const itemCost = aUnit.includes('booking') ? aPrice : Math.round(aPrice * guestMultiplier);
        addonsTotal += itemCost;
        addonsHtml.push(`
          <li>
            <span>✦ ${esc(aTitle)}</span>
            <span class="sum-item-actions">
              <strong>+${cur}${itemCost.toLocaleString()}</strong>
              <button type="button" class="sum-remove-btn" data-remove-chk="${esc(chk.id)}" title="Remove ${esc(aTitle)}" aria-label="Remove ${esc(aTitle)}">×</button>
            </span>
          </li>
        `);
        allSelectedItems.push({ id: chk.value, title: aTitle, price: aPrice });
      });

      const grandTotal = baseTotal + addonsTotal;
      const perPersonAvg = guestMultiplier > 0 ? Math.round(grandTotal / guestMultiplier) : grandTotal;
      const seasonShort = activeSeason === 'winter' ? 'Sep – Apr' : 'May – Aug';
      const seasonFull = activeSeason === 'winter' ? 'Sep – Apr (Peak)' : 'May – Aug (Summer)';
      const guestsLabel = `${adults} Adult${adults > 1 ? 's' : ''}${children > 0 ? `, ${children} Child${children > 1 ? 'ren' : ''}` : ''}`;

      // Update TOP Sticky Price Card Header automatically
      if ($('#bc-top-label')) {
        $('#bc-top-label').textContent = allSelectedItems.length
          ? `LIVE PACKAGE · ${allSelectedItems.length} ADDED`
          : 'LIVE PACKAGE PRICE';
      }
      if ($('#bc-season-pill')) $('#bc-season-pill').textContent = seasonShort;
      if ($('#bc-top-price')) {
        $('#bc-top-price').innerHTML = `${cur}${grandTotal.toLocaleString()} <span>total · ${cur}${perPersonAvg.toLocaleString()}/pp</span>`;
      }
      if ($('#bc-top-breakdown')) {
        const vesselLbl = $('#bc-top-breakdown').dataset.vesselLabel || 'Cruise';
        $('#bc-top-breakdown').textContent = allSelectedItems.length
          ? `${vesselLbl} ${cur}${baseTotal.toLocaleString()} + ${allSelectedItems.length} Extras (${cur}${addonsTotal.toLocaleString()}) · ${guestsLabel}`
          : `${vesselLbl} ${cur}${baseTotal.toLocaleString()} · ${guestsLabel} · 0 Extras`;
      }

      if ($('#sum-season-name')) $('#sum-season-name').textContent = seasonFull;
      if ($('#sum-cabin-name')) $('#sum-cabin-name').textContent = cabinName;
      if ($('#sum-guests')) $('#sum-guests').textContent = guestsLabel;
      if ($('#sum-base-calc')) $('#sum-base-calc').textContent = `${cur}${ratePerAdult} × ${adults}${children ? ` + ${children} chd` : ''} = ${cur}${baseTotal.toLocaleString()}`;
      if ($('#sum-extras-count')) $('#sum-extras-count').textContent = String(allSelectedItems.length);
      if ($('#sum-extras-subtotal')) $('#sum-extras-subtotal').textContent = addonsTotal > 0 ? `+${cur}${addonsTotal.toLocaleString()}` : `${cur}0`;

      if ($('#sum-addons-list')) {
        $('#sum-addons-list').innerHTML = addonsHtml.length
          ? addonsHtml.join('')
          : '<li class="empty-addon-note">Tick any Sightseeing Tour or Program Add-on on the left to add it to your journey.</li>';
      }
      if ($('#sum-grand-total')) $('#sum-grand-total').textContent = `${cur}${grandTotal.toLocaleString()}`;
      if ($('#bf-inline-total')) $('#bf-inline-total').textContent = `${cur}${grandTotal.toLocaleString()}`;
      if ($('#bf-inline-sub')) $('#bf-inline-sub').textContent = `For ${adults} Adult${adults > 1 ? 's' : ''}${children ? ` & ${children} Child` : ''} (${seasonShort}) · ${allSelectedItems.length} Add-on${allSelectedItems.length === 1 ? '' : 's'} / Sightseeing included`;

      if (animatePulse && lastGrandTotal !== null && lastGrandTotal !== grandTotal) {
        const card = $('#live-price-card');
        if (card) {
          card.classList.remove('price-updated');
          void card.offsetWidth;
          card.classList.add('price-updated');
        }
      }
      lastGrandTotal = grandTotal;

      return { grandTotal, cabinName, adults, children, seasonFull, selectedAddons: allSelectedItems };
    }

    // Remove item directly from Sticky Card list
    $('#sum-addons-list')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-chk]');
      if (!btn) return;
      const targetId = btn.getAttribute('data-remove-chk');
      const chk = document.getElementById(targetId);
      if (chk && chk.checked) {
        chk.checked = false;
        chk.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    // Clicking any Cabin Card inside #pricing selects that cabin & recalculates immediately
    $$('.nct-pcard[data-select-cabin]', workspace).forEach(card => {
      const selectCardCabin = () => {
        const targetKey = cabinKey(card.dataset.selectCabin);
        const matchRadio = $$('input[name="cabinName"]', form).find(r => cabinKey(r.value) === targetKey);
        if (matchRadio) {
          delete workspace.dataset.overrideCabin;
          matchRadio.checked = true;
          matchRadio.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          workspace.dataset.overrideCabin = card.dataset.selectCabin;
          recalculateSummary(true);
        }
      };
      card.addEventListener('click', selectCardCabin);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectCardCabin();
        }
      });
    });

    // Clear override if user clicks any explicit cabin radio in Step 01
    $$('input[name="cabinName"]', form).forEach(r => {
      r.addEventListener('change', () => { delete workspace.dataset.overrideCabin; });
    });

    // Expose recalculation hook for season switcher or external controls
    workspace.addEventListener('niletrails:recalc', () => recalculateSummary(true));

    form.addEventListener('change', () => recalculateSummary(true));
    $$('.sight-journey-checkbox', workspace).forEach(chk => {
      chk.addEventListener('change', () => {
        const btnText = chk.parentElement?.querySelector('.spc-add-btn-text');
        if (btnText) {
          btnText.textContent = chk.checked ? '✓ Added to Journey' : '+ Add to Journey';
        }
        chk.closest('.sight-place-card')?.classList.toggle('is-added', chk.checked);
        recalculateSummary(true);
      });
    });

    form.addEventListener('input', () => {
      if ($('#bf-error-msg')) $('#bf-error-msg').textContent = '';
    });
    recalculateSummary(false);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('#bf-error-msg');
      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        if (errBox) {
          errBox.textContent = 'Please complete all required international guest fields (marked with *) to submit your booking.';
        }
        firstInvalid?.focus();
        return;
      }

      const submitBtn = $('#bf-submit-btn');
      if (submitBtn) submitBtn.disabled = true;

      const fd = new FormData(form);
      const calc = recalculateSummary();
      const refId = 'NT-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      const dial = fd.get('dialCode') || '';
      const rawPhone = String(fd.get('clientPhone') || '').trim();
      const fullPhone = rawPhone.startsWith('+') ? rawPhone : `${dial} ${rawPhone}`.trim();

      const enquiryPayload = {
        id: refId,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        status: 'New',
        vesselSlug: fd.get('vesselSlug'),
        vesselTitle: fd.get('vesselTitle'),
        programId: fd.get('programId'),
        programSlug: fd.get('programSlug'),
        programTitle: fd.get('programTitle'),
        season: calc.seasonFull || '',
        cabinName: calc.cabinName,
        bedConfig: fd.get('bedConfig'),
        checkInDate: fd.get('checkInDate'),
        dateFlexibility: fd.get('dateFlexibility'),
        adults: calc.adults,
        children: calc.children,
        selectedAddons: calc.selectedAddons,
        estimatedTotal: calc.grandTotal,
        clientName: fd.get('clientName'),
        clientEmail: fd.get('clientEmail'),
        clientPhone: fullPhone,
        nationality: fd.get('nationality'),
        passportReady: fd.get('passportReady'),
        dietary: fd.get('dietary'),
        occasion: fd.get('occasion'),
        flightTransfer: fd.get('flightTransfer'),
        notes: fd.get('notes')
      };

      const submitRes = await CMS.submitEnquiry(enquiryPayload);
      if (!submitRes?.ok) {
        if (submitBtn) submitBtn.disabled = false;
        const waFallback = buildWhatsAppUrl(`Hello NileTrails, I would like to book ${enquiryPayload.vesselTitle} (${enquiryPayload.programTitle}) on ${enquiryPayload.checkInDate}. Name: ${enquiryPayload.clientName}`);
        if (errBox) {
          errBox.innerHTML = `${esc(submitRes?.error || 'Could not submit reservation right now.')}${waFallback ? ` <a href="${esc(waFallback)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;font-weight:700">Message us on WhatsApp ↗</a>` : ''}`;
        }
        return;
      }

      const waConfirmUrl = buildWhatsAppUrl(`Hello NileTrails! I just submitted booking request #${refId} for ${enquiryPayload.vesselTitle} (${enquiryPayload.programTitle}), Check-in: ${enquiryPayload.checkInDate}, Party: ${calc.adults} Adults${calc.children ? `, ${calc.children} Children` : ''}, Est. Total: ${cur}${calc.grandTotal.toLocaleString()}.`);

      const successBox = $('#bf-success-box');
      form.hidden = true;
      if (successBox) {
        successBox.hidden = false;
        successBox.innerHTML = `
          <div class="booking-confirmed-card">
            <div class="bc-icon">✓</div>
            <span class="eyebrow"><span class="eyebrow-mark"></span>BOOKING REQUEST RECEIVED · REF #${esc(refId)}</span>
            <h3>Thank you, ${esc(enquiryPayload.clientName)}!</h3>
            <p>Your reservation request for <strong>${esc(enquiryPayload.programTitle)}</strong> aboard <strong>${esc(enquiryPayload.vesselTitle)}</strong> has been registered with our concierge desk.</p>
            <div class="bc-summary-grid">
              <div><small>REFERENCE ID</small><strong>${esc(refId)}</strong></div>
              <div><small>CHECK-IN DATE</small><strong>${esc(enquiryPayload.checkInDate)} (${esc(enquiryPayload.dateFlexibility)})</strong></div>
              <div><small>CABIN & PARTY</small><strong>${esc(enquiryPayload.cabinName)} · ${calc.adults} Adults${calc.children ? `, ${calc.children} Children` : ''}</strong></div>
              <div><small>NATIONALITY</small><strong>${esc(enquiryPayload.nationality)}</strong></div>
              <div><small>SIGHTSEEING & ADD-ONS</small><strong>${calc.selectedAddons.length ? calc.selectedAddons.map(a => esc(a.title)).join(' + ') : 'Standard Program Sightseeing'}</strong></div>
              <div><small>ESTIMATED PACKAGE TOTAL</small><strong style="color:#a57a47;font-size:18px">${cur}${calc.grandTotal.toLocaleString()}</strong></div>
            </div>
            <p style="font-size:13px;color:#5d727d">Our Egypt travel specialist will review availability and send your formal confirmation dossier to <strong>${esc(enquiryPayload.clientEmail)}</strong> and WhatsApp <strong>${esc(enquiryPayload.clientPhone)}</strong>.</p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:22px">
              ${waConfirmUrl ? `<a href="${esc(waConfirmUrl)}" target="_blank" rel="noopener noreferrer" class="button btn-gold">Fast-Track via WhatsApp <span>↗</span></a>` : `<a href="${p('nile-cruises')}" class="button btn-gold">Explore More Cruises <span>↗</span></a>`}
              <button type="button" class="button btn-outline" id="bf-book-another">Modify / Submit Another Request</button>
            </div>
          </div>
        `;
        $('#bf-book-another')?.addEventListener('click', () => {
          form.hidden = false;
          successBox.hidden = true;
          if (submitBtn) submitBtn.disabled = false;
        });
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  function bindSightseeingDetailForm() {
    const form = $('#sightseeing-booking-form');
    if (!form) return;
    const st = CMS.getState();
    const cur = st.settings?.currencySymbol || '$';
    const primaryPrice = Number(form.querySelector('input[name="primaryPlacePrice"]')?.value) || 55;
    const primaryTitle = form.querySelector('input[name="primaryPlaceTitle"]')?.value || 'Sightseeing Tour';

    const dateIn = form.querySelector('input[name="checkInDate"]');
    if (dateIn) {
      dateIn.min = new Date().toISOString().split('T')[0];
      if (!dateIn.value) {
        const d = new Date();
        d.setDate(d.getDate() + 10);
        dateIn.value = d.toISOString().split('T')[0];
      }
    }

    function updateSightTotal() {
      const guests = Number($('#sight-guests', form)?.value) || 2;
      let perPerson = primaryPrice;
      const extras = $$('input[name="extraSightseeing"]:checked', form);
      extras.forEach(ex => {
        perPerson += Number(ex.dataset.extraPrice) || 0;
      });
      const total = perPerson * guests;
      if ($('#sight-form-total')) $('#sight-form-total').textContent = `${cur}${total.toLocaleString()}`;
      if ($('#sight-form-sub')) $('#sight-form-sub').textContent = `For ${guests} Guest${guests > 1 ? 's' : ''} · ${1 + extras.length} Guided Sightseeing Tour${extras.length ? 's' : ''}`;
      return { total, guests, extras: extras.map(e => ({ id: 'sight-extra', title: e.value, price: Number(e.dataset.extraPrice) || 0 })) };
    }

    form.addEventListener('change', updateSightTotal);
    updateSightTotal();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      const fd = new FormData(form);
      const calc = updateSightTotal();
      const refId = 'NT-SIGHT-' + Math.floor(1000 + Math.random() * 9000);
      const submitRes = await CMS.submitEnquiry({
        id: refId,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        status: 'New',
        vesselTitle: fd.get('linkedCruise') || 'Nubian & the Nile Sightseeing',
        programTitle: `Guided Sightseeing: ${primaryTitle}`,
        cabinName: `Private Egyptologist (${fd.get('guideLang') || 'English'})`,
        checkInDate: fd.get('checkInDate'),
        adults: calc.guests,
        children: 0,
        selectedAddons: [{ id: 'primary-sight', title: primaryTitle, price: primaryPrice }, ...calc.extras],
        estimatedTotal: calc.total,
        clientName: fd.get('clientName'),
        clientEmail: fd.get('clientEmail'),
        clientPhone: fd.get('clientPhone'),
        nationality: fd.get('nationality'),
        notes: fd.get('notes')
      });
      if (!submitRes?.ok) {
        if (submitBtn) submitBtn.disabled = false;
        let errBox = $('#sight-error-msg', form);
        if (!errBox) {
          errBox = document.createElement('div');
          errBox.id = 'sight-error-msg';
          errBox.className = 'planner-error';
          errBox.setAttribute('role', 'alert');
          form.appendChild(errBox);
        }
        errBox.textContent = submitRes?.error || 'Could not submit reservation. Please try again.';
        return;
      }
      const waUrl = buildWhatsAppUrl(`Hello NileTrails! Sightseeing booking #${refId} for ${primaryTitle} on ${fd.get('checkInDate')} (${calc.guests} guests, est. ${cur}${calc.total.toLocaleString()}).`);
      form.hidden = true;
      const sBox = $('#sight-booking-success');
      if (sBox) {
        sBox.hidden = false;
        sBox.innerHTML = `
          <div class="booking-confirmed-card">
            <div class="bc-icon">✓</div>
            <span class="eyebrow"><span class="eyebrow-mark"></span>SIGHTSEEING RESERVATION RECEIVED · #${esc(refId)}</span>
            <h3>Thank you, ${esc(fd.get('clientName'))}!</h3>
            <p>Your guided sightseeing reservation for <strong>${esc(primaryTitle)}</strong> has been received. Our Egypt travel specialist will confirm your guide & pickup details shortly. Estimated total: <strong>${cur}${calc.total.toLocaleString()}</strong>.</p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:18px">
              ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="button btn-gold">Fast-Track via WhatsApp ↗</a>` : ''}
              <a href="${p('beyond-the-nile/nubian-and-the-nile')}" class="button btn-outline">Explore More Sightseeing Places</a>
            </div>
          </div>
        `;
      }
    });
  }

  function bind() {
    const st = CMS.getState();
    const toggle = $('#menu-toggle'), panel = $('#mobile-panel');
    toggle?.addEventListener('click', () => {
      let open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      toggle.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
      toggle.textContent = open ? '☰' : '✕';
      panel.hidden = open;
    });
    $$('.mobile-panel a, .mobile-panel button').forEach(a => a.addEventListener('click', () => { if (panel) panel.hidden = true; }));

    // Live Visual Editor actions (on-site control)
    const adm = window.NileTrailsAdmin;
    $$('[data-toggle-live-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextVal = btn.dataset.toggleLiveEdit === 'true';
        adm?.setEditMode?.(nextVal);
        if (!nextVal) adm?.setPreviewDevice?.('desktop');
        route();
      });
    });

    $$('[data-live-submode]').forEach(btn => {
      btn.addEventListener('click', () => {
        adm?.setSubMode?.(btn.dataset.liveSubmode);
        route();
      });
    });

    $$('[data-live-device]').forEach(btn => {
      btn.addEventListener('click', () => {
        adm?.setPreviewDevice?.(btn.dataset.liveDevice);
        route();
      });
    });

    $$('[data-live-undo]').forEach(btn => {
      btn.addEventListener('click', () => adm?.undo?.(() => route()));
    });

    $$('[data-live-redo]').forEach(btn => {
      btn.addEventListener('click', () => adm?.redo?.(() => route()));
    });

    const bindLiveSecBtns = (scopeEl) => {
      $$('[data-live-edit-sec]', scopeEl).forEach(btn => {
        if (btn.dataset.ntSecBound === '1') return;
        btn.dataset.ntSecBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pop = btn.closest('[popover]');
          if (pop?.hidePopover) try { pop.hidePopover(); } catch {}
          const secKey = btn.dataset.liveEditSec;
          adm?.openLiveEditor?.(secKey, () => {
            if (secKey.startsWith('create:page')) {
              const pages = CMS.getState().customPages || [];
              const last = pages[pages.length - 1];
              if (last?.slug) { location.hash = `#/page/${last.slug}`; return; }
            }
            route();
          });
        });
      });

      $$('[data-live-add-list]', scopeEl).forEach(btn => {
        if (btn.dataset.ntAddBound === '1') return;
        btn.dataset.ntAddBound = '1';
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const listPath = btn.dataset.liveAddList;
          const kind = btn.dataset.liveKind || 'عنصر جديد';
          const fbKey = btn.dataset.liveFallback || '';
          const bp = btn.dataset.liveBasePrice || 750;
          const fbData = (fbKey === 'DEFAULT_FACILITIES' || fbKey === 'DEFAULT_GALLERY' || fbKey === 'signaturePoints' || fbKey === 'cabins')
            ? getSampleForListPath(listPath, fbKey, bp)
            : undefined;
          let sampleItem = getSampleForListPath(listPath, fbKey, bp);
          if (listPath === 'faqs' && sampleItem && typeof sampleItem === 'object') {
            sampleItem = { ...sampleItem, scope: getCurrentRouteScope() };
          }
          await adm?.addListItemOfType?.(listPath, null, { kindLabel: kind, fallbackData: fbData, sampleItem }, () => route({ preserveScroll: true }));
        });
      });
    };
    bindLiveSecBtns(document);

    $$('[data-add-deleted-type]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pop = btn.closest('[popover]');
        if (pop?.hidePopover) try { pop.hidePopover(); } catch {}
        const typeId = btn.dataset.addDeletedType;
        await adm?.addElementFromDeletedType?.(typeId, (tpl) => {
          const cur = getCurrentRouteScope();
          if (tpl?.scope && tpl.scope !== 'header' && tpl.scope !== 'footer' && tpl.scope !== 'all' && tpl.scope !== cur) {
            location.hash = tpl.scope === 'home' ? '#/' : `#/${tpl.scope}`;
            return;
          }
          route({ preserveScroll: true });
        });
      });
    });

    $$('[data-clear-deleted-types]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pop = btn.closest('[popover]');
        if (pop?.hidePopover) try { pop.hidePopover(); } catch {}
        await adm?.clearDeletedElementTypes?.(() => route({ preserveScroll: true }));
      });
    });

    $$('[data-live-sec-move]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const [secId, dirStr] = btn.dataset.liveSecMove.split(':');
        await adm?.moveHomeSection?.(secId, Number(dirStr), () => route());
      });
    });

    // Floating WhatsApp / Email buttons: avoid external actions while Live Edit is active
    $$('.nt-wa-float[data-nt-wa-float-live="1"]').forEach(el => {
      el.addEventListener('click', (e) => e.preventDefault());
    });

    // Quick Email Inquiry Modal Form
    const emailFloatBtn = $('#nt-open-email-modal');
    if (emailFloatBtn && !isLiveEdit()) {
      emailFloatBtn.addEventListener('click', (e) => {
        e.preventDefault();
        $('#nt-email-modal')?.remove();
        const curSt = CMS.getState();
        const toEmail = String(curSt.settings?.contactEmail || 'sales@niletrails.com').trim();
        const pageCtx = String(document.title || 'NileTrails').split('|')[0].trim();
        const todayIso = new Date().toISOString().split('T')[0];

        const dlg = document.createElement('div');
        dlg.id = 'nt-email-modal';
        dlg.className = 'nt-email-modal';
        dlg.setAttribute('role', 'dialog');
        dlg.setAttribute('aria-modal', 'true');
        dlg.setAttribute('aria-labelledby', 'nt-em-title');
        dlg.innerHTML = `
          <div class="nt-em-backdrop" data-em-close="1"></div>
          <div class="nt-em-card">
            <button type="button" class="nt-em-close" data-em-close="1" aria-label="Close email inquiry form">✕</button>
            <div class="nt-em-head">
              <span class="nt-em-eyebrow">✉ DIRECT EMAIL INQUIRY</span>
              <h3 id="nt-em-title">Send Us an Email Inquiry</h3>
              <p>Complete your details below and our travel specialist will reply to your inbox (<strong dir="ltr">${esc(toEmail)}</strong>).</p>
            </div>
            <form id="nt-quick-email-form" class="nt-em-form" novalidate>
              <div class="nt-em-grid">
                <label class="nt-em-field">
                  <span>Full Name *</span>
                  <input type="text" name="clientName" required placeholder="Your full name" autocomplete="name">
                </label>
                <label class="nt-em-field">
                  <span>Email Address *</span>
                  <input type="email" name="clientEmail" required placeholder="name@example.com" autocomplete="email" dir="ltr">
                </label>
                <label class="nt-em-field">
                  <span>Phone Number *</span>
                  <input type="tel" name="clientPhone" required placeholder="+1 / +44 / +20 ..." autocomplete="tel" dir="ltr">
                </label>
                <label class="nt-em-field">
                  <span>Nationality *</span>
                  <input type="text" name="nationality" required placeholder="e.g. British, American, German...">
                </label>
                <label class="nt-em-field">
                  <span>Adults *</span>
                  <input type="number" name="adults" min="1" max="30" value="2" required>
                </label>
                <label class="nt-em-field">
                  <span>Children (if any)</span>
                  <input type="number" name="children" min="0" max="20" value="0">
                </label>
                <label class="nt-em-field nt-em-full">
                  <span>Arrival / Travel Date *</span>
                  <input type="date" name="checkInDate" min="${todayIso}" required>
                </label>
                <label class="nt-em-field nt-em-full">
                  <span>Your Message / Anything You Need *</span>
                  <textarea name="notes" rows="3" required placeholder="Tell us what you are looking for (cruise, dates, cabin type, questions...)"></textarea>
                </label>
              </div>
              <div id="nt-em-err" class="nt-em-err" role="alert" hidden></div>
              <div class="nt-em-actions">
                <button type="button" class="button btn-outline" data-em-close="1">Cancel</button>
                <button type="submit" class="button btn-gold" id="nt-em-submit">✉ Send Email Inquiry ↗</button>
              </div>
            </form>
          </div>
        `;
        document.body.appendChild(dlg);

        const closeEm = () => {
          document.removeEventListener('keydown', onEmKey);
          dlg.remove();
        };
        const onEmKey = (ev) => {
          if (ev.key === 'Escape') closeEm();
        };
        document.addEventListener('keydown', onEmKey);
        $$('[data-em-close]', dlg).forEach(b => b.addEventListener('click', closeEm));

        const qForm = $('#nt-quick-email-form', dlg);
        qForm?.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const errEl = $('#nt-em-err', dlg);
          if (!qForm.reportValidity()) return;
          const submitBtn = $('#nt-em-submit', dlg);
          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
          }
          if (errEl) errEl.hidden = true;
          const fd = new FormData(qForm);
          const refId = 'NT-MAIL-' + Math.floor(1000 + Math.random() * 9000);
          const clientName = String(fd.get('clientName') || '').trim();
          const clientEmail = String(fd.get('clientEmail') || '').trim();
          const clientPhone = String(fd.get('clientPhone') || '').trim();
          const nationality = String(fd.get('nationality') || '').trim();
          const adults = Math.max(1, Number(fd.get('adults')) || 2);
          const children = Math.max(0, Number(fd.get('children')) || 0);
          const checkInDate = String(fd.get('checkInDate') || '').trim();
          const notes = String(fd.get('notes') || '').trim();

          const res = await CMS.submitEnquiry({
            id: refId,
            createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            status: 'New',
            vesselTitle: pageCtx && pageCtx !== 'NileTrails' ? pageCtx : 'Direct Email Inquiry',
            programTitle: 'Floating Email Inquiry Form',
            cabinName: 'On Request',
            checkInDate,
            adults,
            children,
            selectedAddons: [],
            estimatedTotal: 'Email Inquiry',
            clientName,
            clientEmail,
            clientPhone,
            nationality,
            notes
          });

          if (!res?.ok) {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = '✉ Send Email Inquiry ↗';
            }
            if (errEl) {
              errEl.textContent = res?.error || 'Could not send your inquiry right now. Please check your details and try again.';
              errEl.hidden = false;
            }
            return;
          }

          const mailSubject = `NileTrails Inquiry #${refId} — ${clientName} (${checkInDate})`;
          const mailBody = [
            `Reference: #${refId}`,
            `Page / Voyage: ${pageCtx}`,
            `Name: ${clientName}`,
            `Email: ${clientEmail}`,
            `Phone: ${clientPhone}`,
            `Nationality: ${nationality}`,
            `Adults: ${adults}`,
            `Children: ${children}`,
            `Arrival Date: ${checkInDate}`,
            ``,
            `Message:`,
            notes
          ].join('\n');
          const mailtoHref = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
          const waConfirmHref = buildWhatsAppUrl(`Hello NileTrails! I just sent email inquiry #${refId} (${clientName}, ${adults} Adults${children ? `, ${children} Children` : ''}, Arrival: ${checkInDate}).`);

          const card = $('.nt-em-card', dlg);
          if (card) {
            card.innerHTML = `
              <button type="button" class="nt-em-close" data-em-close="1" aria-label="Close">✕</button>
              <div class="nt-em-done">
                <div class="nt-em-done-ic">✓</div>
                <span class="nt-em-eyebrow">INQUIRY SENT · #${esc(refId)}</span>
                <h3>Thank you, ${esc(clientName)}!</h3>
                <p>Your inquiry has been received by our Egypt travel specialists and recorded for <strong>${esc(toEmail)}</strong>. Arrival: <strong>${esc(checkInDate)}</strong> (${adults} Adult${adults > 1 ? 's' : ''}${children ? `, ${children} Child${children > 1 ? 'ren' : ''}` : ''}).</p>
                <div class="nt-em-done-btns">
                  <a href="${esc(mailtoHref)}" class="button btn-gold">✉ Open in Email App ↗</a>
                  ${waConfirmHref ? `<a href="${esc(waConfirmHref)}" target="_blank" rel="noopener noreferrer" class="button btn-outline">💬 Chat on WhatsApp ↗</a>` : ''}
                </div>
              </div>
            `;
            $$('[data-em-close]', card).forEach(b => b.addEventListener('click', closeEm));
          }
        });
      });
    }

    // Trip Photo Gallery Lightbox for Visitors
    const galSec = $('#trip-gallery');
    if (galSec && !isLiveEdit()) {
      let galItems = [];
      try {
        galItems = JSON.parse($('.nt-gal-json', galSec)?.textContent || '[]');
      } catch {
        galItems = [];
      }
      if (galItems.length) {
        const openLightbox = (startIdx = 0) => {
          let curIdx = ((Number(startIdx) || 0) + galItems.length) % galItems.length;
          $('#nt-gal-lightbox')?.remove();
          const modal = document.createElement('div');
          modal.id = 'nt-gal-lightbox';
          modal.className = 'nt-gal-lightbox';
          modal.setAttribute('role', 'dialog');
          modal.setAttribute('aria-modal', 'true');
          modal.setAttribute('aria-label', 'Trip Photo Gallery Preview');
          modal.innerHTML = `
            <div class="nt-lb-backdrop" data-lb-close="1"></div>
            <div class="nt-lb-shell">
              <button type="button" class="nt-lb-close" data-lb-close="1" aria-label="Close gallery">✕</button>
              <button type="button" class="nt-lb-nav nt-lb-prev" aria-label="Previous photo">‹</button>
              <figure class="nt-lb-stage">
                <img class="nt-lb-img" src="" alt="">
                <figcaption class="nt-lb-meta">
                  <span class="nt-lb-cap"></span>
                  <span class="nt-lb-count"></span>
                </figcaption>
              </figure>
              <button type="button" class="nt-lb-nav nt-lb-next" aria-label="Next photo">›</button>
            </div>
          `;
          document.body.appendChild(modal);

          const imgEl = $('.nt-lb-img', modal);
          const capEl = $('.nt-lb-cap', modal);
          const cntEl = $('.nt-lb-count', modal);
          const renderIdx = (i) => {
            curIdx = ((i % galItems.length) + galItems.length) % galItems.length;
            const item = galItems[curIdx];
            if (imgEl) {
              imgEl.src = item.image || IMG.sailing;
              imgEl.alt = item.caption || 'Gallery photo';
            }
            if (capEl) capEl.textContent = item.caption || '';
            if (cntEl) cntEl.textContent = `${curIdx + 1} / ${galItems.length}`;
          };
          const closeModal = () => {
            document.removeEventListener('keydown', onKey);
            modal.remove();
          };
          const onKey = (ev) => {
            if (ev.key === 'Escape') closeModal();
            else if (ev.key === 'ArrowRight') renderIdx(curIdx + 1);
            else if (ev.key === 'ArrowLeft') renderIdx(curIdx - 1);
          };
          document.addEventListener('keydown', onKey);
          $$('[data-lb-close]', modal).forEach(b => b.addEventListener('click', closeModal));
          $('.nt-lb-prev', modal)?.addEventListener('click', () => renderIdx(curIdx - 1));
          $('.nt-lb-next', modal)?.addEventListener('click', () => renderIdx(curIdx + 1));
          renderIdx(curIdx);
        };
        $$('[data-open-lightbox]', galSec).forEach(el => {
          el.addEventListener('click', (e) => {
            e.preventDefault();
            openLightbox(el.dataset.openLightbox || 0);
          });
        });
      }
    }

    $$('[data-live-sec-hide]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        await adm?.toggleHomeSectionVisibility?.(btn.dataset.liveSecHide, () => route());
      });
    });

    $$('[data-open-admin-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        adm?.openTab?.(btn.dataset.openAdminTab);
        location.hash = '#/admin';
      });
    });

    // Dynamic Page Structure Outline Popover + Direct Inline Editing ([data-live-text])
    if (isLiveEdit()) {
      const outlinePop = $('#nt-live-outline-pop');
      if (outlinePop) {
        const secItems = $$('#main .nt-live-sec');
        const inlineBars = $$('#main .nt-live-inline-bar');
        const cards = $$('#main [data-live-edit-sec]').filter(el => el.classList.contains('nt-live-card-ctrl'));
        const rows = [];
        secItems.forEach((sec, idx) => {
          const badge = sec.querySelector('.nt-live-badge')?.textContent?.trim() || sec.dataset.liveSec;
          rows.push({ kind: 'sec', idx, label: badge, target: sec.dataset.liveSec, el: sec });
        });
        inlineBars.forEach((bar, idx) => {
          const badge = bar.querySelector('.nt-live-badge')?.textContent?.trim() || 'إجراءات الصفحة';
          rows.push({ kind: 'bar', idx, label: badge, target: bar.querySelector('[data-live-edit-sec]')?.dataset.liveEditSec || '', el: bar });
        });
        const seenCards = new Set();
        cards.forEach(c => {
          const t = c.dataset.liveEditSec;
          if (!t || seenCards.has(t)) return;
          seenCards.add(t);
          const cardEl = c.closest('article, a, section') || c;
          const h3 = cardEl.querySelector('h1, h2, h3, h4')?.textContent?.trim();
          if (h3) rows.push({ kind: 'card', label: `بطاقة: ${h3.slice(0, 38)}`, target: t, el: cardEl });
        });

        outlinePop.innerHTML = `<div class="nt-live-pop-head">هيكل هذه الصفحة (${rows.length})</div>` + (rows.length
          ? rows.map((r, i) => `
            <div class="nt-live-outline-row">
              <button type="button" class="nt-live-pop-item" data-outline-scroll="${i}">${esc(r.label)}</button>
              ${r.target ? `<button type="button" class="nt-live-btn is-primary" data-live-edit-sec="${esc(r.target)}">✏</button>` : ''}
            </div>`).join('')
          : '<p style="margin:8px;font-size:12px;color:#bfd1db">انقر على أي نص في الصفحة لتعديله مباشرة.</p>');

        $$('[data-outline-scroll]', outlinePop).forEach(b => {
          b.addEventListener('click', () => {
            const targetEl = rows[Number(b.dataset.outlineScroll)]?.el;
            if (outlinePop.hidePopover) try { outlinePop.hidePopover(); } catch {}
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              targetEl.classList.add('nt-live-flash');
              setTimeout(() => targetEl.classList.remove('nt-live-flash'), 1200);
            }
          });
        });
        $$('[data-live-edit-sec]', outlinePop).forEach(b => {
          b.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (outlinePop.hidePopover) try { outlinePop.hidePopover(); } catch {}
            adm?.openLiveEditor?.(b.dataset.liveEditSec, () => route());
          });
        });
      }

      enableInlineEditingIn($('#app'));
      initElementStudioEvents();
      const hdr = $('.site-header');
      if (hdr) document.documentElement.style.setProperty('--nt-hdr-h', `${hdr.offsetHeight}px`);
      if (!window._ntHdrResizeBound) {
        window._ntHdrResizeBound = true;
        window.addEventListener('resize', () => {
          const h = $('.site-header')?.offsetHeight;
          if (h) document.documentElement.style.setProperty('--nt-hdr-h', `${h}px`);
        }, { passive: true });
      }

      if (!window._ntLiveShortcutBound) {
        window._ntLiveShortcutBound = true;
        document.addEventListener('keydown', (e) => {
          if (!isLiveEdit()) return;
          const tag = document.activeElement?.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey) window.NileTrailsAdmin?.redo?.(() => route());
            else window.NileTrailsAdmin?.undo?.(() => route());
          }
        });
      }
    }

    // Ensure all background & card videos play smoothly
    $$('.hero-bg-video, .nt-media-video').forEach(v => {
      v.muted = true;
      v.play().catch(() => {});
    });

    // Smooth scroll links inside detail page (Overview / Itinerary / Facilities / Sightseeing / Pricing / Book)
    $$('[data-scroll-to]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('data-scroll-to');
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          $$('.nct-sublink').forEach(l => l.classList.toggle('active', l === link));
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // Interactive Route Map Stops -> Highlight & scroll to Day Card
    $$('[data-day-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = btn.getAttribute('data-day-jump');
        $$('.nct-rstop').forEach(b => b.classList.toggle('on', b === btn));
        $$('.nct-daycard').forEach((card, i) => card.classList.toggle('hot', String(i) === String(idx)));
        const dayEl = document.getElementById('nct-day-' + idx);
        dayEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    // Interactive Season Pricing Toggle (May – Aug vs Sep – Apr)
    $$('#nct-seg-season button').forEach(btn => {
      btn.addEventListener('click', () => {
        const season = btn.dataset.season === 'winter' ? 'winter' : 'summer';
        $$('#nct-seg-season button').forEach(b => b.classList.toggle('on', b === btn));
        $$('.nct-pv').forEach(pv => {
          const val = pv.getAttribute('data-' + season);
          if (val) pv.textContent = val;
          if (pv.dataset.progPath && pv.dataset.tier) {
            pv.dataset.liveText = `${pv.dataset.progPath}.pricingSeasons.${season}.${pv.dataset.tier}`;
          }
        });
        const ws = document.getElementById('program-workspace');
        if (ws) {
          ws.dataset.activeSeason = season;
          ws.dispatchEvent(new CustomEvent('niletrails:recalc'));
        }
      });
    });

    // Accessible FAQ Expand All / Collapse All Button (modern-web-guidance accordion)
    const faqSection = document.getElementById('page-faq');
    const faqToggleAll = document.getElementById('faq-toggle-all');
    if (faqSection && faqToggleAll) {
      const faqDetails = () => $$('details.faq-item', faqSection);
      const syncFaqButton = () => {
        const items = faqDetails();
        const allOpen = items.length > 0 && items.every(d => d.open);
        faqToggleAll.setAttribute('aria-expanded', String(allOpen));
      };
      faqToggleAll.addEventListener('click', () => {
        const expand = faqToggleAll.getAttribute('aria-expanded') !== 'true';
        faqDetails().forEach(d => { d.open = expand; });
        syncFaqButton();
      });
      faqDetails().forEach(d => {
        d.addEventListener('toggle', syncFaqButton);
      });
      syncFaqButton();
    }

    // Sightseeing Location Filter Pills (works both inside Cruise Programs and in Nubian & the Nile Hub)
    $$('.sight-filter-pills .sight-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const parentBar = pill.closest('.sight-filter-pills');
        parentBar.querySelectorAll('.sight-pill').forEach(p => p.classList.toggle('active', p === pill));
        const locFilter = pill.getAttribute('data-sight-loc') || 'all';
        const allowedLocs = locFilter.split(',').map(s => s.trim().toLowerCase());
        const section = pill.closest('section');
        const cards = section ? $$('.sight-place-card', section) : $$('.sight-place-card');
        cards.forEach(card => {
          const cardLoc = (card.getAttribute('data-location') || '').toLowerCase();
          const show = locFilter === 'all' || allowedLocs.some(al => cardLoc.includes(al));
          card.style.display = show ? '' : 'none';
        });
      });
    });

    // Program tab switching inside Cruise / Dahabiya detail page
    $$('[data-prog-switch]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[contenteditable="true"]')) return;
        e.stopPropagation();
        const progSlug = el.getAttribute('data-prog-switch');
        const baseHash = location.hash.split('?')[0];
        location.hash = `${baseHash}?program=${encodeURIComponent(progSlug)}`;
        setTimeout(() => {
          document.getElementById('itinerary')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });
    });

    bindProgramBookingForm();
    bindSightseeingDetailForm();

    $('#quick-type')?.addEventListener('change', e => {
      const type = e.target.value, el = $('#quick-style');
      el.disabled = type === 'journeys' || type.includes('nubian');
      let options = type === 'dahabiyas' ? ['Luxury', 'Deluxe', 'Private'] : (type === 'journeys' || type.includes('nubian')) ? [] : ['Luxury', 'Deluxe', 'Superior'];
      el.innerHTML = '<option value="">All styles</option>' + options.map(x => `<option value="${x.toLowerCase()}">${x}</option>`).join('');
    });

    $('#quick-search')?.addEventListener('submit', e => {
      e.preventDefault();
      let t = $('#quick-type').value, s = $('#quick-style').value, n = $('#quick-nights').value;
      if (t.includes('nubian')) {
        location.hash = p(t);
        return;
      }
      location.hash = p(t + ((s && t !== 'journeys') ? '?category=' + s : '') + (n && t !== 'journeys' ? (s ? '&' : '?') + 'nights=' + n : ''));
    });

    let fav = [];
    try { fav = JSON.parse(localStorage.getItem('niletrails-shortlist') || '[]'); } catch {}

    if ($('#results-grid')) {
      let params = new URLSearchParams(location.hash.split('?')[1] || '');
      const initialN = params.get('nights') || '';
      if (initialN && $('#filter-duration')) $('#filter-duration').value = initialN;
      function update() {
        let type = location.hash.startsWith('#/nile-cruises') ? 'cruise' : 'dahabiya';
        let xs = (type === 'cruise' ? st.cruises : st.dahabiyas).filter(x => x.enabled !== false);
        let cat = $('#filter-category').value, routeVal = $('#filter-route').value, night = $('#filter-duration').value, sort = $('#filter-sort').value;
        xs = xs.filter(x => {
          const progs = Array.isArray(x.programs) ? x.programs : [];
          const catOk = matchesTierFilter(x.tier, cat);
          const routeOk = !routeVal || x.route === routeVal || progs.some(pr => String(pr.route || '').includes(routeVal) || String(pr.tabSub || '').includes(routeVal));
          const nightOk = !night || String(x.nights) === night || progs.some(pr => String(pr.nights) === night);
          return catOk && routeOk && nightOk;
        });
        if (sort === 'duration-asc') xs.sort((a, b) => a.nights - b.nights);
        if (sort === 'duration-desc') xs.sort((a, b) => b.nights - a.nights);
        const gridEl = $('#results-grid');
        gridEl.innerHTML = xs.length ? xs.map(x => miniCard(x, type)).join('') : '<div class="no-results">No exact matches. Try adjusting your filters, or ask us to find a tailored option.</div>';
        $('#results-count').textContent = `${xs.length} experience${xs.length === 1 ? '' : 's'} to explore`;
        applyAndDecorateUniversalText(gridEl);
        if (isLiveEdit()) {
          enableInlineEditingIn(gridEl);
          bindLiveSecBtns(gridEl);
        }
        syncSaves();
      }
      $$('.filters-fields select').forEach(x => x.addEventListener('change', update));
      $('#reset-filters')?.addEventListener('click', () => { $$('.filters-fields select').forEach(e => e.value = ''); update(); });
      syncSaves();
    }

    function syncSaves() {
      $$('[data-save]').forEach(x => {
        let saved = fav.includes(x.dataset.save);
        x.classList.toggle('saved', saved);
        x.setAttribute('aria-pressed', String(saved));
        x.querySelector('span').textContent = saved ? '♥' : '♡';
      });
    }
    document.onclick = e => {
      let b = e.target.closest?.('[data-save]');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      let v = b.dataset.save;
      fav = fav.includes(v) ? fav.filter(x => x !== v) : [...fav, v];
      try { localStorage.setItem('niletrails-shortlist', JSON.stringify(fav)); } catch {}
      syncSaves();
    };
    syncSaves();

    const form = $('#planner-form');
    if (form) {
      let step = 1;
      function paint() {
        $$('.plan-step', form).forEach(x => x.hidden = +x.dataset.step !== step);
        $('#plan-back').hidden = step === 1;
        $('#plan-next').hidden = step === 3;
        $('#plan-send').hidden = step !== 3;
        $('#step-label').textContent = 'STEP 0' + step + ' OF 03';
        $$('.planner-progress .dot').forEach((x, i) => x.classList.toggle('active', i < step));
        $('#planner-error').textContent = '';
      }
      function validateStep() {
        let fields = $$(`.plan-step[data-step="${step}"] [required]`, form);
        let bad = fields.find(x => !x.checkValidity());
        if (bad) {
          $('#planner-error').textContent = bad.name === 'consent' ? 'Please confirm your contact preference.' : 'Please complete the required fields to continue.';
          bad.focus();
          return false;
        }
        return true;
      }
      $('#plan-next').onclick = () => { if (validateStep()) { step++; paint(); $('.planner-card').scrollIntoView({ block: 'start', behavior: 'smooth' }); } };
      $('#plan-back').onclick = () => { step--; paint(); };
      form.onsubmit = async e => {
        e.preventDefault();
        if (!validateStep()) return;
        const sendBtn = $('#plan-send', form);
        if (sendBtn) sendBtn.disabled = true;
        const data = new FormData(form);
        const name = data.get('name');
        const pickedAddons = data.getAll('planAddons').map(t => ({ id: 'plan-addon', title: t, price: 0 }));
        const refId = 'NT-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
        const submitRes = await CMS.submitEnquiry({
          id: refId,
          createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          status: 'New',
          vesselTitle: 'Custom Journey Planner (' + (data.get('interest') || 'General') + ')',
          programTitle: (data.get('destinations') || 'Tailor-Made Route') + ' (' + (data.get('duration') || 'Flexible') + ')',
          cabinName: data.get('comfort') || 'Flexible',
          checkInDate: data.get('month') || 'Flexible',
          adults: data.get('travellers') || 2,
          children: 0,
          selectedAddons: pickedAddons,
          estimatedTotal: 'Custom Quote',
          clientName: name,
          clientEmail: data.get('email'),
          clientPhone: data.get('phone'),
          nationality: data.get('country'),
          dietary: data.get('dietary') || 'None',
          notes: data.get('notes')
        });
        if (!submitRes?.ok) {
          if (sendBtn) sendBtn.disabled = false;
          $('#planner-error').textContent = submitRes?.error || 'Could not submit enquiry. Please try again.';
          return;
        }
        const waUrl = buildWhatsAppUrl(`Hello NileTrails! I submitted a tailor-made journey request #${refId} (${name}).`);
        form.innerHTML = `<div class="completion"><span>✓</span><h3>Your journey starts here, ${esc(name)}.</h3><p>Reference <strong>#${esc(refId)}</strong> has been received by our Egypt travel concierge. We will contact you shortly with a tailor-made proposal.</p><div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:16px">${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="button btn-gold">Chat on WhatsApp ↗</a>` : ''}${button('Return to Home', '', 'btn-outline')}</div></div>`;
      };
      paint();
    }

    const contactForm = $('#contact-form');
    if (contactForm) {
      contactForm.onsubmit = async e => {
        e.preventDefault();
        if (!contactForm.reportValidity()) return;
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        const fd = new FormData(contactForm);
        const refId = 'NT-MSG-' + Math.floor(1000 + Math.random() * 9000);
        const submitRes = await CMS.submitEnquiry({
          id: refId,
          createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          status: 'New',
          vesselTitle: 'Contact Enquiry (' + (fd.get('interest') || 'General') + ')',
          programTitle: 'Direct Contact Message',
          cabinName: '-',
          checkInDate: fd.get('period') || 'Flexible',
          adults: 2,
          children: 0,
          selectedAddons: [],
          estimatedTotal: 'Enquiry',
          clientName: fd.get('name'),
          clientEmail: fd.get('email'),
          clientPhone: fd.get('phone') || '-',
          nationality: fd.get('nationality') || '-',
          notes: fd.get('message')
        });
        if (submitBtn) submitBtn.disabled = false;
        if (!submitRes?.ok) {
          $('#contact-feedback').textContent = submitRes?.error || 'Unable to send your message right now. Please try again.';
          return;
        }
        $('#contact-feedback').textContent = `Thank you! Your enquiry (#${refId}) has been received by our NileTrails concierge team. We will reply shortly.`;
        contactForm.reset();
      };
    }
  }

  window.addEventListener('hashchange', () => {
    const hash = location.hash;
    // Don't scroll to top if switching programs on the same page
    if (!hash.includes('?program=')) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    route();
  });

  window.addEventListener('DOMContentLoaded', async () => {
    await CMS.sync();
    route();
  });
})();
