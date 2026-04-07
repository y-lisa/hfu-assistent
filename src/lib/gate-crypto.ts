/**
 * HMAC-based gate cookie (Web Crypto) — works in Edge middleware and Node route handlers.
 * The token is derived from APP_GATE_PASSWORD; it cannot be forged without the password.
 */

export const GATE_COOKIE_NAME = "hfu_gate";

const GATE_MESSAGE = new TextEncoder().encode("hfu-gate:v1");

async function importKeyFromPassword(password: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password)
  );
  return crypto.subtle.importKey(
    "raw",
    hash,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    const byte = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(byte)) return null;
    out[i] = byte;
  }
  return out;
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const ba = hexToBytes(a);
  const bb = hexToBytes(b);
  if (!ba || !bb || ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i]! ^ bb[i]!;
  return diff === 0;
}

export async function computeGateToken(password: string): Promise<string> {
  const key = await importKeyFromPassword(password);
  const sig = await crypto.subtle.sign("HMAC", key, GATE_MESSAGE);
  return bytesToHex(new Uint8Array(sig));
}
