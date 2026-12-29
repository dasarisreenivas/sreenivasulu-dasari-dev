// In this short rail the sleeves always overlap vertically. Solve the horizontal
// extents of the tilted cards in rod order, including when a card is pinned.
export function resolveContacts(cards, contacts) {
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 1; i < cards.length; i++) {
      const a = cards[i-1], b = cards[i];
      const penetration = a.x + a.extent - (b.x - b.extent);
      if (penetration < -4) contacts.delete(i);
      if (penetration <= 0) continue;
      moved = true;
      a.x -= penetration / 2;
      b.x += penetration / 2;
      const closing = a.vx - b.vx;
      if (closing <= 0) continue;
      // Separate persistent contacts without repeatedly injecting bounce.
      if (contacts.has(i) || closing < 35) {
        a.vx = b.vx = (a.vx + b.vx) / 2;
        continue;
      }
      contacts.add(i);
      const impulse = closing * .84;
      const friction = Math.max(-impulse*.2, Math.min(impulse*.2,(a.vy-b.vy)*.18));
      const spin = Math.max(-1,Math.min(1,(b.y-a.y)/200))*impulse/420;
      a.impact(-impulse,-friction,spin);
      b.impact(impulse,friction,spin);
    }
    for (const card of cards) {
      const edge = card.halfRail - card.extent;
      if (Math.abs(card.x) <= edge) continue;
      moved = true;
      card.x = Math.sign(card.x)*edge;
      if (card.vx*card.x > 0) card.vx *= -.42;
    }
    if (!moved) break;
  }
}
