// One account only; cache only public task cards and aggregate review totals.
// v3 adds the member's own verification status; older snapshots lack it and are dropped.
const KEY = 'lockspace-return-v3';
const LEGACY_KEYS = ['lockspace-return-v2', 'lockspace-return-v1'];
const STATUSES = ['approved', 'pending', 'rejected'];
// Long enough that a returning member always opens on their last home; the page refreshes it in the background.
const TTL = 14 * 24 * 60 * 60 * 1000;
export function clearReturnCache() {
  try { localStorage.removeItem(KEY); for (const key of LEGACY_KEYS) localStorage.removeItem(key); } catch {}
}
export function readReturnCache(uid) {
  try {
    const cached = JSON.parse(localStorage.getItem(KEY));
    if (!cached || cached.member?.uid !== uid || !cached.member.profile ||
        !STATUSES.includes(cached.member.verification?.status) ||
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
// The cached page of whoever used this browser last, read before sign-in is restored.
export function peekReturnCache() {
  try { const uid = JSON.parse(localStorage.getItem(KEY))?.member?.uid; return uid ? readReturnCache(uid) : null; } catch { return null; }
}
export function writeReturnCache(member, posts, reviews = []) {
  if (!member?.uid) return;
  try {
    const recentPosts = posts.slice(0, 5);
    const snapshot = { savedAt: Date.now(), member: {
      uid: member.uid, account: member.account || '',
      profile: { displayName: member.profile?.displayName || '' },
      // Only the coarse status, so the first paint shows the right home instead of a rejected banner.
      verification: { status: STATUSES.includes(member.verification?.status) ? member.verification.status : 'pending',
        proofReady: member.verification?.proofReady === true }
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
