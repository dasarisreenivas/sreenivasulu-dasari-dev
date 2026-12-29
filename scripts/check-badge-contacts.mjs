import assert from 'node:assert/strict';
import { resolveContacts } from '../src/components/badgeContacts.js';

function badge(x, vx = 0) {
  return {
    x, vx, y:0, vy:0, halfRail:500, extent:150, hits:0,
    impact(dx,dy) { this.vx += dx; this.vy += dy; this.hits++; }
  };
}

function strike(speed) {
  const pair = [badge(-149,speed), badge(149,-speed)];
  resolveContacts(pair,new Set());
  assert.ok(pair[0].vx < 0 && pair[1].vx > 0);
  assert.equal(pair[0].hits,1);
  assert.equal(pair[1].hits,1);
  return pair[1].vx;
}
assert.ok(strike(900) > strike(120));

for (const direction of [-1,1]) {
  const cards = [badge(-310),badge(0),badge(310)];
  const contacts = new Set();
  for (let i=0; i<1000; i++) {
    cards[direction > 0 ? 0 : 2].vx = direction*2200;
    for (const card of cards) card.x += card.vx / 120;
    resolveContacts(cards,contacts);
    for (const card of cards) assert.ok(Math.abs(card.x)+card.extent <= card.halfRail+.01);
    for (let j=1;j<cards.length;j++) {
      assert.ok(cards[j].x-cards[j-1].x >= cards[j].extent+cards[j-1].extent-.1);
    }
  }
}
console.log('Impact strength, rebound, and sustained pressure at both rail ends passed.');
