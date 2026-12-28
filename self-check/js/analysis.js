/* 職業別・目的別の分析と、コピー用レポートの組み立て（画面に依存しない純粋な関数）。 */
(function (root) {
  var SC = (root.SC = root.SC || {});

  function lettersOf(code) { return code.split(""); }
  function pole(l) { return SC.POLES[l]; }
  function byAxis(code) {
    var m = {};
    SC.AXES.forEach(function (x, i) { m[x.id] = code.charAt(i); });
    return m;
  }

  /* ---- 職業の解決 ---- */
  function findJobByText(text) {
    for (var i = 0; i < SC.JOBS.length; i++) {
      if (SC.JOBS[i].re.test(text)) return SC.JOBS[i];
    }
    return null;
  }

  /* 選択した職業ID(複数)と自由入力から、独立した分析対象のリストを作る。
     自由入力は「、」「,」「改行」で区切り、最大5件。同じ職業は重複して出さない。 */
  function resolveJobs(selectedIds, freeText) {
    var out = [], seen = {};
    (selectedIds || []).forEach(function (id) {
      var j = SC.JOBS.filter(function (x) { return x.id === id; })[0];
      if (j && !seen["id:" + id]) { seen["id:" + id] = 1; out.push({ label: j.label, job: j, free: false }); }
    });
    String(freeText || "").split(/[、,，\n]/).map(function (s) { return s.trim(); })
      .filter(Boolean).slice(0, 5).forEach(function (t) {
        t = t.slice(0, 40);
        if (seen["t:" + t]) return;
        seen["t:" + t] = 1;
        out.push({ label: t, job: findJobByText(t), free: true });
      });
    return out;
  }

  /* 職業ごとの出力（強み・苦手な業務・力を発揮しやすい環境・ストレス対処・キャリアのヒント） */
  function jobAnalysis(code, job) {
    var L = lettersOf(code), m = byAxis(code), keyL, items;
    if (job) {
      keyL = job.ax.map(function (id) { return m[id]; });
      return {
        matched: true,
        strong: [job.strong].concat(keyL.map(function (l) { return "あなたの傾向から: " + pole(l).s; })),
        hard: [job.hard].concat(keyL.map(function (l) { return "あなたの傾向から: " + pole(l).w; })),
        env: [job.env].concat(keyL.map(function (l) { return "あなたに合いやすい環境: " + pole(l).env; })),
        stress: [job.stress].concat(keyL.map(function (l) { return "対処のヒント: " + pole(l).st; })),
        career: [job.career].concat(keyL.map(function (l) { return "今日からの行動: " + pole(l).act; })),
        overlap: keyL.map(function (l) { return job.t[l]; })
      };
    }
    items = function (k) { return L.map(function (l) { return pole(l)[k]; }); };
    return {
      matched: false,
      strong: items("s"), hard: items("w"), env: items("env"),
      stress: items("st"), career: items("act"), overlap: []
    };
  }

  /* ---- 診断目的別の分析（複数選択） ---- */
  function purposeSection(id, code) {
    var T = SC.TYPES[code], L = lettersOf(code), env = L.map(function (l) { return pole(l).env; }).join(" ");
    switch (id) {
      case "self":
        return { title: "自己理解", intro: "結果は、自分の「得意な動き方」を知る材料です。当たっているところは伸ばし、違うところは気にしなくて大丈夫です。",
          items: ["隠れた才能: " + T.hidden, "成長のヒント: " + T.growth, "強みの例: " + T.strengths.slice(0, 3).join("／")] };
      case "work":
        return { title: "仕事", intro: "仕事では、強みが活きる環境と、負担になりやすい環境を、分けて考えてみましょう。",
          items: ["力が出やすい仕事・環境: " + T.work, "強みを活かせる場面: " + T.strengths.slice(0, 3).join("／"), "負担を感じやすい環境: " + T.stress] };
      case "relations":
        return { title: "人間関係", intro: "相手にも別の傾向があります。自分の傾向を伝え、相手の違いを聞くところから始めましょう。",
          items: [T.relation, "伝え方: " + T.comm, "気をつけたい点: " + T.weak.slice(0, 2).join("／")] };
      case "change":
        return { title: "転職・副業・起業", intro: "選ぶときは、仕事の内容に加えて、力が出る環境かどうかを確かめましょう。この診断だけで決めず、実際に小さく試して確認してください。",
          items: ["合いやすい仕事の傾向: " + T.work, "環境の目安: " + env,
            "副業・起業では、苦手になりやすい点（" + T.weak[0] + "など）を、仲間や仕組みで補うと続けやすくなります。",
            "面接や見学で、「1日の流れ」「ひとり作業と会議の割合」「予定変更の頻度」を聞いてみましょう。"] };
      case "leader":
        return { title: "リーダーシップ", intro: "リーダーの形はひとつではありません。自分の強みに合った関わり方を探しましょう。",
          items: [T.leader, "気をつけたい点: " + T.weak[1], "成長のヒント: " + T.growth] };
      case "family":
        return { title: "家族関係", intro: "家族には気を緩める分、仕事とは違う面が出ます。傾向を知って、すれ違いを減らしましょう。",
          items: L.map(function (l) { return pole(l).fam; }).concat(["伝え方: " + T.comm]) };
      case "life":
        return { title: "人生設計", intro: "診断は、人生の答えを決めるものではありません。これからを考える、きっかけとして使ってください。",
          items: ["大切にしたい力: " + T.strengths[0], "隠れた才能: " + T.hidden, "環境の目安: " + env,
            "ゆっくり考えてみましょう: 「10年後、どんな毎日を送っていたいか」「いま手放してもよいものは何か」「大切にしたい人や価値観は何か」",
            "最初の一歩: " + T.advice[0]] };
    }
    return null;
  }

  function purposeSections(ids, code) {
    var out = [];
    SC.PURPOSES.forEach(function (p) {
      if ((ids || []).indexOf(p.id) >= 0) out.push(purposeSection(p.id, code));
    });
    return out;
  }

  /* ---- 相性・コミュニケーション ---- */
  function pairAnalysis(codeA, codeB) {
    return SC.AXES.map(function (x, i) {
      var a = codeA.charAt(i), b = codeB.charAt(i), same = a === b;
      return { id: x.id, title: x.title, same: same, text: same ? SC.PAIR[x.id][a] : SC.PAIR[x.id].diff };
    });
  }

  /* ---- コピー用のレポート（プレーンテキスト） ---- */
  function buildReport(o) {
    var A = o.analysis, code = o.code, T = SC.TYPES[code], lines = [];
    function bullets(arr) { arr.forEach(function (s) { lines.push("・" + s); }); }
    lines.push("【自己理解・強み発見ツール 結果レポート】");
    if (A.candidates.length > 1) {
      lines.push("性格タイプ候補: " + A.candidates.map(function (c) { return c + "（" + SC.TYPES[c].name + "）"; }).join(" / "));
      lines.push("以下は「" + code + "（" + T.name + "）」を選んだ場合の内容です。");
    } else {
      lines.push("性格タイプ: " + code + "（" + T.name + "）");
    }
    var meta = [o.age, (o.purposes || []).map(function (id) {
      var p = SC.PURPOSES.filter(function (x) { return x.id === id; })[0]; return p ? p.label : "";
    }).filter(Boolean).join("・")].filter(Boolean);
    if (meta.length) lines.push("入力: " + meta.join(" / "));
    lines.push("");
    lines.push("■ 4つの傾向");
    A.axes.forEach(function (a) {
      if (a.lead === null) {
        lines.push("・" + a.title + ": バランス型（" + SC.POLES[a.a].label + " 50.0% / " + SC.POLES[a.b].label + " 50.0%）" + SC.DUAL[a.id]);
      } else {
        lines.push("・" + a.title + ": " + SC.POLES[a.leadLetter].label + "（" + a.leadLetter + "）" + SC.scoring.fmt(a.leadPct) + " " + a.level.label);
      }
    });
    lines.push("");
    SC.TYPE_SECTIONS.forEach(function (s) {
      lines.push("■ " + s.title);
      if (s.kind === "list") bullets(T[s.key]); else lines.push(T[s.key]);
      lines.push("");
    });
    (o.jobs || []).forEach(function (j) {
      var r = jobAnalysis(code, j.job);
      lines.push("■ 職業別分析: " + j.label);
      [["その職業における強み", r.strong], ["苦手になりやすい業務", r.hard], ["力を発揮しやすい環境", r.env],
       ["ストレスへの対処方法", r.stress], ["今後のキャリアに向けたヒント", r.career]].forEach(function (p) {
        lines.push("【" + p[0] + "】"); bullets(p[1]);
      });
      lines.push("");
    });
    purposeSections(o.purposes, code).forEach(function (p) {
      lines.push("■ 目的別: " + p.title); lines.push(p.intro); bullets(p.items); lines.push("");
    });
    SC.NOTICES.forEach(function (n) { lines.push("※ " + n); });
    return lines.join("\n");
  }

  SC.analysis = {
    resolveJobs: resolveJobs, jobAnalysis: jobAnalysis, findJobByText: findJobByText,
    purposeSection: purposeSection, purposeSections: purposeSections,
    pairAnalysis: pairAnalysis, buildReport: buildReport
  };
})(typeof window !== "undefined" ? window : globalThis);
