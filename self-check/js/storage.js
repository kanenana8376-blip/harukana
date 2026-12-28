/* 保存（途中経過・結果履歴）と、旧版データの移行。
   localStorage が使えない環境でも壊れないよう、すべて try/catch で包む。
   個人情報は最小限: 履歴には素点・タイプ・目的・職業の分類名だけを保存し、自由入力の文字は保存しない。 */
(function (root) {
  var SC = (root.SC = root.SC || {});
  var K_STATE = "sc2.state", K_HIST = "sc2.history", MAX_HIST = 10;

  function ls() {
    try { return root.localStorage || null; } catch (e) { return null; }
  }
  function read(key) {
    try { var s = ls(); if (!s) return null; var t = s.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }
  function write(key, val) {
    try { var s = ls(); if (!s) return false; s.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function remove(key) {
    try { var s = ls(); if (s) s.removeItem(key); } catch (e) { /* 何もしない */ }
  }

  function available() {
    try { var s = ls(); if (!s) return false; s.setItem("sc2.test", "1"); s.removeItem("sc2.test"); return true; } catch (e) { return false; }
  }

  /* 途中経過 */
  function loadState() { var d = read(K_STATE); return d && d.v === 2 ? d : null; }
  function saveState(state) { return write(K_STATE, state); }
  function clearState() { remove(K_STATE); }

  /* 結果の履歴（新しい順に最大10件） */
  function loadHistory() { var h = read(K_HIST); return Array.isArray(h) ? h : []; }
  function addHistory(entry) {
    var h = loadHistory();
    h.unshift(entry);
    h = h.slice(0, MAX_HIST);
    return write(K_HIST, h) ? h : null;
  }
  function deleteHistory(id) {
    var h = loadHistory().filter(function (e) { return e.id !== id; });
    write(K_HIST, h);
    return h;
  }

  /* 旧版（スナップショット）: { ans, shown, ag, j, pu }。質問番号と並び順は同じなので回答はそのまま使える */
  function migrateOld(d) {
    if (!d || typeof d !== "object") return null;
    if (d.v === 2) return d;
    if (!d.ans || typeof d.ans !== "object") return null;
    var ans = {};
    Object.keys(d.ans).forEach(function (k) {
      var v = Number(d.ans[k]), i = Number(k);
      if (i >= 0 && i < 32 && v >= 1 && v <= 5 && Math.floor(v) === v) ans[i] = v;
    });
    var purposes = (SC.OLD_PURPOSE_MAP && SC.OLD_PURPOSE_MAP[d.pu]) || [];
    var age = SC.AGES.indexOf(d.ag) >= 0 ? d.ag : "";
    return {
      v: 2, step: d.shown && Object.keys(ans).length === 32 ? "result" : "quiz",
      qi: 0, ans: ans, purposes: purposes.slice(), age: age,
      jobs: [], jobFree: typeof d.j === "string" ? d.j.slice(0, 80) : "", cand: 0
    };
  }

  SC.storage = {
    available: available, loadState: loadState, saveState: saveState, clearState: clearState,
    loadHistory: loadHistory, addHistory: addHistory, deleteHistory: deleteHistory, migrateOld: migrateOld
  };
})(typeof window !== "undefined" ? window : globalThis);
