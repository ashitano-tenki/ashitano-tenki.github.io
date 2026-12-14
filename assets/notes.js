// 観測ノート（/notes/）：並んだ記事カードを、ことばと転機でその場で絞り込み、決まった本数ずつ見せる。
// カードは build.py（sitegen/notes.py の notes_index_body）が全部書き出し、転機は li の data-tenki に入っている。
// 条件は URL（?q=…&tenki=…）に残し、記事を読んで戻ったときも同じ条件・同じ本数で開く。
(function () {
  var form = document.getElementById("nfilters");
  var list = document.querySelector(".note-results .note-list");
  if (!form || !list) return;
  var PAGE = parseInt(form.getAttribute("data-page"), 10) || 24;
  var cards = Array.prototype.slice.call(list.children);
  var qInput = document.getElementById("nq");
  var chips = Array.prototype.slice.call(form.querySelectorAll(".note-chip"));
  var titleEl = document.getElementById("note-results-title");
  var countEl = document.getElementById("note-results-count");
  var resetBtn = document.getElementById("note-reset");
  var emptyEl = document.getElementById("note-empty");
  var moreBtn = document.getElementById("note-more");
  var shownEl = document.getElementById("note-shown");
  var tenki = "", results = cards, shown = 0;

  // 全角・半角、大文字・小文字、ひらがな・カタカナの違いを気にせず探せるようにそろえる（voices.js と同じ）
  function normalize(s) {
    s = (s || "").normalize("NFKC").toLowerCase();
    return s.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0x60); });
  }
  cards.forEach(function (li) {
    li._text = normalize(li.textContent);
    li._tenki = (li.getAttribute("data-tenki") || "").split("|").filter(Boolean);
  });

  function words() { return normalize(qInput.value).split(/\s+/).filter(Boolean); }

  function render() {
    var w = words(), filtered = !!tenki || w.length > 0;
    cards.forEach(function (li) { li.hidden = true; });
    results.slice(0, shown).forEach(function (li) { li.hidden = false; });
    var title = "すべての記事";
    if (filtered) {
      var parts = [];
      if (tenki) parts.push("「" + tenki + "」");
      if (w.length) parts.push("「" + qInput.value.trim().replace(/\s+/g, " ") + "」を含む");
      title = parts.join("で") + (w.length ? "記事" : "の記事");  // 「独立」の記事／「本」を含む記事／「独立」で「本」を含む記事
    }
    titleEl.textContent = title;
    countEl.textContent = results.length + "本";
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-tenki") === tenki ? "true" : "false"); });
    resetBtn.hidden = !filtered;
    emptyEl.hidden = results.length > 0;
    list.hidden = results.length === 0;
    var rest = results.length - shown;
    moreBtn.hidden = shownEl.hidden = rest <= 0;
    moreBtn.textContent = "もっと見る（あと" + rest + "本）";
    shownEl.textContent = results.length + "本のうち " + shown + "本を表示中";
  }

  function save() {
    var p = new URLSearchParams();
    if (qInput.value.trim()) p.set("q", qInput.value.trim());
    if (tenki) p.set("tenki", tenki);
    var qs = p.toString();
    history.replaceState({ shown: shown }, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  function apply(keep) {
    var w = words();
    results = cards.filter(function (li) {
      if (tenki && li._tenki.indexOf(tenki) < 0) return false;
      return w.every(function (x) { return li._text.indexOf(x) >= 0; });
    });
    shown = Math.min(results.length, Math.max(PAGE, keep || 0));
    render();
    save();
  }

  function reset() {
    qInput.value = "";
    tenki = "";
    apply();
  }

  chips.forEach(function (c) {
    c.addEventListener("click", function () { tenki = c.getAttribute("data-tenki"); apply(); });
  });
  qInput.addEventListener("input", function () { apply(); });
  form.addEventListener("submit", function (ev) { ev.preventDefault(); qInput.blur(); });
  resetBtn.addEventListener("click", reset);
  document.getElementById("note-empty-reset").addEventListener("click", function () { reset(); qInput.focus(); });
  moreBtn.addEventListener("click", function () {
    var first = shown;
    shown = Math.min(results.length, shown + PAGE);
    render();
    save();
    // 足したカードの先頭へ移る（キーボードで続けて読めるように）
    var a = results[first] && results[first].querySelector("a");
    if (a) a.focus();
  });

  var p = new URLSearchParams(location.search);
  qInput.value = p.get("q") || "";
  var t = p.get("tenki") || "";
  tenki = chips.some(function (c) { return c.getAttribute("data-tenki") === t; }) ? t : "";
  form.hidden = false;
  apply(history.state && history.state.shown);
})();
