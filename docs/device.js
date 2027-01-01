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
  var GROUP_LABEL = { process: 'Process', voiceA: 'Voice A', voiceB: 'Voice B', output: 'Output', performance: 'Performance' };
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
        ariaLabel: (p.group === 'voiceA' ? 'A ' : 'B ') + 'Rate Mode — ' + infoTitle(key, p.label)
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
      kicker: 'Widok ' + v.num + ' z 8',
      title: v.title + (v.short ? ' · ' + v.short : ''),
      body: v.info,
      hint: v.zoomable ? 'Kliknij tło tego obszaru, aby powiększyć. Esc wraca do urządzenia.' : ''
    };
  }

  function Device(opts) {
    opts = opts || {};
    var params = opts.params;
    var controls = buildControls();
    var zones = C.views.filter(function (v) { return v.region; }).map(function (v) {
      return { id: v.id, region: v.region };
    });
    var lcdViews = ['pattern', 'ladder'].map(function (id) {
      var t = P.VIEW_TABS[id];
      var label = id === 'pattern' ? 'Pattern' : 'Ladder';
      return { id: id, label: label, rect: [t.x, t.y, t.w, t.h], ariaLabel: 'Widok LCD: ' + label };
    });
    this.ui = new UI.Device({
      el: opts.el,
      viewport: opts.viewport,
      arena: opts.arena,
      width: P.W, height: P.H,
      lcd: P.GEOM.lcd,
      lcdZoneId: 'lcd',
      lcdAriaLabel: 'Panel LCD urządzenia: Pattern lub Ladder',
      lcdViews: lcdViews,
      initialLcdView: 'pattern',
      params: params,
      controls: controls,
      zones: zones,
      captions: P.CAPTION_DEFS.map(function (c) {
        return { rect: c.rect, zoom: c.rect[1] < 40 ? 'lcd' : (c.rect[1] < 100 ? 'voiceA' : 'voiceB') };
      }),
      fitTo: opts.fitTo || '#studio .roll-panel',
      fonts: ['400 10px "Roboto"', '600 10px "Roboto"', '700 10px "Roboto"'],
      renderPanel: function (ctx, p) { P.drawPanel(ctx, p); },
      renderLcd: function (ctx, state) { P.drawLCD(ctx, state); },
      formatValue: function (key, val) { return P.formatLiveValue(key, val); },
      infoForControl: function (key) { return paramInfo(key, params); },
      infoForView: function (viewId) { return viewInfo(viewId); },
      onParamChange: opts.onParamChange,
      onZoomRequest: opts.onZoomRequest,
      onLcdView: opts.onLcdView,
      viewKey: 'view'
    });
  }

  ['update', 'layout', 'setFocus', 'highlightParams', 'setHot', 'destroy', 'drawLcd', 'setLcdView', 'repaint', 'currentScale'].forEach(function (name) {
    Device.prototype[name] = function () {
      return this.ui[name].apply(this.ui, arguments);
    };
  });

  root.MorphDevice = Device;
  root.MorphTooltip = UI.Tooltip;
}(typeof globalThis !== 'undefined' ? globalThis : window));
