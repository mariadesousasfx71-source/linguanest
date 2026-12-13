// Spaced repetition: a simple Leitner system.
// Each card sits in a box 1-5. "I knew it" moves it up one box; "Still learning" sends it to box 1.
// The next review is due after 1, 2, 4, 7 or 14 days depending on the box.
export const BOX_DAYS = [1, 2, 4, 7, 14];

const DAY = 24 * 60 * 60 * 1000;

export function reviewCard(card, known, now = new Date()) {
    card.box = known ? Math.min(card.box + 1, 5) : 1;
    card.known = known;
    card.lastReviewedAt = now;
    card.dueAt = new Date(now.getTime() + BOX_DAYS[card.box - 1] * DAY);
    return card;
}

export const isDue = (card, at = new Date()) => new Date(card.dueAt) <= at;
