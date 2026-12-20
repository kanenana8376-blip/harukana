/* 画面表示（HTML文字列を返すだけ。状態は持たない）。 */
(function (root) {
  var SC = (root.SC = root.SC || {});

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SC.ICONS[name] + "</svg>";
  }
  function ul(arr) { return "<ul>" + arr.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>"; }
  function has(arr, v) { return (arr || []).indexOf(v) >= 0; }
  function fmt(p) { return SC.scoring.fmt(p); }

  /* 折りたたみ。openKeys が null なら既定、配列なら利用者が開いた状態を再現する */
  function fold(key, title, inner, ctx, defOpen, iconName) {
    var open = ctx.openKeys ? has(ctx.openKeys, key) : !!defOpen;
    return '<details class="fold" data-k="' + esc(key) + '"' + (open ? " open" : "") + "><summary>" +
      (iconName ? icon(iconName) : "") + "<span>" + esc(title) + "</span></summary><div class=\"fold-body\">" + inner + "</div></details>";
  }
  function card(title, inner, cls, iconName) {
    return '<section class="card ' + (cls || "") + '"><h2>' + (iconName ? icon(iconName) : "") + "<span>" + esc(title) + "</span></h2>" + inner + "</section>";
  }

  /* イラスト（任意）。画像がない場合は、読み込みエラーを app.js が検知して枠ごと取り除く */
  function art(src, alt, cls, caption) {
    return '<div class="art-wrap ' + (cls || "") + '"><img class="art" src="' + esc(src) + '" alt="' + esc(alt) + '" decoding="async">' +
      (caption ? '<span class="art-cap">' + esc(caption) + "</span>" : "") + "</div>";
  }

  /* ---------- トップ画面 ---------- */
  function welcome(state) {
    var n = Object.keys(state.ans).length;
    return '<section class="card welcome">' +
      art(SC.ART.hero, "大きな木の下で、クマ・キツネ・ウサギ・フクロウがくつろいでいる水彩の絵", "hero-art") +
      '<h2 class="headline"><span class="ph">あなたの中にある</span><span class="ph">素敵な強みを</span><span class="ph">見つけよう。</span></h2>' +
      '<p class="sub"><span class="ph">32の質問から見つける、</span><span class="ph">あなたらしさ。</span></p>' +
      '<div class="actions center"><button class="btn primary big" type="button" data-action="journey">' + (n > 0 ? "続きから、旅にもどる" : "自分を知る旅をはじめる") + "</button></div>" +
      '<p class="hint center">公式のMBTI検査ではない、独自の自己理解ツールです。</p>' +
      '</section>' +
      '<div class="notice"><strong>はじめに、お読みください</strong>16タイプ分類の考え方を参考にした、独自のツールです。医学的・心理学的な診断ではなく、性格や能力、職業の適性を決めつけるものでもありません。所要時間は5分ほどです。</div>';
  }

  /* ---------- 設定画面（目的・年齢層・職業） ---------- */
  function setup(state, ctx) {
    var purposes = SC.PURPOSES.map(function (p) {
      return '<label class="chip"><input type="checkbox" data-f="purpose" value="' + p.id + '"' + (has(state.purposes, p.id) ? " checked" : "") + "><span>" + esc(p.label) + "</span></label>";
    }).join("");
    var jobs = SC.JOBS.map(function (j) {
      return '<label class="chip"><input type="checkbox" data-f="job" value="' + j.id + '"' + (has(state.jobs, j.id) ? " checked" : "") + "><span>" + esc(j.label) + "</span></label>";
    }).join("");
    var ages = '<option value="">選択しない</option>' + SC.AGES.map(function (a) {
      return '<option value="' + a + '"' + (state.age === a ? " selected" : "") + ">" + a + "</option>";
    }).join("");
    var n = Object.keys(state.ans).length;
    var resume = n > 0
      ? '<div class="notice ok"><strong>前回の回答が残っています（' + n + ' / 32 問）。</strong>続きから再開できます。</div>' : "";
    return '<section class="card setup">' +
      art(SC.ART.forest, "森の中で、クマ・ウサギ・フクロウ・キツネが、1冊の本をのぞきこんでいる水彩の絵", "forest-art") +
      '<h2>' + icon("goal") + '<span>今回は何を知りたいですか？</span></h2>' +
      '<p class="hint">当てはまるものを、いくつでも選べます。選ばなくても診断できます。</p>' +
      '<div class="chips" role="group" aria-label="診断の目的">' + purposes + "</div>" +
      '<h2 class="sub">' + icon("job") + "<span>あなたについて（任意）</span></h2>" +
      '<p class="hint">入力した内容は、結果の表示にだけ使います。この端末の外には送りません。</p>' +
      '<label class="field" for="age">年齢層<select id="age" data-f="age">' + ages + "</select></label>" +
      '<p class="field-label" id="jobs-l">いまの職業・立場（複数選べます）</p>' +
      '<div class="chips" role="group" aria-labelledby="jobs-l">' + jobs + "</div>" +
      '<label class="field" for="jobFree">その他・自由入力（複数は「、」で区切ります）' +
      '<input type="text" id="jobFree" data-f="jobFree" maxlength="80" placeholder="例: パン職人、看護助手" value="' + esc(state.jobFree) + '"></label>' +
      resume +
      '<div class="actions"><button class="btn primary" type="button" data-action="start">' + (n > 0 ? "続きからはじめる" : "質問に進む（32問）") + "</button>" +
      (n > 0 ? '<button class="btn" type="button" data-action="restart">最初からやり直す</button>' : "") + "</div>" +
      "</section>";
  }

  /* ---------- 質問画面（1問ずつ） ---------- */
  function quiz(state) {
    var i = state.qi, q = SC.QUESTIONS[i], total = SC.QUESTIONS.length;
    var done = Object.keys(state.ans).length, cur = state.ans[i];
    var choices = SC.CHOICES.map(function (c) {
      return '<label class="choice"><input type="radio" name="choice" value="' + c.v + '" data-f="choice"' + (cur === c.v ? " checked" : "") + '><span class="choice-no">' + c.v + '</span><span class="choice-t">' + esc(c.label) + "</span></label>";
    }).join("");
    var last = i === total - 1;
    var pct = (done / total * 100).toFixed(1);
    var stage = Math.min(SC.GROWTH_STAGES - 1, Math.floor(done / total * SC.GROWTH_STAGES));
    return '<section class="card quiz">' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="回答の進み具合"><i style="width:' + (done / total * 100) + '%"></i></div>' +
      '<div class="progress-row"><span>質問 ' + (i + 1) + " / " + total + "</span><span>" + pct + "%（" + done + " 問）</span></div>" +
      art(SC.ART.growth(stage), "回答が進むと、少しずつ育つ植物の絵", "growth-art") +
      '<h2 class="question" id="qtext">' + esc(q.t) + "</h2>" +
      '<p class="hint">いまの自分に、どれくらい当てはまりますか。迷ったら、直感に近いほうを選んでくださいね。</p>' +
      '<div class="choices" role="radiogroup" aria-labelledby="qtext">' + choices + "</div>" +
      '<div class="actions between">' +
      '<button class="btn" type="button" data-action="back"' + (i === 0 ? " disabled" : "") + ">前の質問へ</button>" +
      (last
        ? '<button class="btn primary" type="button" data-action="finish"' + (cur ? "" : " disabled") + ">結果を見る</button>"
        : '<button class="btn primary" type="button" data-action="next"' + (cur ? "" : " disabled") + ">次の質問へ</button>") +
      "</div>" +
      '<p class="hint small">回答は、この端末に自動で保存されます。途中でやめても、続きから再開できます。</p>' +
      '<div class="actions"><button class="btn link" type="button" data-action="to-setup">目的や職業を変更する</button></div>' +
      (ctx_msg(state)) + "</section>";
  }
  function ctx_msg(state) { return state.msg ? '<p class="notice warn" role="alert">' + esc(state.msg) + "</p>" : ""; }

  /* ---------- 結果画面 ---------- */
  function axisBars(A) {
    return '<div class="axes">' + A.axes.map(function (a) {
      var pa = a.pctA, pb = a.pctB, pl = SC.POLES[a.a], pr = SC.POLES[a.b];
      var fill = a.lead === "b" ? "right:0;width:" + Math.max(pb, 2) + "%" : "left:0;width:" + Math.max(pa, 2) + "%";
      var summary;
      if (a.lead === null) {
        summary = "<b>バランス型</b>（50.0%）: " + esc(SC.DUAL[a.id]);
      } else {
        var lead = SC.POLES[a.leadLetter];
        summary = "<b>" + esc(lead.label) + "（" + a.leadLetter + "）</b>: " + esc(a.level.label) + "（" + fmt(a.leadPct) + "）。" + esc(lead.n) + "傾向です。" +
          (a.level.key === "slight" ? "差がわずかなので、断定はしません。場面によって反対の面も出ます。" : "");
      }
      return '<div class="axis ax-' + a.color + '">' +
        '<div class="axis-head">' + icon(a.id, "ax-icon") + "<h3>" + esc(a.title) + "</h3></div>" +
        '<div class="pole-row">' +
        '<div class="pole l' + (a.lead === "a" ? " lead" : "") + '"><span class="pn">' + esc(pl.label) + "（" + a.a + '）</span><b class="pp">' + fmt(pa) + "</b></div>" +
        '<div class="pole r' + (a.lead === "b" ? " lead" : "") + '"><span class="pn">' + esc(pr.label) + "（" + a.b + '）</span><b class="pp">' + fmt(pb) + "</b></div></div>" +
        '<div class="track" role="img" aria-label="' + esc(a.title) + "：" + esc(pl.label) + " " + fmt(pa) + "、" + esc(pr.label) + " " + fmt(pb) + '"><div class="fill" style="' + fill + '"></div><div class="mid"></div></div>' +
        '<p class="axis-note">' + summary + "</p></div>";
    }).join("") + "</div>";
  }

  function hero(state, A, code, ctx) {
    var T = SC.TYPES[code], out = "";
    var meta = [];
    if (state.age) meta.push(esc(state.age));
    state.purposes.forEach(function (id) { var p = SC.PURPOSES.filter(function (x) { return x.id === id; })[0]; if (p) meta.push(esc(p.label)); });
    if (A.candidates.length > 1) {
      var grid = '<div class="cands" role="group" aria-label="性格タイプ候補。選ぶと詳細が切り替わります">' +
        A.candidates.map(function (c, i) {
          return '<button type="button" class="cand' + (c === code ? " on" : "") + '" data-action="cand" data-i="' + i + '" aria-pressed="' + (c === code) + '"><b>' + c + "</b><span>" + esc(SC.TYPES[c].name) + "</span></button>";
        }).join("") + "</div>";
      /* 候補が多いときは折りたたんで、詳細までの距離を短くする */
      var candBlock = A.candidates.length > 4
        ? fold("cands", "候補をすべて見る（" + A.candidates.length + "つ）", grid, ctx, false)
        : grid;
      out += '<p class="eyebrow">あなたの性格タイプ候補（' + A.candidates.length + "つ）</p>" + candBlock +
        '<p class="dual">' + A.axes.filter(function (a) { return a.lead === null; }).map(function (a) { return esc(SC.DUAL[a.id]); }).join("") + "</p>" +
        '<p class="hint">候補を選ぶと、下の詳細分析が切り替わります。いまは「' + code + "」の内容を表示しています。</p>";
    } else {
      out += '<p class="eyebrow">あなたに近いタイプ</p>';
    }
    out += art(SC.ART.type(code), code + "（" + SC.CHARS[code] + "）のキャラクターの絵", "type-art", "キャラクター: " + SC.CHARS[code]) +
      '<div class="type-code">' + code + '</div><div class="type-name">' + esc(T.name) + "</div>";
    if (meta.length) out += '<p class="meta">' + meta.join(" ・ ") + "</p>";
    out += "<h3>基本的な性格</h3><p>" + esc(T.desc) + "</p>";
    return '<section class="card hero">' + out + "</section>";
  }

  /* 4つの色のカード（強み／人との関わり方／これからのヒント／自分へのメッセージ） */
  function tilesCard(state, code) {
    var T = SC.TYPES[code], sel = state.tile || "strength";
    var tiles = SC.TILES.map(function (t) {
      return '<button type="button" class="tile t-' + t.key + (t.key === sel ? " on" : "") + '" data-action="tile" data-k="' + t.key + '" aria-pressed="' + (t.key === sel) + '" aria-controls="tile-panel">' +
        icon(t.icon) + "<span>" + esc(t.label) + "</span></button>";
    }).join("");
    var cur = SC.TILES.filter(function (t) { return t.key === sel; })[0] || SC.TILES[0], body = "";
    cur.parts.forEach(function (pt) {
      if (pt.h) body += "<h4>" + esc(pt.h) + "</h4>";
      if (pt.message) body += '<p class="message">' + esc(SC.MESSAGES[code]) + "</p>";
      else if (pt.list) body += ul(T[pt.list]);
      else body += "<p>" + esc(T[pt.text]) + "</p>";
    });
    return '<section class="card tiles-card"><h2><span>' + esc(cur.label) + "を見る</span></h2>" +
      '<div class="tiles" role="group" aria-label="結果の見方">' + tiles + "</div>" +
      '<div class="tile-panel t-' + cur.key + '" id="tile-panel" role="region" aria-label="' + esc(cur.label) + '">' + body + "</div></section>";
  }

  function jobFold(j, idx, code, ctx) {
    var r = SC.analysis.jobAnalysis(code, j.job);
    var inner = "";
    [["その職業における強み", r.strong], ["苦手になりやすい業務", r.hard], ["力を発揮しやすい環境", r.env],
      ["ストレスへの対処方法", r.stress], ["今後のキャリアに向けたヒント", r.career]].forEach(function (p) {
      inner += "<h4>" + p[0] + "</h4>" + ul(p[1]);
    });
    if (r.overlap.length) inner += "<h4>あなたの傾向との重なり</h4>" + ul(r.overlap);
    if (!r.matched) inner = '<p class="hint">「' + esc(j.label) + "」に合わせた個別の分析は用意していません。あなたの4つの傾向をもとに、一般的な見方をまとめています。</p>" + inner;
    inner += '<p class="hint">仕事の向き不向きを決めるものではありません。同じタイプでも、さまざまな職業で活躍している人がいます。</p>';
    return fold("job-" + idx + "-" + j.label, j.label, inner, ctx, idx === 0, "job");
  }

  function result(state, A, ctx) {
    var code = A.candidates[Math.min(state.cand || 0, A.candidates.length - 1)], T = SC.TYPES[code];
    var html = "";
    html += hero(state, A, code, ctx);
    html += tilesCard(state, code);
    html += card("4つの傾向", axisBars(A) +
      '<p class="hint">数字は、回答から得られた傾向の目安です。50%に近い項目は、場面によって両方の面が出ます。タイプの4文字より、傾向の強さを見てください。</p>', "axes-card", "goal");

    /* 詳細分析 12項目（基本的な性格は上の見出しカードに表示済み） */
    var det = "";
    SC.TYPE_SECTIONS.forEach(function (s) {
      if (s.always) return;
      var inner = s.kind === "list" ? ul(T[s.key]) : "<p>" + esc(T[s.key]) + "</p>";
      det += fold("t-" + s.key, s.title, inner, ctx, s.open);
    });
    html += card("詳細分析", '<p class="hint">項目をタップすると、開いたり閉じたりできます。</p>' + det, "", "book");

    /* 職業別 */
    var jobs = SC.analysis.resolveJobs(state.jobs, state.jobFree);
    if (jobs.length) {
      html += card("職業別の分析", '<p class="hint">選んだ職業ごとに、別々に分析しています。</p>' +
        jobs.map(function (j, i) { return jobFold(j, i, code, ctx); }).join(""), "", "job");
    } else {
      html += card("職業別の分析", '<p class="hint">職業を選ぶか入力すると、職業ごとの分析がここに表示されます。<button class="btn link" type="button" data-action="to-setup">職業を入力する</button></p>', "", "job");
    }

    /* 目的別 */
    var ps = SC.analysis.purposeSections(state.purposes, code);
    if (ps.length) {
      html += card("診断目的別の分析", ps.map(function (p, i) {
        return fold("p-" + p.title, p.title, "<p>" + esc(p.intro) + "</p>" + ul(p.items), ctx, i === 0);
      }).join(""), "", "goal");
    }
    if (state.age && SC.AGE_NOTES[state.age]) {
      html += card("年齢層から見た視点（" + state.age + "）", "<p>" + esc(SC.AGE_NOTES[state.age]) + '</p><p class="hint">一般的な目安で、個人差があります。</p>', "", "book");
    }

    /* 相性 */
    var opts = '<option value="">タイプを選ぶ</option>' + Object.keys(SC.TYPES).sort().map(function (c) {
      return '<option value="' + c + '"' + (state.partner === c ? " selected" : "") + ">" + c + "　" + esc(SC.TYPES[c].name) + "</option>";
    }).join("");
    var pair = "";
    if (state.partner && SC.TYPES[state.partner]) {
      pair = '<div class="pair"><p><b>' + code + "（" + esc(T.name) + "）と " + state.partner + "（" + esc(SC.TYPES[state.partner].name) + "）</b></p>" +
        SC.analysis.pairAnalysis(code, state.partner).map(function (p) {
          return "<h4>" + esc(p.title) + "：" + (p.same ? "近い" : "違う") + "</h4><p>" + esc(p.text) + "</p>";
        }).join("") + "</div>";
    }
    html += card("相性・コミュニケーションの目安",
      '<p class="hint">家族や職場の相手のタイプがわかるときに、使ってみてください。相手を決めつけるものではありません。</p>' +
      '<label class="field" for="partner">相手のタイプ<select id="partner" data-f="partner">' + opts + "</select></label>" + pair, "", "EI");

    /* 保存・比較・出力 */
    html += saveCard(state, A, code, ctx);

    html += '<section class="card notice-card"><h2><span>ご利用にあたって</span></h2>' + ul(SC.NOTICES) + "</section>";
    html += '<div class="actions no-print"><button class="btn" type="button" data-action="redo">もう一度診断する</button></div>';
    return html;
  }

  function dateText(iso) {
    try { return new Date(iso).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return ""; }
  }

  function saveCard(state, A, code, ctx) {
    var hist = ctx.history || [], list = "", cmp = "";
    if (!ctx.storageOk) {
      list = '<p class="notice warn">この環境では、結果を端末に保存できません。結果は「レポートをコピー」で控えてください。</p>';
    } else if (!hist.length) {
      list = '<p class="hint">保存した結果はまだありません。</p>';
    } else {
      list = '<ul class="hist">' + hist.map(function (h) {
        return "<li><div><b>" + esc(h.code) + "</b> " + esc((SC.TYPES[h.code] || {}).name || "") + '<br><span class="hint">' + esc(dateText(h.at)) + "</span></div>" +
          '<div class="row"><button class="btn small" type="button" data-action="cmp" data-id="' + esc(h.id) + '">' + (state.cmp === h.id ? "比較を閉じる" : "今回と比べる") + "</button>" +
          '<button class="btn small" type="button" data-action="del" data-id="' + esc(h.id) + '">削除</button></div></li>';
      }).join("") + "</ul>";
      var sel = hist.filter(function (h) { return h.id === state.cmp; })[0];
      if (sel && sel.raws) {
        var diff = SC.scoring.compare(sel.raws, A.raws);
        cmp = '<div class="cmp"><h3>前回（' + esc(dateText(sel.at)) + "）との比較</h3>" +
          '<table><thead><tr><th scope="col">分類</th><th scope="col">前回</th><th scope="col">今回</th><th scope="col">変化</th></tr></thead><tbody>' +
          diff.map(function (d) {
            var sign = d.delta > 0 ? "+" : "", name = SC.POLES[d.a].label + "（" + d.a + "）寄りの割合";
            return "<tr><th scope=\"row\">" + esc(d.title) + '<br><span class="hint">' + esc(name) + "</span></th><td>" + fmt(d.prevPctA) + "</td><td>" + fmt(d.currPctA) + "</td><td>" +
              (Math.abs(d.delta) < 1e-9 ? "変化なし" : sign + d.delta.toFixed(1) + "ポイント") + "</td></tr>";
          }).join("") + "</tbody></table>" +
          '<p class="hint">前回のタイプ: ' + esc(sel.code) + "／今回: " + esc(A.candidates.join("・")) + "。日によって答えが変わることもあります。</p></div>";
      }
    }
    var report = SC.analysis.buildReport({ analysis: A, code: code, age: state.age, purposes: state.purposes,
      jobs: SC.analysis.resolveJobs(state.jobs, state.jobFree) });
    return card("結果の保存・比較・出力",
      '<div class="actions no-print">' +
      '<button class="btn primary" type="button" data-action="save-result"' + (ctx.storageOk ? "" : " disabled") + ">この結果を端末に保存</button>" +
      '<button class="btn" type="button" data-action="copy-report">レポートをコピー</button>' +
      '<button class="btn" type="button" data-action="print">印刷する</button>' +
      '<button class="btn" type="button" data-action="copy-share">共有用の短い文をコピー</button></div>' +
      '<p class="status" id="status" role="status" aria-live="polite">' + esc(ctx.status || "") + "</p>" +
      '<p class="hint no-print">印刷の画面が開かない場合は、ブラウザのメニューから印刷してください。「PDFとして保存」を選ぶと、PDFにもできます。</p>' +
      "<h3>保存した結果</h3>" + list + cmp +
      '<details class="fold no-print" data-k="report"' + (ctx.openKeys && has(ctx.openKeys, "report") ? " open" : "") + "><summary><span>レポートの文章を表示する</span></summary>" +
      '<div class="fold-body"><textarea id="reportBox" readonly rows="12" aria-label="結果レポートの文章">' + esc(report) + "</textarea></div></details>", "save-card", "save");
  }

  SC.render = { esc: esc, welcome: welcome, setup: setup, quiz: quiz, result: result, shareText: shareText };

  function shareText(A, code) {
    var T = SC.TYPES[code];
    var lines = A.axes.map(function (a) {
      return a.lead === null ? a.title + "：バランス型" : a.title + "：" + SC.POLES[a.leadLetter].label + "（" + a.level.label + "）";
    });
    return "自己理解ツールの結果: 性格タイプ" + (A.candidates.length > 1 ? "候補のひとつは" : "は") + "「" + code + "（" + T.name + "）」でした。\n" +
      lines.join("\n") + "\n※公式のMBTI検査ではない、独自の簡易診断です。";
  }
})(typeof window !== "undefined" ? window : globalThis);
