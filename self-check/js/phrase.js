/* 日本語を文節に近い単位に区切る（iPhoneなど、文節での自動改行に未対応のブラウザ向け）。
   単語に分けたうえで、助詞や句読点の「あと」だけを改行できる位置にする。
   画面に依存しない部分（split）と、画面に反映する部分（apply）に分けている。 */
(function (root) {
  var SC = (root.SC = root.SC || {});

  var PARTICLES = {};
  ["は", "が", "を", "に", "へ", "で", "と", "も", "の", "や", "か", "ね", "よ", "な", "て", "ば", "し",
   "には", "では", "とは", "から", "まで", "より", "など", "でも", "ので", "ため", "ながら"].forEach(function (p) { PARTICLES[p] = 1; });
  var CLOSERS = /[、。，．！？）」』】〕〉》・\s]$/;
  var OPENERS = /^[（「『【〔〈《]/;

  /* text: 文字列, segmenter: Intl.Segmenter("ja", {granularity:"word"})。戻り値: 区切った文字列の配列（つなげると元の文字列） */
  function split(text, segmenter) {
    var units = [], cur = "";
    var it = segmenter.segment(text)[Symbol.iterator](), r;
    while (!(r = it.next()).done) {
      var s = r.value.segment;
      if (cur && OPENERS.test(s)) { units.push(cur); cur = ""; }
      cur += s;
      if (PARTICLES[s] || CLOSERS.test(s)) { units.push(cur); cur = ""; }
    }
    if (cur) units.push(cur);
    return protect(text, units);
  }

  /* 助詞のように見えても、言葉の一部（例: 当てはまる）なら、その中では区切らない */
  var PROTECT = ["当てはま"];
  function protect(text, units) {
    var cut = {}, pos = 0, i;
    for (i = 0; i < units.length - 1; i++) { pos += units[i].length; cut[pos] = true; }
    PROTECT.forEach(function (w) {
      var at = text.indexOf(w);
      while (at >= 0) {
        for (var k = at + 1; k < at + w.length; k++) delete cut[k];
        at = text.indexOf(w, at + w.length);
      }
    });
    var out = [], start = 0;
    Object.keys(cut).map(Number).sort(function (a, b) { return a - b; }).forEach(function (c) {
      out.push(text.slice(start, c)); start = c;
    });
    out.push(text.slice(start));
    return out;
  }

  var seg = null;
  var JA = /[\u3040-\u30ff\u3400-\u9fff]/;
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|SVG|TITLE|CODE)$/i;

  /* el の中の日本語の文章に <wbr>（改行してよい位置）を入れる。対応していない環境では何もしない */
  function apply(el) {
    if (typeof document === "undefined" || !root.Intl || !root.Intl.Segmenter) return false;
    seg = seg || new root.Intl.Segmenter("ja", { granularity: "word" });
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (SKIP.test(n.parentNode.nodeName)) return NodeFilter.FILTER_REJECT;
        return JA.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(function (n) {
      var units = split(n.nodeValue, seg);
      if (units.length < 2) return;
      var f = document.createDocumentFragment();
      units.forEach(function (u, i) {
        if (i) f.appendChild(document.createElement("wbr"));
        f.appendChild(document.createTextNode(u));
      });
      n.parentNode.replaceChild(f, n);
    });
    return true;
  }

  SC.phrase = { split: split, apply: apply };
})(typeof window !== "undefined" ? window : globalThis);
