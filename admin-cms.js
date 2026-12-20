window.NileTrailsAdmin = (() => {
  'use strict';

  const CMS = window.NileTrailsCMS;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let activeTab = 'bookings';
  let selectedVesselId = null;
  let editingPageId = null;
  let searchQuery = '';
  let vesselFilterQuery = '';
  let bookingStatusFilter = 'all';
  let sightLocationFilter = 'all';
  let faqScopeFilter = 'all';
  let collectionSubTab = 'journeys';
  let lastSavedTime = '';
  let toastTimer = null;
  let dismissedPwNotice = false;

  const svgIc = (d, sz = 18) => `<svg class="adm-svg-ic" viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ADM_ICONS = {
    bookings: svgIc('<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'),
    homepage: svgIc('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'),
    sitebuilder: svgIc('<circle cx="13.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="10.5" r="2.5"/><circle cx="8.5" cy="7.5" r="2.5"/><circle cx="6.5" cy="12.5" r="2.5"/><path d="M12 22a10 10 0 1 1 10-10c0 2.5-1.5 3.5-3 3.5h-2a2 2 0 0 0-2 2c0 1.5 1 2.5 0 4.5z"/>'),
    cruises: svgIc('<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10V2"/>'),
    sightseeing: svgIc('<path d="M3 21h18"/><path d="M5 21V10"/><path d="M19 21V10"/><path d="M9 21v-6h6v6"/><path d="M2 10l10-7 10 7"/>'),
    addons: svgIc('<path d="M12 3l2.6 5.3L20 9.2l-4 3.9.9 5.5L12 16l-4.9 2.6.9-5.5-4-3.9 5.4-.9z"/>'),
    faqs: svgIc('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'),
    pages: svgIc('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>'),
    collections: svgIc('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>'),
    settings: svgIc('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    sparkle: svgIc('<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>', 16),
    menu: svgIc('<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>', 20),
    search: svgIc('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 16),
    logout: svgIc('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>', 16),
    edit: svgIc('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 15),
    external: svgIc('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>', 15),
    shield: svgIc('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 16)
  };

  const PRESET_IMAGES = [
    ['Nile Sailing (Dahabiya)', 'assets/nile-sailing.webp'],
    ['Ancient Egyptian Temple', 'assets/egypt-temple.webp'],
    ['Luxury Nile Cruise Ship', 'assets/nile-cruise.webp'],
    ['JAZ Elite Regent Exterior', 'assets/jaz-elite-regent.jpg'],
    ['JAZ Elite Regent Sun Deck', 'assets/jaz-regent-sundeck.jpg'],
    ['JAZ Elite Regent Lounge', 'assets/jaz-regent-lounge.jpg'],
    ['JAZ Elite Regent Bar', 'assets/jaz-regent-bar.jpg'],
    ['JAZ Elite Regent Suite', 'assets/jaz-regent-suite.jpg'],
    ['JAZ Elite Viceroy Exterior', 'assets/jaz-elite-viceroy.jpg'],
    ['JAZ Elite Viceroy Sun Deck', 'assets/jaz-viceroy-sundeck.jpg'],
    ['JAZ Elite Viceroy Lounge', 'assets/jaz-viceroy-lounge.jpg'],
    ['Karnak Temple Complex', 'assets/sight-karnak.jpg'],
    ['Temple of Hatshepsut', 'assets/sight-hatshepsut.jpg'],
    ['Valley of the Queens', 'assets/sight-queens.jpg'],
    ['NileTrails Logo (Default)', 'assets/niletrails-logo.png']
  ];

  const MAX_HISTORY = 25;
  let undoStack = [];
  let redoStack = [];
  const captureSnapshot = () => JSON.stringify(CMS.getState());
  const pushUndoSnapshot = (snap) => {
    if (!snap) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack = [];
  };
  const canUndo = () => undoStack.length > 0;
  const canRedo = () => redoStack.length > 0;

  async function undo(onDone) {
    if (!undoStack.length) {
      showToast('لا توجد خطوات للتراجع', 'error');
      return false;
    }
    redoStack.push(captureSnapshot());
    const prev = undoStack.pop();
    await CMS.setState(JSON.parse(prev));
    showToast('↩ تم التراجع عن آخر تعديل');
    if (typeof onDone === 'function') onDone();
    return true;
  }

  async function redo(onDone) {
    if (!redoStack.length) {
      showToast('لا توجد خطوات للإعادة', 'error');
      return false;
    }
    undoStack.push(captureSnapshot());
    const next = redoStack.pop();
    await CMS.setState(JSON.parse(next));
    showToast('↪ تم إعادة التعديل');
    if (typeof onDone === 'function') onDone();
    return true;
  }

  const LUXURY_THEME_PRESETS = {
    'royal-navy': { label: 'Royal Nile Navy', navy: '#0d2a3a', gold: '#c7a36a', cream: '#fcfaf6', fontScale: 1, radius: 2 },
    'desert-sand': { label: 'Desert Terracotta', navy: '#2c221e', gold: '#c48f56', cream: '#faf5ed', fontScale: 1, radius: 4 },
    'emerald-nile': { label: 'Emerald Sanctuary', navy: '#0d332d', gold: '#c8a45d', cream: '#f6faf7', fontScale: 1.02, radius: 6 },
    'obsidian-gold': { label: 'Obsidian Night', navy: '#141923', gold: '#d4af6a', cream: '#f8f7f4', fontScale: 1, radius: 2 }
  };

  const DEFAULT_HOME_EXPERIENCES_DATA = [
    { id: 'exp-1', title: 'Nile Cruises', desc: 'Curated 3, 4 & 7-night programs with onboard facilities & private Egyptologist.', url: 'nile-cruises', image: 'assets/nile-cruise.webp' },
    { id: 'exp-2', title: 'Dahabiyas', desc: 'Tradition, intimacy and the unhurried art of wind-powered sailing.', url: 'dahabiyas', image: 'assets/nile-sailing.webp' },
    { id: 'exp-3', title: 'Nubian & the Nile', desc: '15 iconic temples, tombs & Nubian villages with private tour guide.', url: 'beyond-the-nile/nubian-and-the-nile', image: 'assets/egypt-temple.webp' },
    { id: 'exp-4', title: 'Beyond the Nile', desc: 'Cairo, Red Sea, White Desert, Oases and extraordinary stories.', url: 'beyond-the-nile', image: 'assets/egypt-temple.webp' }
  ];

  const COLLECTION_ROUTE_PREFIX = {
    cruises: 'nile-cruises/',
    dahabiyas: 'dahabiyas/',
    journeys: 'journeys/',
    stories: 'nile-stories/',
    destinations: 'beyond-the-nile/',
    sightseeingPlaces: 'beyond-the-nile/nubian-and-the-nile/',
    customPages: 'page/'
  };

  function stripHtmlTags(str) {
    return String(str || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function buildUniqueSlugForList(list, currentItem, rawTitle, fallbackPrefix = 'item') {
    const cleanText = stripHtmlTags(rawTitle).replace(/\s*\(New\)\s*$/i, '').trim();
    const base = slugify(cleanText || fallbackPrefix);
    if (!Array.isArray(list)) return base;
    let candidate = base;
    let counter = 2;
    while (list.some(x => x && x !== currentItem && String(x.slug) === candidate)) {
      candidate = `${base}-${counter++}`;
    }
    return candidate;
  }

  function migrateRouteScopeData(st, oldPrefix, newPrefix) {
    if (!oldPrefix || !newPrefix || oldPrefix === newPrefix) return;
    if (st.pageOverrides && typeof st.pageOverrides === 'object') {
      for (const k of Object.keys(st.pageOverrides)) {
        if (k === oldPrefix || k.startsWith(oldPrefix + '?') || k.startsWith(oldPrefix + '/')) {
          const nextK = newPrefix + k.slice(oldPrefix.length);
          st.pageOverrides[nextK] = st.pageOverrides[k];
          delete st.pageOverrides[k];
        }
      }
    }
    if (st.domEdits && typeof st.domEdits === 'object') {
      for (const k of Object.keys(st.domEdits)) {
        if (k === oldPrefix || k.startsWith(oldPrefix + '?') || k.startsWith(oldPrefix + '/')) {
          const nextK = newPrefix + k.slice(oldPrefix.length);
          st.domEdits[nextK] = st.domEdits[k];
          delete st.domEdits[k];
        }
      }
    }
    if (st.textOverrides && typeof st.textOverrides === 'object') {
      for (const k of Object.keys(st.textOverrides)) {
        if (k.startsWith(oldPrefix + '::') || k.startsWith(oldPrefix + '?')) {
          const nextK = newPrefix + k.slice(oldPrefix.length);
          st.textOverrides[nextK] = st.textOverrides[k];
          delete st.textOverrides[k];
        }
      }
    }
    if (Array.isArray(st.faqs)) {
      st.faqs.forEach(f => {
        if (f && (f.scope === oldPrefix || String(f.scope || '').startsWith(oldPrefix + '?'))) {
          f.scope = newPrefix + f.scope.slice(oldPrefix.length);
        }
      });
    }
  }

  function ensureLinkedCustomPage(st, opts = {}) {
    if (!Array.isArray(st.customPages)) st.customPages = [];
    const cleanTitle = stripHtmlTags(opts.title || 'New Experience Page').replace(/\s*\(New\)\s*$/i, '').trim() || 'New Experience Page';
    let pg = null;
    if (opts.domId) {
      pg = st.customPages.find(p => p && p.linkedDomId === opts.domId);
    }
    if (!pg && opts.oldSlug) {
      pg = st.customPages.find(p => p && p.slug === opts.oldSlug);
    }
    const desiredSlug = buildUniqueSlugForList(st.customPages, pg, opts.slug || cleanTitle, 'page');
    if (!pg) {
      pg = st.customPages.find(p => p && p.slug === desiredSlug);
    }
    if (pg) {
      const prevSlug = pg.slug;
      pg.title = cleanTitle;
      if (prevSlug && prevSlug !== desiredSlug) {
        pg.slug = desiredSlug;
        migrateRouteScopeData(st, 'page/' + prevSlug, 'page/' + desiredSlug);
      }
      if (opts.domId) pg.linkedDomId = opts.domId;
      if (opts.image) pg.heroImage = opts.image;
      if (opts.desc) {
        pg.heroSub = opts.desc;
        pg.subtitle = opts.desc;
      }
      if (Array.isArray(pg.blocks) && pg.blocks[0]) {
        pg.blocks[0].heading = cleanTitle;
        if (opts.image) pg.blocks[0].image = opts.image;
      }
      return pg;
    }
    const isCruise = opts.pageType === 'cruise';
    const newPg = {
      id: 'page-' + makeDomOpUid(),
      slug: desiredSlug,
      linkedDomId: opts.domId || '',
      pageType: isCruise ? 'cruise' : 'standard',
      title: cleanTitle,
      heroEyebrow: isCruise ? '5★ LUXURY NILE CRUISE & PROGRAM' : 'TAILOR-MADE EXPERIENCE',
      heroSub: opts.desc || `Explore ${cleanTitle} — customize this page directly using the Live Visual Editor.`,
      subtitle: opts.desc || `Explore ${cleanTitle} — customize this page directly using the Live Visual Editor.`,
      heroImage: opts.image || 'assets/nile-sailing.webp',
      heroVideo: isCruise ? 'assets/videos/hero-cruise-1.mp4' : '',
      enabled: true,
      showOnHome: false,
      showInNavbar: false,
      navParent: 'beyond-the-nile',
      blocks: isCruise ? [] : [
        {
          type: 'text-image',
          eyebrow: 'FEATURED EXPERIENCE',
          heading: cleanTitle,
          body: opts.desc || `Welcome to ${cleanTitle}. Click any text, image, video, price, or section on this page to edit it live, or switch the page type between Standard Page and Cruise Page from the top toolbar.`,
          image: opts.image || 'assets/nile-sailing.webp'
        }
      ]
    };
    if (isCruise) ensureCustomPageCruiseDefaults(newPg);
    st.customPages.push(newPg);
    return newPg;
  }

  function resolvePathContainer(root, rawPath, createMissing = false) {
    if (root && typeof rawPath === 'string') {
      if (rawPath.startsWith('homeConfig.experiences') && (!Array.isArray(root.homeConfig?.experiences) || !root.homeConfig.experiences.length)) {
        if (!root.homeConfig) root.homeConfig = {};
        root.homeConfig.experiences = JSON.parse(JSON.stringify(DEFAULT_HOME_EXPERIENCES_DATA));
      } else if (rawPath.startsWith('homeConfig.signaturePoints') && (!Array.isArray(root.homeConfig?.signaturePoints) || !root.homeConfig.signaturePoints.length)) {
        if (!root.homeConfig) root.homeConfig = {};
        root.homeConfig.signaturePoints = [
          '01 / 3, 4 & 7-Night programs with interactive route maps',
          '02 / 15 guided sightseeing places you can add to your journey',
          '03 / Full onboard cruise facilities & private Egyptologist guides'
        ];
      }
    }
    const parts = [];
    const re = /([^.[\]]+)|\[([^\]]+)\]/g;
    let m;
    while ((m = re.exec(rawPath)) !== null) {
      parts.push(m[1] !== undefined ? m[1] : { filter: m[2] });
    }
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      if (cur == null) return null;
      const seg = parts[i];
      if (typeof seg === 'string') {
        if (seg === '__proto__' || seg === 'constructor' || seg === 'prototype') return null;
        if (seg === 'cabins' && (!Array.isArray(cur.cabins) || !cur.cabins.length)) {
          const bp = Number(cur.basePrice) || 750;
          cur.cabins = [
            { id: 'triple-cabin', name: 'Triple Cabin', priceDelta: -20, desc: '3 persons sharing' },
            { id: 'double-cabin', name: 'Double Cabin', priceDelta: 0, desc: '2 persons sharing (Most chosen)' },
            { id: 'single-cabin', name: 'Single Cabin', priceDelta: Math.round(bp * 0.65), desc: 'Private sole occupancy' },
            { id: 'royal-suite', name: 'Royal Panoramic Suite', priceDelta: 420, desc: 'Upper deck suite with lounge' }
          ];
        } else if (seg === 'facilities' && (!Array.isArray(cur.facilities) || !cur.facilities.length)) {
          cur.facilities = [...(CMS.DEFAULT_FACILITIES || ['Sun Deck & Swimming Pool', 'Panoramic Lounge & Bar', 'Full-Board Restaurant', 'Free Onboard WiFi'])];
        } else if (seg === 'pricingSeasons' && (!cur.pricingSeasons || typeof cur.pricingSeasons !== 'object')) {
          const bp = Number(cur.basePrice) || 750;
          cur.pricingSeasons = {
            summer: { triple: Math.max(99, bp - 20), double: bp, single: Math.round(bp * 1.65) },
            winter: { triple: Math.round(bp * 1.25), double: Math.round(bp * 1.29), single: Math.round(bp * 1.98) }
          };
        } else if (seg === 'gallery' && (!Array.isArray(cur.gallery) || !cur.gallery.length)) {
          const leadImg = cur.image && !/\.(mp4|webm|mov|m4v|ogv)/i.test(cur.image) ? cur.image : 'assets/nile-cruise.webp';
          const title = cur.title || cur.name || 'Nile Voyage';
          const pool = [leadImg, 'assets/nile-cruise.webp', 'assets/nile-sailing.webp', 'assets/egypt-temple.webp'];
          const seen = new Set();
          cur.gallery = pool.filter(u => u && !seen.has(u) && seen.add(u)).map((u, idx) => ({
            id: `gal-def-${idx + 1}`,
            image: u,
            caption: idx === 0 ? `${title} — Signature View` : `Onboard & Nile View ${idx + 1}`
          }));
        }
        if (cur[seg] == null && createMissing) {
          cur[seg] = typeof parts[i + 1] === 'string' ? {} : [];
        }
        cur = cur[seg];
      } else if (Array.isArray(cur)) {
        const [fk, fv] = seg.filter.split('=');
        cur = cur.find(item => item && String(item[fk]) === String(fv));
      } else {
        return null;
      }
    }
    return cur ? { container: cur, key: parts[parts.length - 1] } : null;
  }

  function getPathValue(root, rawPath) {
    const res = resolvePathContainer(root, rawPath, false);
    if (!res || typeof res.key !== 'string') return undefined;
    return res.container[res.key];
  }

  function setPathValue(root, rawPath, value) {
    const res = resolvePathContainer(root, rawPath, true);
    if (!res || typeof res.key !== 'string') return false;
    if (res.key === '__proto__' || res.key === 'constructor' || res.key === 'prototype') return false;
    res.container[res.key] = value;
    return true;
  }

  async function saveInlinePath(rawPath, newValue, onDone) {
    const st = CMS.getState();
    const isNumericField = /(\.|^)(price|basePrice|priceDelta|nights|double|triple|single)$/i.test(rawPath);
    let finalVal = newValue;
    if (isNumericField) {
      const parsedNum = Number(String(newValue).replace(/[^0-9.-]/g, ''));
      if (!Number.isFinite(parsedNum)) return false;
      finalVal = parsedNum;
    }

    const curVal = getPathValue(st, rawPath);
    if (String(curVal ?? '') === String(finalVal ?? '')) return false;
    const beforeSnap = captureSnapshot();
    const res = resolvePathContainer(st, rawPath, true);
    if (!res || typeof res.key !== 'string') return false;
    if (res.key === '__proto__' || res.key === 'constructor' || res.key === 'prototype') return false;
    res.container[res.key] = finalVal;

    let toastMsg = isNumericField ? 'تم تحديث وحفظ السعر مباشرة ✓' : 'تم حفظ النص مباشرة ✓';

    // 1. Automatic Cross-Sync for Price edits so cards, seasonal tables, and calculators stay 100% in sync
    if (isNumericField) {
      const obj = res.container;
      if (res.key === 'basePrice') {
        if (Array.isArray(obj.programs) && obj.programs[0]) {
          obj.programs[0].basePrice = finalVal;
          if (!obj.programs[0].pricingSeasons) obj.programs[0].pricingSeasons = {};
          if (!obj.programs[0].pricingSeasons.summer) obj.programs[0].pricingSeasons.summer = {};
          obj.programs[0].pricingSeasons.summer.double = finalVal;
        }
        if (obj.pricingSeasons?.summer) {
          obj.pricingSeasons.summer.double = finalVal;
        }
        const vm = rawPath.match(/^(cruises|dahabiyas)\[id=([^\]]+)\]\.programs\[id=([^\]]+)\]\.basePrice$/);
        if (vm) {
          const vessel = (st[vm[1]] || []).find(v => String(v.id) === vm[2]);
          if (vessel && vessel.programs?.[0]?.id === vm[3]) {
            vessel.basePrice = finalVal;
          }
        }
      } else if (rawPath.endsWith('.pricingSeasons.summer.double')) {
        const parentPath = rawPath.replace(/\.pricingSeasons\.summer\.double$/, '');
        const pRes = resolvePathContainer(st, parentPath + '.basePrice', true);
        if (pRes?.container) {
          pRes.container.basePrice = finalVal;
        }
        const vm = parentPath.match(/^(cruises|dahabiyas)\[id=([^\]]+)\]\.programs\[id=([^\]]+)\]$/);
        if (vm) {
          const vessel = (st[vm[1]] || []).find(v => String(v.id) === vm[2]);
          if (vessel && vessel.programs?.[0]?.id === vm[3]) {
            vessel.basePrice = finalVal;
          }
        }
      }
    }

    // 2. Automatic Link & Slug Sync when renaming any Element / Card / Page title in Live Editor
    const collMatch = rawPath.match(/^(cruises|dahabiyas|journeys|stories|destinations|sightseeingPlaces|customPages)\[(id|slug)=([^\]]+)\]\.(title|name)$/);
    if (collMatch) {
      const collKey = collMatch[1];
      const item = res.container;
      const list = st[collKey] || [];
      const oldSlug = item.slug;
      const nextSlug = buildUniqueSlugForList(list, item, finalVal, collKey.slice(0, -1));
      if (nextSlug && nextSlug !== oldSlug) {
        item.slug = nextSlug;
        const prefix = COLLECTION_ROUTE_PREFIX[collKey] || '';
        if (oldSlug) migrateRouteScopeData(st, prefix + oldSlug, prefix + nextSlug);
        const curHash = location.hash;
        if (oldSlug && (curHash === `#/${prefix}${oldSlug}` || curHash.startsWith(`#/${prefix}${oldSlug}?`))) {
          const nextHash = curHash.replace(`#/${prefix}${oldSlug}`, `#/${prefix}${nextSlug}`);
          try { history.replaceState(null, '', nextHash); } catch {}
        }
        toastMsg = `تم حفظ الاسم وتحديث الرابط إلى #/${prefix}${nextSlug} ✓`;
      }
    }

    const progMatch = rawPath.match(/^(cruises|dahabiyas)\[id=([^\]]+)\]\.programs\[id=([^\]]+)\]\.(title|tabLabel)$/);
    if (progMatch) {
      const vessel = (st[progMatch[1]] || []).find(v => String(v.id) === progMatch[2]);
      const prog = res.container;
      if (vessel && prog) {
        prog.slug = buildUniqueSlugForList(vessel.programs || [], prog, finalVal, 'program');
      }
    }

    const expMatch = rawPath.match(/^homeConfig\.experiences\[id=([^\]]+)\]\.title$/);
    if (expMatch) {
      const exp = res.container;
      const oldUrl = String(exp.url || '');
      const oldSlug = oldUrl.startsWith('page/') ? oldUrl.slice(5) : '';
      const pg = ensureLinkedCustomPage(st, {
        oldSlug,
        domId: 'exp-' + exp.id,
        title: finalVal,
        image: exp.image,
        desc: exp.desc
      });
      exp.url = 'page/' + pg.slug;
      toastMsg = `تم حفظ الاسم وإنشاء الرابط #/page/${pg.slug} ✓`;
    }

    if (rawPath === 'homeConfig.journeysCard1Title' || rawPath === 'homeConfig.journeysCard2Title') {
      const isC1 = rawPath === 'homeConfig.journeysCard1Title';
      const urlKey = isC1 ? 'journeysCard1Url' : 'journeysCard2Url';
      const imgKey = isC1 ? 'journeysCard1Image' : 'journeysCard2Image';
      const subKey = isC1 ? 'journeysCard1Sub' : 'journeysCard2Sub';
      const hc = st.homeConfig || (st.homeConfig = {});
      const oldUrl = String(hc[urlKey] || '');
      const oldSlug = oldUrl.startsWith('page/') ? oldUrl.slice(5) : '';
      const pg = ensureLinkedCustomPage(st, {
        oldSlug,
        domId: urlKey,
        title: finalVal,
        image: hc[imgKey],
        desc: hc[subKey]
      });
      hc[urlKey] = 'page/' + pg.slug;
      toastMsg = `تم حفظ الاسم وإنشاء الرابط #/page/${pg.slug} ✓`;
    }

    if (/\.blocks\.\d+\.items\.\d+\.title$/.test(rawPath)) {
      const cardItem = res.container;
      if (cardItem && typeof cardItem === 'object') {
        const oldUrl = String(cardItem.url || '');
        const oldSlug = oldUrl.startsWith('page/') ? oldUrl.slice(5) : '';
        const pg = ensureLinkedCustomPage(st, {
          oldSlug,
          title: finalVal,
          image: cardItem.image,
          desc: cardItem.desc || cardItem.text
        });
        cardItem.url = 'page/' + pg.slug;
        toastMsg = `تم حفظ الاسم وإنشاء الرابط #/page/${pg.slug} ✓`;
      }
    }

    await finishSave(typeof onDone === 'function' ? onDone : null, toastMsg, beforeSnap);
    return true;
  }

  function getTextOverride(key) {
    const ov = CMS.getState().textOverrides;
    return ov && typeof ov === 'object' ? ov[key] : undefined;
  }

  async function saveTextOverride(key, newValue, onDone) {
    if (!key) return false;
    const st = CMS.getState();
    if (!st.textOverrides || typeof st.textOverrides !== 'object') st.textOverrides = {};
    const curVal = st.textOverrides[key];
    if (String(curVal ?? '') === String(newValue ?? '')) return false;
    const beforeSnap = captureSnapshot();
    st.textOverrides[key] = newValue;
    await finishSave(typeof onDone === 'function' ? onDone : null, 'تم حفظ النص مباشرة ✓', beforeSnap);
    return true;
  }

  function extractItemPreview(val) {
    if (typeof val === 'string') return val.replace(/\s+/g, ' ').trim().slice(0, 56);
    if (val && typeof val === 'object') {
      return String(val.title || val.name || val.question || val.stop || val.heading || val.day || '').replace(/\s+/g, ' ').trim().slice(0, 56);
    }
    return '';
  }

  function cloneSampleForList(sample, listPath, existingArr) {
    const st = CMS.getState();
    const uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (typeof sample === 'string') {
      const cleanBase = sample.replace(/\s*\(جديد.*?\)\s*$|\s*\(New(?:\s+\d+)?\)\s*$/i, '').trim() || 'New Item';
      return `${cleanBase} (New)`;
    }
    if (!sample || typeof sample !== 'object') return sample;
    const copy = JSON.parse(JSON.stringify(sample));
    if (Object.prototype.hasOwnProperty.call(copy, 'id')) {
      const prefix = String(copy.id || 'item').split('-')[0].slice(0, 10) || 'item';
      copy.id = `${prefix}-${uid}`;
    }
    if (String(listPath).endsWith('.itinerary')) {
      const nextNum = (Array.isArray(existingArr) ? existingArr.length : 0) + 1;
      const baseTitle = String(copy.title || 'Sailing & Excursions').replace(/^Day\s*\d+\s*[—:-]?\s*/i, '').replace(/\s*\(New\)\s*$/i, '').trim();
      copy.day = `Day ${nextNum}`;
      copy.title = `Day ${nextNum} — ${baseTitle || 'New Day'}`;
    } else if (typeof copy.title === 'string') {
      copy.title = copy.title.replace(/\s*\(New\)\s*$/i, '') + ' (New)';
    } else if (typeof copy.name === 'string') {
      copy.name = copy.name.replace(/\s*\(New\)\s*$/i, '') + ' (New)';
    } else if (typeof copy.question === 'string') {
      copy.question = copy.question.replace(/\s*\(New\)\s*$/i, '') + ' (New)';
    } else if (typeof copy.stop === 'string') {
      copy.stop = copy.stop.replace(/\s*\(New\)\s*$/i, '') + ' (New)';
    }
    if (Object.prototype.hasOwnProperty.call(copy, 'slug')) {
      const baseTitleForSlug = copy.title || copy.name || copy.slug || 'item';
      copy.slug = `${slugify(stripHtmlTags(baseTitleForSlug).replace(/\s*\(New\)\s*$/i, ''))}-${uid.slice(-4)}`;
    }
    if (String(listPath) === 'homeConfig.experiences' || /\.blocks\.\d+\.items$/.test(String(listPath))) {
      if (copy.title) {
        const pg = ensureLinkedCustomPage(st, {
          domId: 'exp-' + (copy.id || uid),
          title: copy.title,
          slug: `${slugify(stripHtmlTags(copy.title).replace(/\s*\(New\)\s*$/i, ''))}-${uid.slice(-4)}`,
          image: copy.image,
          desc: copy.desc || copy.text
        });
        copy.url = 'page/' + pg.slug;
      }
    }
    if (String(listPath).endsWith('.programs')) {
      copy.tabLabel = (copy.tabLabel || copy.duration || 'Custom').replace(/\s*\(New\)\s*$/i, '') + ' (New)';
    }
    if (Array.isArray(copy.programs)) {
      copy.programs = copy.programs.map((pr, i) => ({
        ...pr,
        id: `${copy.id || 'v'}-p${i}-${uid.slice(-4)}`,
        slug: `${String(pr.slug || 'program').slice(0, 28)}-${uid.slice(-4)}-${i}`
      }));
    }
    return copy;
  }

  function resolveOrInitList(st, listPath, fallbackData) {
    let arr = getPathValue(st, listPath);
    if (!Array.isArray(arr) && Array.isArray(fallbackData)) {
      setPathValue(st, listPath, JSON.parse(JSON.stringify(fallbackData)));
      arr = getPathValue(st, listPath);
    }
    return Array.isArray(arr) ? arr : null;
  }

  function findListItemIndex(arr, itemKey) {
    if (!Array.isArray(arr)) return -1;
    const key = String(itemKey ?? '');
    if (key.startsWith('idx:')) {
      const n = Number(key.slice(4));
      return Number.isInteger(n) && n >= 0 && n < arr.length ? n : -1;
    }
    if (key.startsWith('id:')) {
      const targetId = key.slice(3);
      return arr.findIndex(x => x && (String(x.id) === targetId || String(x.slug) === targetId));
    }
    const n = Number(key);
    return Number.isInteger(n) && n >= 0 && n < arr.length ? n : arr.findIndex(x => x && (String(x.id) === key || String(x.slug) === key));
  }

  function pushDeletedTypeEntry(st, entry) {
    if (!Array.isArray(st.deletedElementTypes)) st.deletedElementTypes = [];
    st.deletedElementTypes.unshift(entry);
    if (st.deletedElementTypes.length > 40) st.deletedElementTypes.length = 40;
  }

  async function deleteListItem(listPath, itemKey, meta = {}, onDone = null) {
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const arr = resolveOrInitList(st, listPath, meta.fallbackData);
    if (!arr) return null;
    const idx = findListItemIndex(arr, itemKey);
    if (idx < 0) return null;
    const [removed] = arr.splice(idx, 1);
    const tplEntry = {
      id: 'dt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      mode: 'list',
      scope: meta.scope || 'all',
      listPath,
      insertIndex: idx,
      kindLabel: meta.kindLabel || 'عنصر قائمة',
      previewText: meta.previewText || extractItemPreview(removed),
      sampleItem: JSON.parse(JSON.stringify(removed)),
      deletedAt: Date.now()
    };
    pushDeletedTypeEntry(st, tplEntry);
    await finishSave(typeof onDone === 'function' ? onDone : null, `تم حذف "${tplEntry.kindLabel}"`, beforeSnap);
    return tplEntry;
  }

  async function addListItemOfType(listPath, itemKey, meta = {}, onDone = null) {
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const arr = resolveOrInitList(st, listPath, meta.fallbackData);
    if (!arr) return false;
    const idx = itemKey !== null && itemKey !== undefined ? findListItemIndex(arr, itemKey) : -1;
    const sample = idx >= 0 ? arr[idx] : (meta.sampleItem !== undefined ? meta.sampleItem : arr[arr.length - 1]);
    if (sample === undefined) return false;
    const newItem = cloneSampleForList(sample, listPath, arr);
    const insertAt = idx >= 0 ? idx + 1 : arr.length;
    arr.splice(insertAt, 0, newItem);
    await finishSave(typeof onDone === 'function' ? onDone : null, `تم إضافة "${meta.kindLabel || 'عنصر جديد'}" من نفس النوع ✓`, beforeSnap);
    return newItem;
  }

  function ensureDomRegionOps(st, regionKey) {
    if (!st.domEdits || typeof st.domEdits !== 'object') st.domEdits = {};
    if (!Array.isArray(st.domEdits[regionKey])) st.domEdits[regionKey] = [];
    return st.domEdits[regionKey];
  }

  function makeDomOpUid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  async function moveListItem(listPath, itemKey, delta, meta = {}, onDone = null) {
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const arr = resolveOrInitList(st, listPath, meta.fallbackData);
    if (!arr) return false;
    const idx = findListItemIndex(arr, itemKey);
    const nextIdx = idx + Number(delta || 0);
    if (idx < 0 || nextIdx < 0 || nextIdx >= arr.length || idx === nextIdx) return false;
    const [moved] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, moved);
    await finishSave(typeof onDone === 'function' ? () => onDone(nextIdx) : null, `تم تغيير ترتيب "${meta.kindLabel || 'العنصر'}" ✓`, beforeSnap);
    return true;
  }

  async function recordDomDelete(payload, onDone = null) {
    if (!payload || !payload.targetSel || !payload.regionKey) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const ops = ensureDomRegionOps(st, payload.regionKey);
    const uid = makeDomOpUid();
    ops.push({
      id: 'de-' + uid,
      op: 'delete',
      targetSel: payload.targetSel,
      ts: Date.now()
    });
    const tplEntry = {
      id: 'dt-' + uid,
      mode: 'dom',
      scope: payload.scope || payload.regionKey,
      regionKey: payload.regionKey,
      targetSel: payload.targetSel,
      parentSel: payload.parentSel || '',
      kindLabel: payload.kindLabel || 'عنصر صفحة',
      tagName: payload.tagName || 'DIV',
      previewText: String(payload.previewText || '').slice(0, 56),
      cleanHtml: payload.cleanHtml || '',
      deletedAt: Date.now()
    };
    pushDeletedTypeEntry(st, tplEntry);
    await finishSave(typeof onDone === 'function' ? onDone : null, `تم حذف "${tplEntry.kindLabel}"`, beforeSnap);
    return tplEntry;
  }

  function prepareDuplicatedDomHtmlWithAutoLink(st, rawHtml, domId, uid) {
    const htmlStr = String(rawHtml || '').trim();
    if (!/<a\b/i.test(htmlStr)) return { html: htmlStr, autoPage: null };
    const tpl = document.createElement('template');
    tpl.innerHTML = htmlStr;
    const root = tpl.content.firstElementChild;
    if (!root) return { html: htmlStr, autoPage: null };
    const anchors = root.tagName === 'A' ? [root] : [...root.querySelectorAll('a[href]')];
    if (!anchors.length) return { html: htmlStr, autoPage: null };
    const firstHref = anchors[0].getAttribute('href') || '';
    if (/^(https?:|mailto:|tel:|javascript:)/i.test(firstHref)) {
      return { html: htmlStr, autoPage: null };
    }
    const headingEl = root.querySelector('h1, h2, h3, h4, h5, h6, strong, b') || (root.tagName === 'A' ? root : anchors[0]);
    let titleTxt = stripHtmlTags(headingEl?.textContent || 'New Experience').replace(/\s*↗\s*$/g, '').trim() || 'New Experience';
    const mediaEl = root.querySelector('img, video');
    const imgSrc = mediaEl?.getAttribute('src') || 'assets/nile-sailing.webp';
    const descEl = root.querySelector('p');
    const descTxt = stripHtmlTags(descEl?.textContent || '');
    const pg = ensureLinkedCustomPage(st, {
      domId,
      title: titleTxt,
      slug: `${slugify(titleTxt)}-${uid.slice(-4)}`,
      image: imgSrc,
      desc: descTxt
    });
    anchors.forEach(a => {
      a.setAttribute('href', `#/page/${pg.slug}`);
      a.setAttribute('data-nt-auto-link', '1');
    });
    return { html: tpl.innerHTML.trim(), autoPage: pg };
  }

  async function recordDomDuplicate(payload, onDone = null) {
    if (!payload || !payload.regionKey || !payload.cleanHtml) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const ops = ensureDomRegionOps(st, payload.regionKey);
    const uid = makeDomOpUid();
    const newId = 'nt-el-' + uid;
    const prepared = prepareDuplicatedDomHtmlWithAutoLink(st, payload.cleanHtml, newId, uid);
    const edit = {
      id: 'de-' + uid,
      op: payload.position === 'before' ? 'insert_before' : 'insert_after',
      targetSel: payload.targetSel || '',
      parentSel: payload.parentSel || '',
      html: prepared.html,
      newId,
      label: payload.kindLabel || '',
      ts: Date.now()
    };
    ops.push(edit);
    const msg = prepared.autoPage
      ? `تم إضافة "${payload.kindLabel || 'عنصر'}" وإنشاء رابطه #/page/${prepared.autoPage.slug} ✓`
      : `تم إضافة "${payload.kindLabel || 'عنصر'}" ✓`;
    await finishSave(typeof onDone === 'function' ? () => onDone(edit) : null, msg, beforeSnap);
    return edit;
  }

  async function syncDomLinkAndCustomPage(payload, onDone = null) {
    if (!payload || !payload.title) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const pg = ensureLinkedCustomPage(st, {
      domId: payload.domId || '',
      oldSlug: payload.oldSlug || '',
      title: payload.title,
      image: payload.image || '',
      desc: payload.desc || ''
    });
    const newHref = `#/page/${pg.slug}`;

    if (payload.regionKey) {
      const ops = ensureDomRegionOps(st, payload.regionKey);
      if (payload.domId) {
        const insOp = ops.find(o => (o.op === 'insert_after' || o.op === 'insert_before' || o.op === 'insert_template') && o.newId === payload.domId);
        if (insOp && insOp.html) {
          const tpl = document.createElement('template');
          tpl.innerHTML = insOp.html;
          const root = tpl.content.firstElementChild;
          if (root) {
            const anchors = root.tagName === 'A' ? [root] : [...root.querySelectorAll('a')];
            anchors.forEach(a => a.setAttribute('href', newHref));
            const hEl = root.querySelector('h1, h2, h3, h4, h5, h6, strong, b');
            if (hEl) hEl.textContent = payload.title;
            insOp.html = tpl.innerHTML.trim();
          }
        }
      }
      if (Array.isArray(payload.linkTargetSels)) {
        for (const tSel of payload.linkTargetSels) {
          if (!tSel) continue;
          let existing = null;
          for (let i = ops.length - 1; i >= 0; i--) {
            if (ops[i].op !== 'set_style' && ops[i].op !== 'set_attr') break;
            if (ops[i].op === 'set_attr' && ops[i].targetSel === tSel) { existing = ops[i]; break; }
          }
          if (existing) {
            existing.attrs = { ...(existing.attrs || {}), href: newHref };
            existing.ts = Date.now();
          } else {
            ops.push({
              id: 'de-' + makeDomOpUid(),
              op: 'set_attr',
              targetSel: tSel,
              attrs: { href: newHref },
              ts: Date.now()
            });
          }
        }
      }
    }

    await finishSave(typeof onDone === 'function' ? () => onDone(pg) : null, `تم حفظ الاسم وتحديث الرابط تلقائياً إلى ${newHref} ✓`, beforeSnap);
    return { slug: pg.slug, href: newHref, pageId: pg.id };
  }

  async function recordDomStyle(payload, onDone = null) {
    if (!payload || !payload.regionKey || !payload.targetSel) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const ops = ensureDomRegionOps(st, payload.regionKey);
    if (payload.reset) {
      st.domEdits[payload.regionKey] = ops.filter(o => !(o.op === 'set_style' && o.targetSel === payload.targetSel));
      await finishSave(typeof onDone === 'function' ? onDone : null, 'تمت استعادة التنسيق الأصلي للعنصر ✓', beforeSnap);
      return true;
    }
    const cleanStyles = {};
    for (const [k, v] of Object.entries(payload.styles || {})) {
      if (v !== undefined && v !== null) cleanStyles[k] = String(v);
    }
    let existing = null;
    for (let i = ops.length - 1; i >= 0; i--) {
      if (ops[i].op !== 'set_style' && ops[i].op !== 'set_attr') break;
      if (ops[i].op === 'set_style' && ops[i].targetSel === payload.targetSel) { existing = ops[i]; break; }
    }
    if (existing) {
      existing.styles = { ...(existing.styles || {}), ...cleanStyles };
      existing.ts = Date.now();
    } else {
      ops.push({
        id: 'de-' + makeDomOpUid(),
        op: 'set_style',
        targetSel: payload.targetSel,
        styles: cleanStyles,
        ts: Date.now()
      });
    }
    await finishSave(typeof onDone === 'function' ? onDone : null, payload.toastMsg || 'تم حفظ تنسيق العنصر ✓', beforeSnap);
    return true;
  }

  async function recordDomAttr(payload, onDone = null) {
    if (!payload || (!(payload.livePath && payload.liveVal !== undefined) && (!payload.regionKey || !payload.targetSel))) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    if (payload.livePath && payload.liveVal !== undefined) {
      setPathValue(st, payload.livePath, payload.liveVal);
    } else {
      const ops = ensureDomRegionOps(st, payload.regionKey);
      const safeAttrs = {};
      for (const [k, v] of Object.entries(payload.attrs || {})) {
        if (/^on/i.test(k)) continue;
        if ((k === 'href' || k === 'src') && /^\s*javascript:/i.test(String(v || ''))) continue;
        safeAttrs[k] = String(v ?? '');
      }
      let existing = null;
      for (let i = ops.length - 1; i >= 0; i--) {
        if (ops[i].op !== 'set_style' && ops[i].op !== 'set_attr') break;
        if (ops[i].op === 'set_attr' && ops[i].targetSel === payload.targetSel) { existing = ops[i]; break; }
      }
      if (existing) {
        existing.attrs = { ...(existing.attrs || {}), ...safeAttrs };
        existing.ts = Date.now();
      } else {
        ops.push({
          id: 'de-' + makeDomOpUid(),
          op: 'set_attr',
          targetSel: payload.targetSel,
          attrs: safeAttrs,
          ts: Date.now()
        });
      }
    }
    await finishSave(typeof onDone === 'function' ? onDone : null, payload.toastMsg || 'تم تحديث خصائص العنصر ✓', beforeSnap);
    return true;
  }

  async function recordDomMove(payload, onDone = null) {
    if (!payload || !payload.regionKey || !payload.targetSel || !payload.delta) return null;
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    const ops = ensureDomRegionOps(st, payload.regionKey);
    ops.push({
      id: 'de-' + makeDomOpUid(),
      op: 'move_sibling',
      targetSel: payload.targetSel,
      delta: Number(payload.delta) > 0 ? 1 : -1,
      ts: Date.now()
    });
    await finishSave(typeof onDone === 'function' ? onDone : null, 'تم تغيير ترتيب العنصر ✓', beforeSnap);
    return true;
  }

  async function addElementFromDeletedType(typeId, onDone = null) {
    const st = CMS.getState();
    const tpl = (st.deletedElementTypes || []).find(t => t.id === typeId);
    if (!tpl) return false;
    const beforeSnap = captureSnapshot();
    if (tpl.mode === 'list') {
      let arr = getPathValue(st, tpl.listPath);
      if (!Array.isArray(arr)) {
        setPathValue(st, tpl.listPath, []);
        arr = getPathValue(st, tpl.listPath);
      }
      if (!Array.isArray(arr)) return false;
      const newItem = cloneSampleForList(tpl.sampleItem, tpl.listPath, arr);
      const pos = Math.max(0, Math.min(Number.isFinite(tpl.insertIndex) ? tpl.insertIndex : arr.length, arr.length));
      arr.splice(pos, 0, newItem);
      await finishSave(typeof onDone === 'function' ? () => onDone(tpl) : null, `تم إضافة "${tpl.kindLabel}" من نفس النوع ✓`, beforeSnap);
      return true;
    }
    if (tpl.mode === 'dom') {
      if (!st.domEdits || typeof st.domEdits !== 'object') st.domEdits = {};
      if (!Array.isArray(st.domEdits[tpl.regionKey])) st.domEdits[tpl.regionKey] = [];
      const uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      st.domEdits[tpl.regionKey].push({
        id: 'de-' + uid,
        op: 'insert_template',
        targetSel: tpl.targetSel || '',
        parentSel: tpl.parentSel || '',
        html: tpl.cleanHtml || '',
        newId: 'nt-el-' + uid,
        label: tpl.kindLabel || '',
        ts: Date.now()
      });
      await finishSave(typeof onDone === 'function' ? () => onDone(tpl) : null, `تم إضافة "${tpl.kindLabel}" من نفس النوع ✓`, beforeSnap);
      return true;
    }
    return false;
  }

  async function clearDeletedElementTypes(onDone = null) {
    const st = CMS.getState();
    const beforeSnap = captureSnapshot();
    st.deletedElementTypes = [];
    await finishSave(typeof onDone === 'function' ? onDone : null, 'تم مسح سجل القوالب المحذوفة', beforeSnap);
  }

  const PRESET_VIDEOS = [
    ['فيديو 1 — النيل الرئيسي (Hero Main MP4)', 'assets/videos/hero-main.mp4'],
    ['فيديو 2 — كروز النيل 1 (Cruise Segment 1)', 'assets/videos/hero-cruise-1.mp4'],
    ['فيديو 3 — كروز النيل 2 (Cruise Segment 2)', 'assets/videos/hero-cruise-2.mp4'],
    ['فيديو 4 — كروز النيل 3 (Cruise Segment 3)', 'assets/videos/hero-cruise-3.mp4'],
    ['فيديو 5 — الدهبية الشراعية 1 (Dahabiya 1)', 'assets/videos/hero-dahabiya-1.mp4'],
    ['فيديو 6 — الدهبية والنوبة 2 (Dahabiya 2)', 'assets/videos/hero-dahabiya-2.mp4'],
    ['رابط يوتيوب (YouTube Autoplay)', 'https://www.youtube.com/watch?v=otvczRRDdRI']
  ];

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

  function renderMediaThumbHtml(val, fallbackImg = 'assets/nile-sailing.webp', cls = 'adm-media-thumb') {
    const clean = String(val || '').trim();
    const yt = extractYoutubeId(clean);
    if (yt) {
      return `<div class="${cls} is-vid" title="${esc(clean)}">▶<span>YouTube</span></div>`;
    }
    if (isVideoMediaUrl(clean)) {
      return `<video src="${esc(clean)}" class="${cls} is-vid" muted autoplay loop playsinline preload="metadata" title="${esc(clean)}"></video>`;
    }
    return `<img src="${esc(clean || fallbackImg)}" alt="" class="${cls}">`;
  }

  const FAQ_SCOPES = [
    ['all', 'كل الصفحات (عام)'],
    ['home', 'الصفحة الرئيسية (Home)'],
    ['nile-cruises', 'الكروزات النيلية (Nile Cruises)'],
    ['dahabiyas', 'الذهبيات الشراعية (Dahabiyas)'],
    ['sightseeing', 'المزارات والـ Nubian & Nile'],
    ['journeys', 'البرامج المتكاملة (Journeys)'],
    ['about', 'عن الشركة / التواصل']
  ];

  function slugify(str) {
    return String(str || '').toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '') || ('item-' + Date.now());
  }

  function showToast(msg, tone = 'success') {
    let el = $('#cms-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cms-toast';
      el.className = 'adm-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.dataset.tone = tone;
    el.innerHTML = `<span class="adm-toast-ic">${tone === 'error' ? '!' : '✓'}</span><span>${esc(msg)}</span>`;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function showActionToast(msg, actionLabel, onAction, tone = 'success') {
    let el = $('#cms-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cms-toast';
      el.className = 'adm-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.dataset.tone = tone;
    el.innerHTML = `<span class="adm-toast-ic">${tone === 'error' ? '!' : '✓'}</span><span>${esc(msg)}</span>${actionLabel ? `<button type="button" class="adm-toast-act">${esc(actionLabel)}</button>` : ''}`;
    const actBtn = $('.adm-toast-act', el);
    if (actBtn && typeof onAction === 'function') {
      actBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove('show');
        onAction();
      }, { once: true });
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 6500);
  }

  async function finishSave(target, msg = 'تم الحفظ والمزامنة مع الموقع', beforeSnap = null) {
    try {
      await CMS.save();
    } catch (err) {
      if (beforeSnap) {
        try {
          const restored = JSON.parse(beforeSnap);
          Object.assign(CMS.getState(), restored);
        } catch {}
      }
      showToast(err?.message || 'تعذر الحفظ — تأكد من تسجيل الدخول', 'error');
      return false;
    }
    if (beforeSnap && beforeSnap !== captureSnapshot()) {
      pushUndoSnapshot(beforeSnap);
    }
    lastSavedTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    showToast(msg);
    const pill = $('#adm-sync-status');
    if (pill) {
      pill.textContent = `متزامن ✓ (${lastSavedTime})`;
      pill.classList.add('synced');
    }
    if (typeof target === 'function') {
      target();
    } else if (target) {
      renderAdmin(target, { preserveScroll: true });
    }
    return true;
  }

  async function saveAndRefresh(containerSelector, msg = 'تم الحفظ والمزامنة مع الموقع', beforeSnap = null) {
    return finishSave(containerSelector, msg, beforeSnap);
  }

  async function uploadMediaFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: file.name, dataBase64: reader.result })
          });
          const data = await res.json();
          if (!res.ok || !data.url) throw new Error(data.error || 'فشل رفع الملف');
          resolve(data.url);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
      reader.readAsDataURL(file);
    });
  }

  function openConfirmDialog({ title, message, confirmLabel = 'تأكيد الحذف', cancelLabel = 'إلغاء' }) {
    return new Promise(resolve => {
      let dlg = $('#adm-confirm-dialog');
      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'adm-confirm-dialog';
        dlg.className = 'adm-confirm-dialog';
        dlg.setAttribute('aria-labelledby', 'adm-confirm-title');
        document.body.appendChild(dlg);
      }
      dlg.innerHTML = `
        <div class="adm-confirm-box">
          <h3 id="adm-confirm-title">${esc(title)}</h3>
          <p>${esc(message)}</p>
          <form method="dialog" class="adm-confirm-actions">
            <button type="submit" value="cancel" class="adm-btn-outline" autofocus>${esc(cancelLabel)}</button>
            <button type="submit" value="confirm" class="adm-btn-danger">${esc(confirmLabel)}</button>
          </form>
        </div>
      `;
      const onClose = () => {
        const confirmed = dlg.returnValue === 'confirm';
        dlg.returnValue = '';
        dlg.removeEventListener('close', onClose);
        resolve(confirmed);
      };
      dlg.addEventListener('close', onClose);
      dlg.showModal();
    });
  }

  function openSlideDrawer({ title, subtitle = '', bodyHtml, footerHtml = '', onOpen }) {
    let dlg = $('#adm-drawer-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'adm-drawer-dialog';
      dlg.className = 'adm-drawer-dialog';
      dlg.setAttribute('closedby', 'any');
      dlg.setAttribute('aria-labelledby', 'adm-drawer-title');
      document.body.appendChild(dlg);

      // Progressive light-dismiss fallback when closedby isn't supported natively
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        let pressedOutside = false;
        dlg.addEventListener('pointerdown', (e) => {
          const r = dlg.getBoundingClientRect();
          pressedOutside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        });
        dlg.addEventListener('pointerup', (e) => {
          const r = dlg.getBoundingClientRect();
          const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (pressedOutside && outside) dlg.close();
        });
      }
    }

    dlg.innerHTML = `
      <div class="adm-drawer-shell">
        <header class="adm-drawer-head">
          <div>
            <h3 id="adm-drawer-title">${esc(title)}</h3>
            ${subtitle ? `<p class="adm-drawer-sub">${esc(subtitle)}</p>` : ''}
          </div>
          <button type="button" class="adm-drawer-close" id="adm-drawer-close-btn" aria-label="إغلاق النافذة">✕</button>
        </header>
        <div class="adm-drawer-body" id="adm-drawer-body">
          ${bodyHtml}
        </div>
        ${footerHtml ? `<footer class="adm-drawer-foot">${footerHtml}</footer>` : ''}
      </div>
    `;

    $('#adm-drawer-close-btn', dlg)?.addEventListener('click', () => {
      dlg.returnValue = '';
      dlg.close();
    });

    bindMediaUploadFields(dlg);
    if (typeof onOpen === 'function') onOpen(dlg);
    dlg.showModal();
    return dlg;
  }

  function mediaFieldHtml(name, labelText, currentVal = '', isVideo = false) {
    const val = currentVal || '';
    const imgGroup = `<optgroup label="🖼 صور من المكتبة">${PRESET_IMAGES.map(([lbl, path]) => `<option value="${esc(path)}" ${val === path ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}</optgroup>`;
    const vidGroup = `<optgroup label="🎬 فيديوهات جاهزة (تشغيل تلقائي)">${PRESET_VIDEOS.map(([lbl, path]) => `<option value="${esc(path)}" ${val === path ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}</optgroup>`;
    const groupedOptions = isVideo ? (vidGroup + imgGroup) : (imgGroup + vidGroup);

    return `
      <div class="adm-media-field">
        <span class="adm-field-lbl">${esc(labelText)} <small style="font-weight:600;color:#64748b">(يدعم صورة أو فيديو MP4 / يوتيوب)</small></span>
        <div class="adm-media-control-row">
          <div class="adm-media-thumb-wrap">${renderMediaThumbHtml(val)}</div>
          <div class="adm-media-inputs">
            <input type="text" name="${esc(name)}" value="${esc(val)}" placeholder="assets/... أو رابط صورة أو فيديو MP4 / يوتيوب" class="adm-media-url-input" dir="ltr">
            <div class="adm-media-tools">
              <select class="adm-media-preset-select" aria-label="اختيار صورة أو فيديو جاهز">
                <option value="">-- اختيار صورة أو فيديو جاهز --</option>
                ${groupedOptions}
              </select>
              <label class="adm-upload-btn">
                <input type="file" accept="image/*,video/mp4,video/webm,video/quicktime" class="adm-file-upload-input" hidden>
                <span>⬆ رفع صورة أو فيديو</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function bindMediaUploadFields(rootEl) {
    $$('.adm-media-field', rootEl).forEach(wrap => {
      const urlInput = $('.adm-media-url-input', wrap);
      const presetSel = $('.adm-media-preset-select', wrap);
      const fileInp = $('.adm-file-upload-input', wrap);
      const thumbWrap = $('.adm-media-thumb-wrap', wrap);

      const syncThumb = (url) => {
        if (thumbWrap) {
          thumbWrap.innerHTML = renderMediaThumbHtml(url);
          const v = thumbWrap.querySelector('video');
          if (v) { v.muted = true; v.play().catch(() => {}); }
        }
      };

      const commitUrl = (url, msg) => {
        if (urlInput) {
          urlInput.value = url;
          urlInput.dispatchEvent(new Event('input', { bubbles: true }));
          urlInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncThumb(url);
        if (msg) showToast(msg);
      };

      urlInput?.addEventListener('input', () => syncThumb(urlInput.value.trim()));

      presetSel?.addEventListener('change', () => {
        if (presetSel.value) commitUrl(presetSel.value, 'تم تحديد الوسائط من المكتبة');
      });

      fileInp?.addEventListener('change', async () => {
        const file = fileInp.files?.[0];
        if (!file) return;
        try {
          showToast('جاري رفع الملف...');
          const uploadedUrl = await uploadMediaFile(file);
          commitUrl(uploadedUrl, 'تم رفع الصورة أو الفيديو وحفظ مساره بنجاح ✓');
        } catch (err) {
          showToast(err.message || 'تعذر رفع الملف', 'error');
        }
      });
    });
  }

  // ==================== BOOKINGS TAB ====================
  function renderBookingsTab(st) {
    const cur = st.settings?.currencySymbol || '$';
    const allEnq = st.enquiries || [];
    const newCount = allEnq.filter(e => e.status === 'New').length;
    const confirmedCount = allEnq.filter(e => e.status === 'Confirmed').length;

    const q = searchQuery.trim().toLowerCase();
    const filtered = allEnq.filter(enq => {
      if (bookingStatusFilter !== 'all' && enq.status !== bookingStatusFilter) return false;
      if (!q) return true;
      const hay = `${enq.id} ${enq.clientName} ${enq.clientEmail} ${enq.nationality} ${enq.vesselTitle} ${enq.programTitle}`.toLowerCase();
      return hay.includes(q);
    });

    const vesselsCount = (st.cruises || []).length + (st.dahabiyas || []).length;
    const extrasCount = (st.sightseeingPlaces || []).length + (st.addons || []).length;

    return `
      <section class="adm-quick-launch" aria-label="إجراءات سريعة لإدارة الموقع">
        <button type="button" class="adm-ql-card is-highlight" data-enable-live-edit="true">
          <span class="adm-ql-ic">${ADM_ICONS.sparkle}</span>
          <div>
            <strong>المحرر المباشر الشامل للموقع (Live Editor)</strong>
            <small>عدّل النصوص، الأسعار، الصور، الفيديوهات، الروابط، وأنشئ أو احذف أي عنصر أو صفحة مباشرة على الموقع</small>
          </div>
        </button>
        <button type="button" class="adm-ql-card" data-edit-live-sec="theme">
          <span class="adm-ql-ic">${ADM_ICONS.sitebuilder}</span>
          <div>
            <strong>الهوية والألوان واللوجو</strong>
            <small>تخصيص شعار وألوان العلامة التجارية والخطوط</small>
          </div>
        </button>
        <button type="button" class="adm-ql-card" data-adm-tab="settings">
          <span class="adm-ql-ic">${ADM_ICONS.settings}</span>
          <div>
            <strong>إعدادات الموقع الرئيسية والأمان</strong>
            <small>تعديل رقم الواتساب، البريد، العملة، اللوجو، كلمة المرور، والنسخ الاحتياطي</small>
          </div>
        </button>
      </section>

      <div class="adm-kpi-strip">
        <div class="adm-kpi-card">
          <div class="adm-kpi-top"><small>إجمالي الحجوزات</small><span class="adm-kpi-ic">${ADM_ICONS.bookings}</span></div>
          <strong>${allEnq.length}</strong>
        </div>
        <div class="adm-kpi-card is-gold">
          <div class="adm-kpi-top"><small>طلبات جديدة بانتظار الرد</small><span class="adm-kpi-ic">${ADM_ICONS.sparkle}</span></div>
          <strong>${newCount}</strong>
        </div>
        <div class="adm-kpi-card is-green">
          <div class="adm-kpi-top"><small>حجوزات مؤكدة</small><span class="adm-kpi-ic">${ADM_ICONS.shield}</span></div>
          <strong>${confirmedCount}</strong>
        </div>
        <div class="adm-kpi-card">
          <div class="adm-kpi-top"><small>المزارات والإضافات المفعّلة</small><span class="adm-kpi-ic">${ADM_ICONS.sightseeing}</span></div>
          <strong>${extrasCount}</strong>
        </div>
      </div>

      <div class="adm-toolbar">
        <div class="adm-filter-chips" role="tablist" aria-label="تصفية حالة الحجز">
          ${[
            ['all', `الكل (${allEnq.length})`],
            ['New', `جديد (${newCount})`],
            ['Confirmed', `مؤكد (${confirmedCount})`],
            ['Completed', 'مكتمل'],
            ['Cancelled', 'ملغى']
          ].map(([k, lbl]) => `
            <button type="button" class="adm-chip ${bookingStatusFilter === k ? 'active' : ''}" data-book-filter="${k}">${lbl}</button>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <div class="adm-search-box">
            <input type="search" id="adm-global-search" value="${esc(searchQuery)}" placeholder="🔍 ابحث باسم العميل، الإيميل، الجنسية، أو الرحلة..." aria-label="بحث في الحجوزات">
          </div>
          ${allEnq.length ? '<button type="button" class="adm-btn-outline-sm" id="btn-export-bookings-csv">⬇ تصدير CSV</button>' : ''}
        </div>
      </div>

      ${!filtered.length ? '<div class="adm-empty">لا توجد حجوزات حتى الآن — ستظهر هنا كل طلبات العملاء الحقيقيين تلقائياً.</div>' : `
        <div class="adm-bookings-list">
          ${filtered.map(enq => {
            const totalNum = typeof enq.estimatedTotal === 'number' ? enq.estimatedTotal : Number(enq.estimatedTotal);
            const totalText = Number.isFinite(totalNum) && enq.estimatedTotal !== '' && enq.estimatedTotal !== null
              ? `${cur}${totalNum.toLocaleString()}`
              : esc(enq.estimatedTotal || 'طلب تسعير');
            const cleanWa = String(enq.clientPhone || '').replace(/[^\d]/g, '');
            const waMsg = encodeURIComponent(`Hello ${enq.clientName || ''}, thank you for contacting NileTrails regarding your booking request #${enq.id} (${enq.programTitle || enq.vesselTitle}).`);
            const mailSub = encodeURIComponent(`NileTrails Booking Request #${enq.id} — ${enq.vesselTitle || 'Your Egypt Journey'}`);
            return `
            <article class="adm-booking-card status-${esc((enq.status || 'New').toLowerCase())}">
              <div class="adm-bk-top">
                <div>
                  <span class="adm-bk-id">#${esc(enq.id)}</span>
                  <span class="adm-bk-date">${esc(enq.createdAt)}</span>
                  <span class="adm-badge-status st-${esc((enq.status || 'New').toLowerCase())}">${esc(enq.status || 'New')}</span>
                </div>
                <div class="adm-bk-controls">
                  ${cleanWa.length >= 7 ? `<a href="https://wa.me/${cleanWa}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="adm-btn-outline-sm" style="text-decoration:none">💬 واتساب</a>` : ''}
                  ${enq.clientEmail ? `<a href="mailto:${esc(enq.clientEmail)}?subject=${mailSub}" class="adm-btn-outline-sm" style="text-decoration:none">✉ إيميل</a>` : ''}
                  <select class="adm-status-select" data-enq-status="${esc(enq.id)}" aria-label="تغيير حالة الطلب">
                    <option value="New" ${enq.status === 'New' ? 'selected' : ''}>New / طلب جديد</option>
                    <option value="Confirmed" ${enq.status === 'Confirmed' ? 'selected' : ''}>Confirmed / مؤكد</option>
                    <option value="Completed" ${enq.status === 'Completed' ? 'selected' : ''}>Completed / مكتمل</option>
                    <option value="Cancelled" ${enq.status === 'Cancelled' ? 'selected' : ''}>Cancelled / ملغى</option>
                  </select>
                  <button type="button" class="adm-btn-danger-sm" data-delete-enq="${esc(enq.id)}">حذف</button>
                </div>
              </div>

              <div class="adm-bk-grid">
                <div class="adm-bk-col">
                  <h4>بيانات العميل</h4>
                  <p><strong>${esc(enq.clientName)}</strong> <small>(${esc(enq.nationality || '—')})</small></p>
                  <p dir="ltr" style="text-align:right">${esc(enq.clientEmail)} · ${esc(enq.clientPhone || '—')}</p>
                  <p><small>الجواز:</small> ${esc(enq.passportReady || '—')} · <small>الطعام:</small> ${esc(enq.dietary || '—')}</p>
                </div>
                <div class="adm-bk-col">
                  <h4>البرنامج والتفاصيل</h4>
                  <p><strong>${esc(enq.vesselTitle)}</strong> — ${esc(enq.programTitle)}</p>
                  <p>الوصول: <strong>${esc(enq.checkInDate || 'Flexible')}</strong>${enq.season ? ` (${esc(enq.season)})` : ''} · ${esc(enq.cabinName || '—')} (${esc(enq.adults)} بالغ${enq.children ? `, ${enq.children} طفل` : ''})</p>
                  <p><small>الاستقبال:</small> ${esc(enq.flightTransfer || '—')}</p>
                </div>
                <div class="adm-bk-col adm-bk-addons">
                  <h4>المزارات والإضافات (${(enq.selectedAddons || []).length})</h4>
                  ${enq.selectedAddons?.length ? `
                    <ul>${enq.selectedAddons.map(a => `<li>✓ ${esc(a.title)}${Number(a.price) > 0 ? ` (${cur}${a.price})` : ''}</li>`).join('')}</ul>
                  ` : '<p class="muted">البرنامج القياسي فقط</p>'}
                  <div class="adm-bk-total">الإجمالي التقديري: <strong>${totalText}</strong></div>
                </div>
              </div>
              ${enq.notes ? `<div class="adm-bk-notes">📝 ${esc(enq.notes)}</div>` : ''}
            </article>
          `;
          }).join('')}
        </div>
      `}
    `;
  }

  // ==================== CRUISES & DAHABIYAS + STRUCTURED PROGRAM BUILDER ====================
  function renderVesselsTab(st) {
    const allVessels = [...(st.cruises || []), ...(st.dahabiyas || [])];
    if (!selectedVesselId || !allVessels.some(v => v.id === selectedVesselId)) {
      selectedVesselId = allVessels[0]?.id;
    }
    const v = allVessels.find(x => x.id === selectedVesselId);
    const cur = st.settings?.currencySymbol || '$';

    const vq = vesselFilterQuery.trim().toLowerCase();
    const visibleVessels = vq
      ? allVessels.filter(item => `${item.title} ${item.tier} ${item.route} ${item.kind}`.toLowerCase().includes(vq))
      : allVessels;

    return `
      <div class="adm-section-head">
        <div>
          <h2>إدارة المراكب والذهبيات والبرامج</h2>
          <p>اختر أي مركب من القائمة لتعديل بياناته وأسعاره وإدارة برامجه اليومية والكبائن بكل سهولة.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="adm-btn-primary" id="btn-add-cruise">+ إضافة نايل كروز</button>
          <button type="button" class="adm-btn-gold" id="btn-add-dahabiya">+ إضافة ذهبية</button>
        </div>
      </div>

      <div class="adm-split-workspace">
        <aside class="adm-vessel-list">
          <div class="adm-list-header">
            <span>الأسطول (${allVessels.length})</span>
            <input type="search" id="adm-vessel-filter" class="adm-list-search" value="${esc(vesselFilterQuery)}" placeholder="تصفية سريعة..." aria-label="تصفية المراكب">
          </div>
          ${visibleVessels.length ? visibleVessels.map(item => `
            <div class="adm-vessel-item ${item.id === v?.id ? 'active' : ''}" data-select-vessel="${esc(item.id)}">
              ${renderMediaThumbHtml(item.image, 'assets/nile-cruise.webp', 'adm-cc-thumb')}
              <div class="adm-vi-body">
                <strong>${esc(item.title)}</strong>
                <span class="adm-vi-meta">${item.kind === 'dahabiya' ? 'ذهبية' : 'كروز'} · ${esc(item.tier)} · ${(item.programs || []).length} برامج</span>
                <div class="adm-item-badges">
                  <em class="pill ${item.enabled !== false ? 'on' : 'off'}">${item.enabled !== false ? 'مفعّل' : 'مخفي'}</em>
                  <em class="pill price">من ${cur}${Number(item.basePrice) || Number(item.programs?.[0]?.basePrice) || 890} بدون إضافات</em>
                  ${item.showOnHome ? '<em class="pill home">بالرئيسية</em>' : ''}
                </div>
              </div>
            </div>
          `).join('') : '<p style="padding:18px;text-align:center;font-size:13px;color:#64748b">لا توجد مراكب مطابقة للبحث.</p>'}
        </aside>

        <div class="adm-vessel-editor">
          ${v ? `
            <form id="adm-vessel-form" data-vessel-id="${esc(v.id)}" class="adm-card">
              <div class="adm-card-head">
                <div>
                  <h3>${esc(v.title)}</h3>
                  <small dir="ltr" style="color:#6c7d87">#/${v.kind === 'dahabiya' ? 'dahabiyas' : 'nile-cruises'}/${esc(v.slug)}</small>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <a href="#/${v.kind === 'dahabiya' ? 'dahabiyas' : 'nile-cruises'}/${esc(v.slug)}" target="_blank" class="adm-btn-outline-sm">معاينة الصفحة ↗</a>
                  <button type="submit" class="adm-btn-gold">حفظ التعديلات</button>
                </div>
              </div>

              <div class="adm-form-grid">
                <label>اسم المركب / الذهبية *
                  <input type="text" name="title" value="${esc(v.title)}" required>
                </label>
                <label>الفئة (Tier)
                  <select name="tier">
                    <option value="Luxury" ${v.tier === 'Luxury' ? 'selected' : ''}>Luxury / فاخرة</option>
                    <option value="Deluxe" ${v.tier === 'Deluxe' ? 'selected' : ''}>Deluxe / ديلوكس</option>
                    <option value="Superior" ${v.tier === 'Superior' ? 'selected' : ''}>Superior / متميزة</option>
                    <option value="Private" ${v.tier === 'Private' ? 'selected' : ''}>Private / خاصة</option>
                  </select>
                </label>
                <label>خط الإبحار الرئيسي
                  <input type="text" name="route" value="${esc(v.route)}">
                </label>
                <label>عدد الليالي المعروض
                  <input type="number" name="nights" value="${v.nights || 4}" min="1">
                </label>
                <div class="full-col adm-standalone-price-box">
                  <div class="adm-spb-head">
                    <label style="flex:1;min-width:220px">
                      سعر ${v.kind === 'dahabiya' ? 'الذهبية' : 'الكروز'} الأساسي بدون إضافات (${cur}) *
                      <input type="number" name="basePrice" value="${Number(v.basePrice) || Number(v.programs?.[0]?.basePrice) || 890}" min="0" step="1" required>
                    </label>
                    <label class="adm-switch" style="align-self:flex-end;padding-bottom:6px">
                      <input type="checkbox" name="syncPrimaryProgram" checked>
                      <span>تحديث سعر البرنامج الأساسي الأول (${esc(v.programs?.[0]?.tabLabel || 'Program 1')}) تلقائياً</span>
                    </label>
                  </div>
                  <small>هذا هو السعر الصافي للكروز / الذهبية فقط بدون أي Add-ons، ويظهر في الكروت وبداية الحجز.</small>
                </div>
                <div class="full-col">
                  ${mediaFieldHtml('image', 'صورة المركب / الذهبية', v.image, false)}
                </div>
                <div class="full-col">
                  ${mediaFieldHtml('heroVideo', 'فيديو البداية الصامت (Hero Autoplay)', v.heroVideo || '', true)}
                </div>
                <label class="full-col">وصف مختصر تحت العنوان
                  <textarea name="sub" rows="2">${esc(v.sub)}</textarea>
                </label>
              </div>

              <div class="adm-toggles-row">
                <label class="adm-switch">
                  <input type="checkbox" name="enabled" ${v.enabled !== false ? 'checked' : ''}>
                  <span>مفعّل ويظهر للعملاء</span>
                </label>
                <label class="adm-switch">
                  <input type="checkbox" name="showOnHome" ${v.showOnHome ? 'checked' : ''}>
                  <span>إظهار في القسم المميز بالصفحة الرئيسية</span>
                </label>
                <button type="button" class="adm-btn-danger-sm" data-delete-vessel="${esc(v.id)}">حذف المركب</button>
              </div>
            </form>

            <div class="adm-card" style="margin-top:20px">
              <div class="adm-card-head">
                <div>
                  <h3>البرامج داخل "${esc(v.title)}" (${(v.programs || []).length})</h3>
                  <p class="adm-card-sub">كل برنامج يحتوي على جدول أيام، كبائن، أسعار موسمية، مزارات وإضافات</p>
                </div>
                <button type="button" class="adm-btn-primary" id="btn-add-program" data-vessel-id="${esc(v.id)}">+ إضافة برنامج جديد</button>
              </div>
              <div class="adm-programs-list">
                ${(v.programs || []).map(pr => `
                  <div class="adm-prog-row">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <h4>${esc(pr.title)}</h4>
                        ${pr.tabLabel ? `<span class="pill home">${esc(pr.tabLabel)}</span>` : ''}
                        ${pr.canBeAddonForOthers ? '<span class="pill on">يظهر كإضافة للبرامج</span>' : ''}
                      </div>
                      <p>${esc(pr.duration)} · ${esc(pr.route)}</p>
                      <small>${(pr.itinerary || []).length} أيام · ${(pr.cabins || []).length} أنواع كبائن</small>
                    </div>
                    <div class="adm-prog-actions">
                      <label class="adm-inline-price">
                        <span>سعر البرنامج بدون إضافات (${cur})</span>
                        <input type="number" min="0" step="1" value="${Number(pr.basePrice) || Number(v.basePrice) || 890}" data-quick-prog-price="${esc(v.id)}::${esc(pr.id)}">
                      </label>
                      <button type="button" class="adm-btn-gold-sm" data-open-prog-drawer="${esc(v.id)}::${esc(pr.id)}">تعديل البرنامج</button>
                      <button type="button" class="adm-btn-danger-sm" data-delete-prog="${esc(v.id)}::${esc(pr.id)}">حذف</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : '<div class="adm-empty">اختر مركباً من القائمة لتعديله.</div>'}
        </div>
      </div>
    `;
  }

  function openProgramDrawer(st, vesselId, programId, containerSelector) {
    const allVessels = [...(st.cruises || []), ...(st.dahabiyas || [])];
    const v = allVessels.find(x => x.id === vesselId);
    const pr = v?.programs?.find(p => p.id === programId);
    if (!v || !pr) return;
    const beforeSnap = captureSnapshot();

    const allFacilities = CMS.DEFAULT_FACILITIES || [];
    const curFacilities = Array.isArray(pr.facilities) && pr.facilities.length ? pr.facilities : allFacilities;
    const allAddonChoices = [
      ...(st.addons || []).map(a => ({ id: a.id, title: a.title, tag: 'إضافة عامة' })),
      ...allVessels.flatMap(xv => (xv.programs || []).filter(xp => xp.id !== pr.id && xp.canBeAddonForOthers).map(xp => ({
        id: xp.id, title: `${xp.title} (${xv.title})`, tag: 'برنامج كروز'
      })))
    ];
    const allowedAll = !pr.allowedAddonIds || pr.allowedAddonIds.includes('ALL');

    // Mutable working copies for structured repeaters inside Drawer
    let draftItinerary = JSON.parse(JSON.stringify(pr.itinerary || []));
    let draftCabins = JSON.parse(JSON.stringify(pr.cabins || []));

    const summer = pr.pricingSeasons?.summer || {};
    const winter = pr.pricingSeasons?.winter || {};
    const base = Number(pr.basePrice) || 750;

    const renderDayRows = (listEl) => {
      listEl.innerHTML = draftItinerary.map((d, i) => `
        <div class="adm-repeater-card" data-day-idx="${i}">
          <div class="adm-repeater-head">
            <strong>اليوم ${i + 1}: ${esc(d.day || `Day ${i + 1}`)}</strong>
            <div style="display:flex;gap:6px">
              <button type="button" class="adm-btn-outline-sm" data-day-move="${i}:-1">↑</button>
              <button type="button" class="adm-btn-outline-sm" data-day-move="${i}:1">↓</button>
              <button type="button" class="adm-btn-danger-sm" data-day-del="${i}">حذف</button>
            </div>
          </div>
          <div class="adm-repeater-grid">
            <label>رقم اليوم <input type="text" data-day-field="day" value="${esc(d.day || '')}" placeholder="Day 1"></label>
            <label>المحطة (Route Stop) <input type="text" data-day-field="stop" value="${esc(d.stop || '')}" placeholder="Luxor"></label>
            <label class="full-col">عنوان اليوم <input type="text" data-day-field="title" value="${esc(d.title || '')}"></label>
            <label class="full-col">تفاصيل الزيارات <textarea rows="2" data-day-field="desc">${esc(d.desc || '')}</textarea></label>
            <label class="full-col">الوجبات المشمولة <input type="text" data-day-field="meals" value="${esc(d.meals || '')}" placeholder="Lunch & Dinner on board"></label>
          </div>
        </div>
      `).join('') || '<div class="adm-empty">لا توجد أيام مضافة بعد. اضغط "+ إضافة يوم" للبدء.</div>';
    };

    const renderCabinRows = (listEl) => {
      listEl.innerHTML = draftCabins.map((c, i) => `
        <div class="adm-cabin-row" data-cabin-idx="${i}">
          <input type="text" data-cabin-field="name" value="${esc(c.name || '')}" placeholder="اسم الكابينة (مثال: Double Cabin)">
          <input type="number" data-cabin-field="priceDelta" value="${Number(c.priceDelta) || 0}" placeholder="فرق السعر (+/-)">
          <input type="text" data-cabin-field="desc" value="${esc(c.desc || '')}" placeholder="وصف مختصر">
          <button type="button" class="adm-btn-danger-sm" data-cabin-del="${i}">✕</button>
        </div>
      `).join('');
    };

    const bodyHtml = `
      <form id="adm-prog-drawer-form" class="adm-drawer-form">
        <div class="adm-drawer-section">
          <h4>1. المعلومات الأساسية والتبويب</h4>
          <div class="adm-form-grid">
            <label class="full-col">عنوان البرنامج *
              <input type="text" name="title" value="${esc(pr.title)}" required autofocus>
            </label>
            <label>اسم التبويب القصير (Tab Label)
              <input type="text" name="tabLabel" value="${esc(pr.tabLabel || (pr.nights + ' Nights'))}" placeholder="3 Nights">
            </label>
            <label>السطر الفرعي للتبويب (Tab Sub)
              <input type="text" name="tabSub" value="${esc(pr.tabSub || pr.route || '')}" placeholder="Aswan → Luxor">
            </label>
            <label>المدة المعروضة
              <input type="text" name="duration" value="${esc(pr.duration)}" placeholder="4 Days / 3 Nights">
            </label>
            <label>خط الرحلة
              <input type="text" name="route" value="${esc(pr.route)}">
            </label>
            <label>عدد الليالي
              <input type="number" name="nights" value="${pr.nights || 3}" min="1">
            </label>
            <label>السعر الأساسي المرجعي (USD)
              <input type="number" name="basePrice" id="drawer-base-price" value="${base}" min="50">
            </label>
            <div class="full-col">
              ${mediaFieldHtml('heroVideo', 'فيديو الهيدر للبرنامج (Autoplay MP4)', pr.heroVideo || '', true)}
            </div>
            <label class="full-col">ملخص البرنامج
              <textarea name="summary" rows="2">${esc(pr.summary)}</textarea>
            </label>
          </div>
          <label class="adm-switch adm-highlight-switch" style="margin-top:12px">
            <input type="checkbox" name="canBeAddonForOthers" ${pr.canBeAddonForOthers ? 'checked' : ''}>
            <span>السماح بظهور هذا البرنامج كـ Add-on إضافي داخل البرامج الأخرى</span>
          </label>
        </div>

        <div class="adm-drawer-section">
          <div class="adm-drawer-sec-head">
            <h4>2. الأسعار الموسمية (Seasonal Rates)</h4>
            <button type="button" class="adm-btn-outline-sm" id="btn-auto-seasons">توليد تلقائي من السعر الأساسي</button>
          </div>
          <div class="adm-season-grid">
            <div class="adm-season-box">
              <strong>الصيف (May – Aug)</strong>
              <label>Triple Cabin <input type="number" name="sTriple" value="${summer.triple || Math.round(base * 0.96)}"></label>
              <label>Double Cabin <input type="number" name="sDouble" value="${summer.double || base}"></label>
              <label>Single Cabin <input type="number" name="sSingle" value="${summer.single || Math.round(base * 1.65)}"></label>
            </div>
            <div class="adm-season-box">
              <strong>الذروة (Sep – Apr)</strong>
              <label>Triple Cabin <input type="number" name="wTriple" value="${winter.triple || Math.round(base * 1.15)}"></label>
              <label>Double Cabin <input type="number" name="wDouble" value="${winter.double || Math.round(base * 1.18)}"></label>
              <label>Single Cabin <input type="number" name="wSingle" value="${winter.single || Math.round(base * 1.9)}"></label>
            </div>
          </div>
        </div>

        <div class="adm-drawer-section">
          <div class="adm-drawer-sec-head">
            <h4>3. جدول الأيام التفاعلي (Itinerary Builder)</h4>
            <button type="button" class="adm-btn-primary-sm" id="btn-drawer-add-day">+ إضافة يوم</button>
          </div>
          <div id="drawer-itinerary-list" class="adm-repeater-list"></div>
        </div>

        <div class="adm-drawer-section">
          <div class="adm-drawer-sec-head">
            <h4>4. فئات الكبائن وفرق السعر (Cabins)</h4>
            <button type="button" class="adm-btn-primary-sm" id="btn-drawer-add-cabin">+ إضافة كابينة</button>
          </div>
          <div id="drawer-cabins-list" class="adm-cabins-builder"></div>
        </div>

        <div class="adm-drawer-section">
          <h4>5. مرافق المركب (Cruise Facilities)</h4>
          <div class="adm-checkbox-grid">
            ${allFacilities.map(f => `
              <label class="adm-chk-item">
                <input type="checkbox" name="facilities" value="${esc(f)}" ${curFacilities.includes(f) ? 'checked' : ''}>
                <span>${esc(f)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="adm-drawer-section">
          <h4>6. الإضافات والبرامج المتاحة داخل فورم الحجز</h4>
          <label class="adm-switch" style="margin-bottom:10px">
            <input type="checkbox" name="allowAllAddons" ${allowedAll ? 'checked' : ''}>
            <span>إظهار كافة الإضافات والبرامج المفعلة تلقائياً (مستحسن)</span>
          </label>
          <div class="adm-checkbox-grid">
            ${allAddonChoices.map(ch => `
              <label class="adm-chk-item">
                <input type="checkbox" name="allowedAddonId" value="${esc(ch.id)}" ${allowedAll || pr.allowedAddonIds?.includes(ch.id) ? 'checked' : ''}>
                <span><strong>${esc(ch.title)}</strong> <small>(${esc(ch.tag)})</small></span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="adm-drawer-section">
          <h4>7. ما يشمله وما لا يشمله البرنامج</h4>
          <div class="adm-form-grid">
            <label>يشمل السعر (سطر لكل بند)
              <textarea name="includedText" rows="4">${esc((pr.included || []).join('\n'))}</textarea>
            </label>
            <label>لا يشمل السعر (سطر لكل بند)
              <textarea name="excludedText" rows="4">${esc((pr.excluded || []).join('\n'))}</textarea>
            </label>
          </div>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button>
      <button type="submit" form="adm-prog-drawer-form" class="adm-btn-gold">حفظ وتطبيق على البرنامج ✓</button>
    `;

    const dlg = openSlideDrawer({
      title: `تعديل برنامج: ${pr.title}`,
      subtitle: `تابع لمركب: ${v.title}`,
      bodyHtml,
      footerHtml,
      onOpen: (dialogEl) => {
        const dayContainer = $('#drawer-itinerary-list', dialogEl);
        const cabinContainer = $('#drawer-cabins-list', dialogEl);
        renderDayRows(dayContainer);
        renderCabinRows(cabinContainer);

        const syncDayDraftFromDom = () => {
          $$('.adm-repeater-card', dayContainer).forEach((card, i) => {
            if (!draftItinerary[i]) return;
            draftItinerary[i].day = $('[data-day-field="day"]', card)?.value || `Day ${i + 1}`;
            draftItinerary[i].stop = $('[data-day-field="stop"]', card)?.value || '';
            draftItinerary[i].title = $('[data-day-field="title"]', card)?.value || '';
            draftItinerary[i].desc = $('[data-day-field="desc"]', card)?.value || '';
            draftItinerary[i].meals = $('[data-day-field="meals"]', card)?.value || '';
          });
        };

        const syncCabinDraftFromDom = () => {
          $$('.adm-cabin-row', cabinContainer).forEach((row, i) => {
            if (!draftCabins[i]) return;
            draftCabins[i].name = $('[data-cabin-field="name"]', row)?.value || 'Cabin';
            draftCabins[i].priceDelta = Number($('[data-cabin-field="priceDelta"]', row)?.value) || 0;
            draftCabins[i].desc = $('[data-cabin-field="desc"]', row)?.value || '';
            draftCabins[i].id = slugify(draftCabins[i].name);
          });
        };

        $('#btn-drawer-add-day', dialogEl)?.addEventListener('click', () => {
          syncDayDraftFromDom();
          const n = draftItinerary.length + 1;
          draftItinerary.push({ day: `Day ${n}`, stop: 'Nile Sailing', title: `Day ${n} — Guided Sightseeing & Sailing`, desc: 'Visit ancient landmarks with your licensed Egyptologist and enjoy full-board sailing.', meals: 'Breakfast, Lunch & Dinner' });
          renderDayRows(dayContainer);
        });

        dayContainer.addEventListener('click', (e) => {
          const delBtn = e.target.closest('[data-day-del]');
          if (delBtn) {
            syncDayDraftFromDom();
            draftItinerary.splice(Number(delBtn.dataset.dayDel), 1);
            renderDayRows(dayContainer);
            return;
          }
          const mvBtn = e.target.closest('[data-day-move]');
          if (mvBtn) {
            syncDayDraftFromDom();
            const [idxStr, dirStr] = mvBtn.dataset.dayMove.split(':');
            const idx = Number(idxStr), dir = Number(dirStr);
            const target = idx + dir;
            if (target >= 0 && target < draftItinerary.length) {
              [draftItinerary[idx], draftItinerary[target]] = [draftItinerary[target], draftItinerary[idx]];
              renderDayRows(dayContainer);
            }
          }
        });

        $('#btn-drawer-add-cabin', dialogEl)?.addEventListener('click', () => {
          syncCabinDraftFromDom();
          draftCabins.push({ id: 'cabin-' + Date.now(), name: 'Deluxe Suite', priceDelta: 220, desc: 'Upper deck panoramic suite' });
          renderCabinRows(cabinContainer);
        });

        cabinContainer.addEventListener('click', (e) => {
          const delBtn = e.target.closest('[data-cabin-del]');
          if (delBtn) {
            syncCabinDraftFromDom();
            draftCabins.splice(Number(delBtn.dataset.cabinDel), 1);
            renderCabinRows(cabinContainer);
          }
        });

        $('#btn-auto-seasons', dialogEl)?.addEventListener('click', () => {
          const b = Number($('#drawer-base-price', dialogEl)?.value) || 750;
          $('[name="sTriple"]', dialogEl).value = Math.round(b * 0.96);
          $('[name="sDouble"]', dialogEl).value = b;
          $('[name="sSingle"]', dialogEl).value = Math.round(b * 1.65);
          $('[name="wTriple"]', dialogEl).value = Math.round(b * 1.15);
          $('[name="wDouble"]', dialogEl).value = Math.round(b * 1.18);
          $('[name="wSingle"]', dialogEl).value = Math.round(b * 1.9);
          showToast('تم حساب أسعار الصيف والذروة تلقائياً');
        });

        $('#btn-drawer-cancel', dialogEl)?.addEventListener('click', () => dialogEl.close());

        $('#adm-prog-drawer-form', dialogEl)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          syncDayDraftFromDom();
          syncCabinDraftFromDom();
          const fd = new FormData(e.target);

          pr.title = fd.get('title');
          pr.slug = pr.slug || slugify(pr.title);
          pr.tabLabel = fd.get('tabLabel');
          pr.tabSub = fd.get('tabSub');
          pr.duration = fd.get('duration');
          pr.route = fd.get('route');
          pr.nights = Number(fd.get('nights')) || 3;
          pr.basePrice = Number(fd.get('basePrice')) || 750;
          pr.heroVideo = fd.get('heroVideo');
          pr.summary = fd.get('summary');
          pr.canBeAddonForOthers = fd.get('canBeAddonForOthers') === 'on';
          pr.pricingSeasons = {
            summer: {
              triple: Number(fd.get('sTriple')) || pr.basePrice,
              double: Number(fd.get('sDouble')) || pr.basePrice,
              single: Number(fd.get('sSingle')) || Math.round(pr.basePrice * 1.65)
            },
            winter: {
              triple: Number(fd.get('wTriple')) || Math.round(pr.basePrice * 1.15),
              double: Number(fd.get('wDouble')) || Math.round(pr.basePrice * 1.18),
              single: Number(fd.get('wSingle')) || Math.round(pr.basePrice * 1.9)
            }
          };
          pr.itinerary = draftItinerary;
          pr.routeStops = draftItinerary.map((it, idx) => ({ stop: it.stop || `Stop ${idx + 1}`, day: it.day || `Day ${idx + 1}` }));
          pr.cabins = draftCabins;
          pr.facilities = fd.getAll('facilities');
          pr.allowedAddonIds = fd.get('allowAllAddons') === 'on' ? ['ALL'] : fd.getAll('allowedAddonId');
          pr.included = String(fd.get('includedText') || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
          pr.excluded = String(fd.get('excludedText') || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);

          dialogEl.close();
          await saveAndRefresh(containerSelector, `تم تحديث برنامج "${pr.title}" بنجاح`, beforeSnap);
        });
      }
    });
    return dlg;
  }

  // ==================== SIGHTSEEING PLACES (COMPACT + SEARCH + DRAWER) ====================
  function renderSightseeingTab(st) {
    const cur = st.settings?.currencySymbol || '$';
    const places = st.sightseeingPlaces || [];
    const locations = [...new Set(places.map(p => p.location).filter(Boolean))];
    const q = searchQuery.trim().toLowerCase();

    const filtered = places.map((pl, idx) => ({ pl, idx })).filter(({ pl }) => {
      if (sightLocationFilter !== 'all' && pl.location !== sightLocationFilter) return false;
      if (!q) return true;
      return `${pl.title} ${pl.location} ${pl.highlights}`.toLowerCase().includes(q);
    });

    return `
      <div class="adm-section-head">
        <div>
          <h2>إدارة المزارات السياحية (${places.length} مزار)</h2>
          <p>تظهر تلقائياً في قسم "Nubian and the Nile" وداخل كل برنامج باسم "Sightseeing with Tour Guide". استخدم التعديل السريع أو افتح بطاقة المزار للتفاصيل.</p>
        </div>
        <button type="button" class="adm-btn-gold" id="btn-add-sightseeing">+ إضافة مزار جديد</button>
      </div>

      <div class="adm-toolbar">
        <div class="adm-filter-chips">
          <button type="button" class="adm-chip ${sightLocationFilter === 'all' ? 'active' : ''}" data-sight-loc-filter="all">الكل (${places.length})</button>
          ${locations.map(loc => `
            <button type="button" class="adm-chip ${sightLocationFilter === loc ? 'active' : ''}" data-sight-loc-filter="${esc(loc)}">${esc(loc)}</button>
          `).join('')}
        </div>
        <div class="adm-search-box">
          <input type="search" id="adm-global-search" value="${esc(searchQuery)}" placeholder="🔍 ابحث عن معبد أو مزار..." aria-label="بحث في المزارات">
        </div>
      </div>

      <div class="adm-compact-grid">
        ${filtered.map(({ pl, idx }) => `
          <article class="adm-compact-card ${pl.enabled === false ? 'is-off' : ''}">
            <div class="adm-cc-head">
              ${renderMediaThumbHtml(pl.image, 'assets/egypt-temple.webp', 'adm-cc-thumb')}
              <div class="adm-cc-info">
                <span class="pill home">${esc(pl.location)}</span>
                <h4>${esc(pl.title)}</h4>
                <small>⏱ ${esc(pl.duration || '3 Hours')} · ${esc((pl.shortDesc || pl.highlights || '').slice(0, 75))}...</small>
              </div>
            </div>
            <div class="adm-cc-quickbar">
              <label class="adm-inline-price">
                <span>السعر (${cur}):</span>
                <input type="number" value="${Number(pl.price) || 0}" data-quick-sight-price="${idx}" min="0" aria-label="سعر ${esc(pl.title)}">
              </label>
              <label class="adm-switch-mini">
                <input type="checkbox" data-quick-sight-toggle="${idx}" ${pl.enabled !== false ? 'checked' : ''}>
                <span>${pl.enabled !== false ? 'مفعّل' : 'مخفي'}</span>
              </label>
              <div class="adm-cc-btns">
                <button type="button" class="adm-btn-primary-sm" data-open-sight-drawer="${idx}">تعديل</button>
                <button type="button" class="adm-btn-danger-sm" data-delete-sight="${idx}">حذف</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function openSightDrawer(st, idx, containerSelector) {
    const pl = st.sightseeingPlaces?.[idx];
    if (!pl) return;
    const beforeSnap = captureSnapshot();
    openSlideDrawer({
      title: `تعديل مزار: ${pl.title}`,
      subtitle: `الموقع: ${pl.location}`,
      bodyHtml: `
        <form id="adm-sight-drawer-form" class="adm-drawer-form">
          <div class="adm-form-grid">
            <label>اسم المزار * <input type="text" name="title" value="${esc(pl.title)}" required autofocus></label>
            <label>المنطقة (Location) <input type="text" name="location" value="${esc(pl.location)}" required></label>
            <label>السعر (USD) <input type="number" name="price" value="${Number(pl.price) || 0}" min="0" required></label>
            <label>المدة <input type="text" name="duration" value="${esc(pl.duration || '3 Hours')}"></label>
            <div class="full-col">${mediaFieldHtml('image', 'صورة المزار', pl.image || 'assets/egypt-temple.webp', false)}</div>
            <label class="full-col">أبرز المعالم (تظهر أسفل البطاقة) <textarea name="highlights" rows="2">${esc(pl.highlights || pl.shortDesc || '')}</textarea></label>
            <label class="full-col">الوصف الكامل في صفحة See More <textarea name="fullOverview" rows="4">${esc(pl.fullOverview || '')}</textarea></label>
          </div>
          <label class="adm-switch" style="margin-top:12px">
            <input type="checkbox" name="enabled" ${pl.enabled !== false ? 'checked' : ''}>
            <span>مفعّل في "Nubian and the Nile" وداخل البرامج</span>
          </label>
        </form>
      `,
      footerHtml: `
        <button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button>
        <button type="submit" form="adm-sight-drawer-form" class="adm-btn-gold">حفظ التعديلات ✓</button>
      `,
      onOpen: (dlg) => {
        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-sight-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          st.sightseeingPlaces[idx] = {
            ...pl,
            title: fd.get('title'),
            slug: slugify(fd.get('title')),
            location: fd.get('location'),
            price: Number(fd.get('price')) || 0,
            duration: fd.get('duration'),
            image: fd.get('image'),
            highlights: fd.get('highlights'),
            shortDesc: fd.get('highlights'),
            fullOverview: fd.get('fullOverview'),
            enabled: fd.get('enabled') === 'on'
          };
          dlg.close();
          await saveAndRefresh(containerSelector, `تم تحديث "${st.sightseeingPlaces[idx].title}"`, beforeSnap);
        });
      }
    });
  }

  // ==================== ADD-ONS TAB (COMPACT + DRAWER) ====================
  function renderAddonsTab(st) {
    const cur = st.settings?.currencySymbol || '$';
    const addons = st.addons || [];
    const linkedProgs = [];
    [...(st.cruises || []), ...(st.dahabiyas || [])].forEach(v => {
      (v.programs || []).forEach(p => {
        if (p.canBeAddonForOthers) linkedProgs.push({ v, p });
      });
    });

    return `
      <div class="adm-section-head">
        <div>
          <h2>إدارة الإضافات والبرامج الاختيارية (${addons.length})</h2>
          <p>تحكم في خدمات VIP، المنطاد، وبرامج القاهرة والبحر الأحمر التي تظهر للعميل عند الحجز.</p>
        </div>
        <button type="button" class="adm-btn-gold" id="btn-add-addon">+ إضافة Add-on جديد</button>
      </div>

      <div class="adm-compact-grid">
        ${addons.map((ad, idx) => `
          <article class="adm-compact-card ${ad.enabled === false ? 'is-off' : ''}">
            <div class="adm-cc-head">
              ${renderMediaThumbHtml(ad.image, 'assets/egypt-temple.webp', 'adm-cc-thumb')}
              <div class="adm-cc-info">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <span class="pill home">${esc(ad.category)}</span>
                  ${ad.showOnHome ? '<span class="pill on">بالرئيسية</span>' : ''}
                </div>
                <h4>${esc(ad.title)}</h4>
                <small>⏱ ${esc(ad.duration)} · ${esc(ad.priceUnit)}</small>
              </div>
            </div>
            <div class="adm-cc-quickbar">
              <label class="adm-inline-price">
                <span>السعر (${cur}):</span>
                <input type="number" value="${Number(ad.price) || 0}" data-quick-addon-price="${idx}" min="0" aria-label="سعر ${esc(ad.title)}">
              </label>
              <label class="adm-switch-mini">
                <input type="checkbox" data-quick-addon-toggle="${idx}" ${ad.enabled !== false ? 'checked' : ''}>
                <span>${ad.enabled !== false ? 'مفعّل' : 'مخفي'}</span>
              </label>
              <div class="adm-cc-btns">
                <button type="button" class="adm-btn-primary-sm" data-open-addon-drawer="${idx}">تعديل</button>
                <button type="button" class="adm-btn-danger-sm" data-delete-addon="${idx}">حذف</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>

      ${linkedProgs.length ? `
        <div class="adm-card" style="margin-top:22px">
          <h3>برامج الكروزات والذهبيات المفعّلة تلقائياً كـ Add-on (${linkedProgs.length})</h3>
          <div class="adm-linked-list">
            ${linkedProgs.map(lp => `<div>✦ <strong>${esc(lp.p.title)}</strong> (${esc(lp.v.title)}) — ${cur}${lp.p.basePrice}</div>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function openAddonDrawer(st, idx, containerSelector) {
    const ad = st.addons?.[idx];
    if (!ad) return;
    const beforeSnap = captureSnapshot();
    openSlideDrawer({
      title: `تعديل إضافة: ${ad.title}`,
      subtitle: ad.category || 'Program Extension',
      bodyHtml: `
        <form id="adm-addon-drawer-form" class="adm-drawer-form">
          <div class="adm-form-grid">
            <label>الاسم * <input type="text" name="title" value="${esc(ad.title)}" required autofocus></label>
            <label>النوع
              <select name="type">
                <option value="program-extension" ${ad.type === 'program-extension' ? 'selected' : ''}>برنامج إضافي (Extension)</option>
                <option value="excursion" ${ad.type === 'excursion' ? 'selected' : ''}>رحلة سياحية (Excursion)</option>
                <option value="service" ${ad.type === 'service' ? 'selected' : ''}>خدمة VIP / انتقال</option>
              </select>
            </label>
            <label>التصنيف <input type="text" name="category" value="${esc(ad.category)}"></label>
            <label>المدة <input type="text" name="duration" value="${esc(ad.duration)}"></label>
            <label>السعر (USD) <input type="number" name="price" value="${ad.price}" min="0" required></label>
            <label>طريقة الحساب
              <select name="priceUnit">
                <option value="per person" ${ad.priceUnit === 'per person' ? 'selected' : ''}>لكل فرد (per person)</option>
                <option value="per booking" ${ad.priceUnit === 'per booking' ? 'selected' : ''}>لكل حجز (per booking)</option>
              </select>
            </label>
            <div class="full-col">${mediaFieldHtml('image', 'صورة الإضافة', ad.image, false)}</div>
            <label class="full-col">الوصف <textarea name="summary" rows="3">${esc(ad.summary)}</textarea></label>
          </div>
          <div class="adm-toggles-row" style="margin-top:14px">
            <label class="adm-switch"><input type="checkbox" name="enabled" ${ad.enabled !== false ? 'checked' : ''}><span>مفعّل داخل نماذج البرامج</span></label>
            <label class="adm-switch"><input type="checkbox" name="showOnHome" ${ad.showOnHome ? 'checked' : ''}><span>إظهار في الصفحة الرئيسية</span></label>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button>
        <button type="submit" form="adm-addon-drawer-form" class="adm-btn-gold">حفظ الإضافة ✓</button>
      `,
      onOpen: (dlg) => {
        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-addon-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          st.addons[idx] = {
            ...ad,
            title: fd.get('title'),
            type: fd.get('type'),
            category: fd.get('category'),
            duration: fd.get('duration'),
            price: Number(fd.get('price')) || 0,
            priceUnit: fd.get('priceUnit'),
            image: fd.get('image'),
            summary: fd.get('summary'),
            enabled: fd.get('enabled') === 'on',
            showOnHome: fd.get('showOnHome') === 'on'
          };
          dlg.close();
          await saveAndRefresh(containerSelector, `تم تحديث "${st.addons[idx].title}"`, beforeSnap);
        });
      }
    });
  }

  // ==================== FAQS MANAGER TAB (NEW!) ====================
  function renderFaqsTab(st) {
    const faqs = st.faqs || [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = faqs.map((f, idx) => ({ f, idx })).filter(({ f }) => {
      if (faqScopeFilter !== 'all-filter' && faqScopeFilter !== 'all') {
        if (f.scope !== faqScopeFilter) return false;
      }
      if (!q) return true;
      return `${f.question} ${f.answer} ${f.scope}`.toLowerCase().includes(q);
    });

    const scopeName = (code) => (FAQ_SCOPES.find(s => s[0] === code)?.[1]) || code || 'عام';

    return `
      <div class="adm-section-head">
        <div>
          <h2>إدارة الأسئلة الشائعة — FAQ (${faqs.length})</h2>
          <p>تظهر هذه الأسئلة تلقائياً أسفل كل صفحة في الموقع حسب النطاق المحدد (صفحة محددة أو كل الصفحات).</p>
        </div>
        <button type="button" class="adm-btn-gold" id="btn-add-faq">+ إضافة سؤال جديد</button>
      </div>

      <div class="adm-toolbar">
        <div class="adm-filter-chips">
          <button type="button" class="adm-chip ${faqScopeFilter === 'all' ? 'active' : ''}" data-faq-scope-filter="all">الكل (${faqs.length})</button>
          ${FAQ_SCOPES.map(([code, lbl]) => `
            <button type="button" class="adm-chip ${faqScopeFilter === code && faqScopeFilter !== 'all' ? 'active' : ''}" data-faq-scope-filter="${code}">${esc(lbl.split('(')[0].trim())}</button>
          `).join('')}
        </div>
        <div class="adm-search-box">
          <input type="search" id="adm-global-search" value="${esc(searchQuery)}" placeholder="🔍 ابحث في الأسئلة أو الإجابات..." aria-label="بحث في الأسئلة الشائعة">
        </div>
      </div>

      <div class="adm-faq-admin-list">
        ${!filtered.length ? '<div class="adm-empty">لا توجد أسئلة مطابقة. اضغط "+ إضافة سؤال جديد" للبدء.</div>' : filtered.map(({ f, idx }) => `
          <article class="adm-faq-row ${f.enabled === false ? 'is-off' : ''}">
            <div class="adm-faq-row-main">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                <span class="pill home">${esc(scopeName(f.scope))}</span>
                <em class="pill ${f.enabled !== false ? 'on' : 'off'}">${f.enabled !== false ? 'ظاهر بالموقع' : 'مخفي'}</em>
              </div>
              <h4>${esc(f.question)}</h4>
              <p>${esc(f.answer)}</p>
            </div>
            <div class="adm-faq-row-actions">
              <button type="button" class="adm-btn-outline-sm" data-move-faq="${idx}:-1" title="تحريك لأعلى">↑</button>
              <button type="button" class="adm-btn-outline-sm" data-move-faq="${idx}:1" title="تحريك لأسفل">↓</button>
              <label class="adm-switch-mini">
                <input type="checkbox" data-quick-faq-toggle="${idx}" ${f.enabled !== false ? 'checked' : ''}>
                <span>مفعّل</span>
              </label>
              <button type="button" class="adm-btn-primary-sm" data-open-faq-drawer="${idx}">تعديل</button>
              <button type="button" class="adm-btn-danger-sm" data-delete-faq="${idx}">حذف</button>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function openFaqDrawer(st, idx, containerSelector, defaultScope = null) {
    const isNew = idx === null || idx === undefined;
    const beforeSnap = captureSnapshot();
    const item = isNew
      ? { id: 'faq-' + Date.now(), scope: defaultScope || 'all', question: '', answer: '', enabled: true }
      : st.faqs[idx];
    if (!item) return;

    const forkToPageScope = !isNew && defaultScope && defaultScope !== 'all' && item.scope !== defaultScope;
    const preferredScope = forkToPageScope ? defaultScope : (item.scope || defaultScope || 'all');
    const hasCustomScopeOpt = Boolean(preferredScope && !FAQ_SCOPES.some(([code]) => code === preferredScope));
    const scopeOptionsHtml = [
      hasCustomScopeOpt
        ? `<option value="${esc(preferredScope)}" selected>${forkToPageScope ? `هذه الصفحة فقط (${esc(preferredScope)}) — نسخة مخصصة دون التأثير على باقي الصفحات` : `هذه الصفحة فقط (${esc(preferredScope)})`}</option>`
        : '',
      ...FAQ_SCOPES.map(([code, lbl]) => `<option value="${code}" ${preferredScope === code ? 'selected' : ''}>${esc(lbl)}</option>`)
    ].join('');

    openSlideDrawer({
      title: isNew ? 'إضافة سؤال شائع جديد' : (forkToPageScope ? 'تخصيص السؤال لهذه الصفحة فقط' : 'تعديل السؤال والإجابة'),
      subtitle: forkToPageScope ? `لن يتأثر باقي الموقع — الحفظ سيتم لصفحة: ${defaultScope}` : 'يظهر تلقائياً في أسفل صفحات الموقع',
      bodyHtml: `
        <form id="adm-faq-drawer-form" class="adm-drawer-form">
          <div class="adm-form-grid">
            <label class="full-col">نطاق الظهور (الصفحة المستهدفة)
              <select name="scope">
                ${scopeOptionsHtml}
              </select>
            </label>
            <label class="full-col">نص السؤال (English or Arabic) *
              <input type="text" name="question" value="${esc(item.question)}" required autofocus placeholder="e.g. What is included in my Nile Cruise?">
            </label>
            <label class="full-col">الإجابة التفصيلية *
              <textarea name="answer" rows="5" required placeholder="اكتب إجابة واضحة ومفيدة للعميل الأجنبي...">${esc(item.answer)}</textarea>
            </label>
          </div>
          <label class="adm-switch" style="margin-top:12px">
            <input type="checkbox" name="enabled" ${item.enabled !== false ? 'checked' : ''}>
            <span>إظهار السؤال للزوار على الموقع</span>
          </label>
        </form>
      `,
      footerHtml: `
        <button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button>
        <button type="submit" form="adm-faq-drawer-form" class="adm-btn-gold">${isNew ? 'إضافة السؤال ✓' : 'حفظ التعديلات ✓'}</button>
      `,
      onOpen: (dlg) => {
        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-faq-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const nextScope = String(fd.get('scope') || 'all');
          const createCustomCopy = forkToPageScope && nextScope === defaultScope;
          const updated = {
            id: createCustomCopy ? ('faq-' + Date.now()) : item.id,
            scope: nextScope,
            question: fd.get('question'),
            answer: fd.get('answer'),
            enabled: fd.get('enabled') === 'on'
          };
          if (!Array.isArray(st.faqs)) st.faqs = [];
          if (isNew || createCustomCopy) st.faqs.unshift(updated);
          else st.faqs[idx] = updated;
          dlg.close();
          await saveAndRefresh(containerSelector, createCustomCopy ? 'تم حفظ نسخة مخصصة لهذه الصفحة فقط ✓' : (isNew ? 'تم إضافة السؤال بنجاح' : 'تم حفظ تعديل السؤال'), beforeSnap);
        });
      }
    });
  }

  // ==================== CUSTOM PAGES BUILDER TAB ====================
  const PAGE_BLOCK_TYPES_META = [
    ['text-image', '🖼 نص + صورة أو فيديو جانبي (Text & Media)'],
    ['cards-grid', '📦 شبكة كروت ومميزات (3 Columns Cards)'],
    ['highlights', '✦ نقاط بارزة مرقمة (01 / 02 / 03 Highlights)'],
    ['editorial', '📜 مقال وعنوان عريض (Editorial Story)'],
    ['cruise-itinerary', '🗓 جدول أيام برنامج إبحار كروز (Cruise Itinerary)'],
    ['cruise-pricing', '💲 بطاقات أسعار وكبائن كروز (Cruise Pricing & Cabins)'],
    ['programs-showcase', '🚢 عرض كروزات وبرامج مختارة (Cruises Showcase)'],
    ['addons-showcase', '🏛 عرض المزارات السياحية مع المرشد (Sightseeing Showcase)'],
    ['faq', '❓ أسئلة شائعة مخصصة للصفحة (FAQ Accordion)'],
    ['cta-banner', '🔘 بنر دعوة للحجز مع زر (CTA Banner)']
  ];

  function ensureCustomPageCruiseDefaults(pg) {
    if (!pg || typeof pg !== 'object') return pg;
    if (!pg.pageType) pg.pageType = 'standard';
    if (!pg.tier) pg.tier = 'Luxury';
    if (!pg.nights) pg.nights = 4;
    if (!pg.duration) pg.duration = `${Number(pg.nights) + 1} Days / ${Number(pg.nights)} Nights`;
    if (!pg.route) pg.route = 'Luxor → Esna → Edfu → Kom Ombo → Aswan';
    if (!pg.departureDays) pg.departureDays = 'Every Monday & Saturday (or Private Daily)';
    if (!pg.basePrice) pg.basePrice = 890;
    if (!pg.heroVideo) pg.heroVideo = 'assets/videos/hero-cruise-1.mp4';
    if (!pg.summary) {
      pg.summary = pg.heroSub || 'Sail the timeless Nile in 5-star comfort with a licensed private Egyptologist guide, full-board gourmet dining, panoramic sun deck pool and curated shore excursions between Luxor and Aswan.';
    }
    if (!Array.isArray(pg.facilities) || !pg.facilities.length) {
      pg.facilities = [...(CMS.DEFAULT_FACILITIES || [
        'Panoramic Sun Deck & Swimming Pool with Jacuzzi',
        'Full-Board Main Dining Restaurant & Lounge Bar',
        'Panoramic River-View Suites & Deluxe Cabins',
        'Private Licensed Egyptologist Tour Guide Onboard',
        'Spa, Massage & Fitness Recreation Center',
        'Complimentary Wi-Fi & 24-Hour Reception Concierge'
      ])];
    }
    if (!Array.isArray(pg.itinerary) || !pg.itinerary.length) {
      pg.itinerary = [
        { day: 'Day 1', stop: 'Luxor East Bank', title: 'Arrival in Luxor — Embarkation & Karnak + Luxor Temples', desc: 'VIP meet & assist at Luxor Airport or station, private transfer to your Nile cruise for check-in and lunch onboard, followed by a guided afternoon visit to Karnak Temple and Luxor Temple.', meals: 'Lunch · Dinner' },
        { day: 'Day 2', stop: 'Luxor West Bank & Edfu', title: 'Valley of the Kings, Hatshepsut Temple & Sailing across Esna Lock', desc: 'Explore the royal tombs of the Valley of the Kings, Temple of Queen Hatshepsut and Colossi of Memnon with your Egyptologist guide, then return for lunch as the cruise sets sail south across Esna Lock.', meals: 'Breakfast · Lunch · Dinner' },
        { day: 'Day 3', stop: 'Edfu & Kom Ombo', title: 'Temple of Horus in Edfu & Double Temple of Kom Ombo', desc: 'Morning guided visit to the remarkably preserved Temple of Horus at Edfu, followed by scenic Nile sailing to Kom Ombo to visit the twin temple overlooking the river before continuing to Aswan.', meals: 'Breakfast · Lunch · Dinner' },
        { day: 'Day 4', stop: 'Aswan Monuments', title: 'Aswan High Dam, Island Temple of Philae & Disembarkation', desc: 'Discover Aswan with visits to the High Dam and a motorboat ride to Philae Temple of Isis, with optional Abu Simbel or Nubian Village extensions and private departure transfer.', meals: 'Breakfast' }
      ];
    }
    if (!Array.isArray(pg.routeStops) || !pg.routeStops.length) {
      pg.routeStops = pg.itinerary.map((it, idx) => ({
        stop: it.stop || `Stop ${idx + 1}`,
        day: it.day || `Day ${idx + 1}`
      }));
    }
    if (!Array.isArray(pg.included) || !pg.included.length) {
      pg.included = [
        'Meet & assist upon arrival & departure with private air-conditioned transfers',
        `Full-board 5-star accommodation aboard ${pg.title || 'the Nile Cruise'}`,
        'Private licensed Egyptologist tour guide in your preferred language',
        'All monument & temple entrance tickets mentioned in the itinerary',
        'Complimentary mineral water during all guided shore excursions',
        'All service charges & local taxes included'
      ];
    }
    if (!Array.isArray(pg.excluded) || !pg.excluded.length) {
      pg.excluded = [
        'International airfare',
        'Optional sightseeing excursions (can be ticked & added directly on this page)',
        'Personal expenses, beverages & crew tipping'
      ];
    }
    if (!Array.isArray(pg.cabins) || !pg.cabins.length) {
      const bp = Number(pg.basePrice) || 890;
      pg.cabins = [
        { id: 'triple-cabin', name: 'Triple Cabin (3 Guests Sharing)', priceDelta: -25, desc: 'Spacious panoramic cabin configured for 3 travellers.' },
        { id: 'double-cabin', name: 'Double Cabin (Most Popular)', priceDelta: 0, desc: 'Panoramic river-view cabin for 2 guests sharing on full-board basis.' },
        { id: 'single-cabin', name: 'Single Cabin (Private Sole Use)', priceDelta: Math.round(bp * 0.65), desc: 'Private sole-occupancy river-view cabin.' },
        { id: 'royal-suite', name: 'Royal Panoramic Suite', priceDelta: 420, desc: 'Upper deck luxury suite with lounge area & VIP amenities.' }
      ];
    }
    if (!pg.cruiseSections || typeof pg.cruiseSections !== 'object') {
      pg.cruiseSections = {
        subnav: true,
        highlights: true,
        itinerary: true,
        facilities: true,
        sightseeing: true,
        pricing: true,
        included: true,
        policy: true,
        booking: true
      };
    }
    return pg;
  }

  function buildNewPageBlockByType(type = 'text-image') {
    switch (type) {
      case 'cards-grid':
        return { type: 'cards-grid', eyebrow: 'KEY HIGHLIGHTS', heading: 'Why Travellers Love This Experience', items: [
          { title: 'Private Egyptologist Guide', desc: 'Explore every temple and monument at your own unhurried pace.' },
          { title: 'Panoramic River Comfort', desc: 'Handpicked cabins, fine dining and attentive onboard hospitality.' },
          { title: 'Tailored Extensions', desc: 'Combine seamlessly with Cairo, Abu Simbel, Red Sea or Nubia.' }
        ]};
      case 'highlights':
        return { type: 'highlights', eyebrow: 'SIGNATURE TOUCHES', heading: 'What makes this <em>special.</em>', items: [
          { num: '01', title: 'Curated Pacing', text: 'Designed so you experience more of the Nile without feeling rushed.' },
          { num: '02', title: 'Authentic Encounters', text: 'Private shore visits and cultural moments along the river.' },
          { num: '03', title: 'Seamless Concierge Care', text: '24/7 support from arrival to departure.' }
        ]};
      case 'editorial':
        return { type: 'editorial', eyebrow: 'THE NILETRAILS PERSPECTIVE', heading: 'A journey shaped <em>around you.</em>', body: 'Every voyage along the Nile tells a story. Share your preferred dates and interests, and our specialists will tailor every detail.', ctaText: 'Plan Your Journey', ctaUrl: 'plan-your-journey' };
      case 'cruise-itinerary':
        return { type: 'cruise-itinerary', eyebrow: 'SAILING ITINERARY', heading: 'Day-by-Day <em>Nile Program</em>', items: [
          { title: 'Day 1 — Luxor Embarkation, Karnak & Luxor Temples', desc: 'Board your vessel in Luxor with lunch onboard and guided East Bank temple visits.' },
          { title: 'Day 2 — Valley of the Kings, Hatshepsut & Sail to Edfu', desc: 'Morning West Bank royal tombs tour followed by scenic afternoon Nile sailing.' },
          { title: 'Day 3 — Edfu Temple, Kom Ombo & Sail to Aswan', desc: 'Guided visits to Horus Temple at Edfu and Sobek Temple at Kom Ombo.' },
          { title: 'Day 4 — Aswan High Dam, Philae Temple & Departure', desc: 'Explore Philae Island Temple and High Dam before check-out.' }
        ]};
      case 'cruise-pricing':
        return { type: 'cruise-pricing', eyebrow: 'RATES & CABIN TIERS', heading: 'Transparent Seasonal <em>Pricing</em>', items: [
          { title: 'Triple Cabin — From $840 / person', desc: '3 guests sharing · Full-board dining & guided sightseeing included' },
          { title: 'Double Cabin (Most Popular) — From $890 / person', desc: '2 guests sharing · Panoramic river view & full-board package' },
          { title: 'Single Cabin / Royal Suite — From $1,310 / person', desc: 'Private sole occupancy or upper-deck panoramic suite upgrade' }
        ]};
      case 'programs-showcase':
        return { type: 'programs-showcase', eyebrow: 'FEATURED CRUISES & PROGRAMS', heading: 'Curated <em>Sailing Programs.</em>', sub: 'Compare our handpicked 3, 4 & 7-night Nile cruises and dahabiyas.' };
      case 'addons-showcase':
        return { type: 'addons-showcase', eyebrow: 'SIGHTSEEING WITH TOUR GUIDE', heading: 'Customize with <em>Guided Monuments.</em>', sub: 'Attach any guided excursion between Luxor, Aswan and Abu Simbel.' };
      case 'faq':
        return { type: 'faq', eyebrow: 'FREQUENTLY ASKED QUESTIONS', heading: 'Good to <em>know.</em>', items: [
          { q: 'Are private Egyptologist guides and entrance fees included?', a: 'Yes, all guided tours in your selected program include a licensed private Egyptologist, private transfers and official monument tickets.' },
          { q: 'Can we customize the duration or add extra sightseeing tours?', a: 'Absolutely. You can tick any extra sightseeing tour or extension directly on the page.' }
        ]};
      case 'cta-banner':
        return { type: 'cta-banner', heading: 'Ready to Sail With Us?', body: 'Speak with our Egypt travel designers to reserve your preferred dates and cabin.', btnText: 'Plan Your Journey', btnUrl: 'plan-your-journey' };
      default:
        return { type: 'text-image', eyebrow: 'FEATURED SECTION', heading: 'Thoughtful Nile Discovery', body: 'Write details about this experience, itinerary highlight or onboard feature here.', image: 'assets/egypt-temple.webp' };
    }
  }

  function renderPagesTab(st) {
    const pages = st.customPages || [];
    if (!editingPageId || !pages.some(pg => pg.id === editingPageId)) {
      editingPageId = pages[0]?.id;
    }
    const pg = pages.find(x => x.id === editingPageId);
    if (pg && pg.pageType === 'cruise') ensureCustomPageCruiseDefaults(pg);
    const isCruisePage = pg?.pageType === 'cruise';
    const cs = pg?.cruiseSections || {};

    return `
      <div class="adm-section-head">
        <div>
          <h2>إدارة وبناء الصفحات (عادية أو صفحات كروز)</h2>
          <p>أنشئ صفحات عادية (محتوى وبلوكات مرنة) أو صفحات كروز متكاملة (مع جدول الأيام، الكبائن، الأسعار، المزارات ونموذج الحجز) وحوّل نوع أي صفحة بضغطة زر.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="adm-btn-outline" id="btn-add-custom-page">📄 + إنشاء صفحة عادية</button>
          <button type="button" class="adm-btn-gold" id="btn-add-cruise-page">🚢 + إنشاء صفحة كروز</button>
        </div>
      </div>

      <div class="adm-split-workspace">
        <aside class="adm-vessel-list">
          <div class="adm-list-header">الصفحات (${pages.length})</div>
          ${!pages.length ? '<p class="muted" style="padding:16px">لا توجد صفحات بعد.</p>' : pages.map(item => `
            <div class="adm-vessel-item ${item.id === pg?.id ? 'active' : ''}" data-select-page="${esc(item.id)}">
              ${renderMediaThumbHtml(item.heroImage, 'assets/egypt-temple.webp', 'adm-cc-thumb')}
              <div style="min-width:0;flex:1">
                <strong>${esc(item.title)}</strong>
                <span dir="ltr">/page/${esc(item.slug)}</span>
                <div class="adm-item-badges">
                  <em class="pill ${item.pageType === 'cruise' ? 'home' : 'on'}">${item.pageType === 'cruise' ? '🚢 صفحة كروز' : '📄 صفحة عادية'}</em>
                  <em class="pill ${item.enabled !== false ? 'on' : 'off'}">${item.enabled !== false ? 'مفعّلة' : 'مخفية'}</em>
                  ${item.showOnHome ? '<em class="pill home">بالرئيسية</em>' : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </aside>

        <div>
          ${pg ? `
            <form id="adm-page-form" data-page-id="${esc(pg.id)}" class="adm-card">
              <div class="adm-card-head">
                <div>
                  <h3>تحرير: ${esc(pg.title)}</h3>
                  <small style="color:#64748b">${isCruisePage ? '🚢 نوع الصفحة الحالي: صفحة كروز وبرنامج إبحار وحجز' : '📄 نوع الصفحة الحالي: صفحة محتوى عادية وبلوكات مرنة'}</small>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <a href="#/page/${esc(pg.slug)}" target="_blank" class="adm-btn-outline-sm">معاينة الصفحة ↗</a>
                  <button type="submit" class="adm-btn-gold">حفظ الصفحة ✓</button>
                </div>
              </div>

              <!-- PAGE TYPE SELECTOR (NORMAL PAGE vs CRUISE PAGE) -->
              <div class="adm-page-type-box" style="margin:0 0 18px;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px">
                <span class="adm-field-lbl" style="display:block;margin-bottom:10px;font-weight:800;color:#0d2a3a">1. اختر نوع الصفحة (Page Type) — يمكنك التبديل في أي وقت:</span>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">
                  <label class="adm-ptype-card ${!isCruisePage ? 'is-active' : ''}" style="display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:10px;border:2px solid ${!isCruisePage ? '#c7a36a' : '#e2e8f0'};background:${!isCruisePage ? '#fffbeb' : '#ffffff'};cursor:pointer">
                    <input type="radio" name="pageType" value="standard" ${!isCruisePage ? 'checked' : ''} data-page-type-radio style="margin-top:4px">
                    <div>
                      <strong style="display:block;color:#0d2a3a">📄 صفحة عادية (Standard Page)</strong>
                      <small style="color:#64748b;line-height:1.5">مناسبة للصفحات التعريفية، العروض، المقالات، وتصميم الأقسام والبلوكات الحرة.</small>
                    </div>
                  </label>
                  <label class="adm-ptype-card ${isCruisePage ? 'is-active' : ''}" style="display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:10px;border:2px solid ${isCruisePage ? '#c7a36a' : '#e2e8f0'};background:${isCruisePage ? '#fffbeb' : '#ffffff'};cursor:pointer">
                    <input type="radio" name="pageType" value="cruise" ${isCruisePage ? 'checked' : ''} data-page-type-radio style="margin-top:4px">
                    <div>
                      <strong style="display:block;color:#0d2a3a">🚢 صفحة كروز (Cruise Page)</strong>
                      <small style="color:#64748b;line-height:1.5">صفحة كروز متكاملة تشمل جدول الأيام، خريطة المسار، المرافق، الأسعار الموسمية، الكبائن، المزارات ونموذج الحجز الفوري.</small>
                    </div>
                  </label>
                </div>
              </div>

              <div class="adm-form-grid">
                <label>عنوان الصفحة * <input type="text" name="title" value="${esc(pg.title)}" required></label>
                <label>الرابط المختصر (Slug) <input type="text" name="slug" value="${esc(pg.slug)}" required dir="ltr"></label>
                <label>العنوان الصغير (Eyebrow) <input type="text" name="heroEyebrow" value="${esc(pg.heroEyebrow || pg.eyebrow || '')}"></label>
                <label>مكان القائمة العلوية
                  <select name="navParent">
                    <option value="nile-cruises" ${pg.navParent === 'nile-cruises' ? 'selected' : ''}>ضمن Nile Cruises</option>
                    <option value="dahabiyas" ${pg.navParent === 'dahabiyas' ? 'selected' : ''}>ضمن Dahabiyas</option>
                    <option value="beyond-the-nile" ${pg.navParent === 'beyond-the-nile' ? 'selected' : ''}>ضمن Beyond the Nile</option>
                    <option value="journeys" ${pg.navParent === 'journeys' ? 'selected' : ''}>ضمن Journeys</option>
                    <option value="about" ${pg.navParent === 'about' ? 'selected' : ''}>ضمن About</option>
                    <option value="top" ${pg.navParent === 'top' ? 'selected' : ''}>رابط رئيسي بالهيدر</option>
                  </select>
                </label>
                <div class="full-col">${mediaFieldHtml('heroImage', 'صورة الغلاف (أو فيديو الخلفية)', pg.heroImage, false)}</div>
                <label class="full-col">وصف الصفحة الرئيسي <textarea name="heroSub" rows="2">${esc(pg.heroSub || pg.subtitle || '')}</textarea></label>
              </div>

              ${isCruisePage ? `
                <hr class="adm-sep">
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:16px">
                  <h4 style="margin:0 0 12px;color:#0d2a3a">🚢 إعدادات صفحة الكروز وبرنامج الإبحار (Cruise Page Options)</h4>
                  <div class="adm-form-grid">
                    <label>الفئة (Tier)
                      <select name="tier">
                        <option value="Luxury" ${pg.tier === 'Luxury' ? 'selected' : ''}>Luxury / فاخرة</option>
                        <option value="Deluxe" ${pg.tier === 'Deluxe' ? 'selected' : ''}>Deluxe / ديلوكس</option>
                        <option value="Standard" ${(pg.tier === 'Standard' || pg.tier === 'Superior') ? 'selected' : ''}>Standard / قياسية</option>
                        <option value="Private" ${pg.tier === 'Private' ? 'selected' : ''}>Private / خاصة</option>
                      </select>
                    </label>
                    <label>عدد الليالي <input type="number" name="nights" value="${Number(pg.nights) || 4}" min="1"></label>
                    <label>نص المدة (Duration) <input type="text" name="duration" value="${esc(pg.duration || '5 Days / 4 Nights')}"></label>
                    <label>السعر الأساسي للفرد ($) <input type="number" name="basePrice" value="${Number(pg.basePrice) || 890}" min="1"></label>
                    <label>خط الإبحار (Route) <input type="text" name="route" value="${esc(pg.route || 'Luxor → Aswan')}"></label>
                    <label>مواعيد الإبحار (Departure Days) <input type="text" name="departureDays" value="${esc(pg.departureDays || 'Weekly & Private Departures')}"></label>
                    <div class="full-col">${mediaFieldHtml('heroVideo', 'فيديو الهيرو التلقائي الصامت لصفحة الكروز', pg.heroVideo || 'assets/videos/hero-cruise-1.mp4', true)}</div>
                    <label class="full-col">ملخص ونبذة عن الكروز (Overview Summary) <textarea name="summary" rows="3">${esc(pg.summary || '')}</textarea></label>
                  </div>
                  <div style="margin-top:12px">
                    <strong style="display:block;font-size:12px;color:#334155;margin-bottom:8px">إظهار / إخفاء أقسام الكروز في الصفحة:</strong>
                    <div class="adm-toggles-row" style="flex-wrap:wrap;gap:12px">
                      <label class="adm-switch"><input type="checkbox" name="cs_subnav" ${cs.subnav !== false ? 'checked' : ''}><span>شريط أقسام الكروز</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_highlights" ${cs.highlights !== false ? 'checked' : ''}><span>الـ 4 مميزات</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_itinerary" ${cs.itinerary !== false ? 'checked' : ''}><span>جدول الأيام وخريطة المسار</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_facilities" ${cs.facilities !== false ? 'checked' : ''}><span>مرافق الكروز</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_sightseeing" ${cs.sightseeing !== false ? 'checked' : ''}><span>المزارات السياحية</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_pricing" ${cs.pricing !== false ? 'checked' : ''}><span>الأسعار والكبائن</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_included" ${cs.included !== false ? 'checked' : ''}><span>المشمول وغير المشمول</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_policy" ${cs.policy !== false ? 'checked' : ''}><span>سياسة الأسعار والأطفال</span></label>
                      <label class="adm-switch"><input type="checkbox" name="cs_booking" ${cs.booking !== false ? 'checked' : ''}><span>نموذج الحجز وحاسبة السعر</span></label>
                    </div>
                  </div>
                </div>
              ` : ''}

              <div class="adm-toggles-row">
                <label class="adm-switch"><input type="checkbox" name="enabled" ${pg.enabled !== false ? 'checked' : ''}><span>نشر الصفحة</span></label>
                <label class="adm-switch"><input type="checkbox" name="showInNavbar" ${pg.showInNavbar ? 'checked' : ''}><span>إظهار في القائمة</span></label>
                <label class="adm-switch"><input type="checkbox" name="showOnHome" ${pg.showOnHome ? 'checked' : ''}><span>إظهار في الرئيسية</span></label>
                <label class="adm-switch"><input type="checkbox" name="showInFooter" ${pg.showInFooter ? 'checked' : ''}><span>إظهار في الفوتر</span></label>
                <button type="button" class="adm-btn-danger-sm" data-delete-page="${esc(pg.id)}">حذف الصفحة</button>
              </div>

              <hr class="adm-sep">
              <div class="adm-card-head" style="border:0;padding-bottom:8px">
                <h3>البلوكات والأقسام الإضافية (${(pg.blocks || []).length})</h3>
                <div class="adm-add-block-bar">
                  <select id="new-block-type">
                    ${PAGE_BLOCK_TYPES_META.map(([val, lbl]) => `<option value="${val}">${esc(lbl)}</option>`).join('')}
                  </select>
                  <button type="button" class="adm-btn-primary" id="btn-add-page-block" data-page-id="${esc(pg.id)}">+ إضافة بلوك</button>
                </div>
              </div>

              <div class="adm-blocks-list">
                ${(pg.blocks || []).map((blk, bIdx) => {
                  const hasItemsList = ['cards-grid', 'highlights', 'cruise-itinerary', 'cruise-pricing', 'faq'].includes(blk.type);
                  const itemsText = (blk.items || []).map(it => {
                    if (blk.type === 'faq') return `${it.q || it.title || ''} | ${it.a || it.desc || ''}`;
                    return `${it.title || it.q || ''} | ${it.desc || it.text || it.a || ''}`;
                  }).join('\n');
                  return `
                  <div class="adm-block-card" data-block-index="${bIdx}">
                    <div class="adm-block-head">
                      <strong>بلوك #${bIdx + 1} (${esc(blk.type)})</strong>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="adm-btn-outline-sm" data-move-block="${bIdx}:-1">↑</button>
                        <button type="button" class="adm-btn-outline-sm" data-move-block="${bIdx}:1">↓</button>
                        <button type="button" class="adm-btn-danger-sm" data-delete-block="${bIdx}">حذف</button>
                      </div>
                    </div>
                    <input type="hidden" name="blk_type_${bIdx}" value="${esc(blk.type)}">
                    <div class="adm-form-grid">
                      <label>العنوان <input type="text" name="blk_heading_${bIdx}" value="${esc(blk.heading || '')}"></label>
                      <label>العنوان الفرعي (Eyebrow) <input type="text" name="blk_eyebrow_${bIdx}" value="${esc(blk.eyebrow || '')}"></label>
                      ${blk.type === 'text-image' ? `<div class="full-col">${mediaFieldHtml(`blk_image_${bIdx}`, 'صورة أو فيديو البلوك', blk.image || '', false)}</div>` : ''}
                      ${!hasItemsList ? `<label class="full-col">المحتوى / الوصف <textarea name="blk_body_${bIdx}" rows="3">${esc(blk.body || blk.sub || '')}</textarea></label>` : ''}
                      ${(blk.type === 'cta-banner' || blk.type === 'editorial') ? `
                        <label>نص الزر <input type="text" name="blk_btnText_${bIdx}" value="${esc(blk.btnText || blk.ctaText || '')}"></label>
                        <label>الرابط <input type="text" name="blk_btnUrl_${bIdx}" value="${esc(blk.btnUrl || blk.ctaUrl || '')}" dir="ltr"></label>
                      ` : ''}
                      ${hasItemsList ? `
                        <label class="full-col">${blk.type === 'faq' ? 'الأسئلة والإجابات (السؤال | الإجابة في كل سطر)' : 'العناصر (العنوان | الوصف في كل سطر)'}
                          <textarea name="blk_items_${bIdx}" rows="4">${esc(itemsText)}</textarea>
                        </label>
                      ` : ''}
                    </div>
                  </div>
                `;}).join('')}
              </div>
            </form>
          ` : '<div class="adm-empty">أنشئ صفحة جديدة للبدء.</div>'}
        </div>
      </div>
    `;
  }

  const EDIT_MODE_KEY = 'nt_live_edit_mode';
  const EDIT_SUBMODE_KEY = 'nt_live_submode';
  const PREVIEW_DEVICE_KEY = 'nt_live_preview_device';
  const STATIC_PAGE_LABELS = {
    'our-story': 'قصتنا (Our Story)',
    'why-niletrails': 'لماذا NileTrails',
    'our-team': 'فريق العمل (Our Team)',
    'why-dahabiya': 'لماذا الإبحار بالذهبية (Why Dahabiya)',
    'travel-information': 'معلومات السفر (Travel Information)',
    'contact': 'صفحة اتصل بنا (Contact Us)',
    'privacy-policy': 'سياسة الخصوصية (Privacy Policy)',
    'terms-and-conditions': 'الشروط والأحكام (Terms & Conditions)'
  };

  function isEditMode() {
    if (!CMS.isAuthenticated()) return false;
    try { return sessionStorage.getItem(EDIT_MODE_KEY) === '1'; } catch { return false; }
  }

  function setEditMode(enabled) {
    const val = Boolean(enabled) && CMS.isAuthenticated();
    try { sessionStorage.setItem(EDIT_MODE_KEY, val ? '1' : '0'); } catch {}
  }

  function getSubMode() {
    try {
      const m = sessionStorage.getItem(EDIT_SUBMODE_KEY);
      return m === 'browse' || m === 'elements' ? m : 'select';
    } catch { return 'select'; }
  }

  function setSubMode(mode) {
    try {
      const next = mode === 'browse' || mode === 'elements' ? mode : 'select';
      sessionStorage.setItem(EDIT_SUBMODE_KEY, next);
    } catch {}
  }

  function getPreviewDevice() {
    try {
      const v = sessionStorage.getItem(PREVIEW_DEVICE_KEY);
      return v === 'mobile' || v === 'tablet' ? v : 'desktop';
    } catch { return 'desktop'; }
  }

  function setPreviewDevice(dev) {
    try { sessionStorage.setItem(PREVIEW_DEVICE_KEY, dev === 'mobile' || dev === 'tablet' ? dev : 'desktop'); } catch {}
  }

  function buildDefaultProgram(target, overrides = {}) {
    const isDah = target?.kind === 'dahabiya';
    const pid = (target?.id || 'vessel') + '-prog-' + Date.now();
    return {
      id: pid,
      slug: 'custom-program-' + Math.floor(100 + Math.random() * 900),
      tabLabel: '4 Nights',
      tabSub: 'Luxor → Aswan',
      title: '5 Days / 4 Nights — Luxor to Aswan Program',
      nights: 4,
      duration: '5 Days / 4 Nights',
      route: 'Luxor → Esna → Edfu → Kom Ombo → Aswan',
      basePrice: Number(target?.basePrice) || 890,
      canBeAddonForOthers: true,
      heroVideo: target?.heroVideo || (isDah ? 'assets/videos/hero-dahabiya-1.mp4' : 'assets/videos/hero-cruise-1.mp4'),
      summary: 'Full-board sailing program with private Egyptologist tour guide.',
      facilities: [...(CMS.DEFAULT_FACILITIES || [])],
      allowedAddonIds: ['ALL'],
      pricingSeasons: { summer: { triple: 850, double: 890, single: 1470 }, winter: { triple: 1020, double: 1050, single: 1690 } },
      itinerary: [
        { day: 'Day 1', stop: 'Luxor', title: 'Embarkation & Karnak Temple', desc: 'Check-in & East Bank guided tour.', meals: 'Lunch & Dinner' },
        { day: 'Day 2', stop: 'West Bank', title: 'Valley of the Kings & Sail to Edfu', desc: 'Royal tombs & Hatshepsut Temple.', meals: 'Breakfast, Lunch & Dinner' },
        { day: 'Day 3', stop: 'Kom Ombo', title: 'Edfu & Kom Ombo Temples', desc: 'Sail south toward Aswan.', meals: 'Breakfast, Lunch & Dinner' },
        { day: 'Day 4', stop: 'Aswan', title: 'Philae Temple & Disembarkation', desc: 'Island temple visit & farewell.', meals: 'Breakfast' }
      ],
      cabins: [
        { id: 'triple-cabin', name: 'Triple Cabin', priceDelta: -40, desc: '3 persons sharing' },
        { id: 'double-cabin', name: 'Double Cabin', priceDelta: 0, desc: '2 persons sharing' },
        { id: 'single-cabin', name: 'Single Cabin', priceDelta: 580, desc: 'Private sole use' }
      ],
      included: ['Full-board onboard', 'Licensed Egyptologist guide'],
      excluded: ['International flights', 'Optional sightseeing tours'],
      ...overrides
    };
  }

  function buildDefaultVessel(isDahabiya) {
    const id = (isDahabiya ? 'dahabiya-' : 'cruise-') + Date.now();
    const vessel = {
      id,
      slug: (isDahabiya ? 'new-dahabiya-' : 'new-cruise-') + Math.floor(100 + Math.random() * 900),
      title: isDahabiya ? 'New Boutique Dahabiya' : 'New 5-Star Nile Cruise',
      tier: 'Luxury',
      nights: 4,
      basePrice: 890,
      route: 'Luxor – Aswan',
      image: isDahabiya ? 'assets/nile-sailing.webp' : 'assets/nile-cruise.webp',
      heroVideo: isDahabiya ? 'assets/videos/hero-dahabiya-1.mp4' : 'assets/videos/hero-cruise-1.mp4',
      kind: isDahabiya ? 'dahabiya' : 'cruise',
      sub: 'Newly added Nile vessel ready for customization.',
      facilities: [...(CMS.DEFAULT_FACILITIES || [])],
      enabled: true,
      showOnHome: true,
      programs: []
    };
    vessel.programs.push(buildDefaultProgram(vessel));
    return vessel;
  }

  function buildDefaultSightseeing() {
    return {
      id: 'sight-' + Date.now(),
      slug: 'custom-sightseeing-' + Math.floor(100 + Math.random() * 900),
      location: 'Aswan Nuba',
      title: 'New Guided Sightseeing Excursion',
      highlights: 'Guided visit with licensed private Egyptologist, entry tickets and private transfers.',
      shortDesc: 'Guided visit with licensed private Egyptologist, entry tickets and private transfers.',
      fullOverview: 'Experience this historic Nile monument with your personal licensed Egyptologist guide.',
      duration: '3 Hours',
      price: 55,
      priceUnit: 'per person',
      image: 'assets/egypt-temple.webp',
      enabled: true,
      canAddToJourney: true
    };
  }

  function buildDefaultAddon() {
    return {
      id: 'addon-' + Date.now(),
      title: 'New Program Extension / Add-on',
      type: 'program-extension',
      category: 'Other Program Extension',
      duration: '+2 Days / 1 Night',
      price: 290,
      priceUnit: 'per person',
      summary: 'Extend your Nile cruise seamlessly.',
      image: 'assets/egypt-temple.webp',
      enabled: true,
      showOnHome: false
    };
  }

  function buildDefaultCustomPage(pageType = 'standard') {
    const isCruise = pageType === 'cruise';
    const pg = {
      id: 'page-' + Date.now(),
      slug: (isCruise ? 'custom-nile-cruise-' : 'custom-experience-') + Math.floor(100 + Math.random() * 900),
      pageType: isCruise ? 'cruise' : 'standard',
      title: isCruise ? 'New 5-Star Nile Cruise Program' : 'New Custom Egypt Experience',
      heroEyebrow: isCruise ? '5★ LUXURY NILE CRUISE & PROGRAM' : 'TAILOR-MADE COLLECTION',
      heroSub: isCruise
        ? 'Curated 5-star Nile sailing program between Luxor and Aswan with private Egyptologist guide, full-board dining and customizable sightseeing.'
        : 'Describe your new destination, package, or special seasonal offer here.',
      heroImage: isCruise ? 'assets/nile-cruise.webp' : 'assets/egypt-temple.webp',
      heroVideo: isCruise ? 'assets/videos/hero-cruise-1.mp4' : '',
      enabled: true,
      showOnHome: true,
      showInNavbar: true,
      navParent: isCruise ? 'nile-cruises' : 'beyond-the-nile',
      blocks: isCruise ? [] : [{
        type: 'text-image',
        eyebrow: 'FEATURED EXPERIENCE',
        heading: 'Crafted around your curiosity.',
        body: 'Add custom paragraphs, photos, and call-to-action buttons from the page builder.',
        image: 'assets/nile-sailing.webp'
      }]
    };
    if (isCruise) ensureCustomPageCruiseDefaults(pg);
    return pg;
  }

  function openVesselDrawer(st, vesselId, targetOrCb) {
    const v = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === vesselId);
    if (!v) return;
    const beforeSnap = captureSnapshot();
    const cur = st.settings?.currencySymbol || '$';

    openSlideDrawer({
      title: `تعديل ${v.kind === 'dahabiya' ? 'الذهبية' : 'الكروز'}: ${v.title}`,
      subtitle: `#/${v.kind === 'dahabiya' ? 'dahabiyas' : 'nile-cruises'}/${v.slug}`,
      bodyHtml: `
        <form id="adm-vessel-drawer-form" class="adm-drawer-form">
          <div class="adm-form-grid">
            <label>اسم المركب / الذهبية * <input type="text" name="title" value="${esc(v.title)}" required autofocus></label>
            <label>الفئة (Tier)
              <select name="tier">
                <option value="Luxury" ${v.tier === 'Luxury' ? 'selected' : ''}>Luxury / فاخرة</option>
                <option value="Deluxe" ${v.tier === 'Deluxe' ? 'selected' : ''}>Deluxe / ديلوكس</option>
                <option value="Standard" ${(v.tier === 'Standard' || v.tier === 'Superior') ? 'selected' : ''}>Standard / قياسية</option>
                <option value="Private" ${v.tier === 'Private' ? 'selected' : ''}>Private / خاصة</option>
              </select>
            </label>
            <label>خط الإبحار الرئيسي <input type="text" name="route" value="${esc(v.route)}"></label>
            <label>عدد الليالي المعروض <input type="number" name="nights" value="${v.nights || 4}" min="1"></label>
            <div class="full-col adm-standalone-price-box">
              <div class="adm-spb-head">
                <label style="flex:1;min-width:200px">
                  سعر ${v.kind === 'dahabiya' ? 'الذهبية' : 'الكروز'} الأساسي بدون أي إضافات (${cur}) *
                  <input type="number" name="basePrice" value="${Number(v.basePrice) || Number(v.programs?.[0]?.basePrice) || 890}" min="0" step="1" required>
                </label>
                <label class="adm-switch" style="align-self:flex-end;padding-bottom:6px">
                  <input type="checkbox" name="syncPrimaryProgram" checked>
                  <span>تحديث سعر البرنامج الأساسي الأول تلقائياً</span>
                </label>
              </div>
            </div>
            <div class="full-col">${mediaFieldHtml('image', 'صورة المركب / الذهبية', v.image || 'assets/nile-cruise.webp', false)}</div>
            <div class="full-col">${mediaFieldHtml('heroVideo', 'فيديو البداية الصامت (Hero Autoplay)', v.heroVideo || '', true)}</div>
            <label class="full-col">الوصف المختصر <textarea name="sub" rows="3">${esc(v.sub || '')}</textarea></label>
          </div>
          <div class="adm-toggles-row" style="margin-top:12px">
            <label class="adm-switch"><input type="checkbox" name="enabled" ${v.enabled !== false ? 'checked' : ''}><span>مفعّل على الموقع</span></label>
            <label class="adm-switch"><input type="checkbox" name="showOnHome" ${v.showOnHome ? 'checked' : ''}><span>إظهار بالرئيسية</span></label>
          </div>
          ${(v.programs || []).length ? `
            <hr class="adm-sep">
            <h4 style="margin:0 0 8px">تحرير سريع لأي برنامج داخل "${esc(v.title)}"</h4>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${(v.programs || []).map(pr => `
                <button type="button" class="adm-btn-outline-sm" data-jump-prog="${esc(pr.id)}">✏ ${esc(pr.tabLabel || pr.duration)} (${cur}${Number(pr.basePrice) || 890})</button>
              `).join('')}
            </div>
          ` : ''}
          <hr class="adm-sep">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <strong style="font-size:13px;color:#0b2638">🖼 معرض صور الرحلة أسفل الـ Hero</strong>
              <small style="display:block;color:#64748b">عدد الصور الحالي: ${(Array.isArray(v.gallery) && v.gallery.length) ? v.gallery.length : 'افتراضي (4)'}</small>
            </div>
            <button type="button" class="adm-btn-primary" id="btn-jump-vessel-gallery">🖼 إدارة ورفع صور المعرض</button>
          </div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button><button type="submit" form="adm-vessel-drawer-form" class="adm-btn-gold">حفظ وتحديث فوراً ✓</button>`,
      onOpen: (dlg) => {
        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#btn-jump-vessel-gallery', dlg)?.addEventListener('click', () => {
          const coll = v.kind === 'dahabiya' ? 'dahabiyas' : 'cruises';
          dlg.close();
          openGalleryDrawer(st, `${coll}[id=${v.id}]`, targetOrCb);
        });
        $$('[data-jump-prog]', dlg).forEach(btn => {
          btn.addEventListener('click', () => {
            const pid = btn.dataset.jumpProg;
            dlg.close();
            openProgramDrawer(st, vesselId, pid, targetOrCb);
          });
        });
        $('#adm-vessel-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          v.title = fd.get('title');
          v.tier = fd.get('tier');
          v.route = fd.get('route');
          v.nights = Number(fd.get('nights')) || 4;
          const cleanBase = Number(fd.get('basePrice')) || 0;
          if (cleanBase > 0) v.basePrice = cleanBase;
          if (fd.get('syncPrimaryProgram') === 'on' && v.programs?.[0] && cleanBase > 0) {
            v.programs[0].basePrice = cleanBase;
            if (!v.programs[0].pricingSeasons) v.programs[0].pricingSeasons = {};
            if (!v.programs[0].pricingSeasons.summer) v.programs[0].pricingSeasons.summer = {};
            v.programs[0].pricingSeasons.summer.double = cleanBase;
          }
          v.image = fd.get('image');
          v.heroVideo = fd.get('heroVideo');
          v.sub = fd.get('sub');
          v.enabled = fd.get('enabled') === 'on';
          v.showOnHome = fd.get('showOnHome') === 'on';
          dlg.close();
          await finishSave(targetOrCb, `تم تحديث "${v.title}" بنجاح`, beforeSnap);
        });
      }
    });
  }

  /**
   * Opens slide-over Gallery Manager drawer for any trip/vessel/journey/page.
   * Supports multi-image file upload, URL/preset selection, captions, reorder & delete.
   */
  function openGalleryDrawer(st, basePath, targetOrCb) {
    const res = resolvePathContainer(st, `${basePath}.gallery`, true);
    const owner = res?.container;
    if (!owner) return;
    const beforeSnap = captureSnapshot();
    const initialArr = Array.isArray(owner.gallery) ? owner.gallery : [];
    const items = initialArr.map((it, idx) => (
      typeof it === 'string'
        ? { id: `gal-${idx + 1}`, image: it, caption: `${owner.title || owner.name || 'Voyage'} — Photo ${idx + 1}` }
        : {
            id: it?.id || `gal-${idx + 1}`,
            image: it?.image || it?.url || 'assets/nile-sailing.webp',
            caption: it?.caption || it?.title || `${owner.title || owner.name || 'Voyage'} — Photo ${idx + 1}`
          }
    ));

    openSlideDrawer({
      title: `🖼 إدارة معرض الصور (Gallery): ${owner.title || owner.name || basePath}`,
      subtitle: 'إضافة، رفع متعدد، ترتيب، تعديل أو حذف صور المعرض أسفل البانر مباشرة',
      bodyHtml: `
        <form id="adm-gallery-drawer-form" class="adm-drawer-form">
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:12px 14px;margin-bottom:14px">
            <div>
              <strong style="font-size:13px;color:#0b2638">رفع صور جديدة للمعرض مباشرة</strong>
              <small style="display:block;color:#64748b;font-size:11.5px">يمكنك اختيار صورة واحدة أو عدة صور دفعة واحدة</small>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <label class="adm-btn-gold" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 14px">
                <input type="file" id="adm-gal-multi-upload" accept="image/*" multiple hidden>
                <span>📤 رفع صور (صورة أو أكثر)</span>
              </label>
              <button type="button" class="adm-btn-outline-sm" id="adm-gal-add-empty">+ إضافة عنصر بالرابط</button>
            </div>
          </div>
          <div id="adm-gal-rows" style="display:grid;gap:12px"></div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button><button type="submit" form="adm-gallery-drawer-form" class="adm-btn-gold">حفظ معرض الصور (${items.length}) ✓</button>`,
      onOpen: (dlg) => {
        const rowsHost = $('#adm-gal-rows', dlg);
        const submitBtn = $('button[type="submit"][form="adm-gallery-drawer-form"]', dlg);

        const syncSubmitLabel = () => {
          if (submitBtn) submitBtn.textContent = `حفظ معرض الصور (${items.length}) ✓`;
        };

        const captureInputsToItems = () => {
          $$('[data-gal-row]', rowsHost).forEach(row => {
            const idx = Number(row.dataset.galRow);
            if (!Number.isInteger(idx) || !items[idx]) return;
            const urlInp = $('input[name="galImg"]', row);
            const capInp = $('input[name="galCap"]', row);
            if (urlInp) items[idx].image = urlInp.value.trim();
            if (capInp) items[idx].caption = capInp.value.trim();
          });
        };

        const paintRows = () => {
          syncSubmitLabel();
          if (!items.length) {
            rowsHost.innerHTML = `<div style="padding:20px;text-align:center;border:1px dashed #cbd5e1;border-radius:10px;color:#64748b;font-size:13px">لا توجد صور حالياً في هذا المعرض — اضغط "📤 رفع صور" أو "+ إضافة عنصر بالرابط" لإضافة صور.</div>`;
            return;
          }
          rowsHost.innerHTML = items.map((it, idx) => `
            <div class="adm-gal-row" data-gal-row="${idx}" style="border:1px solid #dbe4ec;border-radius:12px;padding:12px;background:#fff;display:grid;gap:8px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <strong style="font-size:12.5px;color:#0b2638">صورة #${idx + 1}</strong>
                <div style="display:flex;gap:6px">
                  <button type="button" class="adm-btn-outline-sm" data-gal-move="-1" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>▲</button>
                  <button type="button" class="adm-btn-outline-sm" data-gal-move="1" data-idx="${idx}" ${idx === items.length - 1 ? 'disabled' : ''}>▼</button>
                  <button type="button" class="adm-btn-outline-sm" data-gal-del="${idx}" style="color:#b91c1c;border-color:#fecaca">🗑 حذف</button>
                </div>
              </div>
              ${mediaFieldHtml('galImg', 'الصورة (رفع أو اختيار أو رابط)', it.image, false)}
              <label style="font-size:12px;font-weight:700;color:#334155">وصف الصورة (Caption)
                <input type="text" name="galCap" value="${esc(it.caption)}" placeholder="وصف مختصر للصورة يظهر للزائر" style="margin-top:4px;width:100%">
              </label>
            </div>
          `).join('');
          bindMediaUploadFields(rowsHost);
          $$('[data-gal-move]', rowsHost).forEach(b => {
            b.addEventListener('click', () => {
              captureInputsToItems();
              const idx = Number(b.dataset.idx);
              const next = idx + Number(b.dataset.galMove);
              if (next < 0 || next >= items.length) return;
              const [moved] = items.splice(idx, 1);
              items.splice(next, 0, moved);
              paintRows();
            });
          });
          $$('[data-gal-del]', rowsHost).forEach(b => {
            b.addEventListener('click', () => {
              captureInputsToItems();
              const idx = Number(b.dataset.galDel);
              items.splice(idx, 1);
              paintRows();
            });
          });
        };

        paintRows();

        $('#adm-gal-add-empty', dlg)?.addEventListener('click', () => {
          captureInputsToItems();
          items.push({
            id: `gal-${Date.now().toString(36)}-${items.length + 1}`,
            image: 'assets/nile-sailing.webp',
            caption: `${owner.title || owner.name || 'Voyage'} — Photo ${items.length + 1}`
          });
          paintRows();
        });

        $('#adm-gal-multi-upload', dlg)?.addEventListener('change', async (ev) => {
          const files = [...(ev.target.files || [])];
          if (!files.length) return;
          captureInputsToItems();
          showToast(`جاري رفع ${files.length} صورة...`);
          let okCount = 0;
          for (const f of files) {
            try {
              const url = await uploadMediaFile(f);
              const cleanName = String(f.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
              items.push({
                id: `gal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                image: url,
                caption: cleanName || `${owner.title || owner.name || 'Voyage'} — Photo ${items.length + 1}`
              });
              okCount++;
            } catch (err) {
              showToast(err.message || `تعذر رفع ${f.name}`, 'error');
            }
          }
          ev.target.value = '';
          paintRows();
          if (okCount) showToast(`تم رفع ${okCount} صورة بنجاح ✓`);
        });

        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-gallery-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          captureInputsToItems();
          owner.gallery = items.filter(it => it && String(it.image || '').trim());
          dlg.close();
          await finishSave(targetOrCb, `تم حفظ معرض الصور (${owner.gallery.length} صورة) ✓`, beforeSnap);
        });
      }
    });
  }

  function resolvePageTypeTarget(st, rawScope = '') {
    const cleanScope = String(rawScope || location.hash.replace(/^#\/?/, '') || 'home').trim();
    const pathOnly = cleanScope.split('?')[0].replace(/^\/+|\/+$/g, '') || 'home';
    const seg = pathOnly.split('/');

    if (seg[0] === 'page' && seg[1]) {
      const cp = (st.customPages || []).find(p => p.slug === seg[1] || p.id === seg[1]);
      if (cp) return { kind: 'customPage', scope: cleanScope, obj: cp, defaultType: 'standard' };
    }
    const directCp = (st.customPages || []).find(p => p.slug === seg[0]);
    if (directCp) {
      return { kind: 'customPage', scope: cleanScope, obj: directCp, defaultType: 'standard' };
    }
    if ((seg[0] === 'nile-cruises' || seg[0] === 'dahabiyas') && seg[1] && seg[1] !== 'why-sail-by-dahabiya') {
      const arr = seg[0] === 'nile-cruises' ? (st.cruises || []) : (st.dahabiyas || []);
      const v = arr.find(x => x.slug === seg[1] || x.id === seg[1]);
      if (v) return { kind: 'vessel', scope: cleanScope, obj: v, defaultType: 'cruise' };
    }

    if (!st.pageOverrides || typeof st.pageOverrides !== 'object') st.pageOverrides = {};
    if (!st.pageOverrides[cleanScope]) {
      const domH1 = document.querySelector('#main h1')?.textContent?.trim();
      const domSub = document.querySelector('#main .page-hero p, #main .nct-hero-sub')?.textContent?.trim();
      st.pageOverrides[cleanScope] = {
        id: 'ovr-' + slugify(cleanScope),
        slug: cleanScope,
        pageType: 'standard',
        title: domH1 || cleanScope,
        heroEyebrow: 'NILETRAILS EGYPT',
        heroSub: domSub || 'Tailor-made Nile sailing and guided Egypt discoveries.',
        heroImage: 'assets/nile-cruise.webp',
        heroVideo: 'assets/videos/hero-cruise-1.mp4',
        blocks: []
      };
    }
    return { kind: 'override', scope: cleanScope, obj: st.pageOverrides[cleanScope], defaultType: 'standard' };
  }

  function openPageOptionsDrawer(st, rawScope, targetOrCb) {
    const resolved = resolvePageTypeTarget(st, rawScope);
    if (resolved.kind === 'customPage') {
      return openCustomPageDrawer(st, resolved.obj.id, targetOrCb);
    }
    const beforeSnap = captureSnapshot();
    const targetObj = resolved.obj;
    const curType = targetObj.pageType || resolved.defaultType;
    if (curType === 'cruise') ensureCustomPageCruiseDefaults(targetObj);
    const isCruise = curType === 'cruise';
    const cs = targetObj.cruiseSections || {};
    let draftBlocks = JSON.parse(JSON.stringify(targetObj.blocks || []));

    const renderBlocks = (wrap) => {
      wrap.innerHTML = draftBlocks.map((blk, i) => {
        const hasItemsList = ['cards-grid', 'highlights', 'cruise-itinerary', 'cruise-pricing', 'faq'].includes(blk.type);
        const itemsText = (blk.items || []).map(it => {
          if (blk.type === 'faq') return `${it.q || it.title || ''} | ${it.a || it.desc || ''}`;
          return `${it.title || it.q || ''} | ${it.desc || it.text || it.a || ''}`;
        }).join('\n');
        return `
        <div class="adm-repeater-card" data-blk-idx="${i}">
          <div class="adm-repeater-head">
            <strong>بلوك #${i + 1} (${esc(blk.type || 'text-image')})</strong>
            <button type="button" class="adm-btn-danger-sm" data-del-blk="${i}">حذف</button>
          </div>
          <div class="adm-form-grid">
            <label>العنوان <input type="text" data-blk-f="heading" value="${esc(blk.heading || '')}"></label>
            <label>العنوان الفرعي <input type="text" data-blk-f="eyebrow" value="${esc(blk.eyebrow || '')}"></label>
            ${!hasItemsList ? `<label class="full-col">المحتوى <textarea rows="2" data-blk-f="body">${esc(blk.body || blk.sub || '')}</textarea></label>` : ''}
            ${blk.type === 'text-image' ? `<div class="full-col">${mediaFieldHtml('ovr_blk_img_' + i, 'صورة أو فيديو البلوك', blk.image || '', false)}</div>` : ''}
            ${(blk.type === 'cta-banner' || blk.type === 'editorial') ? `
              <label>نص الزر <input type="text" data-blk-f="btnText" value="${esc(blk.btnText || blk.ctaText || '')}"></label>
              <label>رابط الزر <input type="text" data-blk-f="btnUrl" value="${esc(blk.btnUrl || blk.ctaUrl || '')}" dir="ltr"></label>
            ` : ''}
            ${hasItemsList ? `
              <label class="full-col">${blk.type === 'faq' ? 'الأسئلة والإجابات (السؤال | الإجابة في كل سطر)' : 'العناصر (العنوان | الوصف في كل سطر)'}
                <textarea rows="3" data-blk-f="itemsText">${esc(itemsText)}</textarea>
              </label>
            ` : ''}
          </div>
        </div>
      `;}).join('') || '<div class="adm-empty">لا توجد بلوكات إضافية بعد — أضف أي بلوك من الأزرار أعلاه.</div>';
      bindMediaUploadFields(wrap);
    };

    openSlideDrawer({
      title: `نوع وخيارات الصفحة الحالية: ${targetObj.title || resolved.scope}`,
      subtitle: `المسار: #/${resolved.scope}`,
      bodyHtml: `
        <form id="adm-page-options-form" class="adm-drawer-form">
          <div class="adm-page-type-box" style="margin:0 0 14px;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px">
            <span class="adm-field-lbl" style="display:block;margin-bottom:8px;font-weight:800;color:#0d2a3a">1. حدد نوع هذه الصفحة (هل هي صفحة عادية أم صفحة لـ Cruise؟)</span>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:8px;border:2px solid ${!isCruise ? '#c7a36a' : '#e2e8f0'};background:#fff;cursor:pointer">
                <input type="radio" name="pageType" value="standard" ${!isCruise ? 'checked' : ''} data-po-type-radio>
                <div>
                  <strong style="display:block;font-size:13px">📄 صفحة عادية (Standard)</strong>
                  <small style="color:#64748b;font-size:11px">تخطيط محتوى عام وبلوكات مرنة</small>
                </div>
              </label>
              <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:8px;border:2px solid ${isCruise ? '#c7a36a' : '#e2e8f0'};background:#fff;cursor:pointer">
                <input type="radio" name="pageType" value="cruise" ${isCruise ? 'checked' : ''} data-po-type-radio>
                <div>
                  <strong style="display:block;font-size:13px">🚢 صفحة كروز (Cruise)</strong>
                  <small style="color:#64748b;font-size:11px">جدول أيام، مرافق، أسعار، كبائن وحجز</small>
                </div>
              </label>
            </div>
          </div>

          <div class="adm-placement-box" style="margin:0 0 14px;padding:12px 14px;background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px">
            <span class="adm-field-lbl" style="display:block;margin-bottom:8px;font-weight:800;color:#0d2a3a">2. 📍 وضع أو إضافة رابط هذه الصفحة داخل أي Drop Menu بالهيدر:</span>
            <div class="adm-form-grid">
              <label>اختر الـ Drop Menu لإدراج هذه الصفحة بداخله
                <select name="poDropMenu">
                  <option value="">— بدون تغيير في القوائم المنسدلة —</option>
                  ${getAvailableNavParentOptions(st).filter(o => o.value !== 'none' && o.value !== 'top').map(o => `<option value="${esc(o.value)}" ${targetObj.navParent === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                </select>
              </label>
              <label>الاسم المعروض داخل الـ Drop Menu
                <input type="text" name="poNavLabel" value="${esc(targetObj.navLabel || targetObj.title || '')}" placeholder="اسم الصفحة في القائمة المنسدلة">
              </label>
            </div>
          </div>

          <div class="adm-form-grid">
            <label>عنوان الصفحة <input type="text" name="title" value="${esc(targetObj.title || '')}"></label>
            <label>الفئة (Tier)
              <select name="tier">
                <option value="Luxury" ${targetObj.tier === 'Luxury' ? 'selected' : ''}>Luxury / فاخرة</option>
                <option value="Deluxe" ${targetObj.tier === 'Deluxe' ? 'selected' : ''}>Deluxe / ديلوكس</option>
                <option value="Standard" ${(targetObj.tier === 'Standard' || targetObj.tier === 'Superior') ? 'selected' : ''}>Standard / قياسية</option>
                <option value="Private" ${targetObj.tier === 'Private' ? 'selected' : ''}>Private / خاصة</option>
              </select>
            </label>
            <label>خط الإبحار (Route) <input type="text" name="route" value="${esc(targetObj.route || 'Luxor → Aswan')}"></label>
            <label>السعر الأساسي للفرد ($) <input type="number" name="basePrice" value="${Number(targetObj.basePrice) || Number(targetObj.programs?.[0]?.basePrice) || 890}" min="1"></label>
            <div class="full-col">${mediaFieldHtml('image', 'صورة الغلاف (أو فيديو الخلفية)', targetObj.image || targetObj.heroImage || 'assets/nile-cruise.webp', false)}</div>
            <div class="full-col">${mediaFieldHtml('heroVideo', 'فيديو الهيرو الصامت (Autoplay Video)', targetObj.heroVideo || '', true)}</div>
            <label class="full-col">الوصف / الملخص <textarea name="sub" rows="2">${esc(targetObj.sub || targetObj.heroSub || targetObj.summary || '')}</textarea></label>
          </div>

          <div id="po-cruise-sections-box" style="margin-top:12px;padding:12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;${isCruise ? '' : 'display:none'}">
            <strong style="display:block;font-size:12px;color:#0d2a3a;margin-bottom:8px">🚢 خيارات إظهار / إخفاء أقسام صفحة الكروز:</strong>
            <div class="adm-toggles-row" style="flex-wrap:wrap;gap:10px">
              <label class="adm-switch"><input type="checkbox" name="cs_subnav" ${cs.subnav !== false ? 'checked' : ''}><span>شريط أقسام الكروز</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_highlights" ${cs.highlights !== false ? 'checked' : ''}><span>الـ 4 مميزات</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_itinerary" ${cs.itinerary !== false ? 'checked' : ''}><span>جدول الأيام وخريطة المسار</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_facilities" ${cs.facilities !== false ? 'checked' : ''}><span>مرافق الكروز</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_sightseeing" ${cs.sightseeing !== false ? 'checked' : ''}><span>المزارات السياحية</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_pricing" ${cs.pricing !== false ? 'checked' : ''}><span>الأسعار والكبائن</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_included" ${cs.included !== false ? 'checked' : ''}><span>المشمول وغير المشمول</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_policy" ${cs.policy !== false ? 'checked' : ''}><span>سياسة الأسعار والأطفال</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_booking" ${cs.booking !== false ? 'checked' : ''}><span>نموذج الحجز وحاسبة السعر</span></label>
            </div>
          </div>

          <hr class="adm-sep">
          <div class="adm-drawer-sec-head" style="flex-wrap:wrap;gap:8px">
            <h4>أقسام وبلوكات إضافية في هذه الصفحة (${draftBlocks.length})</h4>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="text-image">+ نص وصورة</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="cards-grid">+ شبكة كروت</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="highlights">+ مميزات</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="cruise-itinerary">+ جدول أيام</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="cruise-pricing">+ أسعار كروز</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="faq">+ أسئلة شائعة</button>
              <button type="button" class="adm-btn-outline-sm" data-add-po-blk="cta-banner">+ بانر CTA</button>
            </div>
          </div>
          <div id="po-blocks-wrap" style="display:grid;gap:10px"></div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button><button type="submit" form="adm-page-options-form" class="adm-btn-gold">حفظ وتطبيق خيارات الصفحة ✓</button>`,
      onOpen: (dlg) => {
        const blkWrap = $('#po-blocks-wrap', dlg);
        renderBlocks(blkWrap);

        const csBox = $('#po-cruise-sections-box', dlg);
        $$('[data-po-type-radio]', dlg).forEach(r => {
          r.addEventListener('change', () => {
            if (csBox) csBox.style.display = r.value === 'cruise' && r.checked ? '' : 'none';
          });
        });

        const syncBlocksFromDom = () => {
          $$('.adm-repeater-card', blkWrap).forEach((card, i) => {
            if (!draftBlocks[i]) return;
            const h = card.querySelector('[data-blk-f="heading"]');
            const eb = card.querySelector('[data-blk-f="eyebrow"]');
            const b = card.querySelector('[data-blk-f="body"]');
            const im = card.querySelector(`[name="ovr_blk_img_${i}"]`);
            const bt = card.querySelector('[data-blk-f="btnText"]');
            const bu = card.querySelector('[data-blk-f="btnUrl"]');
            const itTxt = card.querySelector('[data-blk-f="itemsText"]');
            if (h) draftBlocks[i].heading = h.value;
            if (eb) draftBlocks[i].eyebrow = eb.value;
            if (b) { draftBlocks[i].body = b.value; draftBlocks[i].sub = b.value; }
            if (im) draftBlocks[i].image = im.value;
            if (bt) { draftBlocks[i].btnText = bt.value; draftBlocks[i].ctaText = bt.value; }
            if (bu) { draftBlocks[i].btnUrl = bu.value; draftBlocks[i].ctaUrl = bu.value; }
            if (itTxt) {
              draftBlocks[i].items = String(itTxt.value || '').split(/\r?\n/).filter(Boolean).map((line, lIdx) => {
                const p = line.split('|');
                const c0 = (p[0] || '').trim(), c1 = (p[1] || '').trim();
                if (draftBlocks[i].type === 'faq') return { q: c0, a: c1 };
                return { num: '0' + (lIdx + 1), title: c0, desc: c1, text: c1 };
              });
            }
          });
        };

        $$('[data-add-po-blk]', dlg).forEach(btn => {
          btn.addEventListener('click', () => {
            syncBlocksFromDom();
            draftBlocks.push(buildNewPageBlockByType(btn.dataset.addPoBlk));
            renderBlocks(blkWrap);
          });
        });

        blkWrap.addEventListener('click', (e) => {
          const del = e.target.closest('[data-del-blk]');
          if (!del) return;
          syncBlocksFromDom();
          draftBlocks.splice(Number(del.dataset.delBlk), 1);
          renderBlocks(blkWrap);
        });

        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-page-options-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          syncBlocksFromDom();
          const fd = new FormData(e.target);
          const nextType = fd.get('pageType') === 'cruise' ? 'cruise' : 'standard';
          targetObj.pageType = nextType;
          if (nextType === 'cruise') ensureCustomPageCruiseDefaults(targetObj);
          if (fd.get('title')) targetObj.title = fd.get('title');
          if (fd.get('tier')) targetObj.tier = fd.get('tier');
          if (fd.get('route')) targetObj.route = fd.get('route');
          const bp = Number(fd.get('basePrice'));
          if (bp > 0) targetObj.basePrice = bp;
          if (fd.get('image')) {
            targetObj.image = fd.get('image');
            targetObj.heroImage = fd.get('image');
          }
          if (fd.get('heroVideo') !== null) targetObj.heroVideo = fd.get('heroVideo');
          if (fd.get('sub') !== null) {
            targetObj.sub = fd.get('sub');
            targetObj.heroSub = fd.get('sub');
            targetObj.summary = fd.get('sub');
          }
          targetObj.cruiseSections = {
            subnav: fd.get('cs_subnav') === 'on',
            highlights: fd.get('cs_highlights') === 'on',
            itinerary: fd.get('cs_itinerary') === 'on',
            facilities: fd.get('cs_facilities') === 'on',
            sightseeing: fd.get('cs_sightseeing') === 'on',
            pricing: fd.get('cs_pricing') === 'on',
            included: fd.get('cs_included') === 'on',
            policy: fd.get('cs_policy') === 'on',
            booking: fd.get('cs_booking') === 'on'
          };
          targetObj.blocks = draftBlocks;
          const poDropMenu = (fd.get('poDropMenu') || '').trim();
          if (poDropMenu) {
            targetObj.navParent = poDropMenu;
            targetObj.navLabel = (fd.get('poNavLabel') || targetObj.title || '').trim();
            if (!st.settings) st.settings = {};
            if (!st.settings.dropMenus || typeof st.settings.dropMenus !== 'object') st.settings.dropMenus = {};
            if (!Array.isArray(st.settings.dropMenus[poDropMenu])) {
              st.settings.dropMenus[poDropMenu] = getResolvedMenuChildren(st, poDropMenu).map(([l, u]) => ({ label: l, url: u }));
            }
            const cleanUrl = String(resolved.scope || '').replace(/^#\/?/, '');
            const existing = st.settings.dropMenus[poDropMenu].find(x => x && String(x.url || '').replace(/^#\/?/, '') === cleanUrl);
            if (existing) {
              existing.label = targetObj.navLabel || targetObj.title || cleanUrl;
            } else {
              st.settings.dropMenus[poDropMenu].push({
                label: targetObj.navLabel || targetObj.title || cleanUrl,
                url: cleanUrl
              });
            }
          }
          dlg.close();
          await finishSave(targetOrCb, `تم حفظ إعدادات ونوع الصفحة (${nextType === 'cruise' ? 'صفحة كروز 🚢' : 'صفحة عادية 📄'}) ✓`, beforeSnap);
        });
      }
    });
  }

  const BASE_NAV_MENUS = [
    { key: 'nile-cruises', icon: '🚢', defaultLabel: 'Nile Cruises', defaultUrl: 'nile-cruises' },
    { key: 'dahabiyas', icon: '⛵', defaultLabel: 'Dahabiyas', defaultUrl: 'dahabiyas' },
    { key: 'journeys', icon: '🗺️', defaultLabel: 'Journeys', defaultUrl: 'journeys' },
    { key: 'beyond-the-nile', icon: '🏛️', defaultLabel: 'Beyond the Nile', defaultUrl: 'beyond-the-nile' },
    { key: 'nile-stories', icon: '📖', defaultLabel: 'Nile Stories', defaultUrl: 'nile-stories' },
    { key: 'about', icon: 'ℹ️', defaultLabel: 'About', defaultUrl: 'about' }
  ];

  function getAvailableNavParentOptions(st) {
    const s = st?.settings || {};
    const navLabels = s.navLabels || {};
    const opts = BASE_NAV_MENUS.map(m => ({
      value: m.key,
      label: `${m.icon} داخل قائمة (Drop Menu): ${navLabels[m.key] || m.defaultLabel}`,
      menuName: navLabels[m.key] || m.defaultLabel
    }));
    const customNav = Array.isArray(s.customNavItems) ? s.customNavItems : [];
    customNav.forEach((ci, idx) => {
      if (!ci || !ci.label) return;
      const k = ci.key || ('custom-nav-' + idx);
      opts.push({
        value: k,
        label: `📂 داخل قائمة مخصصة (Drop Menu): ${ci.label}`,
        menuName: ci.label
      });
    });
    opts.push({ value: 'top', label: '⭐ كقائمة رئيسية مستقلة في الهيدر العلوي (Top-Level Menu)', menuName: 'Top-Level' });
    opts.push({ value: 'none', label: '🚫 عدم إظهارها في القوائم العلوية (رابط مباشر فقط)', menuName: 'None' });
    return opts;
  }

  function getDefaultDropMenuChildren(st, key) {
    const activeCruises = (st?.cruises || []).filter(c => c.enabled !== false);
    const activeDahabiyas = (st?.dahabiyas || []).filter(d => d.enabled !== false);
    const activeJourneys = (st?.journeys || []).filter(j => j.enabled !== false);
    const activeDestinations = (st?.destinations || []).filter(d => d.enabled !== false);
    switch (key) {
      case 'nile-cruises':
        return [
          ['Luxury Cruises', 'nile-cruises?category=luxury'],
          ['Deluxe Cruises', 'nile-cruises?category=deluxe'],
          ['Standard Cruises', 'nile-cruises?category=standard']
        ];
      case 'dahabiyas':
        return [
          ['Deluxe Dahabiya', 'dahabiyas?category=deluxe'],
          ['Luxury Dahabiya', 'dahabiyas?category=luxury']
        ];
      case 'journeys':
        return activeJourneys.map(j => [j.name, 'journeys/' + j.slug]);
      case 'beyond-the-nile':
        return [
          ['Nubian and the Nile (Sightseeing & Tours)', 'beyond-the-nile/nubian-and-the-nile'],
          ...activeDestinations.filter(d => d.slug !== 'nubian-and-the-nile').map(d => [d.name, 'beyond-the-nile/' + d.slug])
        ];
      case 'nile-stories':
        return [
          ['All stories', 'nile-stories'],
          ['Nile Cruise Guide', 'nile-stories?category=nile-cruise-guide'],
          ['Dahabiya Life', 'nile-stories?category=dahabiya-life'],
          ['Travel Tips', 'nile-stories']
        ];
      case 'about':
        return [
          ['Our Story', 'about/our-story'],
          ['Why NileTrails', 'about/why-niletrails'],
          ['Our Team', 'about/our-team'],
          ['Travel Information', 'travel-information'],
          ['Contact', 'contact']
        ];
      default: {
        const customNav = Array.isArray(st?.settings?.customNavItems) ? st.settings.customNavItems : [];
        const match = customNav.find((ci, idx) => (ci.key || ('custom-nav-' + idx)) === key);
        if (match) return [[match.label, match.url || '']];
        return [];
      }
    }
  }

  function getResolvedMenuChildren(st, key) {
    const customDrop = st?.settings?.dropMenus?.[key];
    const hasCustomDrop = Array.isArray(customDrop);
    let list = hasCustomDrop
      ? customDrop.filter(it => it && it.label).map(it => [it.label, String(it.url || '').replace(/^#\/?/, '')])
      : getDefaultDropMenuChildren(st, key).map(([l, u]) => [l, u]);

    const customPagesForMenu = (st?.customPages || []).filter(cp =>
      cp && cp.enabled !== false && cp.showInNavbar !== false && cp.navParent !== 'none' && (cp.navParent || 'about') === key
    );
    customPagesForMenu.forEach(cp => {
      const pageUrl = `page/${cp.slug}`;
      const pageLbl = cp.navLabel || cp.title;
      const existingIdx = list.findIndex(([, u]) => String(u).replace(/^#\/?/, '') === pageUrl);
      if (existingIdx >= 0) {
        if (!hasCustomDrop) list[existingIdx][0] = pageLbl;
      } else {
        if (cp.navPosition === 'start') {
          list.unshift([pageLbl, pageUrl]);
        } else if (!hasCustomDrop && (key === 'nile-cruises' || key === 'dahabiyas') && list.length > 0) {
          list.splice(list.length - 1, 0, [pageLbl, pageUrl]);
        } else {
          list.push([pageLbl, pageUrl]);
        }
      }
    });
    return list;
  }

  function syncPagePlacementInDropMenus(st, pg, prevNavParent = '') {
    if (!st || !pg) return;
    if (!st.settings) st.settings = {};
    if (!st.settings.dropMenus || typeof st.settings.dropMenus !== 'object') return;
    const pageUrl = `page/${pg.slug}`;
    const pageLbl = pg.navLabel || pg.title;

    // Remove from previous parent or all menus if showInNavbar is false
    for (const [mKey, arr] of Object.entries(st.settings.dropMenus)) {
      if (!Array.isArray(arr)) continue;
      if (!pg.showInNavbar || pg.navParent === 'none' || pg.navParent === 'top' || (mKey !== pg.navParent)) {
        st.settings.dropMenus[mKey] = arr.filter(it => it && String(it.url || '').replace(/^#\/?/, '') !== pageUrl && it.pageId !== pg.id);
      }
    }

    // Add or update in target parent if that menu has a custom dropMenus array
    const targetKey = pg.navParent;
    if (pg.showInNavbar && targetKey && targetKey !== 'none' && targetKey !== 'top' && Array.isArray(st.settings.dropMenus[targetKey])) {
      const arr = st.settings.dropMenus[targetKey];
      const idx = arr.findIndex(it => it && (String(it.url || '').replace(/^#\/?/, '') === pageUrl || it.pageId === pg.id));
      if (idx >= 0) {
        arr[idx].label = pageLbl;
        arr[idx].url = pageUrl;
        arr[idx].pageId = pg.id;
      } else {
        const entry = { label: pageLbl, url: pageUrl, pageId: pg.id };
        if (pg.navPosition === 'start') arr.unshift(entry);
        else arr.push(entry);
      }
    }
  }

  function buildAllSiteUrlPickerOptions(st) {
    const cruises = (st?.cruises || []).filter(c => c.enabled !== false);
    const dahabiyas = (st?.dahabiyas || []).filter(d => d.enabled !== false);
    const sights = (st?.sightseeingPlaces || []).filter(s => s.enabled !== false);
    const pages = (st?.customPages || []).filter(p => p.enabled !== false);
    return `
      <option value="">— اختر صفحة جاهزة أو اتركها لتوليد صفحة جديدة تلقائياً —</option>
      <optgroup label="صفحات الموقع الأساسية">
        <option value="nile-cruises">كل النايل كروز (All Nile Cruises)</option>
        <option value="nile-cruises?category=luxury">Luxury Cruises</option>
        <option value="nile-cruises?category=deluxe">Deluxe Cruises</option>
        <option value="nile-cruises?category=standard">Standard Cruises</option>
        <option value="dahabiyas">كل الذهبيات (All Dahabiyas)</option>
        <option value="dahabiyas?category=deluxe">Deluxe Dahabiya</option>
        <option value="dahabiyas?category=luxury">Luxury Dahabiya</option>
        <option value="dahabiyas/why-sail-by-dahabiya">Why Dahabiyas</option>
        <option value="beyond-the-nile/nubian-and-the-nile">المزارات السياحية (Nubian & the Nile)</option>
        <option value="journeys">برامج الرحلات (Journeys)</option>
        <option value="plan-your-journey">خطط رحلتك (Plan Your Journey)</option>
        <option value="nile-stories">المقالات والقصص (Nile Stories)</option>
        <option value="about/our-story">من نحن (Our Story)</option>
        <option value="about/why-niletrails">لماذا NileTrails</option>
        <option value="about/our-team">فريق العمل (Our Team)</option>
        <option value="travel-information">معلومات السفر (Travel Information)</option>
        <option value="contact">تواصل معنا (Contact)</option>
      </optgroup>
      ${pages.length ? `
        <optgroup label="الصفحات المخصصة وصفحات الكروز (${pages.length})">
          ${pages.map(p => `<option value="page/${esc(p.slug)}">${p.pageType === 'cruise' ? '🚢' : '📄'} ${esc(p.title)} (page/${esc(p.slug)})</option>`).join('')}
        </optgroup>
      ` : ''}
      ${cruises.length ? `
        <optgroup label="النايل كروز (${cruises.length})">
          ${cruises.map(c => `<option value="nile-cruises/${esc(c.slug)}">🚢 ${esc(c.title)}</option>`).join('')}
        </optgroup>
      ` : ''}
      ${dahabiyas.length ? `
        <optgroup label="الذهبيات الشراعية (${dahabiyas.length})">
          ${dahabiyas.map(d => `<option value="dahabiyas/${esc(d.slug)}">⛵ ${esc(d.title)}</option>`).join('')}
        </optgroup>
      ` : ''}
      ${sights.length ? `
        <optgroup label="المزارات السياحية (${sights.length})">
          ${sights.slice(0, 15).map(s => `<option value="beyond-the-nile/nubian-and-the-nile/${esc(s.slug)}">🏛️ ${esc(s.title)}</option>`).join('')}
        </optgroup>
      ` : ''}
    `;
  }

  function openDropMenuDrawer(st, initialMenuKey = 'nile-cruises', targetOrCb = null) {
    if (!st.settings) st.settings = {};
    const s = st.settings;
    if (!s.navLabels) s.navLabels = {};
    if (!s.dropMenus || typeof s.dropMenus !== 'object') s.dropMenus = {};
    const beforeSnap = captureSnapshot();

    const getAllMenusMeta = () => {
      const hiddenSet = new Set(s.hiddenNavKeys || []);
      const list = BASE_NAV_MENUS.map(m => ({
        key: m.key,
        icon: m.icon,
        label: s.navLabels?.[m.key] || m.defaultLabel,
        url: m.defaultUrl,
        visible: !hiddenSet.has(m.key),
        isCustomTop: false
      }));
      (s.customNavItems || []).forEach((ci, idx) => {
        if (!ci || !ci.label) return;
        const k = ci.key || ('custom-nav-' + idx);
        ci.key = k;
        list.push({
          key: k,
          icon: '📂',
          label: ci.label,
          url: ci.url || '',
          visible: !hiddenSet.has(k),
          isCustomTop: true
        });
      });
      return list;
    };

    let activeKey = initialMenuKey && initialMenuKey !== 'all' ? initialMenuKey : 'nile-cruises';
    const allMenusInit = getAllMenusMeta();
    if (!allMenusInit.some(m => m.key === activeKey)) activeKey = allMenusInit[0]?.key || 'nile-cruises';

    let draftItemsByKey = {};
    const ensureDraftForKey = (k) => {
      if (!draftItemsByKey[k]) {
        draftItemsByKey[k] = getResolvedMenuChildren(st, k).map(([lbl, u]) => ({
          label: lbl,
          url: String(u || '').replace(/^#\/?/, '')
        }));
      }
      return draftItemsByKey[k];
    };
    ensureDraftForKey(activeKey);

    openSlideDrawer({
      title: 'تحرير القوائم المنسدلة (Drop Menus) وإضافة الصفحات إليها',
      subtitle: 'اختر أي قائمة منسدلة لتعديل عناصرها، ترتيبها، حذفها، أو إضافة صفحات جديدة بداخلها فوراً',
      bodyHtml: `
        <form id="adm-dropmenu-form" class="adm-drawer-form">
          <div style="margin-bottom:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
              <span class="adm-field-lbl" style="font-weight:800;color:#0d2a3a">1. اختر القائمة المنسدلة (Drop Menu) المراد تعديلها:</span>
              <button type="button" class="adm-btn-outline-sm" id="btn-dm-new-top">+ إنشاء قائمة رئيسية (Drop Menu) جديدة بالهيدر</button>
            </div>
            <div id="dm-tabs-bar" style="display:flex;gap:6px;flex-wrap:wrap"></div>
          </div>

          <div id="dm-active-head-box" style="padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:14px"></div>

          <div class="adm-drawer-sec-head" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <h4 id="dm-items-heading" style="margin:0">عناصر القائمة المنسدلة (Drop Menu Items)</h4>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="adm-btn-primary-sm" id="btn-dm-add-item">+ إضافة عنصر / رابط في هذه القائمة</button>
              <button type="button" class="adm-btn-gold-sm" id="btn-dm-create-page-here">📄 + إنشاء صفحة جديدة داخل هذه القائمة</button>
              <button type="button" class="adm-btn-outline-sm" id="btn-dm-reset-menu" title="استعادة العناصر الافتراضية لهذه القائمة">↺ الافتراضي</button>
            </div>
          </div>

          <p style="margin:0 0 10px;font-size:12px;color:#475569;background:#fffbeb;border:1px solid #fde68a;padding:8px 12px;border-radius:8px">
            💡 <strong>ملاحظة ذكية:</strong> عند إضافة عنصر جديد في الـ Drop Menu وكتابة اسمه، إذا تركت حقل الرابط فارغاً فسيقوم النظام <strong>تلقائياً بإنشاء صفحة جديدة كاملة بنفس الاسم</strong> وربطها بهذا العنصر!
          </p>

          <div id="dm-items-list" style="display:grid;gap:10px"></div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button><button type="submit" form="adm-dropmenu-form" class="adm-btn-gold">حفظ وتحديث الـ Drop Menu ✓</button>`,
      onOpen: (dlg) => {
        const tabsBar = $('#dm-tabs-bar', dlg);
        const headBox = $('#dm-active-head-box', dlg);
        const itemsList = $('#dm-items-list', dlg);
        const itemsHeading = $('#dm-items-heading', dlg);
        const urlOptionsHtml = buildAllSiteUrlPickerOptions(st);

        const syncCurrentDomToDraft = () => {
          const curMenuMeta = getAllMenusMeta().find(m => m.key === activeKey);
          const lblInp = $('#dm-menu-title', headBox);
          const urlInp = $('#dm-menu-url', headBox);
          const visChk = $('#dm-menu-visible', headBox);
          if (curMenuMeta && lblInp) {
            const nextLbl = lblInp.value.trim() || curMenuMeta.label;
            if (curMenuMeta.isCustomTop) {
              const ci = (s.customNavItems || []).find(x => x.key === activeKey);
              if (ci) {
                ci.label = nextLbl;
                if (urlInp) ci.url = urlInp.value.trim();
              }
            } else {
              s.navLabels[activeKey] = nextLbl;
            }
          }
          if (visChk) {
            const hiddenSet = new Set(s.hiddenNavKeys || []);
            if (visChk.checked) hiddenSet.delete(activeKey);
            else hiddenSet.add(activeKey);
            s.hiddenNavKeys = [...hiddenSet];
          }

          const rows = $$('.dm-item-row', itemsList);
          if (rows.length || draftItemsByKey[activeKey]) {
            draftItemsByKey[activeKey] = rows.map(r => ({
              label: r.querySelector('.dm-it-label')?.value ?? '',
              url: r.querySelector('.dm-it-url')?.value?.trim() ?? ''
            }));
          }
        };

        const renderActiveMenuEditor = () => {
          const menus = getAllMenusMeta();
          const curMenu = menus.find(m => m.key === activeKey) || menus[0];
          if (!curMenu) return;
          activeKey = curMenu.key;
          const items = ensureDraftForKey(activeKey);

          tabsBar.innerHTML = menus.map(m => `
            <button type="button" class="${m.key === activeKey ? 'adm-btn-gold-sm' : 'adm-btn-outline-sm'}" data-dm-tab="${esc(m.key)}" style="display:inline-flex;align-items:center;gap:5px">
              <span>${m.icon}</span>
              <span>${esc(m.label)}</span>
              ${!m.visible ? '<small style="color:#dc2626">(مخفي)</small>' : ''}
            </button>
          `).join('');

          headBox.innerHTML = `
            <div class="adm-form-grid" style="align-items:end">
              <label>عنوان القائمة الرئيسية في الهيدر (Drop Menu Title)
                <input type="text" id="dm-menu-title" value="${esc(curMenu.label)}">
              </label>
              ${curMenu.isCustomTop ? `
                <label>الرابط الأساسي للقائمة (URL)
                  <input type="text" id="dm-menu-url" value="${esc(curMenu.url)}" dir="ltr" placeholder="page/...">
                </label>
              ` : `
                <div>
                  <label class="adm-switch" style="padding-bottom:8px">
                    <input type="checkbox" id="dm-menu-visible" ${curMenu.visible ? 'checked' : ''}>
                    <span>إظهار قائمة "${esc(curMenu.label)}" في الهيدر العلوي</span>
                  </label>
                </div>
              `}
            </div>
          `;

          if (itemsHeading) {
            itemsHeading.textContent = `عناصر القائمة المنسدلة "${curMenu.label}" (${items.length})`;
          }

          itemsList.innerHTML = items.length ? items.map((it, idx) => `
            <div class="adm-repeater-card dm-item-row" data-dm-idx="${idx}" style="padding:10px 12px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
                <strong style="font-size:12.5px;color:#0d2a3a">#${idx + 1} — ${esc(it.label || 'عنصر جديد')}</strong>
                <div style="display:flex;gap:4px">
                  <button type="button" class="adm-btn-outline-sm" data-dm-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="تحريك لأعلى">↑</button>
                  <button type="button" class="adm-btn-outline-sm" data-dm-move="${idx}:1" ${idx === items.length - 1 ? 'disabled' : ''} title="تحريك لأسفل">↓</button>
                  <button type="button" class="adm-btn-danger-sm" data-dm-del="${idx}" title="حذف من القائمة المنسدلة">🗑 حذف</button>
                </div>
              </div>
              <div class="adm-form-grid">
                <label>الاسم المعروض في الـ Drop Menu *
                  <input type="text" class="dm-it-label" value="${esc(it.label)}" placeholder="مثال: Luxury Dahabiya أو عروض الشتاء" required>
                </label>
                <label>الرابط (اتركه فارغاً لإنشاء صفحة جديدة بنفس الاسم تلقائياً)
                  <input type="text" class="dm-it-url" value="${esc(it.url)}" dir="ltr" placeholder="تلقائي: page/...">
                </label>
                <label class="full-col">أو اختر صفحة موجودة من الموقع لربطها بهذا العنصر
                  <select class="dm-it-pick">${urlOptionsHtml}</select>
                </label>
              </div>
            </div>
          `).join('') : '<div class="adm-empty" style="padding:20px">لا توجد عناصر في هذه القائمة المنسدلة حالياً — اضغط "+ إضافة عنصر" أو "📄 + إنشاء صفحة جديدة داخل هذه القائمة".</div>';
        };

        renderActiveMenuEditor();

        tabsBar.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-dm-tab]');
          if (!btn) return;
          syncCurrentDomToDraft();
          activeKey = btn.dataset.dmTab;
          ensureDraftForKey(activeKey);
          renderActiveMenuEditor();
        });

        $('#btn-dm-new-top', dlg)?.addEventListener('click', () => {
          syncCurrentDomToDraft();
          if (!Array.isArray(s.customNavItems)) s.customNavItems = [];
          const newKey = 'custom-nav-' + Date.now().toString(36).slice(-4);
          const newTitle = 'New Menu';
          const pg = ensureLinkedCustomPage(st, { title: newTitle });
          s.customNavItems.push({
            id: newKey,
            key: newKey,
            label: newTitle,
            url: 'page/' + pg.slug
          });
          draftItemsByKey[newKey] = [{ label: newTitle, url: 'page/' + pg.slug }];
          activeKey = newKey;
          renderActiveMenuEditor();
        });

        $('#btn-dm-add-item', dlg)?.addEventListener('click', () => {
          syncCurrentDomToDraft();
          const arr = ensureDraftForKey(activeKey);
          arr.push({ label: 'صفحة أو رابط جديد', url: '' });
          renderActiveMenuEditor();
          const lastInputs = $$('.dm-it-label', itemsList);
          const lastInp = lastInputs[lastInputs.length - 1];
          if (lastInp) { lastInp.focus(); lastInp.select(); }
        });

        $('#btn-dm-create-page-here', dlg)?.addEventListener('click', () => {
          syncCurrentDomToDraft();
          const pType = (activeKey === 'nile-cruises' || activeKey === 'dahabiyas') ? 'cruise' : 'standard';
          const pg = buildDefaultCustomPage(pType);
          pg.navParent = activeKey;
          pg.showInNavbar = true;
          st.customPages = st.customPages || [];
          st.customPages.push(pg);
          dlg.close();
          openCustomPageDrawer(st, pg.id, targetOrCb, { isNewWizard: true });
        });

        $('#btn-dm-reset-menu', dlg)?.addEventListener('click', () => {
          delete s.dropMenus[activeKey];
          draftItemsByKey[activeKey] = getDefaultDropMenuChildren(st, activeKey).map(([l, u]) => ({ label: l, url: u }));
          renderActiveMenuEditor();
          showToast('تمت استعادة العناصر الافتراضية للقائمة — اضغط حفظ للتأكيد');
        });

        itemsList.addEventListener('click', (e) => {
          const mv = e.target.closest('[data-dm-move]');
          if (mv) {
            syncCurrentDomToDraft();
            const [idxStr, dirStr] = mv.dataset.dmMove.split(':');
            const idx = Number(idxStr), dir = Number(dirStr);
            const arr = ensureDraftForKey(activeKey);
            const targetIdx = idx + dir;
            if (targetIdx >= 0 && targetIdx < arr.length) {
              [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
              renderActiveMenuEditor();
            }
            return;
          }
          const del = e.target.closest('[data-dm-del]');
          if (del) {
            syncCurrentDomToDraft();
            const idx = Number(del.dataset.dmDel);
            const arr = ensureDraftForKey(activeKey);
            arr.splice(idx, 1);
            renderActiveMenuEditor();
          }
        });

        itemsList.addEventListener('change', (e) => {
          const pick = e.target.closest('.dm-it-pick');
          if (pick && pick.value) {
            const row = pick.closest('.dm-item-row');
            const urlInp = row?.querySelector('.dm-it-url');
            if (urlInp) urlInp.value = pick.value;
          }
        });

        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-dropmenu-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          syncCurrentDomToDraft();

          for (const [mKey, items] of Object.entries(draftItemsByKey)) {
            const cleanItems = [];
            for (const it of items) {
              const lbl = String(it.label || '').trim();
              if (!lbl) continue;
              let u = String(it.url || '').trim().replace(/^#\/?/, '');
              if (!u) {
                const pType = (mKey === 'nile-cruises' || mKey === 'dahabiyas') ? 'cruise' : 'standard';
                const pg = ensureLinkedCustomPage(st, { title: lbl, pageType: pType });
                pg.navParent = mKey;
                pg.showInNavbar = true;
                pg.navLabel = lbl;
                u = `page/${pg.slug}`;
              } else if (u.startsWith('page/')) {
                const slug = u.slice(5);
                const existingPg = (st.customPages || []).find(p => p && p.slug === slug);
                if (existingPg) {
                  existingPg.navParent = mKey;
                  existingPg.showInNavbar = true;
                  existingPg.navLabel = lbl;
                } else {
                  const pType = (mKey === 'nile-cruises' || mKey === 'dahabiyas') ? 'cruise' : 'standard';
                  const createdPg = ensureLinkedCustomPage(st, { title: lbl, slug, pageType: pType });
                  createdPg.navParent = mKey;
                  createdPg.showInNavbar = true;
                  createdPg.navLabel = lbl;
                  u = `page/${createdPg.slug}`;
                }
              }
              cleanItems.push({ label: lbl, url: u });
            }
            s.dropMenus[mKey] = cleanItems;

            // Any customPage that previously had navParent === mKey but is no longer in cleanItems gets showInNavbar = false
            const activeUrlsInMenu = new Set(cleanItems.map(x => x.url));
            (st.customPages || []).forEach(cp => {
              if (cp && (cp.navParent || 'about') === mKey && cp.showInNavbar !== false) {
                if (!activeUrlsInMenu.has(`page/${cp.slug}`)) {
                  cp.showInNavbar = false;
                }
              }
            });
          }

          st.settings = s;
          dlg.close();
          await finishSave(targetOrCb, 'تم حفظ وتحديث القوائم المنسدلة (Drop Menus) بنجاح ✓', beforeSnap);
        });
      }
    });
  }

  function openCustomPageDrawer(st, pageId, targetOrCb, opts = {}) {
    const pg = (st.customPages || []).find(p => p.id === pageId);
    if (!pg) return;
    const beforeSnap = captureSnapshot();
    if (pg.pageType === 'cruise') ensureCustomPageCruiseDefaults(pg);
    let draftBlocks = JSON.parse(JSON.stringify(pg.blocks || []));
    const prevNavParent = pg.navParent || 'about';

    const renderBlocks = (wrap) => {
      wrap.innerHTML = draftBlocks.map((blk, i) => {
        const hasItemsList = ['cards-grid', 'highlights', 'cruise-itinerary', 'cruise-pricing', 'faq'].includes(blk.type);
        const itemsText = (blk.items || []).map(it => {
          if (blk.type === 'faq') return `${it.q || it.title || ''} | ${it.a || it.desc || ''}`;
          return `${it.title || it.q || ''} | ${it.desc || it.text || it.a || ''}`;
        }).join('\n');
        return `
        <div class="adm-repeater-card" data-blk-idx="${i}">
          <div class="adm-repeater-head">
            <strong>بلوك #${i + 1} (${esc(blk.type || 'text-image')})</strong>
            <button type="button" class="adm-btn-danger-sm" data-del-blk="${i}">حذف</button>
          </div>
          <div class="adm-form-grid">
            <label>العنوان <input type="text" data-blk-f="heading" value="${esc(blk.heading || '')}"></label>
            <label>العنوان الفرعي <input type="text" data-blk-f="eyebrow" value="${esc(blk.eyebrow || '')}"></label>
            ${!hasItemsList ? `<label class="full-col">المحتوى <textarea rows="2" data-blk-f="body">${esc(blk.body || blk.sub || '')}</textarea></label>` : ''}
            ${blk.type === 'text-image' ? `<div class="full-col">${mediaFieldHtml('blk_img_' + i, 'صورة أو فيديو البلوك', blk.image || '', false)}</div>` : ''}
            ${(blk.type === 'cta-banner' || blk.type === 'editorial') ? `
              <label>نص الزر <input type="text" data-blk-f="btnText" value="${esc(blk.btnText || blk.ctaText || '')}"></label>
              <label>رابط الزر <input type="text" data-blk-f="btnUrl" value="${esc(blk.btnUrl || blk.ctaUrl || '')}" dir="ltr"></label>
            ` : ''}
            ${hasItemsList ? `
              <label class="full-col">${blk.type === 'faq' ? 'الأسئلة والإجابات (السؤال | الإجابة في كل سطر)' : 'العناصر (العنوان | الوصف في كل سطر)'}
                <textarea rows="3" data-blk-f="itemsText">${esc(itemsText)}</textarea>
              </label>
            ` : ''}
          </div>
        </div>
      `;}).join('') || '<div class="adm-empty">لا توجد بلوكات إضافية بعد.</div>';
      bindMediaUploadFields(wrap);
    };

    const isCruise = pg.pageType === 'cruise';
    const cs = pg.cruiseSections || {};
    const navOptions = getAvailableNavParentOptions(st);
    const currentPlacement = (pg.showInNavbar === false || pg.navParent === 'none')
      ? 'none'
      : (pg.navParent || (isCruise ? 'nile-cruises' : 'beyond-the-nile'));

    openSlideDrawer({
      title: opts.isNewWizard ? '📄 إنشاء صفحة جديدة وتحديد مكان وضعها في الـ Drop Menu' : `تحرير الصفحة ومكان وضعها: ${pg.title}`,
      subtitle: `/#/page/${pg.slug}`,
      bodyHtml: `
        <form id="adm-live-page-form" class="adm-drawer-form">
          <div class="adm-page-type-box" style="margin:0 0 14px;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px">
            <span class="adm-field-lbl" style="display:block;margin-bottom:8px;font-weight:800;color:#0d2a3a">1. نوع الصفحة (هل هي صفحة عادية أم صفحة لـ Cruise؟)</span>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:8px;border:2px solid ${!isCruise ? '#c7a36a' : '#e2e8f0'};background:#fff;cursor:pointer">
                <input type="radio" name="pageType" value="standard" ${!isCruise ? 'checked' : ''} data-live-ptype-radio>
                <div>
                  <strong style="display:block;font-size:13px">📄 صفحة عادية</strong>
                  <small style="color:#64748b;font-size:11px">محتوى وبلوكات مرنة</small>
                </div>
              </label>
              <label style="display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:8px;border:2px solid ${isCruise ? '#c7a36a' : '#e2e8f0'};background:#fff;cursor:pointer">
                <input type="radio" name="pageType" value="cruise" ${isCruise ? 'checked' : ''} data-live-ptype-radio>
                <div>
                  <strong style="display:block;font-size:13px">🚢 صفحة كروز (Cruise)</strong>
                  <small style="color:#64748b;font-size:11px">جدول أيام، أسعار، كبائن وحجز</small>
                </div>
              </label>
            </div>
          </div>

          <div class="adm-placement-box" style="margin:0 0 14px;padding:12px 14px;background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px">
            <span class="adm-field-lbl" style="display:block;margin-bottom:8px;font-weight:800;color:#0d2a3a">2. 📍 أين سيتم وضع هذه الصفحة؟ (اختر الـ Drop Menu في الهيدر وأماكن الظهور)</span>
            <div class="adm-form-grid">
              <label class="full-col">اختر القائمة المنسدلة (Drop Menu) التي ستوضع الصفحة بداخلها *
                <select name="navPlacement" id="live-page-nav-placement" style="font-weight:700;border-color:#d97706">
                  ${navOptions.map(o => `<option value="${esc(o.value)}" ${currentPlacement === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                </select>
              </label>
              <label>الاسم المعروض داخل الـ Drop Menu (اتركه فارغاً لاستخدام عنوان الصفحة)
                <input type="text" name="navLabel" value="${esc(pg.navLabel || '')}" placeholder="افتراضياً: نفس عنوان الصفحة">
              </label>
              <label>ترتيب ظهور الصفحة داخل الـ Drop Menu
                <select name="navPosition">
                  <option value="end" ${pg.navPosition !== 'start' ? 'selected' : ''}>في نهاية القائمة المنسدلة</option>
                  <option value="start" ${pg.navPosition === 'start' ? 'selected' : ''}>في بداية القائمة المنسدلة (أول عنصر)</option>
                </select>
              </label>
            </div>
            <div class="adm-toggles-row" style="margin-top:10px;background:#fff;border-color:#fde68a">
              <label class="adm-switch"><input type="checkbox" name="enabled" ${pg.enabled !== false ? 'checked' : ''}><span>الصفحة منشورة</span></label>
              <label class="adm-switch"><input type="checkbox" name="showOnHome" ${pg.showOnHome ? 'checked' : ''}><span>إظهار بطاقة بالصفحة الرئيسية</span></label>
              <label class="adm-switch"><input type="checkbox" name="showInFooter" ${pg.showInFooter ? 'checked' : ''}><span>إظهار الرابط في الفوتر</span></label>
            </div>
          </div>

          <div class="adm-form-grid">
            <label>3. عنوان الصفحة (يُنشئ الرابط تلقائياً بنفس الاسم) * <input type="text" name="title" value="${esc(pg.title)}" required autofocus></label>
            <label>الوسم العلوي (Eyebrow) <input type="text" name="heroEyebrow" value="${esc(pg.heroEyebrow || pg.eyebrow || '')}"></label>
            <div class="full-col">${mediaFieldHtml('heroImage', 'صورة الغلاف (أو فيديو الخلفية)', pg.heroImage || 'assets/egypt-temple.webp', false)}</div>
            <label class="full-col">الوصف الرئيسي <textarea name="heroSub" rows="2">${esc(pg.heroSub || pg.subtitle || '')}</textarea></label>
          </div>

          <div id="live-page-cruise-fields" style="margin-top:12px;padding:12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;${isCruise ? '' : 'display:none'}">
            <h4 style="margin:0 0 10px;color:#0d2a3a">🚢 إعدادات صفحة الكروز وبرنامج الإبحار</h4>
            <div class="adm-form-grid">
              <label>الفئة (Tier)
                <select name="tier">
                  <option value="Luxury" ${pg.tier === 'Luxury' ? 'selected' : ''}>Luxury / فاخرة</option>
                  <option value="Deluxe" ${pg.tier === 'Deluxe' ? 'selected' : ''}>Deluxe / ديلوكس</option>
                  <option value="Standard" ${(pg.tier === 'Standard' || pg.tier === 'Superior') ? 'selected' : ''}>Standard / قياسية</option>
                  <option value="Private" ${pg.tier === 'Private' ? 'selected' : ''}>Private / خاصة</option>
                </select>
              </label>
              <label>عدد الليالي <input type="number" name="nights" value="${Number(pg.nights) || 4}" min="1"></label>
              <label>نص المدة <input type="text" name="duration" value="${esc(pg.duration || '5 Days / 4 Nights')}"></label>
              <label>السعر الأساسي للفرد ($) <input type="number" name="basePrice" value="${Number(pg.basePrice) || 890}" min="1"></label>
              <label>خط الإبحار <input type="text" name="route" value="${esc(pg.route || 'Luxor → Aswan')}"></label>
              <label>مواعيد الإبحار <input type="text" name="departureDays" value="${esc(pg.departureDays || 'Weekly & Private Departures')}"></label>
              <div class="full-col">${mediaFieldHtml('heroVideo', 'فيديو الهيرو الصامت لصفحة الكروز', pg.heroVideo || 'assets/videos/hero-cruise-1.mp4', true)}</div>
              <label class="full-col">ملخص الكروز <textarea name="summary" rows="2">${esc(pg.summary || '')}</textarea></label>
            </div>
            <div class="adm-toggles-row" style="margin-top:10px;flex-wrap:wrap;gap:10px">
              <label class="adm-switch"><input type="checkbox" name="cs_subnav" ${cs.subnav !== false ? 'checked' : ''}><span>شريط الأقسام</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_highlights" ${cs.highlights !== false ? 'checked' : ''}><span>المميزات</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_itinerary" ${cs.itinerary !== false ? 'checked' : ''}><span>جدول الأيام</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_facilities" ${cs.facilities !== false ? 'checked' : ''}><span>المرافق</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_sightseeing" ${cs.sightseeing !== false ? 'checked' : ''}><span>المزارات</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_pricing" ${cs.pricing !== false ? 'checked' : ''}><span>الأسعار</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_included" ${cs.included !== false ? 'checked' : ''}><span>المشمول</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_policy" ${cs.policy !== false ? 'checked' : ''}><span>السياسة</span></label>
              <label class="adm-switch"><input type="checkbox" name="cs_booking" ${cs.booking !== false ? 'checked' : ''}><span>نموذج الحجز</span></label>
            </div>
          </div>

          <hr class="adm-sep">
          <div class="adm-drawer-sec-head" style="flex-wrap:wrap;gap:8px">
            <h4>بلوكات المحتوى (${draftBlocks.length})</h4>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="text-image">+ نص وصورة</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="cards-grid">+ شبكة كروت</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="highlights">+ مميزات</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="cruise-itinerary">+ جدول أيام</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="cruise-pricing">+ أسعار كروز</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="faq">+ أسئلة شائعة</button>
              <button type="button" class="adm-btn-outline-sm" data-add-live-blk="cta-banner">+ بانر CTA</button>
            </div>
          </div>
          <div id="live-page-blocks" style="display:grid;gap:10px"></div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button><button type="submit" form="adm-live-page-form" class="adm-btn-gold">${opts.isNewWizard ? 'إنشاء الصفحة ووضعها في القائمة الآن ✓' : 'حفظ وتطبيق ✓'}</button>`,
      onOpen: (dlg) => {
        const blkWrap = $('#live-page-blocks', dlg);
        renderBlocks(blkWrap);

        const cruiseBox = $('#live-page-cruise-fields', dlg);
        $$('[data-live-ptype-radio]', dlg).forEach(r => {
          r.addEventListener('change', () => {
            if (cruiseBox) cruiseBox.style.display = r.value === 'cruise' && r.checked ? '' : 'none';
          });
        });

        const syncBlocksFromDom = () => {
          $$('.adm-repeater-card', blkWrap).forEach((card, i) => {
            if (!draftBlocks[i]) return;
            const h = card.querySelector('[data-blk-f="heading"]');
            const eb = card.querySelector('[data-blk-f="eyebrow"]');
            const b = card.querySelector('[data-blk-f="body"]');
            const im = card.querySelector(`[name="blk_img_${i}"]`);
            const bt = card.querySelector('[data-blk-f="btnText"]');
            const bu = card.querySelector('[data-blk-f="btnUrl"]');
            const itTxt = card.querySelector('[data-blk-f="itemsText"]');
            if (h) draftBlocks[i].heading = h.value;
            if (eb) draftBlocks[i].eyebrow = eb.value;
            if (b) { draftBlocks[i].body = b.value; draftBlocks[i].sub = b.value; }
            if (im) draftBlocks[i].image = im.value;
            if (bt) { draftBlocks[i].btnText = bt.value; draftBlocks[i].ctaText = bt.value; }
            if (bu) { draftBlocks[i].btnUrl = bu.value; draftBlocks[i].ctaUrl = bu.value; }
            if (itTxt) {
              draftBlocks[i].items = String(itTxt.value || '').split(/\r?\n/).filter(Boolean).map((line, lIdx) => {
                const p = line.split('|');
                const c0 = (p[0] || '').trim(), c1 = (p[1] || '').trim();
                if (draftBlocks[i].type === 'faq') return { q: c0, a: c1 };
                return { num: '0' + (lIdx + 1), title: c0, desc: c1, text: c1 };
              });
            }
          });
        };

        $$('[data-add-live-blk]', dlg).forEach(btn => {
          btn.addEventListener('click', () => {
            syncBlocksFromDom();
            draftBlocks.push(buildNewPageBlockByType(btn.dataset.addLiveBlk));
            renderBlocks(blkWrap);
          });
        });

        blkWrap.addEventListener('click', (e) => {
          const del = e.target.closest('[data-del-blk]');
          if (!del) return;
          syncBlocksFromDom();
          draftBlocks.splice(Number(del.dataset.delBlk), 1);
          renderBlocks(blkWrap);
        });

        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-live-page-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          syncBlocksFromDom();
          const fd = new FormData(e.target);
          pg.pageType = fd.get('pageType') === 'cruise' ? 'cruise' : 'standard';
          const nextTitle = (fd.get('title') || '').trim() || pg.title;
          const oldSlug = pg.slug;
          pg.title = nextTitle;
          const nextSlug = buildUniqueSlugForList(st.customPages || [], pg, nextTitle, 'page');
          if (nextSlug && nextSlug !== oldSlug) {
            pg.slug = nextSlug;
            if (oldSlug) migrateRouteScopeData(st, 'page/' + oldSlug, 'page/' + nextSlug);
          }
          pg.heroEyebrow = fd.get('heroEyebrow');
          pg.eyebrow = pg.heroEyebrow;
          pg.heroImage = fd.get('heroImage');
          pg.heroSub = fd.get('heroSub');
          pg.subtitle = pg.heroSub;
          if (pg.pageType === 'cruise') {
            ensureCustomPageCruiseDefaults(pg);
            pg.tier = fd.get('tier') || pg.tier;
            pg.nights = Number(fd.get('nights')) || 4;
            pg.duration = fd.get('duration') || pg.duration;
            pg.basePrice = Number(fd.get('basePrice')) || 890;
            pg.route = fd.get('route') || pg.route;
            pg.departureDays = fd.get('departureDays') || pg.departureDays;
            pg.heroVideo = fd.get('heroVideo') || pg.heroVideo;
            pg.summary = fd.get('summary') || pg.summary;
            pg.cruiseSections = {
              subnav: fd.get('cs_subnav') === 'on',
              highlights: fd.get('cs_highlights') === 'on',
              itinerary: fd.get('cs_itinerary') === 'on',
              facilities: fd.get('cs_facilities') === 'on',
              sightseeing: fd.get('cs_sightseeing') === 'on',
              pricing: fd.get('cs_pricing') === 'on',
              included: fd.get('cs_included') === 'on',
              policy: fd.get('cs_policy') === 'on',
              booking: fd.get('cs_booking') === 'on'
            };
          }
          const navPlacement = fd.get('navPlacement') || 'beyond-the-nile';
          pg.enabled = fd.get('enabled') === 'on';
          pg.showInNavbar = navPlacement !== 'none';
          pg.navParent = navPlacement === 'none' ? 'none' : navPlacement;
          pg.navLabel = (fd.get('navLabel') || '').trim();
          pg.navPosition = fd.get('navPosition') === 'start' ? 'start' : 'end';
          pg.showOnHome = fd.get('showOnHome') === 'on';
          pg.showInFooter = fd.get('showInFooter') === 'on';
          pg.blocks = draftBlocks;
          syncPagePlacementInDropMenus(st, pg, prevNavParent);
          dlg.close();
          const chosenOpt = navOptions.find(o => o.value === navPlacement);
          const placeTxt = navPlacement === 'none' ? '' : ` ووضعها في (${chosenOpt?.menuName || navPlacement})`;
          await finishSave(() => {
            if (opts.isNewWizard || location.hash.startsWith('#/page/' + oldSlug)) {
              location.hash = `#/page/${pg.slug}`;
            }
            if (typeof targetOrCb === 'function') targetOrCb();
          }, `تم حفظ صفحة "${pg.title}" (${pg.pageType === 'cruise' ? 'صفحة كروز 🚢' : 'صفحة عادية 📄'})${placeTxt} ✓`, beforeSnap);
        });
      }
    });
  }

  const HOME_SECTION_EDITORS = {
    hero: {
      title: 'تحرير واجهة البداية والفيديو (Hero & Video)',
      fields: [
        { key: 'heroEyebrow', label: 'النص التمهيدي العلوي (Eyebrow)', type: 'text', full: true },
        { key: 'heroTitle', label: 'العنوان الرئيسي (يدعم <em> و <br>)', type: 'text', full: true },
        { key: 'heroSub', label: 'الوصف التحتي', type: 'textarea', full: true },
        { key: 'heroVideo', label: 'فيديو الواجهة التلقائي الصامت (MP4 / يوتيوب)', type: 'video', full: true },
        { key: 'heroImage', label: 'صورة الغلاف البديلة (Poster)', type: 'image', full: true },
        { key: 'primaryBtnText', label: 'نص الزر الأساسي', type: 'text' },
        { key: 'primaryBtnUrl', label: 'رابط الزر الأساسي', type: 'text', dir: 'ltr' },
        { key: 'secondaryBtnText', label: 'نص الزر الثانوي', type: 'text' },
        { key: 'secondaryBtnUrl', label: 'رابط الزر الثانوي', type: 'text', dir: 'ltr' }
      ]
    },
    search: {
      title: 'تحرير شريط البحث السريع',
      fields: [
        { key: 'searchCaption', label: 'العنوان الصغير', type: 'text' },
        { key: 'searchQuestion', label: 'سؤال شريط البحث', type: 'text' },
        { key: 'searchBtnText', label: 'نص زر البحث', type: 'text' }
      ]
    },
    intro: {
      title: 'تحرير قسم فلسفة الموقع (Philosophy Intro)',
      fields: [
        { key: 'introEyebrow', label: 'العنوان الصغير (Eyebrow)', type: 'text', full: true },
        { key: 'introTitle', label: 'العنوان الرئيسي (يدعم <em> و <br>)', type: 'text', full: true },
        { key: 'introBody', label: 'النص الوصفي', type: 'textarea', full: true },
        { key: 'introLinkText', label: 'نص الرابط', type: 'text' },
        { key: 'introLinkUrl', label: 'مسار الرابط', type: 'text', dir: 'ltr' }
      ]
    },
    featuredCruises: {
      title: 'تحرير عنوان قسم الكروز والذهبيات',
      fields: [
        { key: 'cruisesEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'cruisesTitle', label: 'العنوان الرئيسي (يدعم <em>)', type: 'text', full: true },
        { key: 'cruisesSub', label: 'الوصف', type: 'textarea', full: true }
      ]
    },
    sightseeingHome: {
      title: 'تحرير عنوان قسم المزارات السياحية',
      fields: [
        { key: 'sightEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'sightTitle', label: 'العنوان الرئيسي (يدعم <em>)', type: 'text', full: true },
        { key: 'sightSub', label: 'الوصف', type: 'textarea', full: true },
        { key: 'sightBtnText', label: 'نص زر استكشاف كل المزارات', type: 'text', full: true }
      ]
    },
    signature: {
      title: 'تحرير قسم الدهبية والرحلات الهادئة (Signature)',
      fields: [
        { key: 'signatureEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'signatureTitle', label: 'العنوان الرئيسي (يدعم <em> و <br>)', type: 'text', full: true },
        { key: 'signatureBody', label: 'النص الوصفي', type: 'textarea', full: true },
        { key: 'signatureImage', label: 'الصورة الجانبية', type: 'image', full: true },
        { key: 'signaturePoint1', label: 'نقطة 01', type: 'text', full: true },
        { key: 'signaturePoint2', label: 'نقطة 02', type: 'text', full: true },
        { key: 'signaturePoint3', label: 'نقطة 03', type: 'text', full: true },
        { key: 'signatureBtnText', label: 'نص الزر', type: 'text' },
        { key: 'signatureBtnUrl', label: 'رابط الزر', type: 'text', dir: 'ltr' }
      ]
    },
    featuredAddons: {
      title: 'تحرير عنوان قسم الإضافات والبرامج الملحقة',
      fields: [
        { key: 'addonsEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'addonsTitle', label: 'العنوان الرئيسي (يدعم <em>)', type: 'text', full: true },
        { key: 'addonsSub', label: 'الوصف', type: 'textarea', full: true }
      ]
    },
    journeysFeature: {
      title: 'تحرير قسم الرحلات المتكاملة (Journeys Banner)',
      fields: [
        { key: 'journeysEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'journeysTitle', label: 'العنوان الرئيسي (يدعم <em> و <br>)', type: 'text', full: true },
        { key: 'journeysBody', label: 'الوصف', type: 'textarea', full: true },
        { key: 'journeysBtnText', label: 'نص الزر', type: 'text' },
        { key: 'journeysBtnUrl', label: 'رابط الزر', type: 'text', dir: 'ltr' },
        { key: 'journeysCard1Sub', label: 'وسم الكارت الأول', type: 'text' },
        { key: 'journeysCard1Title', label: 'عنوان الكارت الأول', type: 'text' },
        { key: 'journeysCard1Image', label: 'صورة الكارت الأول', type: 'image', full: true },
        { key: 'journeysCard2Sub', label: 'وسم الكارت الثاني', type: 'text' },
        { key: 'journeysCard2Title', label: 'عنوان الكارت الثاني', type: 'text' },
        { key: 'journeysCard2Image', label: 'صورة الكارت الثاني', type: 'image', full: true }
      ]
    },
    storiesSection: {
      title: 'تحرير عنوان قسم مقالات وقصص النيل',
      fields: [
        { key: 'storiesEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'storiesTitle', label: 'العنوان الرئيسي (يدعم <em>)', type: 'text', full: true },
        { key: 'storiesSub', label: 'الوصف', type: 'textarea', full: true }
      ]
    },
    closingBanner: {
      title: 'تحرير البانر الختامي (Closing Call-to-Action)',
      fields: [
        { key: 'closingEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'closingTitle', label: 'العنوان الرئيسي (يدعم <em> و <br>)', type: 'text', full: true },
        { key: 'closingBody', label: 'النص الوصفي', type: 'textarea', full: true },
        { key: 'closingImage', label: 'صورة الخلفية', type: 'image', full: true },
        { key: 'closingBtnText', label: 'نص الزر', type: 'text' },
        { key: 'closingBtnUrl', label: 'رابط الزر', type: 'text', dir: 'ltr' }
      ]
    },
    customPagesHome: {
      title: 'تحرير عنوان قسم الصفحات المضافة للرئيسية',
      fields: [
        { key: 'customPagesEyebrow', label: 'العنوان الصغير', type: 'text', full: true },
        { key: 'customPagesTitle', label: 'العنوان الرئيسي (يدعم <em>)', type: 'text', full: true }
      ]
    }
  };

  function renderSchemaFieldHtml(f, val) {
    const cls = f.full ? 'class="full-col"' : '';
    const dirAttr = f.dir ? `dir="${f.dir}"` : '';
    if (f.type === 'image' || f.type === 'video') {
      return `<div ${cls}>${mediaFieldHtml(f.key, f.label, val || '', f.type === 'video')}</div>`;
    }
    if (f.type === 'textarea') {
      return `<label ${cls}>${esc(f.label)}<textarea name="${esc(f.key)}" rows="3" ${dirAttr}>${esc(val || '')}</textarea></label>`;
    }
    if (f.type === 'color') {
      return `<label ${cls}>${esc(f.label)}<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="color" name="${esc(f.key)}" value="${esc(val || '#0d2a3a')}" style="width:52px;height:40px;padding:2px;margin:0"><code dir="ltr">${esc(val || '')}</code></div></label>`;
    }
    return `<label ${cls}>${esc(f.label)}<input type="text" name="${esc(f.key)}" value="${esc(val || '')}" ${dirAttr}></label>`;
  }

  function isValidTripadvisorUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return false;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      return /^([a-z0-9-]+\.)*tripadvisor\.[a-z]{2,3}(\.[a-z]{2})?$/i.test(parsed.hostname);
    } catch {
      return false;
    }
  }

  function bindTripadvisorUrlValidation(inputEl, errorEl) {
    if (!inputEl) return () => true;
    const errId = errorEl?.id || '';
    const linkError = (shown) => {
      if (!errId) return;
      const ids = (inputEl.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errId);
      if (shown) ids.push(errId);
      if (ids.length) inputEl.setAttribute('aria-describedby', ids.join(' '));
      else inputEl.removeAttribute('aria-describedby');
    };
    let touched = false;
    const validate = (showMsg = true) => {
      const val = inputEl.value.trim();
      const valid = !val || isValidTripadvisorUrl(val);
      inputEl.setCustomValidity(valid ? '' : 'يرجى إدخال رابط صحيح لحساب Tripadvisor مثل: https://www.tripadvisor.com/...');
      if (showMsg) {
        inputEl.classList.toggle('user-invalid-fallback', !valid);
        inputEl.setAttribute('aria-invalid', valid ? 'false' : 'true');
        linkError(!valid);
        if (errorEl) errorEl.hidden = valid;
      }
      return valid;
    };
    inputEl.setAttribute('aria-invalid', 'false');
    inputEl.addEventListener('input', () => {
      inputEl.setCustomValidity('');
      if (touched || inputEl.classList.contains('user-invalid-fallback')) validate(true);
    });
    inputEl.addEventListener('blur', () => {
      if (inputEl.value.trim()) {
        touched = true;
        validate(true);
      } else {
        inputEl.classList.remove('user-invalid-fallback');
        inputEl.setAttribute('aria-invalid', 'false');
        linkError(false);
        if (errorEl) errorEl.hidden = true;
      }
    });
    inputEl.addEventListener('invalid', () => {
      touched = true;
      validate(true);
    });
    return () => {
      touched = true;
      return validate(true);
    };
  }

  function applyTripadvisorSyncToState(st, rawUrl, syncRes = null) {
    if (!st.settings) st.settings = {};
    const prev = st.settings.tripadvisor || {};
    const cleanUrl = (syncRes?.normalizedUrl || rawUrl || '').trim();
    const ta = {
      enabled: prev.enabled !== false,
      showInFooter: prev.showInFooter !== false,
      showRatingSummary: prev.showRatingSummary !== false,
      eyebrow: prev.eyebrow || 'VERIFIED GUEST VOICES · TRIPADVISOR',
      title: prev.title || 'Rated by Travelers <em>on Tripadvisor.</em>',
      subtitle: prev.subtitle || 'Authentic Nile cruise & dahabiya experiences shared directly by guests from around the world.',
      businessName: prev.businessName || st.settings.brandName || 'NileTrails',
      rating: typeof prev.rating === 'number' ? prev.rating : 4.9,
      reviewCount: typeof prev.reviewCount === 'number' ? prev.reviewCount : 0,
      lastSyncedAt: prev.lastSyncedAt || '',
      syncSource: prev.syncSource || 'manual',
      reviews: Array.isArray(prev.reviews) ? prev.reviews : [],
      ...prev,
      url: cleanUrl
    };
    if (syncRes && syncRes.businessName && (!prev.businessName || prev.businessName === 'NileTrails' || prev.businessName === st.settings.brandName)) {
      ta.businessName = syncRes.businessName;
    }
    if (syncRes && syncRes.synced) {
      if (typeof syncRes.rating === 'number' && syncRes.rating > 0) ta.rating = syncRes.rating;
      if (typeof syncRes.reviewCount === 'number' && syncRes.reviewCount >= 0) ta.reviewCount = syncRes.reviewCount;
      if (Array.isArray(syncRes.reviews) && syncRes.reviews.length) {
        const manualPinned = (Array.isArray(prev.reviews) ? prev.reviews : []).filter(r => r && r.manual);
        const merged = [...syncRes.reviews];
        manualPinned.forEach(m => {
          if (!merged.some(x => x.id === m.id)) merged.push(m);
        });
        ta.reviews = merged;
      }
      ta.lastSyncedAt = syncRes.lastSyncedAt || new Date().toISOString();
      ta.syncSource = 'tripadvisor-auto';
    }
    if (cleanUrl) {
      ta.enabled = true;
      const secs = st.homeConfig?.sections || st.homeConfig?.sectionsOrder || [];
      const taSec = secs.find(x => x && x.id === 'tripadvisorReviews');
      if (taSec) taSec.enabled = true;
    }
    st.settings.tripadvisor = ta;
    return ta;
  }

  function renderTripadvisorReviewItemRow(rev, idx, total) {
    return `
      <div class="adm-ta-rev-row" data-ta-rev-idx="${idx}" style="background:#fff;border:1px solid #d9e2e8;border-radius:10px;padding:14px;display:grid;gap:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong style="color:#0b2638;font-size:13px">تقييم #${idx + 1} — ${esc(rev.author || 'Guest Traveler')}</strong>
          <div style="display:flex;gap:6px">
            <button type="button" class="adm-btn-outline-sm" data-ta-move="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="adm-btn-outline-sm" data-ta-move="down" ${idx === total - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="adm-btn-danger-sm" data-ta-del>🗑 حذف</button>
          </div>
        </div>
        <div class="adm-form-grid">
          <label>اسم العميل (Author) <input type="text" class="ta-r-author" value="${esc(rev.author || '')}" placeholder="e.g. Sarah M."></label>
          <label>الدولة أو نوع الرحلة <input type="text" class="ta-r-loc" value="${esc(rev.location || '')}" placeholder="United Kingdom · 4-Night Cruise"></label>
          <label>التقييم (من 5 نقاط)
            <select class="ta-r-rating">
              ${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${Number(rev.rating || 5) === n ? 'selected' : ''}>${n} / 5 ${'●'.repeat(n)}${'○'.repeat(5 - n)}</option>`).join('')}
            </select>
          </label>
          <label>التاريخ <input type="text" class="ta-r-date" value="${esc(rev.date || '')}" placeholder="e.g. October 2025"></label>
          <label class="full-col">عنوان التقييم (Headline) <input type="text" class="ta-r-title" value="${esc(rev.title || '')}" placeholder="Unforgettable Nile journey..."></label>
          <label class="full-col">نص التقييم (Review Text) <textarea class="ta-r-text" rows="2">${esc(rev.text || '')}</textarea></label>
          <label class="full-col">رابط التقييم المباشر على Tripadvisor (اختياري) <input type="url" class="ta-r-url" value="${esc(rev.url || '')}" dir="ltr" placeholder="https://www.tripadvisor.com/..."></label>
        </div>
      </div>
    `;
  }

  function openTripadvisorDrawer(st, targetOrCb = '#app') {
    const beforeSnap = captureSnapshot();
    const s = st.settings || (st.settings = {});
    const ta = {
      enabled: true,
      showInFooter: true,
      showRatingSummary: true,
      eyebrow: 'VERIFIED GUEST VOICES · TRIPADVISOR',
      title: 'Rated by Travelers <em>on Tripadvisor.</em>',
      subtitle: 'Authentic Nile cruise & dahabiya experiences shared directly by guests from around the world.',
      businessName: s.brandName || 'NileTrails',
      rating: 4.9,
      reviewCount: 0,
      url: '',
      reviews: [],
      ...(s.tripadvisor || {})
    };
    let workingReviews = JSON.parse(JSON.stringify(Array.isArray(ta.reviews) ? ta.reviews : []));

    openSlideDrawer({
      title: '🦉 تقييمات حساب Tripadvisor (Tripadvisor Reviews)',
      subtitle: 'أدخل رابط حسابك على Tripadvisor لجلب التقييمات وربط شارة الثقة في الصفحة الرئيسية والفوتر',
      bodyHtml: `
        <form id="adm-ta-drawer-form" class="adm-drawer-form" novalidate>
          <div style="background:linear-gradient(135deg,#eefaf5,#f8fcfb);border:1.5px solid #00aa6c;border-radius:12px;padding:14px 16px;margin-bottom:14px">
            <label for="ta-drawer-url" style="font-weight:800;color:#0b2638;display:block;margin-bottom:4px">
              رابط صفحة أو حساب شركتك على Tripadvisor
            </label>
            <span id="ta-drawer-url-hint" style="display:block;font-size:12px;color:#3d5a67;margin-bottom:8px">
              الصيغة المطلوبة: <code>https://www.tripadvisor.com/Attraction_Review-...</code> أو رابط صفحتك الرسمي على Tripadvisor
            </span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:stretch">
              <input type="url" id="ta-drawer-url" name="url" value="${esc(ta.url || '')}"
                dir="ltr" autocorrect="off" autocapitalize="none" spellcheck="false"
                aria-describedby="ta-drawer-url-hint" data-error="ta-drawer-url-err"
                placeholder="https://www.tripadvisor.com/Attraction_Review-g294205-Reviews-..."
                style="flex:1;min-width:240px;padding:10px 12px;border:1px solid #9bd1ba;border-radius:8px;background:#fff">
              <button type="button" class="adm-btn-gold" id="btn-ta-drawer-sync" style="white-space:nowrap">↻ جلب ومزامنة التقييمات الآن</button>
            </div>
            <div id="ta-drawer-url-err" class="adm-field-error" hidden>
              <span role="img" aria-label="خطأ">❌</span> يرجى إدخال رابط Tripadvisor صحيح يبدأ بـ https:// (مثال: https://www.tripadvisor.com/...)
            </div>
            <div id="ta-drawer-sync-status" role="status" aria-live="polite" style="margin-top:8px;font-size:12px;color:#0b4d38;min-height:18px"></div>
          </div>

          <div class="adm-form-grid">
            <label>اسم النشاط على Tripadvisor <input type="text" name="businessName" value="${esc(ta.businessName || s.brandName || 'NileTrails')}"></label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
              <label>متوسط التقييم (من 5) <input type="number" step="0.1" min="1" max="5" name="rating" value="${esc(ta.rating ?? 4.9)}" dir="ltr"></label>
              <label>إجمالي عدد التقييمات <input type="number" min="0" name="reviewCount" value="${esc(ta.reviewCount ?? workingReviews.length)}" dir="ltr"></label>
            </div>
            <label>الوسم العلوي للقسم (Eyebrow) <input type="text" name="eyebrow" value="${esc(ta.eyebrow)}" dir="ltr"></label>
            <label>عنوان القسم الرئيسي (يدعم &lt;em&gt;) <input type="text" name="title" value="${esc(ta.title)}" dir="ltr"></label>
            <label class="full-col">الوصف المختصر تحت العنوان <textarea name="subtitle" rows="2" dir="ltr">${esc(ta.subtitle)}</textarea></label>
          </div>

          <div style="display:flex;gap:18px;flex-wrap:wrap;margin:12px 0 16px">
            <label class="adm-switch"><input type="checkbox" name="enabled" ${ta.enabled !== false ? 'checked' : ''}><span>تفعيل القسم في الموقع</span></label>
            <label class="adm-switch"><input type="checkbox" name="showRatingSummary" ${ta.showRatingSummary !== false ? 'checked' : ''}><span>عرض بطاقة ملخص التقييم</span></label>
            <label class="adm-switch"><input type="checkbox" name="showInFooter" ${ta.showInFooter !== false ? 'checked' : ''}><span>إظهار شارة Tripadvisor في الفوتر</span></label>
          </div>

          <div class="adm-drawer-sec-head" style="margin-top:8px">
            <h4>التقييمات المعروضة (<span id="ta-rev-count">${workingReviews.length}</span>)</h4>
            <button type="button" class="adm-btn-primary-sm" id="btn-ta-add-rev">+ إضافة تقييم</button>
          </div>
          <div id="ta-drawer-revs-list" style="display:grid;gap:10px;margin-top:10px"></div>
        </form>
      `,
      footerHtml: `<button type="button" class="adm-btn-outline" id="btn-ta-cancel">إلغاء</button><button type="submit" form="adm-ta-drawer-form" class="adm-btn-gold">حفظ وتحديث التقييمات ✓</button>`,
      onOpen: (dlg) => {
        const urlInp = $('#ta-drawer-url', dlg);
        const urlErr = $('#ta-drawer-url-err', dlg);
        const statusEl = $('#ta-drawer-sync-status', dlg);
        const listBox = $('#ta-drawer-revs-list', dlg);
        const cntEl = $('#ta-rev-count', dlg);
        const validateUrl = bindTripadvisorUrlValidation(urlInp, urlErr);

        const collectRows = () => {
          const rows = $$('.adm-ta-rev-row', listBox);
          if (!rows.length) return workingReviews;
          workingReviews = rows.map((row, idx) => ({
            id: workingReviews[idx]?.id || ('ta-rev-' + Date.now() + '-' + idx),
            author: row.querySelector('.ta-r-author')?.value?.trim() || 'Traveler',
            location: row.querySelector('.ta-r-loc')?.value?.trim() || '',
            rating: Number(row.querySelector('.ta-r-rating')?.value || 5),
            date: row.querySelector('.ta-r-date')?.value?.trim() || '',
            title: row.querySelector('.ta-r-title')?.value?.trim() || '',
            text: row.querySelector('.ta-r-text')?.value?.trim() || '',
            url: row.querySelector('.ta-r-url')?.value?.trim() || '',
            manual: true
          }));
          return workingReviews;
        };

        const renderRows = () => {
          if (cntEl) cntEl.textContent = String(workingReviews.length);
          if (!workingReviews.length) {
            listBox.innerHTML = `<div style="padding:14px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;font-size:12px;color:#5c727e;text-align:center">لا توجد تقييمات محفوظة بعد — عند لصق رابط Tripadvisor والضغط على "جلب ومزامنة" سيتم استيرادها تلقائياً متى أتاح Tripadvisor القراءة، أو يمكنك إضافة تقييماتك هنا مباشرة مع بقاء زر "عرض كل التقييمات على Tripadvisor" يعمل بالكامل.</div>`;
            return;
          }
          listBox.innerHTML = workingReviews.map((rv, idx) => renderTripadvisorReviewItemRow(rv, idx, workingReviews.length)).join('');
          $$('[data-ta-move]', listBox).forEach(btn => {
            btn.addEventListener('click', () => {
              collectRows();
              const idx = Number(btn.closest('.adm-ta-rev-row').dataset.taRevIdx);
              const dir = btn.dataset.taMove === 'up' ? -1 : 1;
              const swapIdx = idx + dir;
              if (swapIdx >= 0 && swapIdx < workingReviews.length) {
                [workingReviews[idx], workingReviews[swapIdx]] = [workingReviews[swapIdx], workingReviews[idx]];
                renderRows();
              }
            });
          });
          $$('[data-ta-del]', listBox).forEach(btn => {
            btn.addEventListener('click', () => {
              collectRows();
              const idx = Number(btn.closest('.adm-ta-rev-row').dataset.taRevIdx);
              workingReviews.splice(idx, 1);
              renderRows();
            });
          });
        };

        renderRows();

        $('#btn-ta-add-rev', dlg)?.addEventListener('click', () => {
          collectRows();
          workingReviews.unshift({
            id: 'ta-rev-' + Date.now(),
            author: 'Verified Traveler',
            location: 'Luxor to Aswan Nile Cruise',
            rating: 5,
            date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
            title: 'Memorable Nile cruise experience',
            text: 'Exceptional service from start to finish, knowledgeable Egyptologist guide, and effortless organization along the Nile.',
            url: urlInp?.value?.trim() || '',
            manual: true
          });
          renderRows();
        });

        $('#btn-ta-drawer-sync', dlg)?.addEventListener('click', async () => {
          if (!validateUrl() || !urlInp?.value?.trim()) {
            urlInp?.focus();
            if (statusEl) statusEl.textContent = '⚠ يرجى إدخال رابط Tripadvisor صحيح أولاً.';
            return;
          }
          const btn = $('#btn-ta-drawer-sync', dlg);
          if (btn) btn.disabled = true;
          if (statusEl) statusEl.textContent = '⏳ جارٍ الاتصال بـ Tripadvisor وجلب التقييمات...';
          const res = await CMS.syncTripadvisor(urlInp.value.trim());
          if (btn) btn.disabled = false;
          if (!res.ok) {
            if (statusEl) statusEl.textContent = `❌ ${res.error || 'تعذر المزامنة'}`;
            return;
          }
          if (res.businessName) dlg.querySelector('[name="businessName"]').value = res.businessName;
          if (typeof res.rating === 'number' && res.rating > 0) dlg.querySelector('[name="rating"]').value = res.rating;
          if (typeof res.reviewCount === 'number') dlg.querySelector('[name="reviewCount"]').value = res.reviewCount;
          if (res.synced && Array.isArray(res.reviews) && res.reviews.length) {
            collectRows();
            workingReviews = res.reviews;
            renderRows();
            if (statusEl) statusEl.textContent = `✅ تم استيراد ${res.reviews.length} تقييمات حقيقية من Tripadvisor بنجاح! اضغط حفظ لتثبيتها.`;
          } else {
            if (statusEl) statusEl.textContent = `ℹ ${res.message || 'تم توثيق الرابط، يمكنك إضافة تقييمات مختارة أدناه أو الاعتماد على رابط Tripadvisor المباشر.'}`;
          }
        });

        $('#btn-ta-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-ta-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          if (!validateUrl()) {
            urlInp?.focus();
            return;
          }
          collectRows();
          const fd = new FormData(e.target);
          const cleanUrl = String(fd.get('url') || '').trim();
          st.settings.tripadvisor = {
            ...ta,
            url: cleanUrl,
            businessName: String(fd.get('businessName') || s.brandName || 'NileTrails').trim(),
            rating: Math.min(5, Math.max(1, Number(fd.get('rating') || 4.9))),
            reviewCount: Math.max(0, Number(fd.get('reviewCount') || workingReviews.length) || 0),
            eyebrow: String(fd.get('eyebrow') || ta.eyebrow).trim(),
            title: String(fd.get('title') || ta.title).trim(),
            subtitle: String(fd.get('subtitle') || ta.subtitle).trim(),
            enabled: fd.get('enabled') === 'on',
            showRatingSummary: fd.get('showRatingSummary') === 'on',
            showInFooter: fd.get('showInFooter') === 'on',
            reviews: workingReviews
          };
          if (cleanUrl) {
            const secs = st.homeConfig?.sections || st.homeConfig?.sectionsOrder || [];
            const secObj = secs.find(x => x && x.id === 'tripadvisorReviews');
            if (secObj && fd.get('enabled') === 'on') secObj.enabled = true;
          }
          dlg.close();
          await finishSave(targetOrCb, 'تم حفظ وتحديث تقييمات Tripadvisor بنجاح ✓', beforeSnap);
        });
      }
    });
  }

  async function openLiveSectionEditor(targetId, onSaved = null) {
    const st = CMS.getState();
    const hc = st.homeConfig || {};
    const s = st.settings || {};
    const beforeSnap = captureSnapshot();
    const targetCb = typeof onSaved === 'function' ? onSaved : '#app';

    const commitAndFinish = async (msg) => {
      await finishSave(targetCb, msg, beforeSnap);
    };

    // Everywhere Entity & Quick-Create Routing
    if (targetId.startsWith('vessel:')) {
      return openVesselDrawer(st, targetId.slice(7), targetCb);
    }
    if (targetId.startsWith('program:')) {
      const [, vid, pid] = targetId.split(':');
      return openProgramDrawer(st, vid, pid, targetCb);
    }
    if (targetId.startsWith('sight:')) {
      const key = targetId.slice(6);
      const idx = (st.sightseeingPlaces || []).findIndex(x => x.id === key || x.slug === key);
      if (idx >= 0) return openSightDrawer(st, idx, targetCb);
    }
    if (targetId.startsWith('addon:')) {
      const key = targetId.slice(6);
      const idx = (st.addons || []).findIndex(x => x.id === key);
      if (idx >= 0) return openAddonDrawer(st, idx, targetCb);
    }
    if (targetId.startsWith('faq:')) {
      const [, idOrNew, ...scopeParts] = targetId.split(':');
      const scope = scopeParts.join(':') || 'all';
      if (idOrNew === 'new') return openFaqDrawer(st, null, targetCb, scope);
      const idx = (st.faqs || []).findIndex(x => x.id === idOrNew);
      return openFaqDrawer(st, idx >= 0 ? idx : null, targetCb, scope);
    }
    if (targetId.startsWith('collection:')) {
      const [, collKey, idOrSlug] = targetId.split(':');
      const idx = (st[collKey] || []).findIndex(x => x.id === idOrSlug || x.slug === idOrSlug);
      if (idx >= 0) return openCollectionDrawer(st, collKey, idx, targetCb);
    }
    if (targetId.startsWith('page:')) {
      return openCustomPageDrawer(st, targetId.slice(5), targetCb);
    }
    if (targetId.startsWith('set-page-type:')) {
      const rest = targetId.slice(14);
      const lastColon = rest.lastIndexOf(':');
      const scope = lastColon >= 0 ? rest.slice(0, lastColon) : 'home';
      const nextType = (lastColon >= 0 ? rest.slice(lastColon + 1) : rest) === 'cruise' ? 'cruise' : 'standard';
      const resolved = resolvePageTypeTarget(st, scope);
      resolved.obj.pageType = nextType;
      if (nextType === 'cruise') ensureCustomPageCruiseDefaults(resolved.obj);
      await commitAndFinish(nextType === 'cruise' ? 'تم تحديد نوع الصفحة: صفحة كروز (Cruise Page) 🚢' : 'تم تحديد نوع الصفحة: صفحة عادية (Standard Page) 📄');
      return;
    }
    if (targetId.startsWith('add-page-block:')) {
      const rest = targetId.slice(15);
      const lastColon = rest.lastIndexOf(':');
      const scope = lastColon >= 0 ? rest.slice(0, lastColon) : 'home';
      const blockType = lastColon >= 0 ? rest.slice(lastColon + 1) : 'cards-grid';
      const resolved = resolvePageTypeTarget(st, scope);
      if (!Array.isArray(resolved.obj.blocks)) resolved.obj.blocks = [];
      const newBlk = buildNewPageBlockByType(blockType);
      if (blockType === 'cards-grid' && Array.isArray(newBlk.items)) {
        newBlk.items.forEach((it, idx) => {
          const pg = ensureLinkedCustomPage(st, {
            title: it.title,
            image: it.image || 'assets/nile-sailing.webp',
            desc: it.desc || it.text
          });
          it.url = 'page/' + pg.slug;
          it.image = it.image || (idx % 2 === 0 ? 'assets/nile-sailing.webp' : 'assets/egypt-temple.webp');
        });
      }
      resolved.obj.blocks.push(newBlk);
      await commitAndFinish('تم إضافة القسم الجديد في الصفحة مباشرة ✓');
      return;
    }
    if (targetId === 'page-options' || targetId.startsWith('page-options:')) {
      const scope = targetId.startsWith('page-options:') ? targetId.slice(13) : '';
      return openPageOptionsDrawer(st, scope, targetCb);
    }
    if (targetId === 'dropmenus-all' || targetId.startsWith('dropmenu:')) {
      const mKey = targetId.startsWith('dropmenu:') ? targetId.slice(9) : 'nile-cruises';
      return openDropMenuDrawer(st, mKey, targetCb);
    }
    if (targetId === 'tripadvisorReviews' || targetId === 'tripadvisor') {
      return openTripadvisorDrawer(st, targetCb);
    }
    if (targetId.startsWith('gallery:')) {
      return openGalleryDrawer(st, targetId.slice(8), targetCb);
    }
    if (targetId.startsWith('create:')) {
      const [, kind, ...argParts] = targetId.split(':');
      const arg = argParts.join(':') || '';
      if (kind === 'cruise' || kind === 'dahabiya') {
        const obj = buildDefaultVessel(kind === 'dahabiya');
        const list = kind === 'dahabiya' ? (st.dahabiyas = st.dahabiyas || []) : (st.cruises = st.cruises || []);
        list.unshift(obj);
        await commitAndFinish(`تم إضافة "${obj.title}"`);
        return openVesselDrawer(st, obj.id, targetCb);
      }
      if (kind === 'program' && arg) {
        const vessel = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === arg);
        if (vessel) {
          const np = buildDefaultProgram(vessel);
          vessel.programs = vessel.programs || [];
          vessel.programs.push(np);
          await commitAndFinish('تم إضافة البرنامج الجديد');
          return openProgramDrawer(st, vessel.id, np.id, targetCb);
        }
      }
      if (kind === 'sight') {
        st.sightseeingPlaces = st.sightseeingPlaces || [];
        st.sightseeingPlaces.unshift(buildDefaultSightseeing());
        await commitAndFinish('تم إضافة مزار جديد');
        return openSightDrawer(st, 0, targetCb);
      }
      if (kind === 'addon') {
        st.addons = st.addons || [];
        st.addons.unshift(buildDefaultAddon());
        await commitAndFinish('تم إضافة Add-on جديد');
        return openAddonDrawer(st, 0, targetCb);
      }
      if (kind === 'faq') {
        return openFaqDrawer(st, null, targetCb, arg || 'all');
      }
      if (kind === 'page-wizard' || kind === 'page-in-menu' || kind === 'page') {
        st.customPages = st.customPages || [];
        const preMenu = kind === 'page-in-menu' ? (arg || 'nile-cruises') : (arg === 'cruise' ? 'nile-cruises' : 'beyond-the-nile');
        const pType = (arg === 'cruise' || preMenu === 'nile-cruises' || preMenu === 'dahabiyas') ? 'cruise' : 'standard';
        const pg = buildDefaultCustomPage(pType);
        pg.navParent = preMenu;
        pg.showInNavbar = true;
        st.customPages.push(pg);
        await commitAndFinish(pType === 'cruise' ? 'تم إنشاء صفحة كروز جديدة 🚢 — حدد اسمها والـ Drop Menu الخاص بها' : 'تم إنشاء صفحة جديدة 📄 — حدد اسمها والـ Drop Menu الخاص بها');
        return openCustomPageDrawer(st, pg.id, targetCb, { isNewWizard: true });
      }
    }

    // Static core pages editor
    if (targetId.startsWith('static:')) {
      const slug = targetId.slice(7);
      if (!st.staticPages) st.staticPages = {};
      const pg = st.staticPages[slug] || { title: slug, eyebrow: 'NILETRAILS', subtitle: '', heroImage: 'assets/nile-sailing.webp', sectionEyebrow: '', heading: '', body1: '', body2: '', sideImage: 'assets/egypt-temple.webp', ctaText: '', ctaUrl: '' };
      const fields = [
        { key: 'title', label: 'عنوان الصفحة', type: 'text' },
        { key: 'eyebrow', label: 'العنوان الفرعي العلوي (Eyebrow)', type: 'text' },
        { key: 'subtitle', label: 'وصف الغلاف العلوي', type: 'textarea', full: true },
        { key: 'heroImage', label: 'صورة غلاف الصفحة', type: 'image', full: true },
        { key: 'heroVideo', label: 'فيديو غلاف الصفحة (اختياري)', type: 'video', full: true },
        { key: 'sectionEyebrow', label: 'وسم القسم الداخلي', type: 'text' },
        { key: 'heading', label: 'العنوان الداخلي (يدعم <em> و <br>)', type: 'text' },
        { key: 'body1', label: 'الفقرة الأولى', type: 'textarea', full: true },
        { key: 'body2', label: 'الفقرة الثانية', type: 'textarea', full: true },
        { key: 'sideImage', label: 'الصورة الجانبية (إن وجدت)', type: 'image', full: true },
        { key: 'ctaText', label: 'نص الزر', type: 'text' },
        { key: 'ctaUrl', label: 'رابط الزر', type: 'text', dir: 'ltr' }
      ];
      openSlideDrawer({
        title: `تحرير صفحة: ${STATIC_PAGE_LABELS[slug] || pg.title}`,
        subtitle: `/${slug}`,
        bodyHtml: `<form id="live-sec-form" class="adm-drawer-form"><div class="adm-form-grid">${fields.map(f => renderSchemaFieldHtml(f, pg[f.key])).join('')}</div></form>`,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث الصفحة ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const updated = { ...pg };
            fields.forEach(f => { updated[f.key] = fd.get(f.key) ?? ''; });
            st.staticPages[slug] = updated;
            dlg.close();
            await commitAndFinish(`تم تحديث صفحة "${updated.title}"`);
          });
        }
      });
      return;
    }

    // Experience 4-card mosaic editor
    if (targetId === 'experiences') {
      const exps = Array.isArray(hc.experiences) ? hc.experiences : [];
      openSlideDrawer({
        title: 'تحرير شبكة التجارب الـ 4 (Discover Your Way)',
        subtitle: 'تحكم في العناوين والصور والروابط لكل كارت في الصفحة الرئيسية',
        bodyHtml: `
          <form id="live-sec-form" class="adm-drawer-form">
            <div class="adm-form-grid">
              <label class="full-col">العنوان الصغير <input type="text" name="expEyebrow" value="${esc(hc.expEyebrow)}"></label>
              <label class="full-col">العنوان الرئيسي (يدعم &lt;em&gt;) <input type="text" name="expTitle" value="${esc(hc.expTitle)}"></label>
              <label class="full-col">الوصف <textarea name="expSub" rows="2">${esc(hc.expSub)}</textarea></label>
            </div>
            <hr class="adm-sep">
            ${exps.map((ex, i) => `
              <div class="adm-repeater-card" style="margin-bottom:12px">
                <div class="adm-repeater-head"><strong>كارت 0${i + 1}: ${esc(ex.title)}</strong></div>
                <div class="adm-form-grid">
                  <label>العنوان <input type="text" name="expTitle_${i}" value="${esc(ex.title)}"></label>
                  <label>الرابط <input type="text" name="expUrl_${i}" value="${esc(ex.url)}" dir="ltr"></label>
                  <label class="full-col">الوصف المختصر <textarea name="expDesc_${i}" rows="2">${esc(ex.desc)}</textarea></label>
                  <div class="full-col">${mediaFieldHtml(`expImg_${i}`, 'الصورة', ex.image || 'assets/nile-sailing.webp', false)}</div>
                </div>
              </div>
            `).join('')}
          </form>
        `,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث الصفحة ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            hc.expEyebrow = fd.get('expEyebrow');
            hc.expTitle = fd.get('expTitle');
            hc.expSub = fd.get('expSub');
            hc.experiences = exps.map((ex, i) => ({
              ...ex,
              title: fd.get(`expTitle_${i}`),
              url: fd.get(`expUrl_${i}`),
              desc: fd.get(`expDesc_${i}`),
              image: fd.get(`expImg_${i}`)
            }));
            dlg.close();
            await commitAndFinish('تم حفظ شبكة التجارب وتحديثها');
          });
        }
      });
      return;
    }

    // Header, Logo & Top Navigation Menus Editor
    if (targetId === 'header') {
      const navKeys = [
        ['nile-cruises', 'Nile Cruises'],
        ['dahabiyas', 'Dahabiyas'],
        ['journeys', 'Journeys'],
        ['beyond-the-nile', 'Beyond the Nile'],
        ['nile-stories', 'Nile Stories'],
        ['about', 'About']
      ];
      const hiddenKeys = new Set(s.hiddenNavKeys || []);
      const customNav = Array.isArray(s.customNavItems) ? s.customNavItems : [];

      openSlideDrawer({
        title: 'تحرير الهيدر والشعار والقائمة العلوية',
        subtitle: 'تغيير اللوجو، مسميات الأزرار، إخفاء أو إظهار القوائم، وإضافة روابط علوية مخصصة',
        bodyHtml: `
          <form id="live-sec-form" class="adm-drawer-form">
            <div class="adm-form-grid">
              <label>اسم الموقع <input type="text" name="brandName" value="${esc(s.brandName)}"></label>
              <label>الشعار المختصر <input type="text" name="tagline" value="${esc(s.tagline)}"></label>
              <div class="full-col">${mediaFieldHtml('brandLogo', 'صورة الشعار (Logo)', s.brandLogo || 'assets/niletrails-logo.png', false)}</div>
              <label>نص الزر الثاني بالهيدر <input type="text" name="headerSecondaryText" value="${esc(s.headerSecondaryText || 'Nubian & Nile')}"></label>
              <label>رابط الزر الثاني <input type="text" name="headerSecondaryUrl" value="${esc(s.headerSecondaryUrl || 'beyond-the-nile/nubian-and-the-nile')}" dir="ltr"></label>
              <label>نص الزر الأساسي بالهيدر <input type="text" name="headerPrimaryText" value="${esc(s.headerPrimaryText || 'Plan your journey')}"></label>
              <label>رابط الزر الأساسي <input type="text" name="headerPrimaryUrl" value="${esc(s.headerPrimaryUrl || 'plan-your-journey')}" dir="ltr"></label>
            </div>
            <hr class="adm-sep">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
              <h4 style="margin:0">تعديل وإخفاء القوائم الرئيسية والـ Drop Menus بالهيدر</h4>
              <button type="button" class="adm-btn-gold-sm" data-open-dropmenu="nile-cruises">☰ إدارة عناصر جميع الـ Drop Menus</button>
            </div>
            <div style="display:grid;gap:8px;margin-bottom:16px">
              ${navKeys.map(([k, defLbl]) => `
                <div style="display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #dce3e9;padding:8px 12px;border-radius:6px;flex-wrap:wrap">
                  <label class="adm-switch" style="min-width:85px"><input type="checkbox" name="showNav_${k}" ${!hiddenKeys.has(k) ? 'checked' : ''}><span>إظهار</span></label>
                  <input type="text" name="lblNav_${k}" value="${esc(s.navLabels?.[k] || defLbl)}" style="flex:1;min-width:160px;padding:7px 10px;border:1px solid #cbd3da;border-radius:4px">
                  <button type="button" class="adm-btn-outline-sm" data-open-dropmenu="${esc(k)}">✏ تعديل الـ Drop Menu (${getResolvedMenuChildren(st, k).length})</button>
                </div>
              `).join('')}
            </div>
            <div class="adm-drawer-sec-head">
              <h4>روابط إضافية مخصصة بالهيدر (${customNav.length})</h4>
              <button type="button" class="adm-btn-primary-sm" id="btn-add-custom-nav">+ إضافة رابط</button>
            </div>
            <div id="custom-nav-list" style="display:grid;gap:8px">
              ${customNav.map(ci => `
                <div class="adm-custom-nav-row" style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px">
                  <input type="text" class="cn-label" value="${esc(ci.label)}" placeholder="عنوان الرابط" style="padding:7px;border:1px solid #cbd3da;border-radius:4px">
                  <input type="text" class="cn-url" value="${esc(ci.url)}" placeholder="nile-cruises" dir="ltr" style="padding:7px;border:1px solid #cbd3da;border-radius:4px">
                  <button type="button" class="adm-btn-danger-sm btn-del-cn">×</button>
                </div>
              `).join('')}
            </div>
          </form>
        `,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث الهيدر ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $$('[data-open-dropmenu]', dlg).forEach(b => {
            b.addEventListener('click', () => {
              const mk = b.dataset.openDropmenu || 'nile-cruises';
              dlg.close();
              openDropMenuDrawer(st, mk, targetCb);
            });
          });
          const bindDel = (root) => $$('.btn-del-cn', root).forEach(b => b.addEventListener('click', () => b.closest('.adm-custom-nav-row')?.remove()));
          bindDel(dlg);
          $('#btn-add-custom-nav', dlg)?.addEventListener('click', () => {
            const box = $('#custom-nav-list', dlg);
            const row = document.createElement('div');
            row.className = 'adm-custom-nav-row';
            row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr auto;gap:8px';
            row.innerHTML = `<input type="text" class="cn-label" value="Special Offers" placeholder="عنوان الرابط" style="padding:7px;border:1px solid #cbd3da;border-radius:4px"><input type="text" class="cn-url" value="journeys" placeholder="المسار" dir="ltr" style="padding:7px;border:1px solid #cbd3da;border-radius:4px"><button type="button" class="adm-btn-danger-sm btn-del-cn">×</button>`;
            box.appendChild(row);
            bindDel(row);
          });
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            s.brandName = fd.get('brandName');
            s.tagline = fd.get('tagline');
            s.brandLogo = fd.get('brandLogo');
            s.headerSecondaryText = fd.get('headerSecondaryText');
            s.headerSecondaryUrl = fd.get('headerSecondaryUrl');
            s.headerPrimaryText = fd.get('headerPrimaryText');
            s.headerPrimaryUrl = fd.get('headerPrimaryUrl');
            s.navLabels = s.navLabels || {};
            const nextHidden = [];
            navKeys.forEach(([k]) => {
              s.navLabels[k] = fd.get(`lblNav_${k}`);
              if (fd.get(`showNav_${k}`) !== 'on') nextHidden.push(k);
            });
            s.hiddenNavKeys = nextHidden;
            s.customNavItems = $$('.adm-custom-nav-row', dlg).map((row, idx) => ({
              id: 'cn-' + idx,
              label: row.querySelector('.cn-label')?.value?.trim(),
              url: row.querySelector('.cn-url')?.value?.trim() || ''
            })).filter(x => x.label);
            st.settings = s;
            dlg.close();
            await commitAndFinish('تم حفظ وتحديث الهيدر والقوائم');
          });
        }
      });
      return;
    }

    // Footer & Social Links Editor
    if (targetId === 'footer') {
      const fields = [
        { key: 'footerCtaEyebrow', label: 'الوسم العلوي قبل الفوتر', type: 'text', full: true },
        { key: 'footerCtaTitle', label: 'عنوان الدعوة قبل الفوتر (يدعم <em>)', type: 'text', full: true },
        { key: 'footerCtaBtnText', label: 'نص زر الفوتر العلوي', type: 'text' },
        { key: 'footerCtaBtnUrl', label: 'رابط زر الفوتر العلوي', type: 'text', dir: 'ltr' },
        { key: 'footerAbout', label: 'نبذة العلامة التجارية بالفوتر', type: 'textarea', full: true },
        { key: 'footerConvText', label: 'نص التواصل في عمود الفوتر', type: 'textarea', full: true },
        { key: 'contactEmail', label: 'البريد الإلكتروني', type: 'text', dir: 'ltr' },
        { key: 'contactPhone', label: 'الهاتف / واتساب', type: 'text', dir: 'ltr' },
        { key: 'socialInstagram', label: 'رابط Instagram (اختياري)', type: 'text', dir: 'ltr' },
        { key: 'socialFacebook', label: 'رابط Facebook (اختياري)', type: 'text', dir: 'ltr' },
        { key: 'tripadvisorUrl', label: 'رابط حساب Tripadvisor (تقييمات العملاء)', type: 'text', dir: 'ltr', full: true }
      ];
      const fVals = { ...s, tripadvisorUrl: s.tripadvisor?.url || '' };
      openSlideDrawer({
        title: 'تحرير الفوتر ومعلومات التواصل (Footer & Social)',
        subtitle: 'كل تغييرات الفوتر تنعكس فوراً في كل صفحات الموقع',
        bodyHtml: `<form id="live-sec-form" class="adm-drawer-form"><div class="adm-form-grid">${fields.map(f => renderSchemaFieldHtml(f, fVals[f.key])).join('')}</div></form>`,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث الفوتر ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            fields.forEach(f => {
              if (f.key === 'tripadvisorUrl') return;
              s[f.key] = fd.get(f.key) ?? '';
            });
            const taUrl = String(fd.get('tripadvisorUrl') || '').trim();
            if (!s.tripadvisor) s.tripadvisor = {};
            s.tripadvisor.url = taUrl;
            st.settings = s;
            dlg.close();
            await commitAndFinish('تم حفظ وتحديث الفوتر ومعلومات التواصل');
          });
        }
      });
      return;
    }

    // Dedicated Logo Editor & Uploader
    if (targetId === 'logo') {
      openSlideDrawer({
        title: 'تعديل ورفع شعار الموقع (Brand Logo)',
        subtitle: 'ارفع صورة اللوجو من جهازك بصيغة (PNG شفاف أو SVG أو WebP) ليتم تحديثه فوراً في كامل الموقع',
        bodyHtml: `
          <form id="live-sec-form" class="adm-drawer-form">
            <div class="adm-form-grid">
              <div class="full-col">
                ${mediaFieldHtml('brandLogo', 'شعار الموقع (Logo)', s.brandLogo || 'assets/niletrails-logo.png', false)}
              </div>
              <label>اسم الموقع (Brand Name)
                <input type="text" name="brandName" value="${esc(s.brandName || 'NileTrails')}">
              </label>
              <label>الشعار المختصر (Tagline)
                <input type="text" name="tagline" value="${esc(s.tagline || '')}">
              </label>
            </div>
            <div style="margin-top:16px;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
              <span class="adm-field-lbl" style="margin-bottom:10px;display:block">معاينة اللوجو المباشرة على خلفيات الموقع:</span>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <div style="background:#0b2638;padding:16px;border-radius:8px;text-align:center">
                  <small style="color:#94a3b8;display:block;margin-bottom:8px">خلفية الهيدر والفوتر الداكنة</small>
                  <img id="logo-preview-dark" src="${esc(s.brandLogo || 'assets/niletrails-logo.png')}" alt="Dark Header Preview" style="height:42px;width:auto;max-width:170px;object-fit:contain">
                </div>
                <div style="background:#fcfaf6;padding:16px;border-radius:8px;text-align:center;border:1px solid #e2e8f0">
                  <small style="color:#64748b;display:block;margin-bottom:8px">خلفية الصفحات الفاتحة</small>
                  <img id="logo-preview-light" src="${esc(s.brandLogo || 'assets/niletrails-logo.png')}" alt="Light Surface Preview" style="height:42px;width:auto;max-width:170px;object-fit:contain">
                </div>
              </div>
            </div>
          </form>
        `,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث اللوجو ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          const logoInp = dlg.querySelector('[name="brandLogo"]');
          const pDark = $('#logo-preview-dark', dlg);
          const pLight = $('#logo-preview-light', dlg);
          const syncPrevs = () => {
            const v = logoInp?.value?.trim();
            if (v) {
              if (pDark) pDark.src = v;
              if (pLight) pLight.src = v;
            }
          };
          logoInp?.addEventListener('input', syncPrevs);
          logoInp?.addEventListener('change', syncPrevs);
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            s.brandLogo = fd.get('brandLogo') || s.brandLogo;
            s.brandName = fd.get('brandName') || s.brandName;
            s.tagline = fd.get('tagline') || s.tagline;
            st.settings = s;
            dlg.close();
            await commitAndFinish('تم تحديث وحفظ لوجو الموقع بنجاح ✓');
          });
        }
      });
      return;
    }

    // Design System Studio (Colors, Presets, Logo, Font Scale, Radius with instant live preview)
    if (targetId === 'theme') {
      const th = { navy: '#0d2a3a', gold: '#c7a36a', cream: '#fcfaf6', fontScale: 1, radius: 2, preset: 'royal-navy', ...(s.theme || {}) };
      const applyPreviewCss = (next) => {
        const root = document.documentElement;
        if (next.navy) { root.style.setProperty('--navy', next.navy); root.style.setProperty('--deep', next.navy); }
        if (next.gold) root.style.setProperty('--gold', next.gold);
        if (next.cream) root.style.setProperty('--cream', next.cream);
        root.style.setProperty('--font-scale', String(next.fontScale || 1));
        root.style.setProperty('--radius-base', `${Number(next.radius ?? 2)}px`);
      };
      let committed = false;

      openSlideDrawer({
        title: 'استوديو الهوية والألوان وشعار الموقع (Brand & Theme Studio)',
        subtitle: 'تعديل ورفع لوجو الموقع، وتخصيص ألوان العلامة التجارية مع معاينة حية فورية',
        bodyHtml: `
          <form id="live-sec-form" class="adm-drawer-form">
            <div class="adm-drawer-section">
              <div class="adm-drawer-sec-head">
                <h4>1. شعار وهوية الموقع (Brand Logo)</h4>
                <small style="color:#64748b">ارفع لوجو جديد من جهازك أو اختر من المكتبة</small>
              </div>
              <div class="full-col">
                ${mediaFieldHtml('brandLogo', 'صورة اللوجو (يدعم PNG شفاف، WebP، أو SVG)', s.brandLogo || 'assets/niletrails-logo.png', false)}
              </div>
              <div style="margin-top:12px;display:flex;align-items:center;gap:14px;background:#0b2638;padding:12px 16px;border-radius:10px;border:1px solid rgba(199,163,106,0.35)">
                <img id="theme-logo-preview" src="${esc(s.brandLogo || 'assets/niletrails-logo.png')}" alt="Logo Preview" style="height:38px;width:auto;max-width:180px;object-fit:contain;background:rgba(255,255,255,0.08);padding:4px 8px;border-radius:6px">
                <div style="color:#e2edf3;font-size:12px">
                  <strong style="display:block;color:#fff">معاينة الشعار على خلفية الهيدر</strong>
                  <span style="color:#94a3b8">يتم تحديث الشعار فوراً في الهيدر والفوتر ولكل الزوار</span>
                </div>
              </div>
            </div>

            <div class="adm-drawer-section" style="margin-top:14px">
              <div class="adm-drawer-sec-head">
                <h4>2. ألوان وهوية الموقع (Color Palette)</h4>
              </div>
              <div class="adm-theme-presets">
                <span class="adm-field-lbl" style="grid-column:1/-1">قوالب ألوان فاخرة بضغطة واحدة (Presets)</span>
                ${Object.entries(LUXURY_THEME_PRESETS).map(([k, p]) => `
                  <button type="button" class="adm-preset-chip ${th.preset === k ? 'is-selected' : ''}" data-theme-preset="${k}">
                    <span class="adm-preset-dots">
                      <i style="background:${p.navy}"></i>
                      <i style="background:${p.gold}"></i>
                      <i style="background:${p.cream};border:1px solid #ccc"></i>
                    </span>
                    <span>${esc(p.label)}</span>
                  </button>
                `).join('')}
              </div>
              <hr class="adm-sep">
              <div class="adm-form-grid">
                ${renderSchemaFieldHtml({ key: 'navy', label: 'اللون الأساسي الكحلي (Primary)', type: 'color', full: true }, th.navy)}
                ${renderSchemaFieldHtml({ key: 'gold', label: 'اللون الذهبي المميز (Accent)', type: 'color', full: true }, th.gold)}
                ${renderSchemaFieldHtml({ key: 'cream', label: 'خلفية الصفحات الفاتحة (Surface)', type: 'color', full: true }, th.cream)}
                <label class="full-col">حجم الخط العام للموقع (<span id="lbl-font-scale">${Math.round((Number(th.fontScale) || 1) * 100)}%</span>)
                  <input type="range" name="fontScale" min="0.90" max="1.14" step="0.02" value="${Number(th.fontScale) || 1}">
                </label>
                <label class="full-col">استدارة الأزرار والكروت (<span id="lbl-radius-val">${Number(th.radius ?? 2)}px</span>)
                  <input type="range" name="radius" min="0" max="16" step="2" value="${Number(th.radius ?? 2)}">
                </label>
              </div>
              <input type="hidden" name="preset" value="${esc(th.preset || 'royal-navy')}">
              <button type="button" id="btn-reset-theme" class="adm-btn-outline-sm" style="margin-top:14px">↺ استعادة ألوان NileTrails الأصلية</button>
            </div>
          </form>
        `,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتطبيق الهوية واللوجو ✓</button>`,
        onOpen: (dlg) => {
          const logoInp = dlg.querySelector('[name="brandLogo"]');
          const logoPrev = $('#theme-logo-preview', dlg);
          const syncLogo = () => {
            if (logoPrev && logoInp?.value) logoPrev.src = logoInp.value;
          };
          logoInp?.addEventListener('input', syncLogo);
          logoInp?.addEventListener('change', syncLogo);

          const readForm = () => ({
            navy: dlg.querySelector('[name="navy"]').value,
            gold: dlg.querySelector('[name="gold"]').value,
            cream: dlg.querySelector('[name="cream"]').value,
            fontScale: Number(dlg.querySelector('[name="fontScale"]').value) || 1,
            radius: Number(dlg.querySelector('[name="radius"]').value) || 0,
            preset: dlg.querySelector('[name="preset"]').value || 'custom'
          });
          const syncLivePreview = () => {
            const cur = readForm();
            const fsEl = $('#lbl-font-scale', dlg);
            const rdEl = $('#lbl-radius-val', dlg);
            if (fsEl) fsEl.textContent = `${Math.round(cur.fontScale * 100)}%`;
            if (rdEl) rdEl.textContent = `${cur.radius}px`;
            dlg.querySelectorAll('input[type="color"]').forEach(c => {
              const code = c.parentElement?.querySelector('code');
              if (code) code.textContent = c.value;
            });
            applyPreviewCss(cur);
          };

          $$('input[type="color"], input[type="range"]', dlg).forEach(inp => {
            inp.addEventListener('input', () => {
              dlg.querySelector('[name="preset"]').value = 'custom';
              $$('[data-theme-preset]', dlg).forEach(b => b.classList.remove('is-selected'));
              syncLivePreview();
            });
          });

          $$('[data-theme-preset]', dlg).forEach(btn => {
            btn.addEventListener('click', () => {
              const p = LUXURY_THEME_PRESETS[btn.dataset.themePreset];
              if (!p) return;
              dlg.querySelector('[name="navy"]').value = p.navy;
              dlg.querySelector('[name="gold"]').value = p.gold;
              dlg.querySelector('[name="cream"]').value = p.cream;
              dlg.querySelector('[name="fontScale"]').value = p.fontScale;
              dlg.querySelector('[name="radius"]').value = p.radius;
              dlg.querySelector('[name="preset"]').value = btn.dataset.themePreset;
              $$('[data-theme-preset]', dlg).forEach(b => b.classList.toggle('is-selected', b === btn));
              syncLivePreview();
            });
          });

          $('#btn-reset-theme', dlg)?.addEventListener('click', () => {
            dlg.querySelector('[data-theme-preset="royal-navy"]')?.click();
          });

          dlg.addEventListener('close', () => {
            if (!committed) applyPreviewCss(th);
          });

          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const nextLogo = fd.get('brandLogo')?.toString().trim();
            if (nextLogo) s.brandLogo = nextLogo;
            s.theme = readForm();
            st.settings = s;
            committed = true;
            dlg.close();
            await commitAndFinish('تم حفظ وتطبيق هوية التصميم واللوجو بنجاح ✓');
          });
        }
      });
      return;
    }

    // Schema-based Homepage Section Editor (hero, search, intro, featuredCruises, sightseeingHome, signature, etc.)
    const schema = HOME_SECTION_EDITORS[targetId];
    if (schema) {
      const pts = Array.isArray(hc.signaturePoints) ? hc.signaturePoints : ['', '', ''];
      const vals = {
        ...hc,
        signaturePoint1: pts[0] || '',
        signaturePoint2: pts[1] || '',
        signaturePoint3: pts[2] || ''
      };
      openSlideDrawer({
        title: schema.title,
        subtitle: 'كل التعديلات تظهر فوراً على الموقع للعملاء',
        bodyHtml: `<form id="live-sec-form" class="adm-drawer-form"><div class="adm-form-grid">${schema.fields.map(f => renderSchemaFieldHtml(f, vals[f.key])).join('')}</div></form>`,
        footerHtml: `<button type="button" class="adm-btn-outline" id="btn-live-cancel">إلغاء</button><button type="submit" form="live-sec-form" class="adm-btn-gold">حفظ وتحديث فوراً ✓</button>`,
        onOpen: (dlg) => {
          $('#btn-live-cancel', dlg)?.addEventListener('click', () => dlg.close());
          $('#live-sec-form', dlg)?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            schema.fields.forEach(f => {
              if (!f.key.startsWith('signaturePoint')) {
                hc[f.key] = fd.get(f.key) ?? '';
              }
            });
            if (targetId === 'signature') {
              hc.signaturePoints = [fd.get('signaturePoint1'), fd.get('signaturePoint2'), fd.get('signaturePoint3')].filter(Boolean);
            }
            st.homeConfig = hc;
            dlg.close();
            await commitAndFinish(`تم حفظ تعديلات "${schema.title}"`);
          });
        }
      });
    }
  }

  function renderSiteBuilderTab(st) {
    const s = st.settings || {};
    const th = s.theme || { navy: '#0d2a3a', gold: '#c7a36a', cream: '#fcfaf6' };
    const staticKeys = Object.keys(STATIC_PAGE_LABELS);

    return `
      <div class="adm-section-head">
        <div>
          <h2>التحكم الشامل بالهوية والقوائم والفوتر والصفحات</h2>
          <p>تحكم بالكامل في اللوجو، ألوان الموقع، قوائم الهيدر، الفوتر، وتعديل كل نصوص وصور الصفحات الثابتة — أو شغّل وضع التحرير المباشر فوق الموقع الحي!</p>
        </div>
        <button type="button" class="adm-btn-gold" data-enable-live-edit="true">${ADM_ICONS.sparkle}<span>فتح الموقع بوضع التحرير المباشر</span></button>
      </div>

      <div class="adm-grid-2">
        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>الهيدر واللوجو والقائمة العلوية</h3>
              <p class="adm-card-sub">${esc(s.brandName)} · ${(s.hiddenNavKeys || []).length} قوائم مخفية · ${(s.customNavItems || []).length} روابط إضافية</p>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="adm-btn-gold-sm" data-edit-live-sec="logo">${ADM_ICONS.edit}<span>تعديل ورفع اللوجو</span></button>
              <button type="button" class="adm-btn-outline-sm" data-edit-live-sec="header">${ADM_ICONS.edit}<span>تعديل الهيدر والقوائم</span></button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <img src="${esc(s.brandLogo || 'assets/niletrails-logo.png')}" alt="Logo" style="height:46px;width:auto;max-width:180px;background:#0b2638;padding:6px 12px;border-radius:8px;border:1px solid #dce2e8;object-fit:contain">
            <div style="flex:1;min-width:180px">
              <small style="color:#5c727e;display:block">الشعار الحالي في الهيدر والفوتر. اضغط لرفع لوجو جديد من جهازك فوراً.</small>
              <button type="button" class="adm-btn-primary-sm" data-edit-live-sec="logo" style="margin-top:6px">⬆ رفع وتغيير اللوجو</button>
            </div>
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>الفوتر ومعلومات التواصل والسوشيال</h3>
              <p class="adm-card-sub">${esc(s.contactEmail)} · ${esc(s.contactPhone)}</p>
            </div>
            <button type="button" class="adm-btn-gold-sm" data-edit-live-sec="footer">${ADM_ICONS.edit}<span>تعديل الفوتر</span></button>
          </div>
          <p style="margin:0;font-size:13px;color:#5c727e;unicode-bidi:plaintext">${esc(s.footerAbout || '')}</p>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>ألوان وهوية الموقع واللوجو (Theme & Logo)</h3>
              <p class="adm-card-sub">تعديل ورفع اللوجو، وتخصيص الألوان لتنعكس فوراً على كامل الموقع</p>
            </div>
            <button type="button" class="adm-btn-gold-sm" data-edit-live-sec="theme">${ADM_ICONS.sitebuilder}<span>تعديل الهوية واللوجو</span></button>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <span class="pill" style="background:${esc(th.navy)};color:#fff">Navy: ${esc(th.navy)}</span>
            <span class="pill" style="background:${esc(th.gold)};color:#092434">Gold: ${esc(th.gold)}</span>
            <span class="pill" style="background:${esc(th.cream)};color:#092434;border:1px solid #ccc">Cream: ${esc(th.cream)}</span>
            <span class="pill price" style="display:inline-flex;align-items:center;gap:6px">
              <img src="${esc(s.brandLogo || 'assets/niletrails-logo.png')}" alt="" style="height:14px;width:auto">
              <span>اللوجو</span>
            </span>
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>الصفحات الأساسية الثابتة (${staticKeys.length})</h3>
              <p class="adm-card-sub">تحرير نصوص وصور وفيديوهات صفحات: عن الشركة، الذهبية، السفر، التواصل، والسياسات</p>
            </div>
          </div>
          <div class="adm-static-pages-grid">
            ${staticKeys.map(k => `
              <button type="button" class="adm-static-page-btn" data-edit-live-sec="static:${k}">
                <span>${STATIC_PAGE_LABELS[k]}</span>
                <span class="adm-sp-ic">${ADM_ICONS.edit}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== HOMEPAGE TAB (WITH WORKING heroVideo & FULL SECTION EDITOR) ====================
  function renderHomepageTab(st) {
    const hc = st.homeConfig || {};
    const sections = hc.sections || hc.sectionsOrder || [];

    return `
      <div class="adm-section-head">
        <div>
          <h2>تخطيط الصفحة الرئيسية (Home Appearance)</h2>
          <p>تحكم في الفيديو الافتتاحي الصامت، كل نصوص وصور الأقسام، وإظهار أو إخفاء أو إعادة ترتيب أي قسم.</p>
        </div>
        <button type="button" class="adm-btn-gold" data-enable-live-edit="true">${ADM_ICONS.sparkle}<span>فتح الموقع بوضع التحرير المباشر</span></button>
      </div>

      <div class="adm-grid-2">
        <form id="adm-home-hero-form" class="adm-card">
          <div class="adm-card-head">
            <h3>واجهة البداية (Hero Banner & Video)</h3>
            <button type="submit" class="adm-btn-gold">حفظ التغييرات</button>
          </div>
          <div class="adm-form-grid">
            <label class="full-col">النص التمهيدي (Eyebrow) <input type="text" name="heroEyebrow" value="${esc(hc.heroEyebrow)}"></label>
            <label class="full-col">العنوان الرئيسي (يدعم &lt;em&gt; و &lt;br&gt;) <input type="text" name="heroTitle" value="${esc(hc.heroTitle)}"></label>
            <label class="full-col">الوصف السفلي <textarea name="heroSub" rows="2">${esc(hc.heroSub)}</textarea></label>
            <div class="full-col">${mediaFieldHtml('heroVideo', 'فيديو الواجهة التلقائي الصامت (Hero Video)', hc.heroVideo || '', true)}</div>
            <div class="full-col">${mediaFieldHtml('heroImage', 'صورة الغلاف البديلة (Poster Image)', hc.heroImage || '', false)}</div>
            <label>زر أساسي <input type="text" name="primaryBtnText" value="${esc(hc.primaryBtnText)}"></label>
            <label>رابط الزر الأساسي <input type="text" name="primaryBtnUrl" value="${esc(hc.primaryBtnUrl)}" dir="ltr"></label>
            <label>زر ثانوي <input type="text" name="secondaryBtnText" value="${esc(hc.secondaryBtnText)}"></label>
            <label>رابط الزر الثانوي <input type="text" name="secondaryBtnUrl" value="${esc(hc.secondaryBtnUrl)}" dir="ltr"></label>
          </div>
        </form>

        <div class="adm-card">
          <h3>أقسام الصفحة الرئيسية (${sections.length} أقسام — تحكم كامل)</h3>
          <p class="adm-card-sub" style="margin-bottom:14px">فعّل أو أخفِ أو رتّب أي قسم، واضغط "تعديل" لتحديث نصوصه وصوره بالكامل.</p>
          <div class="adm-sections-sorter">
            ${sections.map((sec, idx) => `
              <div class="adm-sec-item ${sec.enabled === false ? 'off' : ''}">
                <label class="adm-switch adm-sec-label">
                  <input type="checkbox" data-toggle-section="${idx}" ${sec.enabled !== false ? 'checked' : ''}>
                  <span><strong>${esc(sec.label)}</strong> <small dir="ltr">${esc(sec.id)}</small></span>
                </label>
                <div class="adm-sec-actions">
                  ${sec.id !== 'customPagesHome' ? `<button type="button" class="adm-btn-gold-sm" data-edit-live-sec="${esc(sec.id)}">تعديل</button>` : ''}
                  <button type="button" class="adm-icon-btn" data-move-section="${idx}:-1" title="تحريك لأعلى" aria-label="تحريك لأعلى">↑</button>
                  <button type="button" class="adm-icon-btn" data-move-section="${idx}:1" title="تحريك لأسفل" aria-label="تحريك لأسفل">↓</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== COLLECTIONS TAB (CLEAN WITH SLIDE-OVER DRAWER) ====================
  function renderCollectionsTab(st) {
    const map = {
      journeys: { label: 'البرامج المتكاملة (Journeys)', list: st.journeys || [], key: 'journeys' },
      destinations: { label: 'Beyond the Nile Destinations', list: st.destinations || [], key: 'destinations' },
      stories: { label: 'المقالات (Nile Stories)', list: st.stories || [], key: 'stories' }
    };
    const active = map[collectionSubTab] || map.journeys;

    return `
      <div class="adm-section-head">
        <div>
          <h2>المحتوى المتنوع (Journeys · Destinations · Stories)</h2>
          <p>اختر القسم وعدّل أي بطاقة في نافذة تحرير جانبية نظيفة.</p>
        </div>
        <button type="button" class="adm-btn-gold" id="btn-add-collection-item">+ إضافة عنصر جديد</button>
      </div>

      <div class="adm-toolbar">
        <div class="adm-filter-chips">
          ${Object.entries(map).map(([k, v]) => `
            <button type="button" class="adm-chip ${collectionSubTab === k ? 'active' : ''}" data-coll-subtab="${k}">${v.label} (${v.list.length})</button>
          `).join('')}
        </div>
      </div>

      <div class="adm-compact-grid">
        ${active.list.map((item, idx) => `
          <article class="adm-compact-card ${item.enabled === false ? 'is-off' : ''}">
            <div class="adm-cc-head">
              ${renderMediaThumbHtml(item.image, 'assets/egypt-temple.webp', 'adm-cc-thumb')}
              <div class="adm-cc-info">
                <span class="pill home">${esc(item.category || item.duration || item.route || active.key)}</span>
                <h4>${esc(item.name || item.title)}</h4>
                <small>${esc((item.sub || item.desc || item.excerpt || '').slice(0, 80))}...</small>
              </div>
            </div>
            <div class="adm-cc-quickbar">
              <label class="adm-switch-mini">
                <input type="checkbox" data-quick-coll-toggle="${active.key}:${idx}" ${item.enabled !== false ? 'checked' : ''}>
                <span>${item.enabled !== false ? 'مفعّل' : 'مخفي'}</span>
              </label>
              <div class="adm-cc-btns">
                <button type="button" class="adm-btn-primary-sm" data-open-coll-drawer="${active.key}:${idx}">تعديل</button>
                <button type="button" class="adm-btn-danger-sm" data-delete-coll="${active.key}:${idx}">حذف</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function openCollectionDrawer(st, collKey, idx, containerSelector) {
    const item = st[collKey]?.[idx];
    if (!item) return;
    const beforeSnap = captureSnapshot();
    const isStory = collKey === 'stories';
    const titleVal = isStory ? item.title : item.name;
    const subVal = isStory ? item.excerpt : (collKey === 'destinations' ? item.desc : item.sub);

    openSlideDrawer({
      title: `تعديل: ${titleVal}`,
      subtitle: collKey,
      bodyHtml: `
        <form id="adm-coll-drawer-form" class="adm-drawer-form">
          <div class="adm-form-grid">
            <label class="full-col">الاسم / العنوان * <input type="text" name="title" value="${esc(titleVal)}" required autofocus></label>
            <label>${isStory ? 'التصنيف' : (collKey === 'destinations' ? 'الدور / الموقع' : 'المدة')}
              <input type="text" name="meta1" value="${esc(isStory ? item.category : (collKey === 'destinations' ? item.role : item.duration))}">
            </label>
            <label>${isStory ? 'تاريخ النشر' : (collKey === 'destinations' ? 'الرابط' : 'خط السير')}
              <input type="text" name="meta2" value="${esc(isStory ? item.date : (collKey === 'destinations' ? item.slug : item.route))}">
            </label>
            <div class="full-col">${mediaFieldHtml('image', 'الصورة', item.image || 'assets/egypt-temple.webp', false)}</div>
            <label class="full-col">الوصف / المحتوى <textarea name="summary" rows="4">${esc(subVal || '')}</textarea></label>
          </div>
          <div class="adm-toggles-row" style="margin-top:12px">
            <label class="adm-switch"><input type="checkbox" name="enabled" ${item.enabled !== false ? 'checked' : ''}><span>مفعّل</span></label>
            <label class="adm-switch"><input type="checkbox" name="showOnHome" ${item.showOnHome !== false ? 'checked' : ''}><span>إظهار بالرئيسية</span></label>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="adm-btn-outline" id="btn-drawer-cancel">إلغاء</button>
        <button type="submit" form="adm-coll-drawer-form" class="adm-btn-gold">حفظ التعديل ✓</button>
      `,
      onOpen: (dlg) => {
        $('#btn-drawer-cancel', dlg)?.addEventListener('click', () => dlg.close());
        $('#adm-coll-drawer-form', dlg)?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          if (isStory) {
            item.title = fd.get('title');
            item.slug = item.slug || slugify(item.title);
            item.category = fd.get('meta1');
            item.date = fd.get('meta2');
            item.excerpt = fd.get('summary');
            item.summary = fd.get('summary');
          } else if (collKey === 'destinations') {
            item.name = fd.get('title');
            item.role = fd.get('meta1');
            item.subtitle = fd.get('meta1');
            item.desc = fd.get('summary');
          } else {
            item.name = fd.get('title');
            item.slug = item.slug || slugify(item.name);
            item.duration = fd.get('meta1');
            item.tag = fd.get('meta1');
            item.route = fd.get('meta2');
            item.sub = fd.get('summary');
            item.summary = fd.get('summary');
          }
          item.image = fd.get('image');
          item.enabled = fd.get('enabled') === 'on';
          item.showOnHome = fd.get('showOnHome') === 'on';
          dlg.close();
          await saveAndRefresh(containerSelector, 'تم حفظ التعديلات بنجاح', beforeSnap);
        });
      }
    });
  }

  // ==================== SETTINGS TAB ====================
  function renderSettingsTab(st) {
    const s = st.settings || {};
    const ta = s.tripadvisor || {};
    const taReviewsCount = Array.isArray(ta.reviews) ? ta.reviews.length : 0;
    return `
      <div class="adm-section-head">
        <div>
          <h2>إعدادات الموقع والأمان وربط Tripadvisor</h2>
          <p>إدارة اسم العلامة التجارية، العملة، أرقام التواصل وواتساب، ربط حساب Tripadvisor لعرض التقييمات، كلمة المرور، والنسخ الاحتياطي.</p>
        </div>
      </div>

      <div class="adm-grid-2">
        <form id="adm-settings-form" class="adm-card" novalidate>
          <div class="adm-card-head">
            <h3>الإعدادات العامة وربط Tripadvisor</h3>
            <button type="submit" class="adm-btn-gold">حفظ الإعدادات</button>
          </div>
          <div class="adm-form-grid">
            <div class="full-col">${mediaFieldHtml('brandLogo', 'شعار الموقع (Brand Logo)', s.brandLogo || 'assets/niletrails-logo.png', false)}</div>
            <label>اسم الموقع <input type="text" name="brandName" value="${esc(s.brandName)}"></label>
            <label>العملة (Code) <input type="text" name="currency" value="${esc(s.currency || 'USD')}" dir="ltr"></label>
            <label class="full-col">الشعار (Tagline) <input type="text" name="tagline" value="${esc(s.tagline)}"></label>
            <label>رمز العملة <input type="text" name="currencySymbol" value="${esc(s.currencySymbol || '$')}" dir="ltr"></label>
            <label>البريد الإلكتروني <input type="email" name="contactEmail" value="${esc(s.contactEmail)}" dir="ltr"></label>
            <label>رقم الهاتف <input type="text" name="contactPhone" value="${esc(s.contactPhone)}" dir="ltr"></label>
            <label>رقم واتساب الرسمي (بالمفتاح الدولي) <input type="text" name="whatsapp" value="${esc(s.whatsapp || s.contactPhone || '')}" placeholder="+201005558899" dir="ltr"></label>
            <label>نص زر واتساب الطائر <input type="text" name="whatsappCtaText" value="${esc(s.whatsappCtaText || 'Send your inquiry')}" placeholder="Send your inquiry" dir="ltr"></label>
            <label class="full-col">رابط فيديو يوتيوب (مصدر البرامج) <input type="text" name="youtubeHeroUrl" value="${esc(s.youtubeHeroUrl || '')}" dir="ltr"></label>
          </div>

          <fieldset class="adm-ta-fieldset" style="margin-top:18px;border:1.5px solid #00aa6c;border-radius:12px;padding:14px 16px;background:#f4fbf8">
            <legend style="padding:0 8px;font-weight:800;color:#0b4d38;font-size:13px">🦉 تقييمات حساب Tripadvisor (Tripadvisor Reviews)</legend>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <label for="adm-ta-url" style="font-weight:700;font-size:13px;color:#0b2638;margin:0">رابط حساب / صفحة الشركة على Tripadvisor</label>
              <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:${ta.url ? '#d1fae5' : '#fef3c7'};color:${ta.url ? '#065f46' : '#92400e'}">
                ${ta.url ? `✓ مربوط (${taReviewsCount} تقييم)` : 'غير مربوط بعد'}
              </span>
            </div>
            <span id="adm-ta-url-hint" style="display:block;font-size:12px;color:#3d5a67;margin-bottom:8px">
              أدخل رابط حسابك أو صفحتك على Tripadvisor (مثال: <code>https://www.tripadvisor.com/Attraction_Review-...</code>) ليتم جلب التقييمات وعرضها في الموقع.
            </span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:stretch">
              <input type="url" id="adm-ta-url" name="tripadvisorUrl" value="${esc(ta.url || '')}"
                dir="ltr" autocorrect="off" autocapitalize="none" spellcheck="false"
                aria-describedby="adm-ta-url-hint" data-error="adm-ta-url-err"
                placeholder="https://www.tripadvisor.com/Attraction_Review-..."
                style="flex:1;min-width:220px;padding:10px 12px;border:1px solid #9bd1ba;border-radius:8px;background:#fff">
              <button type="button" class="adm-btn-primary" id="btn-adm-ta-sync" style="white-space:nowrap">↻ مزامنة التقييمات الآن</button>
            </div>
            <div id="adm-ta-url-err" class="adm-field-error" hidden>
              <span role="img" aria-label="خطأ">❌</span> يرجى إدخال رابط Tripadvisor صحيح يبدأ بـ https://www.tripadvisor.com/...
            </div>
            <div id="adm-ta-sync-status" role="status" aria-live="polite" style="margin-top:8px;font-size:12px;color:#0b4d38;min-height:18px"></div>

            <div class="adm-form-grid" style="margin-top:10px">
              <label>التقييم العام (من 5) <input type="number" step="0.1" min="1" max="5" name="tripadvisorRating" value="${esc(ta.rating ?? 4.9)}" dir="ltr"></label>
              <label>عدد التقييمات الكلي <input type="number" min="0" name="tripadvisorReviewCount" value="${esc(ta.reviewCount ?? taReviewsCount)}" dir="ltr"></label>
            </div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;align-items:center;justify-content:space-between">
              <div style="display:flex;gap:14px;flex-wrap:wrap">
                <label class="adm-switch"><input type="checkbox" name="tripadvisorEnabled" ${ta.enabled !== false ? 'checked' : ''}><span>إظهار قسم التقييمات</span></label>
                <label class="adm-switch"><input type="checkbox" name="tripadvisorFooter" ${ta.showInFooter !== false ? 'checked' : ''}><span>إظهار الشارة بالفوتر</span></label>
              </div>
              <button type="button" class="adm-btn-outline-sm" id="btn-open-ta-manager">🦉 إدارة وتعديل التقييمات (${taReviewsCount})</button>
            </div>
          </fieldset>

          <label class="adm-switch" style="margin-top:16px">
            <input type="checkbox" name="showAdminBar" ${s.showAdminBar !== false ? 'checked' : ''}>
            <span>إظهار شريط المدير السريع بالأسفل (يظهر للمدير فقط بعد تسجيل الدخول)</span>
          </label>
        </form>

        <div style="display:flex;flex-direction:column;gap:16px">
          <form id="adm-pw-form" class="adm-card">
            <div class="adm-card-head">
              <h3>${ADM_ICONS.shield}<span>أمان لوحة التحكم (تغيير كلمة المرور)</span></h3>
              <button type="submit" class="adm-btn-primary">تحديث كلمة المرور</button>
            </div>
            <div class="adm-form-grid">
              <label class="full-col">كلمة المرور الحالية * <input type="password" name="currentPassword" required autocomplete="current-password" dir="ltr"></label>
              <label>كلمة المرور الجديدة (6 أحرف على الأقل) * <input type="password" name="newPassword" required minlength="6" autocomplete="new-password" dir="ltr"></label>
              <label>تأكيد كلمة المرور الجديدة * <input type="password" name="confirmPassword" required minlength="6" autocomplete="new-password" dir="ltr"></label>
            </div>
          </form>

          <div class="adm-card">
            <h3>النسخ الاحتياطي واستعادة النظام</h3>
            <p class="adm-card-sub">احفظ ملف نسخة احتياطية من كافة البرامج والمزارات والحجوزات أو استرجع النظام لحالته الأصلية.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:16px">
              <button type="button" class="adm-btn-primary" id="btn-export-cms">⬇ تصدير نسخة احتياطية (JSON)</button>
              <label class="adm-btn-outline" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <input type="file" id="inp-import-cms" accept="application/json,.json" hidden>
                <span>⬆ استيراد نسخة (JSON)</span>
              </label>
              <button type="button" class="adm-btn-danger-sm" id="btn-reset-cms" style="padding:10px 18px">↺ استعادة الضبط الافتراضي للموقع</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAdminLogin(containerSelector) {
    const container = $(containerSelector);
    if (!container) return;
    const brand = CMS.getState()?.settings?.brandName || 'NileTrails';
    container.innerHTML = `
      <div class="adm-login-screen" dir="rtl" lang="ar">
        <div class="adm-login-card">
          <div class="adm-login-brand">
            <span class="adm-logo-badge">NT</span>
            <div>
              <h1>لوحة تحكم ${esc(brand)}</h1>
              <p>تسجيل دخول الإدارة لإدارة الحجوزات والمحتوى المباشر</p>
            </div>
          </div>
          <form id="adm-login-form" class="adm-login-form">
            <label for="adm-password">كلمة مرور الإدارة</label>
            <input type="password" id="adm-password" name="password" required autofocus autocomplete="current-password" placeholder="أدخل كلمة المرور..." dir="ltr">
            <div id="adm-login-err" class="adm-login-err" role="alert" hidden></div>
            <button type="submit" class="adm-btn-gold" id="adm-login-btn" style="width:100%;padding:12px;font-size:15px">تسجيل الدخول ↗</button>
          </form>
          <div class="adm-login-foot">
            <a href="#/" class="adm-btn-outline-sm" style="text-decoration:none">← العودة إلى الموقع العام</a>
          </div>
        </div>
      </div>
    `;
    const form = $('#adm-login-form', container);
    const errEl = $('#adm-login-err', container);
    const btn = $('#adm-login-btn', container);
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      if (btn) btn.disabled = true;
      const pw = $('#adm-password', form)?.value || '';
      const res = await CMS.login(pw);
      if (btn) btn.disabled = false;
      if (!res.ok) {
        if (errEl) {
          errEl.textContent = res.error || 'كلمة المرور غير صحيحة';
          errEl.hidden = false;
        }
        return;
      }
      showToast('مرحباً بك في لوحة التحكم ✓');
      renderAdmin(containerSelector);
    });
  }

  // ==================== MAIN ADMIN RENDER SHELL ====================
  function buildQuickJumpIndex(st) {
    const items = [
      { label: 'التحرير المباشر فوق الموقع (نصوص، صور، حذف وإضافة)', hint: 'إجراء سريع', act: 'live' },
      { label: 'الحجوزات وطلبات العملاء', hint: 'قسم', act: 'tab', val: 'bookings' },
      { label: 'الكروزات والذهبيات وتعديل الأسعار', hint: 'قسم', act: 'tab', val: 'cruises' },
      { label: 'المزارات السياحية (Nubian & the Nile)', hint: 'قسم', act: 'tab', val: 'sightseeing' },
      { label: 'الإضافات والخدمات (Add-ons)', hint: 'قسم', act: 'tab', val: 'addons' },
      { label: 'الصفحة الرئيسية وفيديو البداية', hint: 'قسم', act: 'tab', val: 'homepage' },
      { label: 'الهوية والألوان وشعار الموقع (Theme & Logo)', hint: 'تصميم', act: 'sec', val: 'theme' },
      { label: 'تعديل ورفع لوجو الموقع (Brand Logo)', hint: 'تصميم', act: 'sec', val: 'logo' },
      { label: 'تعديل الهيدر واللوجو والقائمة العلوية', hint: 'تصميم', act: 'sec', val: 'header' },
      { label: 'الفوتر ومعلومات التواصل والسوشيال', hint: 'تصميم', act: 'sec', val: 'footer' },
      { label: 'تقييمات حساب Tripadvisor (الرابط والمزامنة)', hint: 'ثقة العملاء', act: 'sec', val: 'tripadvisorReviews' },
      { label: 'الأسئلة الشائعة (FAQ)', hint: 'قسم', act: 'tab', val: 'faqs' },
      { label: 'بناء الصفحات المخصصة', hint: 'قسم', act: 'tab', val: 'pages' },
      { label: 'الرحلات والوجهات والمقالات', hint: 'قسم', act: 'tab', val: 'collections' },
      { label: 'الإعدادات، واتساب، العملة، وكلمة المرور', hint: 'النظام', act: 'tab', val: 'settings' }
    ];
    [...(st.cruises || []), ...(st.dahabiyas || [])].forEach(v => {
      items.push({ label: `${v.title} (${v.kind === 'dahabiya' ? 'ذهبية' : 'كروز'})`, hint: 'مركب', act: 'vessel', val: v.id });
    });
    (st.sightseeingPlaces || []).forEach((pl, idx) => {
      items.push({ label: pl.title, hint: 'مزار', act: 'sight', val: String(idx) });
    });
    Object.entries(STATIC_PAGE_LABELS).forEach(([k, lbl]) => {
      items.push({ label: lbl, hint: 'صفحة ثابتة', act: 'sec', val: 'static:' + k });
    });
    return items;
  }

  function renderAdmin(containerSelector = '#app', opts = {}) {
    if (!CMS.isAuthenticated()) {
      renderAdminLogin(containerSelector);
      return;
    }
    const st = CMS.getState();
    const container = $(containerSelector);
    if (!container) return;

    const prevScroll = opts.preserveScroll ? ($('.adm-main-scroll')?.scrollTop || window.scrollY) : 0;
    const newEnqCount = (st.enquiries || []).filter(e => e.status === 'New').length;
    const fleetCount = (st.cruises?.length || 0) + (st.dahabiyas?.length || 0);

    const navSections = [
      {
        title: 'لوحة الإدارة الرئيسية',
        items: [
          { id: 'bookings', icon: ADM_ICONS.bookings, label: 'الحجوزات وطلبات العملاء', badge: newEnqCount },
          { id: 'settings', icon: ADM_ICONS.settings, label: 'إعدادات الموقع الرئيسية' }
        ]
      }
    ];

    const flatNav = navSections.flatMap(sec => sec.items);
    const currentNav = flatNav.find(n => n.id === activeTab) || flatNav[0];

    let bodyContent = '';
    if (activeTab === 'bookings') bodyContent = renderBookingsTab(st);
    else if (activeTab === 'cruises') bodyContent = renderVesselsTab(st);
    else if (activeTab === 'sightseeing') bodyContent = renderSightseeingTab(st);
    else if (activeTab === 'addons') bodyContent = renderAddonsTab(st);
    else if (activeTab === 'faqs') bodyContent = renderFaqsTab(st);
    else if (activeTab === 'pages') bodyContent = renderPagesTab(st);
    else if (activeTab === 'homepage') bodyContent = renderHomepageTab(st);
    else if (activeTab === 'sitebuilder') bodyContent = renderSiteBuilderTab(st);
    else if (activeTab === 'collections') bodyContent = renderCollectionsTab(st);
    else if (activeTab === 'settings') bodyContent = renderSettingsTab(st);

    container.innerHTML = `
      <div class="adm-shell-v2" dir="rtl" lang="ar">
        <div class="adm-nav-backdrop" id="adm-nav-backdrop" hidden></div>
        <aside class="adm-sidebar" id="adm-sidebar" aria-label="قائمة لوحة التحكم">
          <div class="adm-sidebar-brand">
            <span class="adm-logo-badge">NT</span>
            <div style="flex:1;min-width:0">
              <strong>لوحة تحكم ${esc(st.settings?.brandName || 'NileTrails')}</strong>
              <small>Atelier CMS · إدارة سهلة ومباشرة</small>
            </div>
            <button type="button" class="adm-sidebar-close" id="adm-sidebar-close" aria-label="إغلاق القائمة">✕</button>
          </div>

          <nav class="adm-sidebar-nav">
            ${navSections.map(sec => `
              <div class="adm-nav-group">
                <span class="adm-nav-group-lbl">${sec.title}</span>
                ${sec.items.map(t => `
                  <button type="button" class="adm-nav-btn ${activeTab === t.id ? 'active' : ''}" data-adm-tab="${t.id}">
                    <span class="adm-nav-ic">${t.icon}</span>
                    <span class="adm-nav-lbl">${t.label}</span>
                    ${typeof t.badge === 'number' ? `<span class="adm-nav-badge ${t.id === 'bookings' && newEnqCount > 0 ? 'hot' : ''}">${t.badge}</span>` : ''}
                  </button>
                `).join('')}
              </div>
            `).join('')}
          </nav>

          <div class="adm-sidebar-foot">
            <button type="button" class="adm-btn-gold adm-foot-live" data-enable-live-edit="true">${ADM_ICONS.sparkle}<span>التحرير المباشر للموقع</span></button>
            <div class="adm-foot-row">
              <a href="#/" class="adm-foot-link">${ADM_ICONS.external}<span>عرض الموقع</span></a>
              <button type="button" id="btn-adm-logout" class="adm-logout-btn">${ADM_ICONS.logout}<span>خروج</span></button>
            </div>
          </div>
        </aside>

        <div class="adm-workspace-col">
          <header class="adm-topbar-v2">
            <div class="adm-topbar-title">
              <button type="button" class="adm-mobile-menu-btn" id="adm-mobile-menu-btn" aria-label="فتح قائمة الأقسام" aria-expanded="false" aria-controls="adm-sidebar">${ADM_ICONS.menu}</button>
              <span class="adm-topbar-ic">${currentNav.icon}</span>
              <h1>${currentNav.label}</h1>
            </div>

            <div class="adm-cmd-wrap">
              <span class="adm-cmd-ic">${ADM_ICONS.search}</span>
              <input type="search" id="adm-cmd-search" autocomplete="off" placeholder="ابحث سريعاً عن أي إعداد، مركب، مزار، أو صفحة... (Ctrl+K)" aria-label="بحث سريع في لوحة التحكم">
              <div id="adm-cmd-results" class="adm-cmd-results" hidden></div>
            </div>

            <div class="adm-topbar-actions">
              <div class="adm-history-btns" role="group" aria-label="التراجع والإعادة">
                <button type="button" class="adm-icon-btn" id="adm-topbar-undo" ${canUndo() ? '' : 'disabled'} title="تراجع">↩</button>
                <button type="button" class="adm-icon-btn" id="adm-topbar-redo" ${canRedo() ? '' : 'disabled'} title="إعادة">↪</button>
              </div>
              <button type="button" class="adm-btn-gold-sm adm-topbar-live-cta" data-enable-live-edit="true">${ADM_ICONS.sparkle}<span>تحرير الموقع مباشرة</span></button>
              <span class="adm-sync-pill ${lastSavedTime ? 'synced' : ''}" id="adm-sync-status">
                ${lastSavedTime ? `متزامن ✓ (${lastSavedTime})` : 'متزامن ✓'}
              </span>
              <a href="#/" class="adm-btn-outline-sm adm-open-site-btn" target="_blank" title="فتح الموقع في تبويب جديد">${ADM_ICONS.external}<span>الموقع</span></a>
            </div>
          </header>

          <main class="adm-main-scroll">
            ${CMS.isDefaultPassword() && !dismissedPwNotice ? `
              <div class="adm-security-notice">
                <div style="display:flex;align-items:center;gap:8px">
                  ${ADM_ICONS.shield}
                  <span>تنبيه أمان: أنت تستخدم كلمة المرور الافتراضية. يُفضّل تغييرها قبل الإطلاق للعملاء.</span>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <button type="button" class="adm-btn-gold-sm" data-adm-tab="settings">تغيير كلمة المرور</button>
                  <button type="button" class="adm-notice-dismiss" id="btn-dismiss-pw-notice" aria-label="إخفاء التنبيه">✕</button>
                </div>
              </div>
            ` : ''}
            ${bodyContent}
          </main>
        </div>
      </div>
    `;

    bindAdminEvents(containerSelector, st);
    bindMediaUploadFields(container);

    if (opts.preserveScroll) {
      const scrollBox = $('.adm-main-scroll');
      if (scrollBox) scrollBox.scrollTop = prevScroll;
      else window.scrollTo(0, prevScroll);
    }
  }

  // ==================== EVENT BINDING ====================
  function bindAdminEvents(containerSelector, st) {
    // Responsive Mobile Sidebar Drawer
    const sidebar = $('#adm-sidebar');
    const backdrop = $('#adm-nav-backdrop');
    const menuBtn = $('#adm-mobile-menu-btn');
    const closeSidebar = () => {
      sidebar?.classList.remove('is-open');
      if (backdrop) backdrop.hidden = true;
      menuBtn?.setAttribute('aria-expanded', 'false');
    };
    const openSidebar = () => {
      sidebar?.classList.add('is-open');
      if (backdrop) backdrop.hidden = false;
      menuBtn?.setAttribute('aria-expanded', 'true');
    };
    menuBtn?.addEventListener('click', () => (sidebar?.classList.contains('is-open') ? closeSidebar() : openSidebar()));
    $('#adm-sidebar-close')?.addEventListener('click', closeSidebar);
    backdrop?.addEventListener('click', closeSidebar);

    // Quick-Jump Command Search (#adm-cmd-search + Ctrl+K)
    const cmdInput = $('#adm-cmd-search');
    const cmdBox = $('#adm-cmd-results');
    if (cmdInput && cmdBox) {
      const idxList = buildQuickJumpIndex(st);
      const runCmdItem = (it) => {
        cmdBox.hidden = true;
        cmdInput.value = '';
        closeSidebar();
        if (it.act === 'live') { setEditMode(true); location.hash = '#/'; return; }
        if (it.act === 'tab') { activeTab = it.val; searchQuery = ''; renderAdmin(containerSelector); return; }
        if (it.act === 'sec') { openLiveSectionEditor(it.val, () => renderAdmin(containerSelector, { preserveScroll: true })); return; }
        if (it.act === 'vessel') { activeTab = 'cruises'; selectedVesselId = it.val; renderAdmin(containerSelector); return; }
        if (it.act === 'sight') { activeTab = 'sightseeing'; renderAdmin(containerSelector); openSightDrawer(st, Number(it.val), containerSelector); }
      };
      const renderCmdMatches = () => {
        const q = cmdInput.value.trim().toLowerCase();
        const matches = (q ? idxList.filter(i => `${i.label} ${i.hint}`.toLowerCase().includes(q)) : idxList.slice(0, 7)).slice(0, 8);
        if (!matches.length) {
          cmdBox.innerHTML = '<div class="adm-cmd-empty">لا توجد نتائج مطابقة</div>';
        } else {
          cmdBox.innerHTML = matches.map((m, i) => `
            <button type="button" class="adm-cmd-row" data-cmd-idx="${i}">
              <span>${esc(m.label)}</span>
              <em>${esc(m.hint)}</em>
            </button>
          `).join('');
          $$('[data-cmd-idx]', cmdBox).forEach(b => {
            b.addEventListener('mousedown', (e) => {
              e.preventDefault();
              runCmdItem(matches[Number(b.dataset.cmdIdx)]);
            });
          });
        }
        cmdBox.hidden = false;
      };
      cmdInput.addEventListener('focus', renderCmdMatches);
      cmdInput.addEventListener('input', renderCmdMatches);
      cmdInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { cmdBox.hidden = true; cmdInput.blur(); }
        if (e.key === 'Enter') {
          const first = cmdBox.querySelector('.adm-cmd-row');
          if (first) { e.preventDefault(); first.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }
        }
      });
      cmdInput.addEventListener('blur', () => setTimeout(() => { cmdBox.hidden = true; }, 160));
    }

    if (!window._ntAdmShortcutsBound) {
      window._ntAdmShortcutsBound = true;
      document.addEventListener('keydown', (e) => {
        if (!location.hash.startsWith('#/admin')) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          const ci = $('#adm-cmd-search');
          ci?.focus();
          ci?.select();
        } else if (e.key === 'Escape') {
          $('#adm-sidebar')?.classList.remove('is-open');
          const bd = $('#adm-nav-backdrop');
          if (bd) bd.hidden = true;
        }
      });
    }

    $('#adm-topbar-undo')?.addEventListener('click', () => undo(() => renderAdmin(containerSelector, { preserveScroll: true })));
    $('#adm-topbar-redo')?.addEventListener('click', () => redo(() => renderAdmin(containerSelector, { preserveScroll: true })));
    $('#btn-dismiss-pw-notice')?.addEventListener('click', () => {
      dismissedPwNotice = true;
      renderAdmin(containerSelector, { preserveScroll: true });
    });

    // Fleet list quick search
    const vFilter = $('#adm-vessel-filter');
    if (vFilter) {
      vFilter.addEventListener('input', () => {
        const pos = vFilter.selectionStart;
        vesselFilterQuery = vFilter.value;
        renderAdmin(containerSelector, { preserveScroll: true });
        const nextV = $('#adm-vessel-filter');
        if (nextV) { nextV.focus(); nextV.setSelectionRange(pos, pos); }
      });
    }

    // Sidebar tab switch
    $$('[data-adm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeSidebar();
        activeTab = btn.dataset.admTab;
        searchQuery = '';
        renderAdmin(containerSelector);
      });
    });

    // Global Search input (keeps focus cleanly without full re-render typing drop? Let's re-render on 'input' and refocus!)
    const searchEl = $('#adm-global-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        const pos = searchEl.selectionStart;
        searchQuery = searchEl.value;
        renderAdmin(containerSelector, { preserveScroll: true });
        const nextInp = $('#adm-global-search');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    $('#btn-adm-logout')?.addEventListener('click', async () => {
      setEditMode(false);
      await CMS.logout();
      showToast('تم تسجيل الخروج بنجاح');
      renderAdmin(containerSelector);
    });

    // Bookings filters & status updates (dedicated server endpoints -> never collides with CMS saves)
    $$('[data-book-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        bookingStatusFilter = btn.dataset.bookFilter;
        renderAdmin(containerSelector);
      });
    });

    $('#btn-export-bookings-csv')?.addEventListener('click', () => {
      const rows = (st.enquiries || []).map(e => [
        e.id, e.createdAt, e.status, e.clientName, e.clientEmail, e.clientPhone, e.nationality,
        e.vesselTitle, e.programTitle, e.checkInDate, e.season || '', e.cabinName, e.adults, e.children || 0,
        e.estimatedTotal, (e.selectedAddons || []).map(a => a.title).join('; '), e.notes || ''
      ]);
      const header = ['Ref ID', 'Created', 'Status', 'Client Name', 'Email', 'Phone', 'Nationality', 'Vessel', 'Program', 'Check-in', 'Season', 'Cabin', 'Adults', 'Children', 'Total', 'Add-ons', 'Notes'];
      const csvEsc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = '\uFEFF' + [header, ...rows].map(r => r.map(csvEsc).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `niletrails-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      showToast('تم تصدير ملف الحجوزات (CSV) ✓');
    });

    $$('[data-enq-status]').forEach(sel => {
      sel.addEventListener('change', async () => {
        const id = sel.dataset.enqStatus;
        try {
          await CMS.updateEnquiryStatus(id, sel.value);
          showToast(`تم تحديث حالة الطلب #${id}`);
          renderAdmin(containerSelector, { preserveScroll: true });
        } catch (err) {
          showToast(err.message || 'تعذر تحديث حالة الطلب', 'error');
        }
      });
    });

    $$('[data-delete-enq]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.deleteEnq;
        const ok = await openConfirmDialog({
          title: 'حذف طلب الحجز',
          message: `هل تريد حذف الحجز #${id} نهائياً؟ لا يمكن التراجع بعد الحذف.`
        });
        if (!ok) return;
        try {
          await CMS.deleteEnquiry(id);
          showToast('تم حذف الطلب بنجاح');
          renderAdmin(containerSelector, { preserveScroll: true });
        } catch (err) {
          showToast(err.message || 'تعذر حذف الطلب', 'error');
        }
      });
    });

    // Vessel selection & edits
    $$('[data-select-vessel]').forEach(el => {
      el.addEventListener('click', () => {
        selectedVesselId = el.dataset.selectVessel;
        renderAdmin(containerSelector);
      });
    });

    $('#adm-vessel-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const vid = e.target.dataset.vesselId;
      const fd = new FormData(e.target);
      const target = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === vid);
      if (target) {
        const parsedBase = Number(fd.get('basePrice'));
        const cleanBase = Number.isFinite(parsedBase) && parsedBase >= 0 ? parsedBase : (Number(target.basePrice) || 890);
        target.title = fd.get('title');
        target.slug = target.slug || slugify(fd.get('title'));
        target.tier = fd.get('tier');
        target.route = fd.get('route');
        target.nights = Number(fd.get('nights')) || 4;
        target.basePrice = cleanBase;
        if (fd.get('syncPrimaryProgram') === 'on' && target.programs?.[0]) {
          target.programs[0].basePrice = cleanBase;
          if (!target.programs[0].pricingSeasons) target.programs[0].pricingSeasons = {};
          if (!target.programs[0].pricingSeasons.summer) target.programs[0].pricingSeasons.summer = {};
          target.programs[0].pricingSeasons.summer.double = cleanBase;
        }
        target.image = fd.get('image');
        target.heroVideo = fd.get('heroVideo');
        target.sub = fd.get('sub');
        target.enabled = fd.get('enabled') === 'on';
        target.showOnHome = fd.get('showOnHome') === 'on';
        await saveAndRefresh(containerSelector, `تم حفظ تعديلات "${target.title}"`);
      }
    });

    const addVessel = async (isDahabiya) => {
      const newObj = buildDefaultVessel(isDahabiya);
      if (isDahabiya) st.dahabiyas.unshift(newObj);
      else st.cruises.unshift(newObj);
      selectedVesselId = newObj.id;
      await saveAndRefresh(containerSelector, `تم إضافة "${newObj.title}"`);
    };

    $('#btn-add-cruise')?.addEventListener('click', () => addVessel(false));
    $('#btn-add-dahabiya')?.addEventListener('click', () => addVessel(true));

    $$('[data-delete-vessel]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const vid = btn.dataset.deleteVessel;
        const ok = await openConfirmDialog({
          title: 'حذف المركب',
          message: 'سيتم حذف المركب وكافة البرامج المرتبطة به نهائياً.'
        });
        if (!ok) return;
        st.cruises = (st.cruises || []).filter(c => c.id !== vid);
        st.dahabiyas = (st.dahabiyas || []).filter(d => d.id !== vid);
        selectedVesselId = null;
        await saveAndRefresh(containerSelector, 'تم حذف المركب');
      });
    });

    $('#btn-add-program')?.addEventListener('click', async () => {
      const vid = $('#btn-add-program').dataset.vesselId;
      const target = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === vid);
      if (!target) return;
      const newProg = buildDefaultProgram(target, {
        tabLabel: '3 Nights',
        tabSub: 'Aswan → Luxor',
        title: 'Custom Nile Program (Aswan to Luxor)',
        nights: 3,
        duration: '4 Days / 3 Nights',
        route: 'Aswan → Kom Ombo → Edfu → Luxor'
      });
      target.programs.push(newProg);
      await saveAndRefresh(containerSelector, 'تم إضافة البرنامج — اضغط تعديل لفتح المحرر');
      openProgramDrawer(st, vid, newProg.id, containerSelector);
    });

    $$('[data-quick-prog-price]').forEach(inp => {
      inp.addEventListener('change', async () => {
        const [vid, pid] = inp.dataset.quickProgPrice.split('::');
        const target = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === vid);
        const prog = target?.programs?.find(p => p.id === pid);
        const nextPrice = Number(inp.value);
        if (!target || !prog || !Number.isFinite(nextPrice) || nextPrice < 0) {
          showToast('أدخل سعراً صحيحاً بدون إضافات', 'error');
          return;
        }
        prog.basePrice = nextPrice;
        if (prog.pricingSeasons?.summer) {
          prog.pricingSeasons.summer.double = nextPrice;
        }
        if (target.programs?.[0]?.id === prog.id) {
          target.basePrice = nextPrice;
        }
        await saveAndRefresh(containerSelector, `تم تحديث سعر "${prog.tabLabel || prog.title}" إلى ${st.settings?.currencySymbol || '$'}${nextPrice}`);
      });
    });

    $$('[data-open-prog-drawer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [vid, pid] = btn.dataset.openProgDrawer.split('::');
        openProgramDrawer(st, vid, pid, containerSelector);
      });
    });

    $$('[data-delete-prog]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const [vid, pid] = btn.dataset.deleteProg.split('::');
        const target = [...(st.cruises || []), ...(st.dahabiyas || [])].find(x => x.id === vid);
        if (!target || target.programs.length <= 1) {
          showToast('يجب أن يحتوي المركب على برنامج واحد على الأقل', 'error');
          return;
        }
        const ok = await openConfirmDialog({ title: 'حذف البرنامج', message: 'هل تريد حذف هذا البرنامج؟' });
        if (!ok) return;
        target.programs = target.programs.filter(p => p.id !== pid);
        await saveAndRefresh(containerSelector, 'تم حذف البرنامج');
      });
    });

    // Sightseeing quick actions + drawer
    $$('[data-sight-loc-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        sightLocationFilter = btn.dataset.sightLocFilter;
        renderAdmin(containerSelector);
      });
    });

    $('#btn-add-sightseeing')?.addEventListener('click', async () => {
      if (!Array.isArray(st.sightseeingPlaces)) st.sightseeingPlaces = [];
      st.sightseeingPlaces.unshift(buildDefaultSightseeing());
      await saveAndRefresh(containerSelector, 'تم إضافة مزار جديد');
      openSightDrawer(st, 0, containerSelector);
    });

    $$('[data-quick-sight-price]').forEach(inp => {
      inp.addEventListener('change', async () => {
        const idx = Number(inp.dataset.quickSightPrice);
        if (st.sightseeingPlaces?.[idx]) {
          st.sightseeingPlaces[idx].price = Number(inp.value) || 0;
          await saveAndRefresh(containerSelector, 'تم تحديث السعر فوراً');
        }
      });
    });

    $$('[data-quick-sight-toggle]').forEach(chk => {
      chk.addEventListener('change', async () => {
        const idx = Number(chk.dataset.quickSightToggle);
        if (st.sightseeingPlaces?.[idx]) {
          st.sightseeingPlaces[idx].enabled = chk.checked;
          await saveAndRefresh(containerSelector, chk.checked ? 'تم تفعيل المزار' : 'تم إخفاء المزار');
        }
      });
    });

    $$('[data-open-sight-drawer]').forEach(btn => {
      btn.addEventListener('click', () => openSightDrawer(st, Number(btn.dataset.openSightDrawer), containerSelector));
    });

    $$('[data-delete-sight]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.deleteSight);
        const ok = await openConfirmDialog({ title: 'حذف المزار', message: `حذف "${st.sightseeingPlaces?.[idx]?.title}" من الموقع؟` });
        if (!ok) return;
        st.sightseeingPlaces.splice(idx, 1);
        await saveAndRefresh(containerSelector, 'تم حذف المزار');
      });
    });

    // Add-ons quick actions + drawer
    $('#btn-add-addon')?.addEventListener('click', async () => {
      st.addons.unshift(buildDefaultAddon());
      await saveAndRefresh(containerSelector, 'تم إضافة Add-on جديد');
      openAddonDrawer(st, 0, containerSelector);
    });

    $$('[data-quick-addon-price]').forEach(inp => {
      inp.addEventListener('change', async () => {
        const idx = Number(inp.dataset.quickAddonPrice);
        if (st.addons?.[idx]) {
          st.addons[idx].price = Number(inp.value) || 0;
          await saveAndRefresh(containerSelector, 'تم تحديث سعر الإضافة');
        }
      });
    });

    $$('[data-quick-addon-toggle]').forEach(chk => {
      chk.addEventListener('change', async () => {
        const idx = Number(chk.dataset.quickAddonToggle);
        if (st.addons?.[idx]) {
          st.addons[idx].enabled = chk.checked;
          await saveAndRefresh(containerSelector, chk.checked ? 'تم تفعيل الإضافة' : 'تم إخفاء الإضافة');
        }
      });
    });

    $$('[data-open-addon-drawer]').forEach(btn => {
      btn.addEventListener('click', () => openAddonDrawer(st, Number(btn.dataset.openAddonDrawer), containerSelector));
    });

    $$('[data-delete-addon]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.deleteAddon);
        const ok = await openConfirmDialog({ title: 'حذف الإضافة', message: `حذف "${st.addons?.[idx]?.title}"؟` });
        if (!ok) return;
        st.addons.splice(idx, 1);
        await saveAndRefresh(containerSelector, 'تم حذف الإضافة');
      });
    });

    // FAQs Manager actions
    $$('[data-faq-scope-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        faqScopeFilter = btn.dataset.faqScopeFilter;
        renderAdmin(containerSelector);
      });
    });

    $('#btn-add-faq')?.addEventListener('click', () => openFaqDrawer(st, null, containerSelector));

    $$('[data-open-faq-drawer]').forEach(btn => {
      btn.addEventListener('click', () => openFaqDrawer(st, Number(btn.dataset.openFaqDrawer), containerSelector));
    });

    $$('[data-quick-faq-toggle]').forEach(chk => {
      chk.addEventListener('change', async () => {
        const idx = Number(chk.dataset.quickFaqToggle);
        if (st.faqs?.[idx]) {
          st.faqs[idx].enabled = chk.checked;
          await saveAndRefresh(containerSelector, chk.checked ? 'تم إظهار السؤال بالموقع' : 'تم إخفاء السؤال');
        }
      });
    });

    $$('[data-move-faq]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const [idxStr, dirStr] = btn.dataset.moveFaq.split(':');
        const idx = Number(idxStr), dir = Number(dirStr);
        const target = idx + dir;
        if (target >= 0 && target < (st.faqs || []).length) {
          [st.faqs[idx], st.faqs[target]] = [st.faqs[target], st.faqs[idx]];
          await saveAndRefresh(containerSelector, 'تم تعديل ترتيب السؤال');
        }
      });
    });

    $$('[data-delete-faq]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.deleteFaq);
        const ok = await openConfirmDialog({ title: 'حذف السؤال', message: 'هل تريد حذف هذا السؤال من قائمة FAQ؟' });
        if (!ok) return;
        st.faqs.splice(idx, 1);
        await saveAndRefresh(containerSelector, 'تم حذف السؤال');
      });
    });

    // Custom Pages Builder
    $$('[data-select-page]').forEach(el => {
      el.addEventListener('click', () => {
        editingPageId = el.dataset.selectPage;
        renderAdmin(containerSelector);
      });
    });

    $('#btn-add-custom-page')?.addEventListener('click', async () => {
      const newPage = buildDefaultCustomPage('standard');
      st.customPages.push(newPage);
      editingPageId = newPage.id;
      await saveAndRefresh(containerSelector, 'تم إنشاء صفحة عادية جديدة 📄');
    });

    $('#btn-add-cruise-page')?.addEventListener('click', async () => {
      const newPage = buildDefaultCustomPage('cruise');
      st.customPages.push(newPage);
      editingPageId = newPage.id;
      await saveAndRefresh(containerSelector, 'تم إنشاء صفحة كروز جديدة 🚢');
    });

    $$('[data-page-type-radio]').forEach(radio => {
      radio.addEventListener('change', async () => {
        const pg = st.customPages.find(x => x.id === editingPageId);
        if (!pg) return;
        pg.pageType = radio.value === 'cruise' ? 'cruise' : 'standard';
        if (pg.pageType === 'cruise') ensureCustomPageCruiseDefaults(pg);
        await saveAndRefresh(containerSelector, pg.pageType === 'cruise' ? 'تم تحويل الصفحة إلى صفحة كروز 🚢' : 'تم تحويل الصفحة إلى صفحة عادية 📄');
      });
    });

    $('#adm-page-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pid = e.target.dataset.pageId;
      const fd = new FormData(e.target);
      const pg = st.customPages.find(x => x.id === pid);
      if (!pg) return;
      pg.pageType = fd.get('pageType') === 'cruise' ? 'cruise' : 'standard';
      pg.title = fd.get('title');
      pg.slug = slugify(fd.get('slug'));
      pg.heroEyebrow = fd.get('heroEyebrow');
      pg.eyebrow = pg.heroEyebrow;
      pg.navParent = fd.get('navParent');
      pg.heroImage = fd.get('heroImage');
      pg.heroSub = fd.get('heroSub');
      pg.subtitle = pg.heroSub;
      if (pg.pageType === 'cruise') {
        ensureCustomPageCruiseDefaults(pg);
        pg.tier = fd.get('tier') || pg.tier;
        pg.nights = Number(fd.get('nights')) || 4;
        pg.duration = fd.get('duration') || pg.duration;
        pg.basePrice = Number(fd.get('basePrice')) || 890;
        pg.route = fd.get('route') || pg.route;
        pg.departureDays = fd.get('departureDays') || pg.departureDays;
        pg.heroVideo = fd.get('heroVideo') || pg.heroVideo;
        pg.summary = fd.get('summary') || pg.summary;
        pg.cruiseSections = {
          subnav: fd.get('cs_subnav') === 'on',
          highlights: fd.get('cs_highlights') === 'on',
          itinerary: fd.get('cs_itinerary') === 'on',
          facilities: fd.get('cs_facilities') === 'on',
          sightseeing: fd.get('cs_sightseeing') === 'on',
          pricing: fd.get('cs_pricing') === 'on',
          included: fd.get('cs_included') === 'on',
          policy: fd.get('cs_policy') === 'on',
          booking: fd.get('cs_booking') === 'on'
        };
      }
      pg.enabled = fd.get('enabled') === 'on';
      pg.showInNavbar = fd.get('showInNavbar') === 'on';
      pg.showOnHome = fd.get('showOnHome') === 'on';
      pg.showInFooter = fd.get('showInFooter') === 'on';

      pg.blocks = (pg.blocks || []).map((oldBlk, bIdx) => {
        const type = fd.get(`blk_type_${bIdx}`) || oldBlk.type || 'text-image';
        const heading = fd.get(`blk_heading_${bIdx}`) || '';
        const eyebrow = fd.get(`blk_eyebrow_${bIdx}`) || '';
        const hasItemsList = ['cards-grid', 'highlights', 'cruise-itinerary', 'cruise-pricing', 'faq'].includes(type);
        if (hasItemsList) {
          const items = String(fd.get(`blk_items_${bIdx}`) || '').split(/\r?\n/).filter(Boolean).map((line, lIdx) => {
            const p = line.split('|');
            const c0 = (p[0] || '').trim(), c1 = (p[1] || '').trim();
            if (type === 'faq') return { q: c0, a: c1 };
            return { num: '0' + (lIdx + 1), title: c0, desc: c1, text: c1 };
          });
          return { type, eyebrow, heading, items };
        }
        if (type === 'cta-banner' || type === 'editorial') {
          const btnText = fd.get(`blk_btnText_${bIdx}`) || 'Plan Your Journey';
          const btnUrl = fd.get(`blk_btnUrl_${bIdx}`) || 'plan-your-journey';
          return { type, eyebrow, heading, body: fd.get(`blk_body_${bIdx}`) || '', btnText, ctaText: btnText, btnUrl, ctaUrl: btnUrl };
        }
        return { type, eyebrow, heading, image: fd.get(`blk_image_${bIdx}`) || '', body: fd.get(`blk_body_${bIdx}`) || '', sub: fd.get(`blk_body_${bIdx}`) || '' };
      });
      await saveAndRefresh(containerSelector, `تم حفظ صفحة "${pg.title}" (${pg.pageType === 'cruise' ? 'صفحة كروز 🚢' : 'صفحة عادية 📄'})`);
    });

    $$('[data-delete-page]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await openConfirmDialog({ title: 'حذف الصفحة', message: 'هل تريد حذف هذه الصفحة المخصصة؟' });
        if (!ok) return;
        st.customPages = st.customPages.filter(x => x.id !== btn.dataset.deletePage);
        editingPageId = null;
        await saveAndRefresh(containerSelector, 'تم حذف الصفحة');
      });
    });

    $('#btn-add-page-block')?.addEventListener('click', async () => {
      const pg = st.customPages.find(x => x.id === $('#btn-add-page-block').dataset.pageId);
      const t = $('#new-block-type')?.value || 'text-image';
      if (!pg) return;
      if (!Array.isArray(pg.blocks)) pg.blocks = [];
      pg.blocks.push(buildNewPageBlockByType(t));
      await saveAndRefresh(containerSelector, 'تم إضافة البلوك بنجاح ✓');
    });

    $$('[data-delete-block]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const pg = st.customPages.find(x => x.id === editingPageId);
        if (pg) {
          pg.blocks.splice(Number(btn.dataset.deleteBlock), 1);
          await saveAndRefresh(containerSelector, 'تم حذف البلوك');
        }
      });
    });

    $$('[data-move-block]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const pg = st.customPages.find(x => x.id === editingPageId);
        const [idxStr, dirStr] = btn.dataset.moveBlock.split(':');
        const idx = Number(idxStr), dir = Number(dirStr);
        const target = idx + dir;
        if (pg && target >= 0 && target < pg.blocks.length) {
          [pg.blocks[idx], pg.blocks[target]] = [pg.blocks[target], pg.blocks[idx]];
          await saveAndRefresh(containerSelector, 'تم تحديث ترتيب البلوك');
        }
      });
    });

    // Homepage Hero + Sections (heroVideo fixed!)
    $('#adm-home-hero-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      st.homeConfig = {
        ...st.homeConfig,
        heroEyebrow: fd.get('heroEyebrow'),
        heroTitle: fd.get('heroTitle'),
        heroSub: fd.get('heroSub'),
        primaryBtnText: fd.get('primaryBtnText'),
        primaryBtnUrl: fd.get('primaryBtnUrl'),
        secondaryBtnText: fd.get('secondaryBtnText'),
        secondaryBtnUrl: fd.get('secondaryBtnUrl'),
        heroImage: fd.get('heroImage'),
        heroVideo: fd.get('heroVideo')
      };
      await saveAndRefresh(containerSelector, 'تم حفظ واجهة وفيديو الصفحة الرئيسية');
    });

    $$('[data-edit-live-sec]').forEach(btn => {
      btn.addEventListener('click', () => openLiveSectionEditor(btn.dataset.editLiveSec));
    });

    $$('[data-enable-live-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        setEditMode(true);
        location.hash = '#/';
      });
    });

    $$('[data-toggle-section]').forEach(chk => {
      chk.addEventListener('change', async () => {
        const idx = Number(chk.dataset.toggleSection);
        const list = st.homeConfig.sections || st.homeConfig.sectionsOrder || [];
        st.homeConfig.sections = list;
        if (list[idx]) list[idx].enabled = chk.checked;
        await saveAndRefresh(containerSelector, 'تم تحديث ظهور القسم');
      });
    });

    $$('[data-move-section]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const [idxStr, dirStr] = btn.dataset.moveSection.split(':');
        const idx = Number(idxStr), dir = Number(dirStr);
        const list = st.homeConfig.sections || st.homeConfig.sectionsOrder || [];
        st.homeConfig.sections = list;
        const target = idx + dir;
        if (target >= 0 && target < list.length) {
          [list[idx], list[target]] = [list[target], list[idx]];
          await saveAndRefresh(containerSelector, 'تم تحديث ترتيب الصفحة الرئيسية');
        }
      });
    });

    // Collections subtab + actions
    $$('[data-coll-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        collectionSubTab = btn.dataset.collSubtab;
        renderAdmin(containerSelector);
      });
    });

    $('#btn-add-collection-item')?.addEventListener('click', async () => {
      const k = collectionSubTab;
      const uid = Date.now();
      if (k === 'stories') st.stories.unshift({ id: 'story-' + uid, slug: 'story-' + uid, title: 'New Nile Journal Story', category: 'Nile Cruise Guide', date: String(new Date().getFullYear()), image: 'assets/egypt-temple.webp', excerpt: 'Discover timeless Egypt...', summary: 'Discover timeless Egypt...', enabled: true, showOnHome: true });
      else if (k === 'destinations') st.destinations.unshift({ id: 'dest-' + uid, slug: 'dest-' + uid, name: 'New Region', role: 'EGYPTIAN HERITAGE', subtitle: 'EGYPTIAN HERITAGE', desc: 'Explore beyond the Nile...', image: 'assets/egypt-temple.webp', enabled: true, showOnHome: true });
      else st.journeys.unshift({ id: 'journey-' + uid, slug: 'journey-' + uid, name: 'New Egypt Package', duration: '8 Nights', tag: '8 Nights', route: 'Cairo · Luxor · Aswan', image: 'assets/nile-sailing.webp', sub: 'Signature tailored itinerary', summary: 'Signature tailored itinerary', enabled: true, showOnHome: true });
      await saveAndRefresh(containerSelector, 'تم إضافة العنصر بنجاح');
      openCollectionDrawer(st, k, 0, containerSelector);
    });

    $$('[data-quick-coll-toggle]').forEach(chk => {
      chk.addEventListener('change', async () => {
        const [k, idxStr] = chk.dataset.quickCollToggle.split(':');
        const item = st[k]?.[Number(idxStr)];
        if (item) {
          item.enabled = chk.checked;
          await saveAndRefresh(containerSelector, chk.checked ? 'تم التفعيل' : 'تم الإخفاء');
        }
      });
    });

    $$('[data-open-coll-drawer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [k, idxStr] = btn.dataset.openCollDrawer.split(':');
        openCollectionDrawer(st, k, Number(idxStr), containerSelector);
      });
    });

    $$('[data-delete-coll]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const [k, idxStr] = btn.dataset.deleteColl.split(':');
        const ok = await openConfirmDialog({ title: 'حذف العنصر', message: 'هل تريد حذف هذا العنصر؟' });
        if (!ok) return;
        st[k].splice(Number(idxStr), 1);
        await saveAndRefresh(containerSelector, 'تم الحذف');
      });
    });

    // Global Settings + Tripadvisor Sync + Password Security + Import/Export/Reset
    const admTaInp = $('#adm-ta-url');
    const admTaErr = $('#adm-ta-url-err');
    const admTaStatus = $('#adm-ta-sync-status');
    const validateAdmTaUrl = bindTripadvisorUrlValidation(admTaInp, admTaErr);

    $('#btn-open-ta-manager')?.addEventListener('click', () => {
      const latestSt = CMS.getState();
      const draftUrl = admTaInp?.value?.trim() || '';
      if (draftUrl && isValidTripadvisorUrl(draftUrl)) {
        applyTripadvisorSyncToState(latestSt, draftUrl, null);
      }
      openTripadvisorDrawer(latestSt, () => renderAdmin(containerSelector, { preserveScroll: true }));
    });

    $('#btn-adm-ta-sync')?.addEventListener('click', async () => {
      const rawUrl = admTaInp?.value?.trim() || '';
      if (!validateAdmTaUrl() || !rawUrl) {
        admTaInp?.focus();
        if (admTaStatus) admTaStatus.textContent = '⚠ يرجى إدخال رابط Tripadvisor صحيح أولاً.';
        return;
      }
      const btn = $('#btn-adm-ta-sync');
      if (btn) btn.disabled = true;
      if (admTaStatus) admTaStatus.textContent = '⏳ جارٍ الاتصال بـ Tripadvisor وجلب التقييمات...';
      const syncRes = await CMS.syncTripadvisor(rawUrl);
      if (btn) btn.disabled = false;
      if (!syncRes.ok) {
        if (admTaStatus) admTaStatus.textContent = `❌ ${syncRes.error || 'تعذر مزامنة الرابط'}`;
        showToast(syncRes.error || 'تعذر مزامنة رابط Tripadvisor', 'error');
        return;
      }
      applyTripadvisorSyncToState(st, rawUrl, syncRes);
      const msg = syncRes.synced && syncRes.reviews?.length
        ? `تم جلب ومزامنة ${syncRes.reviews.length} تقييمات من Tripadvisor بنجاح ✓`
        : 'تم ربط وحفظ حساب Tripadvisor بنجاح ✓ (يمكنك إضافة التقييمات يدوياً أو الاعتماد على رابط الحساب المباشر)';
      await saveAndRefresh(containerSelector, msg);
    });

    $('#adm-settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateAdmTaUrl()) {
        admTaInp?.focus();
        return;
      }
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (admTaStatus && admTaInp?.value?.trim()) {
        admTaStatus.textContent = '⏳ جارٍ حفظ الإعدادات والتحقق من رابط Tripadvisor...';
      }
      try {
        const fd = new FormData(e.target);
        const nextTaUrl = String(fd.get('tripadvisorUrl') || '').trim();
        const prevTaUrl = String(st.settings?.tripadvisor?.url || '').trim();
        st.settings = {
          ...st.settings,
          brandLogo: fd.get('brandLogo') || st.settings?.brandLogo,
          brandName: fd.get('brandName'),
          tagline: fd.get('tagline'),
          currency: fd.get('currency') || 'USD',
          currencySymbol: fd.get('currencySymbol') || '$',
          contactEmail: fd.get('contactEmail'),
          contactPhone: fd.get('contactPhone'),
          whatsapp: fd.get('whatsapp') || fd.get('contactPhone'),
          whatsappCtaText: String(fd.get('whatsappCtaText') || 'Send your inquiry').trim() || 'Send your inquiry',
          youtubeHeroUrl: fd.get('youtubeHeroUrl'),
          showAdminBar: fd.get('showAdminBar') === 'on'
        };
        applyTripadvisorSyncToState(st, nextTaUrl, null);
        if (nextTaUrl && nextTaUrl !== prevTaUrl) {
          const syncRes = await CMS.syncTripadvisor(nextTaUrl);
          if (syncRes.ok) {
            applyTripadvisorSyncToState(st, nextTaUrl, syncRes);
          }
        }
        if (st.settings.tripadvisor) {
          st.settings.tripadvisor.rating = Math.min(5, Math.max(1, Number(fd.get('tripadvisorRating') || st.settings.tripadvisor.rating || 4.9)));
          st.settings.tripadvisor.reviewCount = Math.max(0, Number(fd.get('tripadvisorReviewCount') || 0) || 0);
          st.settings.tripadvisor.enabled = fd.get('tripadvisorEnabled') === 'on';
          st.settings.tripadvisor.showInFooter = fd.get('tripadvisorFooter') === 'on';
        }
        await saveAndRefresh(containerSelector, 'تم حفظ الإعدادات العامة وتحديث Tripadvisor ✓');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    $('#adm-pw-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const cur = String(fd.get('currentPassword') || '');
      const next = String(fd.get('newPassword') || '');
      const conf = String(fd.get('confirmPassword') || '');
      if (next !== conf) {
        showToast('كلمتا المرور الجديدتان غير متطابقتين', 'error');
        return;
      }
      const res = await CMS.changePassword(cur, next);
      if (!res.ok) {
        showToast(res.error || 'تعذر تغيير كلمة المرور', 'error');
        return;
      }
      showToast('تم تحديث كلمة مرور الإدارة بنجاح 🔐');
      renderAdmin(containerSelector);
    });

    $('#btn-export-cms')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `niletrails-cms-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      showToast('تم تحميل النسخة الاحتياطية');
    });

    $('#inp-import-cms')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const txt = await file.text();
        const parsed = JSON.parse(txt);
        if (!parsed || typeof parsed !== 'object') throw new Error('ملف JSON غير صالح');
        await CMS.setState({ ...CMS.DEFAULT_DATA, ...parsed }, { syncEnquiries: true });
        showToast('تم استيراد النسخة الاحتياطية وتطبيقها');
        renderAdmin(containerSelector);
      } catch (err) {
        showToast(err.message || 'فشل قراءة الملف', 'error');
      }
    });

    $('#btn-reset-cms')?.addEventListener('click', async () => {
      const ok = await openConfirmDialog({
        title: 'استعادة الإعدادات الافتراضية',
        message: 'تحذير: سيؤدي هذا إلى إعادة كافة البرامج والأسعار والمزارات إلى ضبط المصنع الأصلي.',
        confirmLabel: 'نعم، استعادة الافتراضي',
        cancelLabel: 'إلغاء'
      });
      if (!ok) return;
      await CMS.resetToDefaults();
      showToast('تم استعادة الضبط الافتراضي');
      renderAdmin(containerSelector);
    });
  }

  return {
    renderAdmin,
    isAuthed: () => CMS.isAuthenticated(),
    isEditMode,
    setEditMode,
    getSubMode,
    setSubMode,
    getPreviewDevice,
    setPreviewDevice,
    PRESET_IMAGES,
    PRESET_VIDEOS,
    isVideoMediaUrl,
    extractYoutubeId,
    undo,
    redo,
    canUndo,
    canRedo,
    saveInlinePath,
    getTextOverride,
    saveTextOverride,
    deleteListItem,
    addListItemOfType,
    moveListItem,
    recordDomDelete,
    recordDomDuplicate,
    recordDomStyle,
    recordDomAttr,
    recordDomMove,
    uploadMediaFile,
    addElementFromDeletedType,
    clearDeletedElementTypes,
    showActionToast,
    slugify,
    ensureLinkedCustomPage,
    syncDomLinkAndCustomPage,
    DEFAULT_HOME_EXPERIENCES_DATA,
    getResolvedMenuChildren,
    getDefaultDropMenuChildren,
    openDropMenuDrawer,
    openTripadvisorDrawer,
    isValidTripadvisorUrl,
    syncPagePlacementInDropMenus,
    ensureCustomPageCruiseDefaults,
    resolvePageTypeTarget,
    openLiveEditor: openLiveSectionEditor,
    openTab: (tabId) => { activeTab = tabId; },
    toggleHomeSectionVisibility: async (secId, onDone) => {
      const st = CMS.getState();
      const beforeSnap = captureSnapshot();
      const list = st.homeConfig?.sections || [];
      const item = list.find(x => x.id === secId);
      if (item) {
        item.enabled = item.enabled === false;
        await finishSave(typeof onDone === 'function' ? onDone : null, item.enabled ? `تم إظهار "${secId}"` : `تم إخفاء "${secId}"`, beforeSnap);
      }
    },
    moveHomeSection: async (secId, dir, onDone) => {
      const st = CMS.getState();
      const beforeSnap = captureSnapshot();
      const list = st.homeConfig?.sections || [];
      const idx = list.findIndex(x => x.id === secId);
      const target = idx + dir;
      if (idx >= 0 && target >= 0 && target < list.length) {
        [list[idx], list[target]] = [list[target], list[idx]];
        await finishSave(typeof onDone === 'function' ? onDone : null, 'تم تغيير ترتيب القسم في الصفحة الرئيسية', beforeSnap);
      }
    }
  };
})();
