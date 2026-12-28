/* 採点ロジック（画面に依存しない純粋な関数）。
   素点 raw は -16〜16（各軸8問×最大±2）。前者側(E,S,T,J)に当てはまるほど正。
   段階の判定は丸め前の値で行い、表示は小数1桁にして不整合を防ぐ。 */
(function (root) {
  var SC = (root.SC = root.SC || {});
  var MAXRAW = 16;

  /* 前者側の割合（%）。raw*3.125 は2進数で正確に表せるため、丸め誤差は出ない */
  function pctOfFirst(raw) { return 50 + (raw / MAXRAW) * 50; }

  /* 優勢な側の割合（50〜100）から段階を返す */
  function levelFor(leadPct) {
    if (leadPct === 50) return { key: "balanced", label: "バランス型" };
    if (leadPct < 60) return { key: "slight", label: "わずかな傾向" };
    if (leadPct < 70) return { key: "trend", label: "傾向あり" };
    if (leadPct < 80) return { key: "strong", label: "強い傾向" };
    return { key: "veryStrong", label: "非常に強い傾向" };
  }

  function fmt(p) { return p.toFixed(1) + "%"; }

  function fromRaws(raws) {
    var axes = [], lists = [""];
    SC.AXES.forEach(function (x) {
      var raw = raws[x.id], pa = pctOfFirst(raw), pb = 100 - pa;
      var lead = raw > 0 ? "a" : raw < 0 ? "b" : null;
      var leadPct = lead === "a" ? pa : lead === "b" ? pb : 50;
      axes.push({
        id: x.id, a: x.a, b: x.b, color: x.color, title: x.title,
        raw: raw, pctA: pa, pctB: pb,
        lead: lead, leadLetter: lead === "a" ? x.a : lead === "b" ? x.b : null,
        leadPct: leadPct, level: levelFor(leadPct)
      });
      var opts = lead === null ? [x.a, x.b] : [lead === "a" ? x.a : x.b], next = [];
      lists.forEach(function (c) { opts.forEach(function (o) { next.push(c + o); }); });
      lists = next;
    });
    return {
      complete: true, axes: axes, candidates: lists,
      balancedAxes: axes.filter(function (a) { return a.lead === null; }).map(function (a) { return a.id; }),
      raws: { EI: raws.EI, SN: raws.SN, TF: raws.TF, JP: raws.JP }
    };
  }

  /* answers: { 質問番号(0〜31): 1〜5 }。未回答・不正な値があれば complete:false を返す */
  function analyze(answers) {
    var Q = SC.QUESTIONS, raws = { EI: 0, SN: 0, TF: 0, JP: 0 }, missing = [];
    answers = answers || {};
    Q.forEach(function (q, i) {
      var v = answers[i];
      if (typeof v === "string") v = parseInt(v, 10);
      if (!(typeof v === "number" && v >= 1 && v <= 5 && Math.floor(v) === v)) { missing.push(i); return; }
      raws[q.a] += (v - 3) * q.s;
    });
    if (missing.length) return { complete: false, missing: missing, answered: Q.length - missing.length };
    return fromRaws(raws);
  }

  /* 保存済みの素点どうしを比べる（過去結果との比較用） */
  function compare(prevRaws, currRaws) {
    return SC.AXES.map(function (x) {
      var p = pctOfFirst(prevRaws[x.id]), c = pctOfFirst(currRaws[x.id]);
      return { id: x.id, title: x.title, a: x.a, b: x.b, prevPctA: p, currPctA: c, delta: c - p };
    });
  }

  SC.scoring = { analyze: analyze, fromRaws: fromRaws, levelFor: levelFor, pctOfFirst: pctOfFirst, fmt: fmt, compare: compare };
})(typeof window !== "undefined" ? window : globalThis);
