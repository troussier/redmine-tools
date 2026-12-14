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

  // 9/29(月)-10/6(月) / 10/8(水)-9(木) / 10/7(火)
  const WD = "日月火水木金土";
  const wd = ([y, m, d]) => `(${WD[new Date(y, m - 1, d).getDay()]})`;
  const range = (a, b) => {
    if (!a && !b) return "未定";
    const [s, e] = [a || b, b || a].map(d => d.split("-").map(Number));
    if (s[1] === e[1] && s[2] === e[2]) return `${s[1]}/${s[2]}${wd(s)}`;
    if (s[1] === e[1]) return `${s[1]}/${s[2]}${wd(s)}-${e[2]}${wd(e)}`;
    return `${s[1]}/${s[2]}${wd(s)}-${e[1]}/${e[2]}${wd(e)}`;
  };

  const show = text => {
    document.getElementById("jl-sch")?.remove();
    const box = document.createElement("div");
    box.id = "jl-sch";
    box.style.cssText = "position:fixed;z-index:2147483000;top:8%;left:50%;transform:translateX(-50%);width:420px;background:#fff;border:1px solid #888;border-radius:6px;box-shadow:0 8px 40px rgba(0,0,0,.3)";
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 8px 8px 14px;border-bottom:1px solid #ddd;font:13px/1.5 sans-serif">スケジュール<button style="font:13px sans-serif;border:1px solid #bbb;background:#fff;border-radius:4px;padding:3px 10px;cursor:pointer">閉じる</button></div>';
    const t = document.createElement("textarea");
    t.value = text;
    t.style.cssText = "display:block;width:100%;height:55vh;padding:12px;border:0;font:13px/1.8 monospace;resize:vertical;background:#fff";
    box.appendChild(t);
    const close = () => box.remove();
    box.querySelector("button").onclick = close;
    box.onkeydown = e => { if (e.key === "Escape") close(); };
    document.body.appendChild(box);
    t.select();
  };

  const key = window.JL_KEY;
  if (!key) return alert("APIキーが設定されていません");

  // 1回100件までなので total_count に達するまで offset をずらして取得
  const fetchAll = (offset = 0, acc = []) =>
    fetch(`/issues.json?project_id=${proj[1]}&status_id=*&limit=100&offset=${offset}`, {
      headers: { "X-Redmine-API-Key": key }
    })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        const all = acc.concat(d.issues);
        return d.issues.length && all.length < d.total_count ? fetchAll(all.length, all) : all;
      });

  fetchAll()
    .then(issues => {
      const list = issues.map(i => ({
        id: i.id,
        parent: i.parent ? i.parent.id : null,
        name: label(i.subject),
        start: i.start_date,
        due: i.due_date
      })).sort((a, b) => (a.start || "").localeCompare(b.start || "") || a.id - b.id);

      // 親子孫を階層化（親が取得範囲外ならルート扱い）
      const ids = new Set(list.map(i => i.id));
      const kids = {};
      list.forEach(i => {
        const p = ids.has(i.parent) ? i.parent : 0;
        (kids[p] = kids[p] || []).push(i);
      });

      const lines = [];
      const walk = (p, depth) => (kids[p] || []).forEach(i => {
        lines.push(`${"　".repeat(depth)}${range(i.start, i.due)}: ${i.name}`);
        walk(i.id, depth + 1);
      });
      walk(0, 0);
      const out = lines.join("\n");

      show(out);
    })
    .catch(e => alert("取得に失敗しました: " + e));
})();
