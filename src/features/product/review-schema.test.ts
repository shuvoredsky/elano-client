import { describe, expect, it } from 'vitest';
import { createReviewSchema } from './review-schema';

describe('createReviewSchema', () => {
  it('accepts valid rating, optional title, and comment', () => {
    const res = createReviewSchema.safeParse({
      rating: 5,
      title: 'Great fabric',
      comment: 'Fits true to size and feels breathable.',
    });
    expect(res.success).toBe(true);
  });

  it('rejects rating outside 1..5 and comment shorter than 3 chars', () => {
    expect(createReviewSchema.safeParse({ rating: 0, comment: 'Good' }).success).toBe(false);
    expect(createReviewSchema.safeParse({ rating: 6, comment: 'Good' }).success).toBe(false);
    expect(createReviewSchema.safeParse({ rating: 4, comment: 'Ok' }).success).toBe(false);
  });

  it('rejects overly long title or comment', () => {
    expect(
      createReviewSchema.safeParse({
        rating: 4,
        title: 'a'.repeat(151),
        comment: 'Valid comment',
      }).success
    ).toBe(false);
    expect(
      createReviewSchema.safeParse({
        rating: 4,
        comment: 'a'.repeat(2001),
      }).success
    ).toBe(false);
  });
});
