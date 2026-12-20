/* 画面の操作・状態管理・保存の呼び出し。表示は render.js、採点は scoring.js、保存は storage.js に任せる。 */
(function (root) {
  var SC = root.SC, app = document.getElementById("app");
  var state = fresh(), statusText = "", advanceTimer = null, armed = "", armedTimer = null;

  function fresh() {
    return { v: 2, step: "welcome", qi: 0, ans: {}, purposes: [], age: "", jobs: [], jobFree: "", cand: 0, partner: "", cmp: "", msg: "" };
  }
  function persistable() {
    return { v: 2, step: state.step, qi: state.qi, ans: state.ans, purposes: state.purposes, age: state.age, jobs: state.jobs, jobFree: state.jobFree, cand: state.cand };
  }
  function persist() {
    SC.storage.saveState(persistable());
    var h = root.claude && root.claude.hot;
    if (h && h.snapshot) h.snapshot(function () { return persistable(); });
  }

  /* 読み込んだ状態を検証して整える（壊れたデータや旧データでも落ちない） */
  function sanitize(s) {
    var o = fresh(), n = 0;
    if (!s) return o;
    var pIds = SC.PURPOSES.map(function (p) { return p.id; }), jIds = SC.JOBS.map(function (j) { return j.id; });
    o.purposes = (s.purposes || []).filter(function (id) { return pIds.indexOf(id) >= 0; });
    o.jobs = (s.jobs || []).filter(function (id) { return jIds.indexOf(id) >= 0; });
    o.age = SC.AGES.indexOf(s.age) >= 0 ? s.age : "";
    o.jobFree = typeof s.jobFree === "string" ? s.jobFree.slice(0, 80) : "";
    Object.keys(s.ans || {}).forEach(function (k) {
      var i = Number(k), v = Number(s.ans[k]);
      if (i >= 0 && i < 32 && v >= 1 && v <= 5 && Math.floor(v) === v) { o.ans[i] = v; n++; }
    });
    o.qi = Math.max(0, Math.min(31, Number(s.qi) || 0));
    o.cand = Math.max(0, Number(s.cand) || 0);
    o.step = s.step === "quiz" || s.step === "result" || s.step === "setup" ? s.step : "welcome";
    if (o.step === "result") {
      var chk = SC.scoring.analyze(o.ans);
      if (!chk.complete) { o.step = "quiz"; o.qi = chk.missing[0]; }
    }
    if (o.step === "quiz" && n === 0 && !s.qi) o.step = "setup";
    return o;
  }

  function openKeys() {
    var els = app.querySelectorAll("details[data-k]");
    if (!els.length) return null;
    var keys = [];
    Array.prototype.forEach.call(els, function (d) { if (d.open) keys.push(d.getAttribute("data-k")); });
    return keys;
  }

  function render(opts) {
    opts = opts || {};
    var html;
    if (state.step === "result") {
      var A = SC.scoring.analyze(state.ans);
      if (!A.complete) { state.step = "quiz"; state.qi = A.missing[0]; return render(opts); }
      if (state.cand >= A.candidates.length) state.cand = 0;
      html = SC.render.result(state, A, {
        openKeys: opts.keepOpen ? openKeys() : null, history: SC.storage.loadHistory(),
        storageOk: SC.storage.available(), status: statusText
      });
    } else if (state.step === "quiz") {
      html = SC.render.quiz(state);
    } else if (state.step === "setup") {
      html = SC.render.setup(state, {});
    } else {
      html = SC.render.welcome(state);
    }
    app.innerHTML = html;
    if (SC.phrase) SC.phrase.apply(app);
    document.body.setAttribute("data-step", state.step);
    if (opts.focus) {
      var q = document.getElementById("qtext");
      if (q) { q.setAttribute("tabindex", "-1"); try { q.focus({ preventScroll: true }); } catch (e) { q.focus(); } }
    }
    if (opts.top) { try { window.scrollTo(0, 0); } catch (e) { /* 何もしない */ } }
  }

  function setStatus(text) {
    statusText = text;
    var el = document.getElementById("status");
    if (el) el.textContent = text;
  }

  /* 押し間違いを防ぐための2回押し確認（confirm() はこの画面では使えないため） */
  function confirmTwice(key, btn, message) {
    if (armed === key) { armed = ""; clearTimeout(armedTimer); return true; }
    armed = key;
    var old = btn.textContent;
    btn.textContent = message;
    clearTimeout(armedTimer);
    armedTimer = setTimeout(function () { armed = ""; btn.textContent = old; }, 4000);
    return false;
  }

  function copyText(text, okMsg) {
    function fail() {
      setStatus("コピーできませんでした。「レポートの文章を表示する」を開いて、文章を選んでコピーしてください。");
      var d = app.querySelector('details[data-k="report"]'); if (d) d.open = true;
    }
    function legacy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? setStatus(okMsg) : fail();
      } catch (e) { fail(); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { setStatus(okMsg); }, legacy);
      else legacy();
    } catch (e) { legacy(); }
  }

  function currentCode() {
    var A = SC.scoring.analyze(state.ans);
    return A.complete ? { A: A, code: A.candidates[Math.min(state.cand, A.candidates.length - 1)] } : null;
  }

  function toggle(arr, v, on) {
    var i = arr.indexOf(v);
    if (on && i < 0) arr.push(v);
    if (!on && i >= 0) arr.splice(i, 1);
  }

  /* ---- 操作 ---- */
  app.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-f");
    if (!f) return;
    if (f === "purpose") { toggle(state.purposes, t.value, t.checked); persist(); }
    else if (f === "job") { toggle(state.jobs, t.value, t.checked); persist(); }
    else if (f === "age") { state.age = t.value; persist(); if (state.step === "result") render({ keepOpen: true }); }
    else if (f === "partner") { state.partner = t.value; render({ keepOpen: true }); }
    else if (f === "choice") {
      var i = state.qi; state.ans[i] = Number(t.value); state.msg = ""; persist();
      clearTimeout(advanceTimer);
      var nb = app.querySelector('[data-action="next"]'); if (nb) nb.disabled = false;
      if (i < SC.QUESTIONS.length - 1) {
        advanceTimer = setTimeout(function () {
          if (state.step === "quiz" && state.qi === i) { state.qi = i + 1; persist(); render({ focus: true }); }
        }, 380);
      } else { render({ focus: false }); }
    }
  });

  app.addEventListener("input", function (e) {
    if (e.target.getAttribute("data-f") === "jobFree") { state.jobFree = e.target.value; persist(); }
  });

  app.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-action]") : null;
    if (!b || b.disabled) return;
    var a = b.getAttribute("data-action");
    clearTimeout(advanceTimer);
    switch (a) {
      case "journey": state.step = "setup"; persist(); render({ top: true }); break;
      case "tile": state.tile = b.getAttribute("data-k"); render({ keepOpen: true }); break;
      case "start": {
        var A = SC.scoring.analyze(state.ans);
        if (A.complete) { state.step = "result"; state.cand = 0; }
        else { state.step = "quiz"; state.qi = A.missing[0]; }
        state.msg = ""; persist(); render({ top: true, focus: true }); break;
      }
      case "restart":
        if (!confirmTwice("restart", b, "もう一度押すと、回答が消えます")) return;
        state.ans = {}; state.qi = 0; state.step = "setup"; state.msg = ""; persist(); render({ top: true }); break;
      case "to-setup": state.step = "setup"; persist(); render({ top: true }); break;
      case "back": state.qi = Math.max(0, state.qi - 1); state.msg = ""; persist(); render({ focus: true }); break;
      case "next": if (state.ans[state.qi]) { state.qi = Math.min(31, state.qi + 1); persist(); render({ focus: true }); } break;
      case "finish": {
        var R = SC.scoring.analyze(state.ans);
        if (!R.complete) {
          state.qi = R.missing[0];
          state.msg = "まだ答えていない質問が " + R.missing.length + " 問あります。最初の未回答の質問に戻りました。";
          persist(); render({ focus: true }); break;
        }
        state.step = "result"; state.cand = 0; state.msg = ""; statusText = ""; persist(); render({ top: true }); break;
      }
      case "cand": state.cand = Number(b.getAttribute("data-i")) || 0; persist(); render({ keepOpen: true }); break;
      case "redo":
        if (!confirmTwice("redo", b, "もう一度押すと、回答を消して最初から診断します")) return;
        state.ans = {}; state.qi = 0; state.step = "quiz"; state.cmp = ""; state.msg = ""; statusText = ""; persist(); render({ top: true, focus: true }); break;
      case "save-result": {
        var c = currentCode(); if (!c) return;
        var entry = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(),
          code: c.code, candidates: c.A.candidates, raws: c.A.raws, purposes: state.purposes.slice(),
          jobs: state.jobs.map(function (id) { var j = SC.JOBS.filter(function (x) { return x.id === id; })[0]; return j ? j.label : ""; }).filter(Boolean)
        };
        statusText = SC.storage.addHistory(entry) ? "この端末に保存しました（最大10件）。" : "保存できませんでした。";
        render({ keepOpen: true }); break;
      }
      case "cmp": state.cmp = state.cmp === b.getAttribute("data-id") ? "" : b.getAttribute("data-id"); render({ keepOpen: true }); break;
      case "del":
        SC.storage.deleteHistory(b.getAttribute("data-id"));
        if (state.cmp === b.getAttribute("data-id")) state.cmp = "";
        statusText = "削除しました。"; render({ keepOpen: true }); break;
      case "copy-report": {
        var box = document.getElementById("reportBox");
        if (box) copyText(box.value, "レポートをコピーしました。"); break;
      }
      case "copy-share": {
        var s = currentCode();
        if (s) copyText(SC.render.shareText(s.A, s.code), "共有用の文をコピーしました。");
        break;
      }
      case "print":
        try { root.print(); setStatus("印刷の画面を開きました。開かない場合は、ブラウザのメニューから印刷してください。"); }
        catch (err) { setStatus("この画面からは印刷できませんでした。ブラウザのメニューから印刷してください。"); }
        break;
    }
  });

  /* イラストのファイルがないときは、画像の枠ごと取り除く（壊れた画像を出さない） */
  app.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG") { var w = t.closest(".art-wrap"); (w || t).remove(); }
  }, true);

  /* 印刷時は、折りたたみをすべて開く */
  root.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(app.querySelectorAll("details"), function (d) { d.open = true; });
  });

  /* ---- 起動: 保存済みの状態（旧版のデータも含む）を復元する ---- */
  function boot(data) {
    var s = null;
    if (data && Object.keys(data).length) s = SC.storage.migrateOld(data);
    if (!s) s = SC.storage.loadState();
    state = sanitize(s);
    render({});
  }
  /* 固定の文章（冒頭・末尾）も文節で改行できるようにする */
  if (SC.phrase && SC.phrase.apply(document.getElementById("intro"))) {
    SC.phrase.apply(document.querySelector(".site-foot"));
    document.body.classList.add("phrased");
  }
  var hot = root.claude && root.claude.hot;
  if (hot && hot.ready) hot.ready(boot); else boot(null);
})(typeof window !== "undefined" ? window : globalThis);
