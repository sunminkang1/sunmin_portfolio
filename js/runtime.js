/* Claude Design 페이지의 {{ }} 바인딩과 Component 로직을 정적 HTML 위에서 그대로 돌리는 작은 런타임 */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(o) {
      var prev = Object.assign({}, this.state);
      Object.assign(this.state, typeof o === 'function' ? o(this.state, this.props) : o);
      if (this.__u) this.__u(prev);
    }
    forceUpdate() { if (this.__u) this.__u(Object.assign({}, this.state)); }
  }

  function lookup(vals, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, vals);
  }
  function interp(tpl, vals) {
    return tpl.replace(/\{\{([^}]*)\}\}/g, function (m, p) { var v = lookup(vals, p); return v == null ? '' : String(v); });
  }
  function whole(tpl) { var m = /^\s*\{\{([^}]*)\}\}\s*$/.exec(tpl); return m ? m[1].trim() : null; }
  function styleDecls(tpl) {
    /* "a: 1px; b: {{ x }}" → 고정 선언과 바뀌는 선언을 나눔 (모바일 배치가 덮어써지지 않도록 바뀌는 속성만 갱신) */
    var out = [];
    tpl.split(';').forEach(function (d) {
      var i = d.indexOf(':');
      if (i < 0) return;
      out.push({ prop: d.slice(0, i).trim(), val: d.slice(i + 1).trim(), dyn: d.indexOf('{{') >= 0 });
    });
    return out;
  }

  /* 1단계: 바인딩을 모으고 초기값을 그림 (componentDidMount 는 아직) */
  function bind(section, def) {
    var bindings = [];
    var walker = document.createTreeWalker(section, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) { if (n.nodeValue.indexOf('{{') >= 0) bindings.push({ node: n, tpl: n.nodeValue }); continue; }
      for (var i = n.attributes.length - 1; i >= 0; i--) {
        var a = n.attributes[i];
        if (a.name.indexOf('data-h-') === 0) {
          var b = { el: n, name: a.name.slice(7), tpl: a.value };
          if (b.name === 'style') b.decls = styleDecls(a.value);
          bindings.push(b);
          n.removeAttribute(a.name);
        }
      }
    }
    var Comp;
    try { Comp = def.make(DCLogic); } catch (e) { console.error(section.id, e); Comp = class extends DCLogic { renderVals() { return {}; } }; }
    var comp = new Comp(Object.assign({}, def.defaults));
    if (!comp.state) comp.state = {};
    comp.root = section;
    var vals = {};
    function apply() {
      try { vals = comp.renderVals() || {}; } catch (e) { console.error(section.id, e); vals = {}; }
      bindings.forEach(function (b) {
        if (b.node) { var t = interp(b.tpl, vals); if (b.node.nodeValue !== t) b.node.nodeValue = t; return; }
        var name = b.name, path = whole(b.tpl);
        if (name.indexOf('on') === 0 && path) {
          if (!b.bound) {
            b.bound = true;
            b.el.addEventListener(name.slice(2).toLowerCase(), function (e) { var f = lookup(vals, path); if (typeof f === 'function') f(e); });
          }
          return;
        }
        if (name === 'ref' && path) { var f = lookup(vals, path); if (typeof f === 'function' && b.last !== f) { b.last = f; f(b.el); } return; }
        if ((name === 'disabled' || name === 'checked' || name === 'hidden') && path) { b.el[name] = !!lookup(vals, path); return; }
        if (name === 'style') {
          b.decls.forEach(function (d) {
            if (b.done && !d.dyn) return;
            var v = d.dyn ? interp(d.val, vals) : d.val;
            if (d.last !== v) { d.last = v; b.el.style.setProperty(d.prop, v); }
          });
          b.done = true;
          return;
        }
        var v = interp(b.tpl, vals);
        if (b.last !== v) { b.last = v; b.el.setAttribute(name === 'classname' ? 'class' : name, v); }
      });
    }
    comp.__u = function (prevState) {
      apply();
      if (comp.componentDidUpdate) { try { comp.componentDidUpdate(comp.props, prevState); } catch (e) { console.error(e); } }
    };
    apply();
    return {
      comp: comp,
      mount: function () { if (comp.componentDidMount) { try { comp.componentDidMount(); } catch (e) { console.error(section.id, e); } } }
    };
  }

  window.DCRuntime = { bind: bind };
})();
