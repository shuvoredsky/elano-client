import { z } from 'zod';

/**
 * Mirrors `../diano-server/src/modules/reviews/reviews.validation.ts`:
 * - rating: integer 1..5
 * - title: optional, max 150
 * - comment: required, min 3, max 2000
 */
export const createReviewSchema = z.object({
  rating: z
    .number({ message: 'Please select a star rating.' })
    .int()
    .min(1, 'Please select a rating between 1 and 5.')
    .max(5, 'Please select a rating between 1 and 5.'),
  title: z
    .string()
    .trim()
    .max(150, 'Title must be 150 characters or fewer.')
    .optional()
    .or(z.literal('')),
  comment: z
    .string()
    .trim()
    .min(3, 'Please write at least 3 characters.')
    .max(2000, 'Review must be 2000 characters or fewer.'),
});

export type CreateReviewValues = z.infer<typeof createReviewSchema>;
