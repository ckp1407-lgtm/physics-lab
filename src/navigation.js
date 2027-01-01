// Hash routes keep direct links to individual lessons usable on GitHub Pages.
export function lessonIdFromHash(hash, lessons) {
  const m = /^#(?:lesson-)?(\d+)$/.exec(hash);
  if (!m) return null;
  const id = Number(m[1]);
  return lessons.some(l => l.id === id) ? id : null;
}
export const normalizeSearch = s => String(s).normalize('NFKC').toLowerCase().trim();
export function filterLessons(lessons, group = '', query = '') {
  const tokens = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return lessons.filter(l => {
    if (group && l.group !== group) return false;
    const haystack = normalizeSearch(`${l.id} 第${l.id}講 ${l.title} ${l.group} ${(l.variants||[]).map(v=>v.title).join(' ')}`);
    return tokens.every(token => haystack.includes(token));
  });
}
export function groupLessons(lessons) {
  const result = new Map();
  for (const l of lessons) {
    if (!result.has(l.group)) result.set(l.group, []);
    result.get(l.group).push(l);
  }
  return result;
}
