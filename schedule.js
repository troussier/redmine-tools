(() => {
  // 表記を変えたいときだけここに追記（チケット名の英語側 : 出したい表記）
  const NAME = {
    "coding": "弊社構築期間",
    "client confirmation・feedback": "貴社ご確認・お戻し",
    "fix・submit": "弊社修正・提出",
    "final client confirmation fix": "貴社最終確認　FIX",
    "deliver": "納品"
  };

  const proj = location.pathname.match(/\/projects\/([^\/?#]+)/);
  if (!proj) return alert("プロジェクト画面で実行してください");

  // 「coding | 構築」→ 表記
  const label = s => {
    const i = s.indexOf("|");
    const en = (i < 0 ? s : s.slice(0, i)).trim();
    const ja = (i < 0 ? s : s.slice(i + 1)).trim();
    return NAME[en.toLowerCase()] || ja;
  };

  // 9/29-10/6 / 10/8-9 / 10/7
  const range = (a, b) => {
    if (!a && !b) return "未定";
    const [s, e] = [a || b, b || a].map(d => d.split("-").map(Number));
    if (s[1] === e[1] && s[2] === e[2]) return `${s[1]}/${s[2]}`;
    if (s[1] === e[1]) return `${s[1]}/${s[2]}-${e[2]}`;
    return `${s[1]}/${s[2]}-${e[1]}/${e[2]}`;
  };

  const show = text => {
    document.getElementById("jl-sch")?.remove();
    const t = document.createElement("textarea");
    t.id = "jl-sch";
    t.value = text;
    t.style.cssText = "position:fixed;z-index:2147483000;top:8%;left:50%;transform:translateX(-50%);width:400px;height:60vh;padding:12px;font:13px/1.8 monospace;border:1px solid #888;background:#fff;box-shadow:0 8px 40px rgba(0,0,0,.3)";
    t.onkeydown = e => { if (e.key === "Escape") t.remove(); };
    document.body.appendChild(t);
    t.select();
  };

  const key = window.JL_KEY;
  if (!key) return alert("APIキーが設定されていません");

  fetch(`/issues.json?project_id=${proj[1]}&status_id=*&limit=100`, {
    headers: { "X-Redmine-API-Key": key }
  })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(d => {
      const list = d.issues.map(i => ({
        id: i.id,
        parent: i.parent ? i.parent.id : null,
        name: label(i.subject),
        start: i.start_date,
        due: i.due_date
      })).sort((a, b) => (a.start || "").localeCompare(b.start || "") || a.id - b.id);

      // 階層の深さを出す（0=いちばん上の親、1=本文、2=内訳）
      const byId = {};
      list.forEach(i => byId[i.id] = i);
      const depth = i => { let d = 0, p = i.parent; while (p && byId[p]) { d++; p = byId[p].parent; } return d; };
      const main = list.filter(i => depth(i) === 1);
      const rows = main.length ? main : list;

      let out = rows.map(i => `${range(i.start, i.due)}: ${i.name}`).join("\n");

      rows.forEach(p => {
        const kids = list.filter(i => i.parent === p.id);
        if (!kids.length) return;
        out += `\n\n[${p.name}内訳]\n` + kids.map(i => `${range(i.start, i.due)}: ${i.name}`).join("\n");
      });

      show(out);
    })
    .catch(e => alert("取得に失敗しました: " + e));
})();
