/*
 * Metamorphosis — konfiguracja współdzielonego LiveUI.Device (docs/vendor/live-ui).
 * Cała mechanika repliki (kanwy, skalowanie do szerokości piano rolli, zoom, kontrolki DOM,
 * menu popover, tooltipy) pochodzi z pakietu Live UI; tutaj są tylko dane Metamorphosis.
 */
(function (root) {
  'use strict';

  var M = root.MetamorphosisModel;
  var C = root.MetamorphosisContent;
  var P = root.MetamorphosisPanel;
  var UI = root.LiveUI;
  var GROUP_LABEL = { process: 'Process', voiceA: 'Voice A', voiceB: 'Voice B', output: 'Output', performance: 'Performance', groove: 'Groove' };
  var ARP_KEYS = [];
  var GROOVE_KEYS = [];
  Object.keys(P.DIAL_DEFS).concat(Object.keys(P.MENU_DEFS), Object.keys(P.TAB_DEFS), Object.keys(P.TOGGLE_DEFS)).forEach(function (k) {
    if (k === 'hold') return;
    if (k.indexOf('groove') === 0) GROOVE_KEYS.push(k); else ARP_KEYS.push(k);
  });
  var META = {};
  M.PARAMS.forEach(function (p) { META[p.key] = p; });

  function infoTitle(key, fallback) {
    return (C.info[key] && C.info[key][0]) || fallback || key;
  }

  function buildControls() {
    var controls = { dials: [], menus: [], tabs: [], toggles: [] };
    Object.keys(P.DIAL_DEFS).forEach(function (key) {
      var d = P.DIAL_DEFS[key], p = META[key];
      controls.dials.push({
        key: key, rect: d.rect, label: d.label, accent: d.accent,
        min: p.min, max: p.max, def: p.def, bipolar: !!d.bipolar,
        ariaLabel: d.label + ' — ' + infoTitle(key, p.label)
      });
    });
    Object.keys(P.MENU_DEFS).forEach(function (key) {
      var d = P.MENU_DEFS[key], p = META[key];
      controls.menus.push({
        key: key, rect: d.rect, options: p.options || d.options, accent: d.accent, def: p.def, label: p.label,
        ariaLabel: (p.group === 'voiceA' ? 'A ' : (p.group === 'voiceB' ? 'B ' : '')) + p.label + ' — ' + infoTitle(key, p.label)
      });
    });
    Object.keys(P.TAB_DEFS).forEach(function (key) {
      var d = P.TAB_DEFS[key], p = META[key];
      controls.tabs.push({
        key: key, rect: d.rect, options: p.options || d.options, accent: d.accent, def: p.def, label: p.label,
        ariaLabel: ((p.group === 'voiceA' ? 'A ' : (p.group === 'voiceB' ? 'B ' : '')) + (p.group === 'groove' ? p.label : 'Rate Mode')) + ' — ' + infoTitle(key, p.label)
      });
    });
    Object.keys(P.TOGGLE_DEFS).forEach(function (key) {
      var d = P.TOGGLE_DEFS[key];
      var label = d.label || (key === 'aon' ? 'A On' : 'B On');
      controls.toggles.push({
        key: key, rect: d.rect, accent: d.accent, label: label, def: META[key] ? META[key].def : 0,
        ariaLabel: label + ' — ' + infoTitle(key)
      });
    });
    return controls;
  }

  function paramInfo(key, params) {
    var p = META[key], inf = C.info[key];
    var vis = P.formatLiveValue(key, params[key]);
    var hint = p.kind === 'select' ? 'Kliknij, aby wybrać wartość z listy.'
      : (p.kind === 'segmented' ? 'Kliknij segment Straight, Triplet lub Dotted.'
        : (p.kind === 'toggle' ? (key === 'hold'
          ? 'Kliknij, aby włączyć lub wyłączyć podtrzymanie akordu.'
          : 'Kliknij, aby włączyć lub wyłączyć głos.')
          : 'Przeciągnij w górę/dół, aby zmienić — dwuklik przywraca wartość domyślną.'));
    return {
      kicker: 'Info View · ' + GROUP_LABEL[p.group],
      title: inf[0],
      body: inf[1],
      meta: 'Zakres ' + p.min + '–' + p.max + ' · domyślnie ' + M.formatParam(key, p.def) + ' · teraz ' + vis,
      hint: hint
    };
  }

  function viewInfo(viewId) {
    var v = C.viewById[viewId];
    if (!v) return null;
    return {
      kicker: 'Widok ' + v.num + ' z 9',
      title: v.title + (v.short ? ' · ' + v.short : ''),
      body: v.info,
      hint: v.zoomable ? 'Kliknij tło tego obszaru, aby powiększyć. Esc wraca do urządzenia.' : ''
    };
  }

  function Device(opts) {
    opts = opts || {};
    this.el = opts.el;
    var params = opts.params;
    var controls = buildControls();
    var zones = C.views.filter(function (v) { return v.region; }).map(function (v) {
      return { id: v.id, region: v.region };
    });
    var viewLabels = { pattern: 'Pattern', ladder: 'Ladder', groove: 'Groove' };
    var lcdViews = ['pattern', 'ladder', 'groove'].map(function (id) {
      var t = P.VIEW_TABS[id];
      return { id: id, label: viewLabels[id], rect: [t.x, t.y, t.w, t.h], ariaLabel: 'Widok LCD: ' + viewLabels[id] };
    });
    var activeView = 'pattern';
    var self = this;
    var arpCaptionCount = C.device.captions.length;
    var captionDefs = C.device.captions.map(function (r, i) {
      return { rect: r, zoom: i < 4 ? 'voiceA' : 'voiceB' };
    }).concat(C.device.grooveCaptions.map(function (r) { return { rect: r, zoom: 'groove' }; }));
    var ui = new UI.Device({
      el: opts.el,
      viewport: opts.viewport,
      arena: opts.arena,
      width: P.W, height: P.H,
      lcd: P.GEOM.lcd,
      lcdZoneId: 'lcd',
      lcdAriaLabel: 'Panel LCD urządzenia: Pattern, Ladder lub Groove',
      lcdViews: lcdViews,
      initialLcdView: 'pattern',
      params: params,
      controls: controls,
      zones: zones,
      captions: captionDefs,
      fitTo: opts.fitTo || '#studio .roll-panel',
      fonts: ['400 10px "Roboto"', '600 10px "Roboto"', '700 10px "Roboto"'],
      renderPanel: function (ctx, p) { P.drawPanel(ctx, p, self._activeView || 'pattern'); },
      renderLcd: function (ctx, state) { P.drawLCD(ctx, state); },
      formatValue: function (key, val) { return P.formatLiveValue(key, val); },
      infoForControl: function (key) { return paramInfo(key, params); },
      infoForView: function (viewId) { return viewInfo(viewId); },
      onParamChange: opts.onParamChange,
      onZoomRequest: opts.onZoomRequest,
      onLcdView: function (view) {
        self._applyView(view);
        if (opts.onLcdView) opts.onLcdView(view);
      },
      viewKey: 'view'
    });
    this.ui = ui;
    this._activeView = activeView;
    this._arpCaptionCount = arpCaptionCount;
    this._applyView(ui.lcdView || 'pattern', true);
  }

  // Przelacza strone panelu (arp vs groove) w replice DOM: ukrywa nieaktywne
  // kontrolki, podpisy i strefy zoomu oraz przerysowuje kanwe panelu.
  Device.prototype._applyView = function (view, initial) {
    this._activeView = view;
    var ui = this.ui, groove = view === 'groove';
    var el = (ui && ui.el) || this.el;
    if (ui.zoneNodes) {
      Object.keys(ui.zoneNodes).forEach(function (id) {
        var node = ui.zoneNodes[id];
        if (!node) return;
        node.style.display = (groove ? (id === 'groove') : (id !== 'groove')) ? '' : 'none';
      });
    }
    if (el && el.querySelectorAll) {
      Array.prototype.forEach.call(el.querySelectorAll('[data-param]'), function (node) {
        var key = node.dataset.param;
        if (key === 'hold') { node.style.display = ''; return; }
        var isGroove = key.indexOf('groove') === 0;
        node.style.display = (isGroove === groove) ? '' : 'none';
      });
    }
    if (ui.captionNodes) {
      for (var i = 0; i < ui.captionNodes.length; i++) {
        var isG = i >= this._arpCaptionCount;
        ui.captionNodes[i].style.display = (isG === groove) ? '' : 'none';
      }
    }
    var L = ui.lcdTabNodes;
    if (L) {
      Object.keys(L).forEach(function (id) {
        // Groove is hidden while the device is in another page? No: all three
        // LCD tabs stay visible and clickable in every page.
        L[id].style.visibility = '';
      });
    }
    if (!initial && ui._repaintCanvases) ui._repaintCanvases();
  };

  ['update', 'layout', 'setFocus', 'highlightParams', 'setHot', 'destroy', 'drawLcd', 'repaint', 'currentScale'].forEach(function (name) {
    Device.prototype[name] = function () {
      return this.ui[name].apply(this.ui, arguments);
    };
  });
  Device.prototype.setLcdView = function (v) {
    this.ui.setLcdView(v);
    this._applyView(v);
    if (this.ui.opts.onLcdView) this.ui.opts.onLcdView(v);
  };

  root.MorphDevice = Device;
  root.MorphTooltip = UI.Tooltip;
}(typeof globalThis !== 'undefined' ? globalThis : window));
