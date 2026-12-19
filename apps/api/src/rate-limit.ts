export const authRateLimit = {
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
};

export const messageRateLimit = {
  windowMs: 10 * 1000,
  limit: 8,
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
};

export function canSendWithinLimit(count: number, limit = messageRateLimit.limit): boolean {
  return count < limit;
}
