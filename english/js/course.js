(function () {
  'use strict';
  const form = document.getElementById('course-filter');
  if (form) {
    const query = document.getElementById('course-query');
    const stage = document.getElementById('course-stage');
    const grade = document.getElementById('course-grade');
    const cards = Array.from(document.querySelectorAll('[data-course-lesson]'));
    const gradesByStage = new Map();
    cards.forEach(({dataset:{stage,grade}}) => {
      if (!gradesByStage.has(stage)) gradesByStage.set(stage, new Set());
      gradesByStage.get(stage).add(grade);
    });
    function syncGrade() {
      const allowed = gradesByStage.get(stage.value);
      Array.from(grade.options).forEach(option => { option.disabled = !!allowed && !!option.value && !allowed.has(option.value); });
      if (!allowed || !grade.value || allowed.has(grade.value)) return false;
      grade.value = '';
      return true;
    }
    const status = document.getElementById('course-result-count');
    const empty = document.getElementById('course-empty');
    const normalize = value => String(value || '').toLowerCase().normalize('NFKC').trim();
    function queryParts(value) {
      const normalized = normalize(value);
      const match = /(^|\s)(?:([3-9三四五六七八九])年级|(高[一二三]))(?:\s*([上下])(?:(?:学期|册)(?=\s|$|\p{Script=Han})|(?=\s|$))|(?=\s|$|\p{L}))/u.exec(normalized);
      if (!match) return { words: normalized.split(/\s+/).filter(Boolean) };
      const level = match[2];
      const label = match[3] || (/^[3-9]$/.test(level) ? '三四五六七八九'[Number(level) - 3] : level) + '年级';
      const rest = normalized.slice(0, match.index) + ' ' + normalized.slice(match.index + match[0].length);
      return { label, semester: match[4], words: rest.split(/\s+/).filter(Boolean) };
    }
    function apply(updateURL) {
      const droppedGrade = syncGrade();
      const eligible = cards.filter(({dataset}) => (!stage.value || dataset.stage === stage.value) && (!grade.value || dataset.grade === grade.value));
      function findMatches(value) {
        const { label, semester, words } = queryParts(value);
        return eligible.filter(({dataset}) => (!label || dataset.grade === label) && (!semester || dataset.semester === semester) && words.every(word => normalize(dataset.search).includes(word)));
      }
      const normalized = normalize(query.value);
      let matches = findMatches(normalized);
      if (!matches.length) {
        // Preserve literal title matches before treating Chinese list punctuation as a separator.
        const separated = normalized.replace(/(\p{Script=Han})\s*[,、]\s*(?=\p{Script=Han})/gu, '$1 ');
        if (separated !== normalized) matches = findMatches(separated);
      }
      const matched = new Set(matches);
      cards.forEach(card => { card.hidden = !matched.has(card); });
      const visible = matched.size;
      document.querySelectorAll('[data-course-group]').forEach(group => { group.hidden = !group.querySelector('[data-course-lesson]:not([hidden])'); });
      status.textContent = `显示 ${visible} / ${cards.length} 课；目录数量不是学习掌握率。`;
      empty.hidden = visible !== 0;
      if (updateURL) {
        const url = new URL(location.href);
        [['q', query.value.trim()], ['stage', stage.value], ['grade', grade.value]].forEach(([key, value]) => value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
        history.replaceState(history.state, '', url);
      }
      return droppedGrade;
    }
    function readURL() {
      const params = new URLSearchParams(location.search);
      query.value = params.get('q') || '';
      stage.value = params.get('stage') || '';
      grade.value = params.get('grade') || '';
      if (apply(false)) {
        const url = new URL(location.href);
        url.searchParams.delete('grade');
        history.replaceState(history.state, '', url);
      }
    }
    form.addEventListener('submit', event => { event.preventDefault(); apply(true); });
    query.addEventListener('input', () => apply(true));
    stage.addEventListener('change', () => apply(true));
    grade.addEventListener('change', () => apply(true));
    form.addEventListener('reset', () => { query.value = ''; stage.value = ''; grade.value = ''; apply(true); });
    window.addEventListener('popstate', readURL);
    readURL();
  }
  function revealAnchor() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    const target = id && document.getElementById(id);
    const details = target && target.closest('details');
    if (details) details.open = true;
  }
  revealAnchor();
  window.addEventListener('hashchange', revealAnchor);
})();
