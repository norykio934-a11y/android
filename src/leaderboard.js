import { FIREBASE_LEADERBOARD } from './firebaseConfig.js';

const LOCAL_LB_KEY = 'echoes_khartoum_leaderboard_v6';

const SEED_HEROES = [
  { name: 'أسد المقرن', mode: 'موجات لانهائية', score: 2450, kills: 38, wave: 6 },
  { name: 'صقر أم درمان', mode: 'القصة (5 فصول)', score: 1920, kills: 29, wave: 5 },
  { name: 'فارس توتي', mode: 'أونلاين Co-op', score: 1680, kills: 24, wave: 5 }
];

export class LeaderboardManager {
  getLocalScores() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_LB_KEY));
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return [...SEED_HEROES];
  }

  async submitScore(entry) {
    const clean = {
      name: (entry.name || 'ناجٍ سوداني').trim().slice(0, 18) || 'ناجٍ سوداني',
      mode: entry.mode || 'القصة',
      score: Math.round(entry.score || 0),
      kills: Math.round(entry.kills || 0),
      wave: Math.round(entry.wave || 1),
      ts: Date.now()
    };

    const list = this.getLocalScores();
    list.push(clean);
    list.sort((a, b) => (b.score + b.kills * 25) - (a.score + a.kills * 25));
    const top = list.slice(0, 10);
    try { localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(top)); } catch (_) {}

    // Optional Firebase Firestore REST submission (Zero extra bundle weight!)
    if (FIREBASE_LEADERBOARD.enabled && FIREBASE_LEADERBOARD.projectId) {
      try {
        const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_LEADERBOARD.projectId}/databases/(default)/documents/${FIREBASE_LEADERBOARD.collection}`;
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              name: { stringValue: clean.name },
              mode: { stringValue: clean.mode },
              score: { integerValue: String(clean.score) },
              kills: { integerValue: String(clean.kills) },
              wave: { integerValue: String(clean.wave) },
              ts: { integerValue: String(clean.ts) }
            }
          })
        });
      } catch (_) {}
    }
    return top;
  }

  async fetchTopScores() {
    if (FIREBASE_LEADERBOARD.enabled && FIREBASE_LEADERBOARD.projectId) {
      try {
        const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_LEADERBOARD.projectId}/databases/(default)/documents/${FIREBASE_LEADERBOARD.collection}?pageSize=15`;
        const resp = await fetch(url);
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data.documents) && data.documents.length > 0) {
            const parsed = data.documents.map((doc) => {
              const f = doc.fields || {};
              return {
                name: f.name?.stringValue || 'ناجٍ',
                mode: f.mode?.stringValue || 'القصة',
                score: Number(f.score?.integerValue || 0),
                kills: Number(f.kills?.integerValue || 0),
                wave: Number(f.wave?.integerValue || 1)
              };
            });
            parsed.sort((a, b) => (b.score + b.kills * 25) - (a.score + a.kills * 25));
            return { isGlobal: true, scores: parsed.slice(0, 10) };
          }
        }
      } catch (_) {}
    }
    return { isGlobal: false, scores: this.getLocalScores() };
  }
}
