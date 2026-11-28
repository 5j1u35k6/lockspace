// One account only; cache only public task cards and aggregate review totals.
const KEY = 'lockspace-return-v2';
const LEGACY_KEY = 'lockspace-return-v1';
const TTL = 6 * 60 * 60 * 1000;
export function clearReturnCache() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(LEGACY_KEY); } catch {}
}
export function readReturnCache(uid) {
  try {
    const cached = JSON.parse(localStorage.getItem(KEY));
    if (!cached || cached.member?.uid !== uid || !cached.member.profile ||
        !Array.isArray(cached.posts) || !Array.isArray(cached.reviewSummaries) || !Number.isFinite(cached.savedAt) ||
        Date.now() - cached.savedAt >= TTL || cached.savedAt > Date.now()) {
      clearReturnCache();
      return null;
    }
    cached.reviewSummaries = cached.reviewSummaries.filter(item =>
      cached.posts.some(post => post.id === item.submissionId) &&
      Number.isFinite(item.approved) && Number.isFinite(item.rejected) &&
      item.approved >= 0 && item.rejected >= 0
    );
    return cached;
  } catch { clearReturnCache(); return null; }
}
export function writeReturnCache(member, posts, reviews = []) {
  if (!member?.uid) return;
  try {
    const recentPosts = posts.slice(0, 5);
    const snapshot = { savedAt: Date.now(), member: {
      uid: member.uid, account: member.account || '',
      profile: { displayName: member.profile?.displayName || '' }
    }, posts: recentPosts, reviewSummaries: recentPosts.map(post => {
      const related = reviews.filter(review => review.submissionId === post.id);
      return {
        submissionId: post.id,
        approved: related.filter(review => review.decision === 'approved').length,
        rejected: related.filter(review => review.decision === 'rejected').length
      };
    }) };
    let value = JSON.stringify(snapshot);
    while (value.length > 2000000 && snapshot.posts.length > 1) {
      snapshot.posts.pop();
      value = JSON.stringify(snapshot);
    }
    // Leave room for other preferences; storage failure must never break login.
    if (value.length > 2000000) { clearReturnCache(); return; }
    localStorage.setItem(KEY, value);
  } catch { clearReturnCache(); }
}
