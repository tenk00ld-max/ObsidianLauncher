'use strict';
const q = new URLSearchParams(location.search), $ = (i) => document.getElementById(i);
$('t').classList.add(q.get('tier')); $('i').innerHTML = trophyIcon(q.get('tier'), 48);
$('g').textContent = q.get('title'); $('n').textContent = q.get('name'); $('c').textContent = `${{ bronze: 'Bronze', argent: 'Argent', or: 'Or', platine: 'Platine' }[q.get('tier')]}, ${q.get('count')} trophées`;
if (q.get('sound')) {
  const a = new AudioContext(), notes = q.get('tier') === 'platine' ? [523, 659, 784, 1047, 1319] : [784, 1175];
  notes.forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + 0.05 + i * 0.11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1); });
}
