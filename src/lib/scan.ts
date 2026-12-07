import { SOVEREIGN_SCAN } from "./constants";
import type { Cluster } from "./types";

/**
 * EXPLORER RULE: Sovereign Scan is the only explorer this portal ever links to.
 * Every tx / account / mint URL in the app is built here — no component should
 * hand-roll an explorer origin.
 */
export function scanTx(signature: string, cluster: Cluster): string {
  return `${SOVEREIGN_SCAN}/tx/${encodeURIComponent(signature)}?cluster=${cluster}`;
}

export function scanAccount(address: string, cluster: Cluster): string {
  return `${SOVEREIGN_SCAN}/account/${encodeURIComponent(address)}?cluster=${cluster}`;
}

export function scanToken(mint: string, cluster: Cluster): string {
  return `${SOVEREIGN_SCAN}/token/${encodeURIComponent(mint)}?cluster=${cluster}`;
}

export const CLUSTER_QUERY: Record<Cluster, string> = {
  "mainnet-beta": "mainnet-beta",
  devnet: "devnet",
};

/** Base58 alphabet (Bitcoin / Solana). */
const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_MAP = new Map<string, number>(
  B58_ALPHABET.split("").map((ch, i) => [ch, i]),
);

export function base58Decode(input: string): Uint8Array {
  if (!input) return new Uint8Array();
  let bytes: number[] = [0];
  for (const ch of input) {
    const val = B58_MAP.get(ch);
    if (val === undefined) throw new Error(`Invalid base58 character "${ch}"`);
    let carry = val;
    for (let i = 0; i < bytes.length; i += 1) {
      carry += (bytes[i] ?? 0) * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  // leading zeros
  for (let i = 0; i < input.length && input[i] === "1"; i += 1) bytes.push(0);
  return new Uint8Array(bytes.reverse());
}

export function base58Encode(bytes: Uint8Array): string {
  if (!bytes.length) return "";
  let digits: number[] = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i += 1) {
      carry += (digits[i] ?? 0) << 8;
      digits[i] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = "";
  for (let i = 0; i < bytes.length && bytes[i] === 0; i += 1) out += "1";
  for (let i = digits.length - 1; i >= 0; i -= 1) out += B58_ALPHABET[digits[i] ?? 0];
  return out;
}
