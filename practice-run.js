// Keep only puzzle identities, never learner answers. Do not evict: a full run
// ends rather than quietly serving an earlier question again.
export function practiceRun(limit = 8192) {
  const seen = new Set();
  return {
    accept(key) {
      if (seen.size >= limit || seen.has(key)) return false;
      seen.add(key);
      return true;
    },
    get full() {
      return seen.size >= limit;
    }
  };
}

export function puzzleKey(q) {
  // Use diagram data rather than decorative positions or shuffled answer buttons.
  const data = (q.visual || '')
    .replace(/<svg\b[^>]*aria-label="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g, '$1')
    .replace(/<[^>]+>/g, '|');
  return JSON.stringify([q.prompt, data, q.answer]);
}
