/* support.js — minimal runtime for <x-dc> demo components.
   Compiles the template once, then reconciles the DOM on every renderVals()
   so CSS animations, scroll positions and SVG/SMIL survive re-renders. */
(function () {
  "use strict";
  var SVG = "http://www.w3.org/2000/svg";

  function DCLogic() {}
  DCLogic.prototype.forceUpdate = function () { if (window.__dcRender) window.__dcRender(); };
  DCLogic.prototype.componentDidMount = function () {};
  DCLogic.prototype.componentWillUnmount = function () {};
  DCLogic.prototype.componentDidUpdate = function () {};

  var uid = 0;

  function compileParts(str) {
    var parts = [], re = /\{\{([\s\S]*?)\}\}/g, last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) parts.push({ lit: str.slice(last, m.index) });
      parts.push({ expr: m[1] });
      last = m.index + m[0].length;
    }
    if (last < str.length) parts.push({ lit: str.slice(last) });
    if (!parts.length) parts.push({ lit: "" });
    return parts;
  }
  function strip(v) { v = (v || "").trim(); var m = v.match(/^\{\{([\s\S]*)\}\}$/); return m ? m[1].trim() : v; }

  function compileChildren(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) { var c = compileNode(list[i]); if (c) out.push(c); }
    return out;
  }
  function compileNode(node) {
    if (node.nodeType === 3) return { type: "text", id: ++uid, parts: compileParts(node.nodeValue) };
    if (node.nodeType !== 1) return null;
    var ln = node.localName;
    if (ln === "helmet") return null;
    if (ln === "sc-if") return { type: "if", id: ++uid, cond: strip(node.getAttribute("value")), children: compileChildren(node.childNodes) };
    if (ln === "sc-for") return { type: "for", id: ++uid, list: strip(node.getAttribute("list")), as: node.getAttribute("as"), children: compileChildren(node.childNodes) };
    var attrs = [], ev = null, ref = null;
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], low = at.name.toLowerCase();
      if (low === "onclick") ev = strip(at.value);
      else if (low === "ref") ref = strip(at.value);
      else if (low.indexOf("hint-") === 0) { /* design hint, ignore */ }
      else attrs.push({ name: at.name, parts: compileParts(at.value) });
    }
    return { type: "el", id: ++uid, tag: ln, attrs: attrs, ev: ev, ref: ref, children: compileChildren(node.childNodes) };
  }

  function resolve(expr, scopes) {
    expr = (expr || "").trim();
    if (expr === "") return undefined;
    if (expr === "true") return true;
    if (expr === "false") return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var path = expr.split("."), root = path[0], val, found = false;
    for (var s = scopes.length - 1; s >= 0; s--) { if (scopes[s] && root in scopes[s]) { val = scopes[s][root]; found = true; break; } }
    if (!found) return undefined;
    for (var k = 1; k < path.length; k++) { if (val == null) return undefined; val = val[path[k]]; }
    return val;
  }
  function partsStr(parts, scopes) {
    var s = "";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.lit != null) s += p.lit;
      else { var v = resolve(p.expr, scopes); s += (v == null || typeof v === "function") ? "" : String(v); }
    }
    return s;
  }

  function renderList(ast, scopes, prefix, out) {
    for (var i = 0; i < ast.length; i++) {
      var n = ast[i];
      if (n.type === "text") {
        out.push({ t: "text", key: prefix + n.id, text: partsStr(n.parts, scopes) });
      } else if (n.type === "el") {
        var attrs = {};
        for (var j = 0; j < n.attrs.length; j++) attrs[n.attrs[j].name] = partsStr(n.attrs[j].parts, scopes);
        var click = null; if (n.ev) { var f = resolve(n.ev, scopes); if (typeof f === "function") click = f; }
        var rf = null; if (n.ref) { var g = resolve(n.ref, scopes); if (typeof g === "function") rf = g; }
        var kids = []; renderList(n.children, scopes, prefix + n.id + ".", kids);
        out.push({ t: "el", key: prefix + n.id, tag: n.tag, attrs: attrs, click: click, ref: rf, kids: kids });
      } else if (n.type === "if") {
        if (!!resolve(n.cond, scopes)) renderList(n.children, scopes, prefix + n.id + ".", out);
      } else if (n.type === "for") {
        var arr = resolve(n.list, scopes);
        if (arr && arr.length) {
          for (var x = 0; x < arr.length; x++) {
            var sc = scopes.concat([{}]); sc[sc.length - 1][n.as] = arr[x];
            renderList(n.children, sc, prefix + n.id + ":" + x + ":", out);
          }
        }
      }
    }
  }

  function applyAttrs(node, attrs) {
    var prev = node.__a || {};
    for (var k in attrs) if (prev[k] !== attrs[k]) node.setAttribute(k, attrs[k]);
    for (var p in prev) if (!(p in attrs)) node.removeAttribute(p);
    node.__a = attrs;
  }
  function reconcile(parent, vnodes, isSvg) {
    var map = parent.__k || (parent.__k = Object.create(null));
    var order = [], used = Object.create(null);
    for (var i = 0; i < vnodes.length; i++) {
      var v = vnodes[i], node = map[v.key];
      if (v.t === "text") {
        if (!node || node.nodeType !== 3) node = document.createTextNode(v.text);
        else if (node.nodeValue !== v.text) node.nodeValue = v.text;
      } else {
        var svg = isSvg || v.tag === "svg";
        if (!node || node.nodeType !== 1 || node.localName !== v.tag)
          node = svg ? document.createElementNS(SVG, v.tag) : document.createElement(v.tag);
        applyAttrs(node, v.attrs);
        node.__handler = v.click || null;
        if (v.click && !node.__cb) { node.__cb = true; node.addEventListener("click", function (e) { if (this.__handler) this.__handler(e); }); }
        if (v.ref) { try { v.ref(node); } catch (e) {} }
        reconcile(node, v.kids, svg);
      }
      map[v.key] = node; used[v.key] = 1; order.push(node);
    }
    for (var o = 0; o < order.length; o++) if (parent.childNodes[o] !== order[o]) parent.insertBefore(order[o], parent.childNodes[o] || null);
    while (parent.childNodes.length > order.length) parent.removeChild(parent.lastChild);
    for (var key in map) if (!used[key]) delete map[key];
  }

  function boot() {
    var xdc = document.querySelector("x-dc");
    if (!xdc) return;
    xdc.style.display = "block";
    var helmet = xdc.querySelector("helmet");
    if (helmet) document.head.appendChild(helmet);
    var tpl = xdc.innerHTML;
    var holder = new DOMParser().parseFromString('<div id="__r">' + tpl + "</div>", "text/html").getElementById("__r");
    var ast = compileChildren(holder.childNodes);
    var scriptEl = document.querySelector("script[data-dc-script]");
    var Component = new Function("DCLogic", scriptEl.textContent + "\n;return Component;")(DCLogic);
    var inst = new Component();
    xdc.innerHTML = "";
    var first = false;
    window.__dcRender = function () {
      if (window.__dcRendering) { window.__dcDirty = true; return; }
      window.__dcRendering = true;
      var vals;
      try { vals = inst.renderVals(); }
      catch (e) { window.__dcRendering = false; console.error("renderVals", e); return; }
      var vnodes = []; renderList(ast, [vals], "", vnodes);
      reconcile(xdc, vnodes, false);
      window.__dcRendering = false;
      if (first) { try { inst.componentDidUpdate && inst.componentDidUpdate(); } catch (e) {} }
      if (window.__dcDirty) { window.__dcDirty = false; window.__dcRender(); }
    };
    try { inst.componentDidMount && inst.componentDidMount(); } catch (e) { console.error("didMount", e); }
    window.__dcRender();
    first = true;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
