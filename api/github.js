// WHAT THIS DOES: fetches my public GitHub repos and recent activity on Vercel's server
// and caches the answer for 10 minutes at the edge. Visitors read this instead of calling
// GitHub directly, so a shared campus Wi-Fi can't hit GitHub's 60-requests-an-hour limit.
const USER = "shyam2008-crypto";

module.exports = async function handler(req, res) {
  const headers = { "User-Agent": "gana-shyam-portfolio", Accept: "application/vnd.github+json" };
  try {
    const [r1, r2] = await Promise.all([
      fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`, { headers }),
      fetch(`https://api.github.com/users/${USER}/events/public?per_page=30`, { headers }),
    ]);
    if (!r1.ok) throw new Error("repos " + r1.status);
    const repos = (await r1.json()).map((r) => ({
      name: r.name, fork: r.fork, archived: r.archived, language: r.language,
      description: r.description, pushed_at: r.pushed_at, html_url: r.html_url, homepage: r.homepage,
    }));
    const events = r2.ok ? (await r2.json()).map((e) => ({
      type: e.type, repo: { name: e.repo.name }, created_at: e.created_at,
      payload: { action: e.payload.action, ref_type: e.payload.ref_type,
                 pull_request: e.payload.pull_request ? { merged: e.payload.pull_request.merged } : undefined },
    })) : [];
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=86400");
    res.status(200).json({ repos, events, fetched_at: new Date().toISOString() });
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: String(err) });
  }
};
