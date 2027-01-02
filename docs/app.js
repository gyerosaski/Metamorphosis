/*
 * Metamorphosis — powłoka interaktywnej dokumentacji.
 * Spina replikę urządzenia, studio (dwa piano rolle), panel kontekstu,
 * walkthrough, wyszukiwarkę i arkusz referencji.
 */
(function () {
  'use strict';

  var M = window.MetamorphosisModel;
  var C = window.MetamorphosisContent;
  var Device = window.MorphDevice;
  var Studio = window.MorphStudio;
  if (!M || !C || !Device || !Studio) { console.error('Metamorphosis docs: brak modułów'); return; }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function clone(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function stripHtml(s) { return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function fmtText(s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'); }
  function fmtHtml(s) { return String(s || '').replace(/`([^`]+)`/g, '<code>$1</code>'); }
  function normText(s) {
    return String(s || '').toLowerCase()
      .replace(/ą/g, 'a').replace(/ć/g, 'c').replace(/ę/g, 'e').replace(/ł/g, 'l').replace(/ń/g, 'n').replace(/ó/g, 'o').replace(/ś/g, 's').replace(/ź/g, 'z').replace(/ż/g, 'z')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function prefersReduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function paramByKey(key) { for (var i = 0; i < M.PARAMS.length; i++) if (M.PARAMS[i].key === key) return M.PARAMS[i]; return null; }
  var GROUP_LABEL = { process: 'Process', drift: 'Process', voiceA: 'Voice A', voiceB: 'Voice B', output: 'Output', playstyle: 'Playstyle' };
  var PARAM_VIEW = {
    octaves: 'process', startnotes: 'process', targetnotes: 'process', evolvebars: 'process',
    driftbars: 'drift', driftsteps: 'drift', velocity: 'output', accent: 'playstyle', hold: 'playstyle',
    groove: 'playstyle', grooveamount: 'playstyle', groovequantize: 'playstyle',
    groovevelocity: 'playstyle', grooverandom: 'playstyle', groovebase: 'playstyle',
    aon: 'voiceA', arate: 'voiceA', aratemode: 'voiceA', ashape: 'voiceA', aoffset: 'voiceA', agate: 'voiceA', aoct: 'voiceA',
    bon: 'voiceB', brate: 'voiceB', bratemode: 'voiceB', bshape: 'voiceB', boffset: 'voiceB', bgate: 'voiceB', boct: 'voiceB'
  };
  var VISIBLE_LABEL = { startnotes: 'Start', targetnotes: 'Target', evolvebars: 'Evolve', aoffset: 'Offset', boffset: 'Offset', agate: 'Gate', bgate: 'Gate', aoct: 'Octave', boct: 'Octave' };
  var SHAPE_NAMES_PL = {
    Up: 'rosnąco', Down: 'malejąco', UpDown: 'tam i z powrotem', DownUp: 'od góry w dół i w górę',
    OutIn: 'od zewnątrz do środka', InOut: 'od środka na zewnątrz', Trill: 'tryl na środkowej parze',
    Wave: 'fala trzech sąsiednich stopni', Rock: 'kotwica + środkowy tryl', Pedal: 'pedał na stopniu 0',
    Fifth: 'root ↔ kwinta', Block: 'blok: dolna para ↔ górny blok'
  };

  var state = {
    params: M.cloneDefaults(),
    zoomView: null,
    panel: { mode: 'overview' },
    applied: {},
    visited: {},
    sheet: null
  };
  var device, studio, tooltipState = null;
  var els = {};
  var suppressHash = false;
  var beachDemoTimer = 0, beachDemoStage = -1, beachDemoStages = null;

  // ------------------------------------------------------------------ init
  function init() {
    els.stage = $('#stage'); els.arena = $('#deviceArena'); els.viewport = $('#deviceViewport');
    els.zoomBack = $('#zoomBack'); els.inputPanel = $('#inputPanel'); els.outputPanel = $('#outputPanel');
    els.transportPanel = $('#transportPanel'); els.eventReadout = $('#eventReadout'); els.panel = $('#panel');
    els.panelScroll = $('#panelScroll'); els.panelFoot = $('#panelFoot'); els.modalRoot = $('#modalRoot'); els.toast = $('#toast');

    device = new Device({
      el: $('#device'), viewport: els.viewport, arena: els.arena, params: state.params,
      onParamChange: function (key, val) {
        // device.params === state.params (ta sama referencja)
        studio.setParams(state.params);
        if (state.panel.mode === 'walk') updateWalkDone();
      },
      onZoomRequest: function (viewId) { openView(viewId); }
    });
    studio = new Studio({
      inputHost: els.inputPanel, outputHost: els.outputPanel, transportHost: els.transportPanel, readoutHost: els.eventReadout,
      params: state.params,
      onLcd: function (lcdState) { device.drawLcd(lcdState); },
      onPlayingChange: function (playing) { if (!playing) stopBeachDemo(); },
      onTransportChange: function () { /* panel status is rendered on demand */ }
    });
    device.drawLcd(studio.buildLcdState());

    bindGlobal();
    parseHashAndRender();
    if (!location.hash) renderAll();
  }

  // ------------------------------------------------------------------ helpers: panels, params
  function getView(id) { return C.viewById[id]; }
  function isZoomableView(id) { var v = getView(id); return !!(v && v.zoomable && v.region); }
  function viewControls(id) { var v = getView(id); return v ? (v.controls || []) : []; }

  function applyParams(newParams, showToast) {
    for (var k in newParams) if (Object.prototype.hasOwnProperty.call(newParams, k)) state.params[k] = newParams[k];
    device.update();
    studio.setParams(state.params);
    if (state.panel.mode === 'walk') updateWalkDone();
    if (showToast) toast(showToast);
  }
  function paramsMatch(target) {
    for (var k in target) if (Object.prototype.hasOwnProperty.call(target, k) && Number(state.params[k]) !== Number(target[k])) return false;
    return true;
  }
  function groupRange(p) {
    var unit = p.unit === '%' ? '%' : (p.key === 'aoct' || p.key === 'boct' ? ' st' : '');
    if (p.kind === 'select' || p.kind === 'segmented') return '0–' + p.max + ' (' + p.options.join(' / ') + ')';
    return p.min + '–' + p.max + unit;
  }
  function displayValue(key, val) { return M.formatParam(key, val); }

  function renderPanel(keepScroll) {
    var scroll = keepScroll ? els.panelScroll.scrollTop : 0;
    if (state.panel.mode === 'overview') {
      els.panelScroll.innerHTML = panelOverview();
      els.panelFoot.innerHTML = '<span class="foot-note"><kbd>Esc</kbd> koniec powiększenia</span>';
    } else if (state.panel.mode === 'view') {
      els.panelScroll.innerHTML = panelView(state.panel.viewId);
      els.panelFoot.innerHTML = panelViewFoot(state.panel.viewId);
    } else if (state.panel.mode === 'walk') {
      els.panelScroll.innerHTML = panelWalk();
      els.panelFoot.innerHTML = panelWalkFoot();
    }
    els.panelScroll.scrollTop = keepScroll ? scroll : 0;
    if (typeof keepScroll === 'object' && keepScroll && keepScroll.selector) {
      var el = $(keepScroll.selector, els.panelScroll);
      if (el) el.scrollIntoView({ block: 'nearest', behavior: prefersReduced() ? 'auto' : 'smooth' });
    }
  }

  function panelOverview() {
    var walk = C.walkById.basics;
    var viewsHtml = C.views.map(function (v) {
      return '<button type="button" class="list-btn view-btn" data-open-view="' + v.id + '">' +
        '<span class="vb-left"><span class="vb-num">' + v.num + '</span><span class="vb-text"><b>' + esc(v.title) + '</b><span>' + esc(v.short) + '</span></span></span>' +
        '<span class="vb-arrow" aria-hidden="true">›</span></button>';
    }).join('');
    var recipesHtml = C.recipes.map(function (r) {
      return '<button type="button" class="list-btn recipe-btn" data-start-walk="glass-' + r.id + '">' +
        '<span class="rb-main"><span class="rb-top"><b>' + esc(r.title) + '</b><span class="rb-piece">' + esc(r.piece) + '</span></span>' +
        '<span class="rb-sub">' + esc(r.subtitle) + ' · ' + r.bpm + ' BPM · ' + esc(r.meter) + '</span></span>' +
        '<span class="rb-count">5 kroków</span></button>';
    }).join('');
    var beachHtml = (C.beachWalks || []).map(function (w) {
      return '<button type="button" class="list-btn recipe-btn" data-start-walk="' + w.id + '">' +
        '<span class="rb-main"><span class="rb-top"><b>' + esc(w.title) + '</b><span class="rb-piece">' + esc(w.piece) + '</span></span>' +
        '<span class="rb-sub">' + esc(w.subtitle) + ' · ' + w.bpm + ' BPM · ' + esc(w.meter) + '</span></span>' +
        '<span class="rb-count">' + w.steps.length + ' kroków</span></button>';
    }).join('');
    var stepN = walk.steps.length;
    return '' +
      '<div class="panel-intro">' +
        '<h2>Metamorphosis</h2>' +
        '<p class="lead">Arpeggiator MIDI, który z trzymanego akordu buduje drabinę, stopniowo dodaje lub odejmuje nuty i prowadzi dwa niezależne głosy A i B.</p>' +
        '<p class="body">Najedź na elementy urządzenia, aby poznać ich rolę, i powiększ wybrany widok. Pod urządzeniem rysujesz akordy w górnej rolce, a dolna pokazuje przebieg wygenerowany przez urządzenie.</p>' +
        '<div class="intro-actions">' +
          '<button type="button" class="btn btn-primary" data-start-walk="basics"><span data-ico>▶</span> Zacznij od podstaw</button>' +
          '<button type="button" class="btn" data-load-example="demo">Wstaw przykładowy akord</button>' +
        '</div>' +
      '</div>' +
      '<h4 class="list-title">Walkthroughs</h4>' +
      '<div class="list">' +
        '<button type="button" class="list-btn basics-btn" data-start-walk="basics">' +
          '<span class="rb-main"><span class="rb-top"><b>' + esc(walk.title) + '</b></span><span class="rb-sub">' + esc(walk.intro) + '</span></span>' +
          '<span class="rb-count">' + stepN + ' kroków</span></button>' +
      '</div>' +
      '<div class="glass-section">' +
        '<div class="glass-head"><span class="glass-mark">Glass</span><div><h4>Philip Glass: 5 przebiegów</h4><p>One → Five. Materiał harmoniczny z nagrań, ustawienia urządzenia, wynik w dwóch rolkach i wersja „zrób to w Live”.</p></div></div>' +
        '<div class="list glass-list">' + recipesHtml + '</div>' +
      '</div>' +
      '<div class="glass-section beach-section">' +
        '<div class="glass-head"><span class="glass-mark beach-mark">Knee</span><div><h4>Einstein on the Beach: 2 walkthroughy</h4><p>Knee Play 2, sekcja B. Pięć czteronutowych drabin oraz teleskopowe zwijanie i rozwijanie komórki arpeggio.</p></div></div>' +
        '<div class="list glass-list beach-list">' + beachHtml + '</div>' +
      '</div>' +
      '<h4 class="list-title">Widoki <span class="count">8</span></h4>' +
      '<div class="list view-list">' + viewsHtml + '</div>' +
      '<div class="panel-tip"><b>Wskazówka</b> Kliknij LCD albo tło grupy na urządzeniu, żeby powiększyć. <kbd>Esc</kbd> wraca do całego urządzenia.</div>';
  }

  function ctlCards(keys) {
    if (!keys || !keys.length) return '';
    return '<div class="ctl-cards">' + keys.map(function (key) {
      var p = paramByKey(key); if (!p) return '';
      return '<div class="ctl-card">' +
        '<div class="ctl-card-head"><span class="ctl-tag accent-' + (p.group === 'voiceA' ? 'A' : (p.group === 'voiceB' ? 'B' : 'N')) + '">' + esc(VISIBLE_LABEL[key] || p.label) + '</span><b>' + esc(p.annotationTitle || p.title) + '</b></div>' +
        '<p>' + esc(p.annotation || '') + '</p>' +
        '<div class="ctl-meta">Zakres ' + esc(groupRange(p)) + ' · domyślnie ' + esc(M.formatParam(key, p.def)) + '</div>' +
        '</div>';
    }).join('') + '</div>';
  }

  function panelView(viewId) {
    var v = getView(viewId); if (!v) return '';
    var cards = ctlCards(v.controls);
    var related = C.walkthroughs.filter(function (w) {
      if (w.kind === 'glass') {
        var r = C.recipeById[w.recipeId];
        return r && (r.focus === viewId || viewId === 'rolls' || (viewId === 'process' && r.notes.length > 0));
      }
      if (w.kind === 'beach') return !w.views || w.views.indexOf(viewId) >= 0;
      return viewId === 'rolls' || viewId === 'process' || viewId === 'voiceA' || viewId === 'lcd' || viewId === 'playstyle';
    }).slice(0, 4);
    return '' +
      '<button type="button" class="panel-back" data-panel-overview>← Wszystkie widoki</button>' +
      '<div class="kicker">Widok ' + v.num + ' z ' + C.views.length + ' <span class="count">· ' + esc(v.short) + '</span></div>' +
      '<h2>' + esc(v.title) + '</h2>' +
      '<p class="lead">' + fmtText(v.lead) + '</p>' +
      '<p class="body">' + fmtText(v.body) + '</p>' +
      (v.formula ? '<pre class="formula">' + esc(v.formula) + '</pre>' : '') +
      (cards ? '<h4>Kontrolki w tym widoku</h4>' + cards : '') +
      (v.tips ? '<h4>Warto zapamiętać</h4><ul class="tips">' + v.tips.map(function (t) { return '<li>' + fmtText(t) + '</li>'; }).join('') + '</ul>' : '') +
      (viewId === 'lcd' ? '<button type="button" class="link-btn" data-open-sheet="rules" data-sheet-section="shapes">Zobacz wszystkie 12 kształtów →</button>' : '') +
      (related.length ? '<h4>Powiązane walkthrough</h4><div class="list small">' + related.map(function (w) {
        return '<button type="button" class="list-btn" data-start-walk="' + w.id + '"><span class="rb-main"><span class="rb-top"><b>' + esc(w.title) + '</b></span></span><span class="rb-count">' + w.stepsCount + ' kroków</span></button>';
      }).join('') + '</div>' : '');
  }
  function panelViewFoot(viewId) {
    var idx = -1; C.views.forEach(function (v, i) { if (v.id === viewId) idx = i; });
    var prev = C.views[(idx - 1 + C.views.length) % C.views.length];
    var next = C.views[(idx + 1) % C.views.length];
    return '<button type="button" class="foot-btn" data-open-view="' + prev.id + '">← ' + esc(prev.title) + '</button>' +
      '<span class="foot-count">' + (idx + 1) + ' / ' + C.views.length + '</span>' +
      '<button type="button" class="foot-btn" data-open-view="' + next.id + '">' + esc(next.title) + ' →</button>';
  }

  function paramsMatchStep(step) { return !!(step.params && paramsMatch(step.params)); }
  function stepApplied(walk, step) { return !!state.applied[walk.id + ':' + step.id]; }

  function panelWalk() {
    var walk = C.walkById[state.panel.walkId];
    if (!walk) return '';
    var idx = clampInt(state.panel.stepIdx, 0, walk.steps.length - 1);
    var step = walk.steps[idx];
    var isGlass = walk.kind === 'glass';
    var pills = '';
    if (isGlass) {
      pills = '<div class="recipe-pills" aria-label="Przełącz przepis">' + C.recipes.map(function (r) {
        return '<button type="button" class="recipe-pill' + (r.id === walk.recipeId ? ' active' : '') + '" data-start-walk="glass-' + r.id + '"><b>' + esc(r.title) + '</b><span>' + esc(r.piece.replace('Metamorphosis ', '')) + '</span></button>';
      }).join('') + '</div>';
    } else if (walk.kind === 'beach') {
      pills = '<div class="recipe-pills" aria-label="Przełącz walkthrough">' + (C.beachWalks || []).map(function (w) {
        return '<button type="button" class="recipe-pill' + (w.id === walk.id ? ' active' : '') + '" data-start-walk="' + w.id + '"><b>' + esc(w.title) + '</b><span>' + esc(w.tag || w.piece) + '</span></button>';
      }).join('') + '</div>';
    }
    var done = stepApplied(walk, step);
    var check = '';
    if (step.apply) {
      var ok = done || (step.apply === 'params' ? paramsMatchStep(step) : false);
      if (step.apply === 'params' && ok) done = true;
      var label = esc(step.applyLabel || 'Zastosuj');
      var btnCls = 'btn btn-primary step-apply' + (ok ? ' is-done' : '');
      check = '<div class="step-action">' +
        '<button type="button" class="' + btnCls + '" data-walk-action>' + (ok ? '✓ ' : '') + label + '</button>' +
        '<div class="step-check" data-step-check>' + (ok ? 'Zastosowano w studiu. Możesz zmieniać wartości ręcznie.' : 'Kliknij, aby wczytać ustawienia tego kroku do studia.') + '</div>' +
        '</div>';
    }
    var dots = walk.steps.map(function (s, i) {
      return '<button type="button" class="step-dot' + (i === idx ? ' active' : '') + (state.applied[walk.id + ':' + s.id] ? ' done' : '') + '" data-step-go="' + i + '" aria-label="Krok ' + (i + 1) + ': ' + esc(s.title) + '"></button>';
    }).join('');
    return '' +
      '<button type="button" class="panel-back" data-panel-overview>← Wszystkie przewodniki</button>' +
      (pills ? pills : '') +
      '<div class="kicker"><span>' + esc(step.kicker || 'Krok') + '</span><span class="count">' + (idx + 1) + ' / ' + walk.steps.length + '</span></div>' +
      '<h2>' + esc(step.title) + '</h2>' +
      '<p class="lead">' + fmtText(step.lead) + '</p>' +
      '<p class="body">' + fmtText(step.body) + '</p>' +
      fmtHtml(step.html || '') + check +
      '<div class="step-progress">' + dots + '</div>' +
      '<div class="step-nav-inline">' +
        '<button type="button" class="btn" data-step="prev"' + (idx === 0 ? ' disabled' : '') + '>← Wstecz</button>' +
        '<button type="button" class="btn btn-primary" data-step="next"' + (idx === walk.steps.length - 1 ? ' disabled' : '') + '>Dalej →</button>' +
      '</div>';
  }
  function panelWalkFoot() {
    var walk = C.walkById[state.panel.walkId]; if (!walk) return '';
    var idx = clampInt(state.panel.stepIdx, 0, walk.steps.length - 1);
    return '<button type="button" class="foot-btn" data-step="prev"' + (idx === 0 ? ' disabled' : '') + '>←</button>' +
      '<span class="foot-count">krok ' + (idx + 1) + ' z ' + walk.steps.length + '</span>' +
      '<button type="button" class="foot-btn" data-step="next"' + (idx === walk.steps.length - 1 ? ' disabled' : '') + '>→</button>';
  }

  function updateWalkDone() {
    if (state.panel.mode !== 'walk') return;
    var walk = C.walkById[state.panel.walkId], step = walk && walk.steps[state.panel.stepIdx];
    if (!step) return;
    if (step.apply === 'params') {
      var ok = paramsMatchStep(step);
      var chk = $('[data-step-check]', els.panelScroll);
      var btn = $('[data-walk-action]', els.panelScroll);
      if (chk) chk.textContent = ok ? 'Parametry są ustawione zgodnie z tym krokiem.' : 'Kliknij, aby wczytać ustawienia tego kroku do studia.';
      if (btn) {
        if (ok) { btn.classList.add('is-done'); if (btn.textContent.indexOf('✓') !== 0) btn.textContent = '✓ ' + (step.applyLabel || 'Zastosuj'); }
        else { btn.classList.remove('is-done'); btn.textContent = step.applyLabel || 'Zastosuj'; }
      }
    }
  }

  // ------------------------------------------------------------------ focus + zoom
  function clearCoach() {
    device.highlightParams([]);
    $$('.roll-panel, .transport-panel, .event-readout').forEach(function (n) { n.classList.remove('coach-panel'); });
    device.setHot('voiceA', false); device.setHot('voiceB', false);
  }
  function setZoom(viewId) {
    if (viewId && isZoomableView(viewId)) {
      state.zoomView = viewId;
      device.setFocus(viewId);
      els.zoomBack.hidden = false;
    } else {
      state.zoomView = null;
      device.setFocus(null);
      els.zoomBack.hidden = true;
    }
  }
  function scrollStageTo(sel, force) {
    var el = $(sel, els.stage); if (!el) return;
    var scrollable = els.stage.scrollHeight > els.stage.clientHeight + 2 && getComputedStyle(els.stage).overflowY !== 'visible';
    if (scrollable) {
      var sr = els.stage.getBoundingClientRect(), er = el.getBoundingClientRect();
      if (!force && er.top >= sr.top - 1 && er.bottom <= sr.bottom + 1) return;
      var behavior = prefersReduced() ? 'auto' : 'smooth';
      try { els.stage.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: behavior }); } catch (e) { els.stage.scrollTop = Math.max(0, el.offsetTop - 12); }
    } else {
      var topbar = $('.topbar');
      var off = (topbar ? topbar.offsetHeight : 0) + 10;
      var r = el.getBoundingClientRect();
      if (!force && r.top >= off - 2 && r.bottom <= (window.innerHeight || document.documentElement.clientHeight) - 2) return;
      var top = r.top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      window.scrollTo(0, Math.max(0, top));
    }
  }
  function isMobileLayout() { return window.innerWidth <= 960; }
  function focusView(viewId, highlightKeys, forceScroll) {
    var hadZoom = !!state.zoomView;
    clearCoach();
    if (!viewId) { setZoom(null); return; }
    var scroll = forceScroll || !isMobileLayout();
    if (isZoomableView(viewId)) {
      setZoom(viewId);
      var keys = highlightKeys && highlightKeys.length ? highlightKeys : viewControls(viewId);
      device.highlightParams(keys);
      if (scroll) scrollStageTo('#deviceArena', forceScroll);
    } else {
      setZoom(null);
      var targets = viewId === 'rolls' ? ['#inputPanel', '#outputPanel'] : (viewId === 'transport' ? ['#transportPanel'] : []);
      targets.forEach(function (t) {
        var el = $(t, els.stage); if (el) { el.classList.add('coach-panel'); }
      });
      if (targets.length && scroll) {
        // Wyjście z powiększenia zmienia wysokość urządzenia z animacją — czekamy na nowy układ.
        if (hadZoom) setTimeout(function () { scrollStageTo(targets[0], forceScroll); }, 480);
        else scrollStageTo(targets[0], forceScroll);
      }
    }
  }
  function applyStepFocus(walk, step) {
    clearCoach();
    if (!step.focus) { if (state.zoomView) setZoom(null); return; }
    var keys = null;
    if (step.focus === 'voiceA' || step.focus === 'voiceB' || step.focus === 'process' || step.focus === 'output' || step.focus === 'playstyle') {
      keys = viewControls(step.focus);
    }
    focusView(step.focus, keys);
  }

  // ------------------------------------------------------------------ navigation
  function setHash(str) {
    if (suppressHash) return;
    try {
      if (str) history.replaceState(null, '', '#' + str);
      else history.replaceState(null, '', location.pathname + location.search);
    } catch (e) { /* file:// może blokować replaceState */ }
  }
  function renderAll(keepScroll) {
    renderPanel(keepScroll);
    device.setFocus(state.zoomView);
    els.zoomBack.hidden = !state.zoomView;
  }
  function showOverview(skipHash) {
    stopBeachDemo();
    clearCoach(); setZoom(null);
    state.panel = { mode: 'overview' };
    renderPanel();
    if (!skipHash) setHash('');
  }
  function openView(viewId, opts) {
    opts = opts || {};
    var v = getView(viewId); if (!v) return;
    stopBeachDemo();
    state.panel = { mode: 'view', viewId: viewId };
    if (isZoomableView(viewId)) {
      clearCoach();
      setZoom(viewId);
      var keys = opts.highlightKeys || viewControls(viewId);
      device.highlightParams(keys);
      scrollStageTo('#deviceArena', true);
    } else {
      focusView(viewId);
    }
    renderPanel();
    if (!opts.skipHash) setHash('view/' + viewId);
  }
  function closeZoom() {
    if (!state.zoomView) return;
    clearCoach();
    setZoom(null);
    if (state.panel.mode === 'view') {
      state.panel = { mode: 'overview' }; renderPanel(); setHash('');
    }
  }
  function startWalk(walkId, stepIdx, opts) {
    opts = opts || {};
    var walk = C.walkById[walkId]; if (!walk) return;
    stopBeachDemo();
    var idx = clampInt(stepIdx === undefined ? 0 : stepIdx, 0, walk.steps.length - 1);
    state.panel = { mode: 'walk', walkId: walkId, stepIdx: idx };
    var step = walk.steps[idx];
    applyStepFocus(walk, step);
    renderPanel();
    if (!opts.skipHash) setHash('walk/' + walkId + '/' + (idx + 1));
  }
  function goStep(delta, absoluteIdx, opts) {
    if (state.panel.mode !== 'walk') return;
    opts = opts || {};
    var walk = C.walkById[state.panel.walkId]; if (!walk) return;
    var idx = absoluteIdx !== undefined ? absoluteIdx : state.panel.stepIdx + delta;
    idx = clampInt(idx, 0, walk.steps.length - 1);
    if (idx === state.panel.stepIdx && !opts.force) return;
    stopBeachDemo();
    state.panel.stepIdx = idx;
    var step = walk.steps[idx];
    applyStepFocus(walk, step);
    renderPanel();
    if (!opts.skipHash) setHash('walk/' + walk.id + '/' + (idx + 1));
  }

  function applyStepAction() {
    if (state.panel.mode !== 'walk') return;
    var walk = C.walkById[state.panel.walkId]; if (!walk) return;
    var step = walk.steps[state.panel.stepIdx]; if (!step || !step.apply) return;
    var kind = step.apply;
    var setup = step.setup || null;
    stopBeachDemo();
    if (kind === 'telescope' && setup) {
      if (studio.playing) studio.panic();
      studio.setInputConfig({ notes: setup.notes || [], bpm: setup.bpm, meter: setup.meter, beatsPerBar: setup.beatsPerBar, loopBars: setup.loopBars });
      applyParams(setup.params);
      setTimeout(function () {
        studio.play();
        startBeachDemo(setup);
      }, 80);
      toast('Telescoping: start — 6 nut (UpDown, A = 4).');
    } else if ((kind === 'demo' || kind === 'demo+play') && setup) {
      if (setup.params) applyParams(setup.params);
      studio.setInputConfig({ notes: setup.notes || [], bpm: setup.bpm, meter: setup.meter, beatsPerBar: setup.beatsPerBar, loopBars: setup.loopBars });
      if (kind === 'demo+play') { setTimeout(function () { studio.play(); }, 80); }
      toast('Wczytano przykładowy akord i ustawienia.');
    } else if (kind === 'recipe' || kind === 'recipe+play') {
      studio.setInputConfig({ notes: setup.notes || [], bpm: setup.bpm, meter: setup.meter, beatsPerBar: setup.beatsPerBar, loopBars: setup.loopBars });
      if (kind === 'recipe+play') {
        applyParams(setup.params);
        setTimeout(function () { studio.play(); }, 80);
        toast('Akord i parametry wczytane — odtwarzanie.');
      } else {
        toast('Akord wstawiony do górnej rolki. Możesz go edytować.');
      }
    } else if (kind === 'params') {
      applyParams(step.params);
      toast('Ustawiono parametry dla tego przebiegu.');
    }
    state.applied[walk.id + ':' + step.id] = true;
    if (kind === 'params') renderPanel(); else updateStepActionUi(walk, step, true);
    var forceScroll = isMobileLayout() && (kind.indexOf('play') >= 0 || kind === 'telescope');
    focusView(step.focus, null, forceScroll);
  }
  function updateStepActionUi(walk, step, ok) {
    var btn = $('[data-walk-action]', els.panelScroll), chk = $('[data-step-check]', els.panelScroll);
    if (btn) { btn.classList.add('is-done'); if (btn.textContent.indexOf('✓') !== 0) btn.textContent = '✓ ' + (step.applyLabel || 'Zastosuj'); }
    if (chk) chk.textContent = ok ? 'Zastosowano w studiu. Możesz zmieniać wartości ręcznie.' : '';
  }

  // Automatyczny pokaz "Telescoping": przy granicach obiegu pętli zmienia Start, Target i Shape.
  function stopBeachDemo() {
    if (beachDemoTimer) { clearInterval(beachDemoTimer); beachDemoTimer = 0; }
    beachDemoStages = null;
    beachDemoStage = -1;
  }
  function startBeachDemo(setup) {
    stopBeachDemo();
    var stages = setup && setup.stages ? setup.stages : [];
    if (!stages.length) return;
    beachDemoStages = stages;
    beachDemoStage = 0;
    beachDemoTimer = setInterval(function () {
      if (!studio.playing || !studio.lastSnap || !beachDemoStages) { stopBeachDemo(); return; }
      var snap = studio.lastSnap, clipBeats = studio.clipBeats;
      if (!(clipBeats > 0)) return;
      var loop = Math.floor(snap.absBeat / clipBeats + 1e-9);
      var nextBoundary = (loop + 1) * clipBeats;
      var stepBeats = M.rateBeats(state.params.arate, state.params.aratemode);
      var lead = Math.max(0.08, stepBeats * 0.45);
      if (nextBoundary - snap.absBeat <= lead) {
        var nextIdx = (loop + 1) % beachDemoStages.length;
        if (nextIdx !== beachDemoStage) {
          beachDemoStage = nextIdx;
          var st = beachDemoStages[nextIdx];
          applyParams({ startnotes: st.target, targetnotes: st.target, ashape: st.shape });
          toast('Telescoping · etap ' + (nextIdx + 1) + ' z ' + beachDemoStages.length + ': ' + st.label + ' (' + st.shapeName + ', A = ' + st.target + ')');
        }
      }
    }, 16);
  }

  function parseHashAndRender() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var m;
    if ((m = h.match(/^view\/([a-z0-9-]+)/i)) && getView(m[1])) {
      openView(m[1], { skipHash: true }); return;
    }
    if ((m = h.match(/^walk\/([a-z0-9-]+)(?:\/(\d+))?/i)) && C.walkById[m[1]]) {
      startWalk(m[1], m[2] ? Number(m[2]) - 1 : 0, { skipHash: true }); return;
    }
    showOverview(true);
  }

  // ------------------------------------------------------------------ sheet / modal
  function openSheet(type, focusId, query) {
    state.sheet = { type: type || 'params', focusId: focusId || null, query: query || '', group: 'all' };
    renderSheet();
    els.modalRoot.hidden = false;
    document.body.classList.add('modal-open');
    setTimeout(function () {
      var closeBtn = $('.sheet-close', els.modalRoot); if (closeBtn) closeBtn.focus();
      if (state.sheet && state.sheet.focusId) {
        var el = $('[data-sheet-id="' + state.sheet.focusId + '"]', els.modalRoot);
        if (el) el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    }, 0);
  }
  function closeSheet() {
    state.sheet = null; els.modalRoot.hidden = true; els.modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function renderSheet() {
    if (!state.sheet) return;
    var s = state.sheet;
    var tabs = [['params', 'Parametry (' + M.PARAMS.length + ')'], ['rules', 'Zasady i kształty']];
    var tabsHtml = tabs.map(function (t) {
      return '<button type="button" role="tab" class="sheet-tab' + (s.type === t[0] ? ' active' : '') + '" aria-selected="' + (s.type === t[0]) + '" data-sheet-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    var body = s.type === 'params' ? sheetParams() : sheetRules();
    els.modalRoot.innerHTML =
      '<div class="sheet-backdrop" data-sheet-close></div>' +
      '<section class="sheet" role="dialog" aria-modal="true" aria-label="Referencja Metamorphosis">' +
        '<header class="sheet-head"><div><div class="kicker">Referencja</div><h2>Metamorphosis</h2></div>' +
          '<button type="button" class="sheet-close" data-sheet-close aria-label="Zamknij referencję">×</button></header>' +
        '<div class="sheet-tabs" role="tablist">' + tabsHtml + '</div>' +
        '<div class="sheet-body" data-sheet-body>' + body + '</div>' +
      '</section>';
    if (s.type === 'params') bindSheetParams();
  }
  function sheetParams() {
    var s = state.sheet;
    var groups = [['all', 'Wszystkie grupy'], ['process', 'Process'], ['voiceA', 'Voice A'], ['voiceB', 'Voice B'], ['output', 'Output'], ['playstyle', 'Playstyle']];
    var rows = M.PARAMS.map(function (p) {
      return '<tr data-param-row="' + p.key + '" data-group="' + p.group + '">' +
        '<td><span class="param-name">' + esc(p.shortname) + '</span><span class="param-long">' + esc(p.longname) + '</span></td>' +
        '<td><span class="group-chip">' + esc(GROUP_LABEL[p.group] || p.group) + '</span></td>' +
        '<td class="mono">' + esc(groupRange(p)) + '</td>' +
        '<td class="mono">' + esc(M.formatParam(p.key, p.def)) + '</td>' +
        '<td><b>' + esc(p.annotationTitle || p.title) + '</b><br>' + esc(p.annotation || '') + '</td>' +
        '<td><button type="button" class="mini-btn" data-locate-param="' + p.key + '">Pokaż</button></td></tr>';
    }).join('');
    return '' +
      '<div class="sheet-tools">' +
        '<label class="sheet-search"><span class="sr-only">Filtruj parametry</span><input type="search" data-sheet-param-search placeholder="Filtruj parametry — np. Gate, dryf, Block…" value="' + esc(s.query) + '"></label>' +
        '<label class="sheet-select"><span>Grupa</span><select data-sheet-param-group>' + groups.map(function (g) { return '<option value="' + g[0] + '"' + (s.group === g[0] ? ' selected' : '') + '>' + g[1] + '</option>'; }).join('') + '</select></label>' +
        '<span class="sheet-count" data-param-count></span>' +
      '</div>' +
      '<div class="sheet-table-wrap"><table class="param-table"><thead><tr><th>Parametr</th><th>Grupa</th><th>Zakres</th><th>Domyślnie</th><th>Info View</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small-note">Kliknij „Pokaż”, aby przejść do kontrolki w urządzeniu i ją podświetlić.</p>';
  }
  function filterSheetParams() {
    if (!state.sheet || state.sheet.type !== 'params') return;
    var q = normText(state.sheet.query), g = state.sheet.group;
    var shown = 0;
    $$('[data-param-row]', els.modalRoot).forEach(function (tr) {
      var okG = g === 'all' || tr.dataset.group === g;
      var okQ = !q || normText(tr.textContent).indexOf(q) >= 0;
      var ok = okG && okQ; tr.hidden = !ok; if (ok) shown++;
    });
    var c = $('[data-param-count]', els.modalRoot); if (c) c.textContent = shown + ' z ' + M.PARAMS.length;
  }
  function bindSheetParams() {
    var input = $('[data-sheet-param-search]', els.modalRoot), sel = $('[data-sheet-param-group]', els.modalRoot);
    if (input) input.addEventListener('input', function () { state.sheet.query = input.value; filterSheetParams(); });
    if (sel) sel.addEventListener('change', function () { state.sheet.group = sel.value; filterSheetParams(); });
    filterSheetParams();
  }
  function sheetRules() {
    var rules = C.rules.map(function (r) {
      return '<article class="rule-card" data-sheet-id="' + r.id + '"><h3>' + esc(r.title) + '</h3><p>' + fmtText(r.text) + '</p></article>';
    }).join('');
    var rows = C.shapeRows.map(function (r) {
      return '<tr data-sheet-id="shape-' + r.id + '"><td><b>' + esc(r.name) + '</b></td><td>' + esc(SHAPE_NAMES_PL[r.name] || r.desc) + '</td><td class="mono">' + esc(r.a4) + '</td><td class="mono">' + esc(r.a6) + '</td><td class="mono">' + r.period + '</td></tr>';
    }).join('');
    return '' +
      '<div class="rule-grid">' + rules + '</div>' +
      '<div class="shapes-block" data-sheet-id="shapes"><h2>12 kształtów — kolejność stopni</h2>' +
      '<p class="sheet-lead">Indeksy dotyczą aktywnych stopni drabiny 0…A−1. Dla Block podano pary i bloki, które brzmią w jednym kroku.</p>' +
      '<div class="sheet-table-wrap"><table class="param-table shape-table"><thead><tr><th>Shape</th><th>Zasada</th><th>A = 4 (pierwsze kroki)</th><th>A = 6 (pierwsze kroki)</th><th>Okres</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small-note">Pełna analiza źródeł kształtów 7–12: <a class="inline-link" href="analiza_midi_glass.md" target="_blank" rel="noopener">docs/analiza_midi_glass.md</a>.</p></div>';
  }

  // ------------------------------------------------------------------ global events
  function bindGlobal() {
    els.zoomBack.addEventListener('click', closeZoom);
    $('#brandBtn').addEventListener('click', function () { showOverview(); });
    $('#btnParams').addEventListener('click', function () { openSheet('params'); });
    $('#btnRules').addEventListener('click', function () { openSheet('rules'); });

    // panel delegation
    els.panel.addEventListener('click', onPanelClick);
    els.panel.addEventListener('click', function (ev) {
      var stepBtn = ev.target.closest('[data-step]'); if (stepBtn) return;
    });
    // panel footer buttons
    els.panelFoot.addEventListener('click', onPanelClick);
    // modal delegation
    els.modalRoot.addEventListener('click', onModalClick);
    els.modalRoot.addEventListener('input', function (ev) {
      if (ev.target.matches('[data-sheet-param-search]')) { state.sheet.query = ev.target.value; filterSheetParams(); }
    });
    els.modalRoot.addEventListener('change', function (ev) {
      if (ev.target.matches('[data-sheet-param-group]')) { state.sheet.group = ev.target.value; filterSheetParams(); }
    });
    els.modalRoot.addEventListener('keydown', function (ev) {
      if (ev.key === 'Tab') {
        var f = $$('button, input, select, [tabindex="0"]', els.modalRoot).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      }
    });

    // keyboard
    document.addEventListener('keydown', onGlobalKey);
    window.addEventListener('hashchange', function () {
      if (suppressHash) return;
      parseHashAndRender();
    });
  }

  function onPanelClick(ev) {
    var t = ev.target.closest('button, [data-open-view], [data-start-walk], [data-walk-action], [data-step], [data-panel-overview], [data-step-go], [data-load-example], [data-open-sheet]');
    if (!t) return;
    if (t.dataset.openSheet) { openSheet(t.dataset.openSheet, t.dataset.sheetSection); return; }
    if (t.dataset.panelOverview !== undefined) { showOverview(); return; }
    if (t.dataset.startWalk) { startWalk(t.dataset.startWalk, 0); return; }
    if (t.dataset.openView) { openView(t.dataset.openView); return; }
    if (t.dataset.walkAction !== undefined) { applyStepAction(); return; }
    if (t.dataset.step) { goStep(t.dataset.step === 'next' ? 1 : -1); return; }
    if (t.dataset.stepGo !== undefined) { goStep(0, Number(t.dataset.stepGo)); return; }
    if (t.dataset.loadExample === 'demo') {
      var d = C.basicsDemo;
      stopBeachDemo();
      applyParams(d.params);
      studio.setInputConfig({ notes: d.notes, bpm: d.bpm, meter: d.meter, beatsPerBar: d.beatsPerBar, loopBars: d.loopBars });
      toast('Wstawiono przykład: F–A–C w czterech akordach. Naciśnij Zagraj.');
    }
  }

  function onModalClick(ev) {
    if (!state.sheet) return;
    var closeEl = ev.target.closest('[data-sheet-close]');
    if (closeEl) { closeSheet(); return; }
    var tab = ev.target.closest('[data-sheet-tab]');
    if (tab) {
      state.sheet.type = tab.dataset.sheetTab; state.sheet.focusId = null;
      if (state.sheet.type === 'params') { state.sheet.query = ''; state.sheet.group = 'all'; }
      renderSheet(); return;
    }
    var locate = ev.target.closest('[data-locate-param]');
    if (locate) {
      var key = locate.dataset.locateParam; var viewId = PARAM_VIEW[key] || 'process';
      closeSheet(); openView(viewId, { highlightKeys: [key] }); return;
    }
    var walkBtn = ev.target.closest('[data-start-walk]');
    if (walkBtn) { closeSheet(); startWalk(walkBtn.dataset.startWalk, 0); return; }
  }

  function onGlobalKey(ev) {
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
    var isField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable);
    if (ev.key === 'Escape') {
      if (state.sheet) { ev.preventDefault(); closeSheet(); return; }
      if (state.zoomView) { ev.preventDefault(); closeZoom(); return; }
      if (state.panel.mode === 'walk') { showOverview(); return; }
      return;
    }
    if (state.sheet || isField) return;
    // strzałki nie mogą przechwytywać edycji w rolce ani na kontrolkach
    if (ev.target && ev.target.closest && ev.target.closest('.roll-input-svg, .live-ui-ctl, .panel-foot, .sheet')) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      var delta = ev.key === 'ArrowRight' ? 1 : -1;
      if (state.panel.mode === 'walk') { ev.preventDefault(); goStep(delta); }
      else if (state.panel.mode === 'view') {
        ev.preventDefault(); var i = -1; C.views.forEach(function (v, j) { if (v.id === state.panel.viewId) i = j; });
        openView(C.views[(i + delta + C.views.length) % C.views.length].id);
      } else if (state.zoomView) {
        ev.preventDefault(); var j2 = -1; C.views.forEach(function (v, k) { if (v.id === state.zoomView) j2 = k; });
        var nxt = C.views[(j2 + delta + C.views.length) % C.views.length]; if (nxt) openView(nxt.id);
      }
    }
  }

  var _toastTimer = 0;
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg; els.toast.classList.add('on');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { els.toast.classList.remove('on'); }, 3200);
  }
  function clampInt(v, lo, hi) { v = Math.round(Number(v)); if (!isFinite(v)) v = lo; return v < lo ? lo : (v > hi ? hi : v); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
