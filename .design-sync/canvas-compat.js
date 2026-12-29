// Canvas compat, prepended to the synced bundle by build-dist.mjs. The canvas loads an older
// React (<19) as window.React, which needs Context.Provider where core renders <Context value>.
// Copied from the routine editor canvas's hand-patched bundle.js (#321). Remove it once the
// canvas runs React 19 (#323).
(function (R) {
  if (!R || R.__wkContextShim) return;
  var CTX = Symbol.for("react.context"),
    ce = R.createElement;
  R.createElement = function (t) {
    if (t && t.$$typeof === CTX && t.Provider && t.Provider !== t) {
      var a = Array.prototype.slice.call(arguments);
      a[0] = t.Provider;
      return ce.apply(this, a);
    }
    return ce.apply(this, arguments);
  };
  R.__wkContextShim = true;
})(typeof window === "undefined" ? undefined : window.React);
