'use strict';
const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Suit la partie en cours en regardant si le programme du jeu tourne.
class Session {
  constructor(game, g) { this.game = game; this.g = g; this.last = null; this.current = 0; this.misses = 0; }
  // Renvoie 'start', 'tick', 'end' ou null.
  step(running, now = Date.now()) {
    const { g } = this;
    if (running) {
      const event = this.last === null ? 'start' : 'tick';
      if (event === 'start') { g.launches = (g.launches || 0) + 1; this.current = 0; }
      // Un écart énorme veut dire que le PC était en veille : on ne le compte pas.
      else { const s = Math.max(0, (now - this.last) / 1000); if (s < 60) { g.playtime = (g.playtime || 0) + s; this.current += s; } }
      const d = new Date(now);
      g.days ||= [];
      if (!g.days.includes(day(d))) g.days.push(day(d));
      if (d.getHours() < 5) g.night = 1;
      g.longest = Math.max(g.longest || 0, this.current);
      g.lastPlayed = now; g.ran = true;
      this.last = now; this.misses = 0;
      return event;
    }
    if (this.last === null) return null;
    if (++this.misses < 2) return null;
    this.last = null; this.misses = 0;
    return 'end';
  }
}
module.exports = { Session };
