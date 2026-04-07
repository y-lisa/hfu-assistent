import { timingSafeEqual } from "crypto";

/**
 * Constant-time comparison when lengths match; avoids leaking the expected length beyond that.
 */
export function verifyPlainPassword(input: string, expected: string): boolean {
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
