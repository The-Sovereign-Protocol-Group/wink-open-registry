import type { DecodedTxSummary } from "./types";
import { base58Encode } from "./scan";

/**
 * READ-ONLY local decoder for serialized Legacy / v0 Solana transactions.
 * We deliberately never sign, never broadcast and never send the bytes anywhere.
 * Everything below operates on an in-memory Uint8Array inside the browser tab.
 */

const SYSTEM_PROGRAM = "11111111111111111111111111111111";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export const VETTED_PROGRAMS: Record<string, string> = {
  [SYSTEM_PROGRAM]: "System Program",
  [TOKEN_PROGRAM]: "SPL Token",
  [TOKEN_2022_PROGRAM]: "SPL Token-2022",
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: "Associated Token Account",
  ComputeBudget111111111111111111111111111111: "Compute Budget",
  JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4: "Jupiter Aggregator v6",
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium AMM v4",
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: "Orca Whirlpool",
  metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s: "Metaplex Token Metadata",
};

class Reader {
  private offset = 0;
  constructor(private readonly buf: Uint8Array) {}

  get remaining(): number {
    return this.buf.length - this.offset;
  }

  get position(): number {
    return this.offset;
  }

  u8(): number {
    if (this.remaining < 1) throw new RangeError("Unexpected end of buffer");
    const v = this.buf[this.offset] ?? 0;
    this.offset += 1;
    return v;
  }

  bytes(n: number): Uint8Array {
    if (n < 0 || this.remaining < n) throw new RangeError("Unexpected end of buffer");
    const out = this.buf.slice(this.offset, this.offset + n);
    this.offset += n;
    return out;
  }

  /** Solana "compact-u16" (shortvec) length prefix. */
  compactU16(): number {
    let value = 0;
    for (let i = 0; i < 3; i += 1) {
      const byte = this.u8();
      value |= (byte & 0x7f) << (i * 7);
      if ((byte & 0x80) === 0) return value;
    }
    throw new RangeError("Invalid compact-u16 encoding");
  }
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) throw new Error("Not valid base64");
  if (typeof atob === "function") {
    const binary = atob(clean);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  }
  // Node / SSR fallback
  return new Uint8Array(Buffer.from(clean, "base64"));
}

const DANGEROUS_LABELS = {
  SetAuthority: "SetAuthority",
  Approve: "Approve",
  CloseAccount: "CloseAccount",
  Assign: "Assign",
} as const;

function classifyInstruction(
  programId: string,
  data: Uint8Array,
): DecodedTxSummary["dangerousCalls"][number] | null {
  const tag = data[0];
  if (programId === SYSTEM_PROGRAM) {
    // SystemInstruction::Assign = 1
    if (tag === 1) return { kind: DANGEROUS_LABELS.Assign, programId };
    return null;
  }
  if (programId === TOKEN_PROGRAM || programId === TOKEN_2022_PROGRAM) {
    // TokenInstruction: Approve = 4, SetAuthority = 6, CloseAccount = 9
    if (tag === 6) return { kind: DANGEROUS_LABELS.SetAuthority, programId };
    if (tag === 4) return { kind: DANGEROUS_LABELS.Approve, programId };
    if (tag === 9) return { kind: DANGEROUS_LABELS.CloseAccount, programId };
  }
  return null;
}

export type DecodeResult =
  | { ok: true; summary: DecodedTxSummary }
  | { ok: false; error: string };

/**
 * @param base64 serialized transaction (wire format, base64)
 * @param lookupProgramId optional resolver for address-lookup-table indices
 */
export function decodeSerializedTransaction(base64: string): DecodeResult {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64ToBytes(base64);
  } catch {
    return { ok: false, error: "Input is not valid base64. Paste the raw serialized transaction." };
  }

  if (bytes.length === 0) return { ok: false, error: "Empty payload." };
  if (bytes.length > 1232) {
    return { ok: false, error: `Payload is ${bytes.length} bytes — a Solana transaction can never exceed 1232.` };
  }

  const reader = new Reader(bytes);
  let truncated = false;

  try {
    const signatureCount = reader.compactU16();
    if (signatureCount > 32) return { ok: false, error: "Implausible signature count (>32)." };
    reader.bytes(signatureCount * 64);

    // ---- message header ----
    const firstMessageByte = reader.u8();
    let version: "legacy" | "v0" = "legacy";
    let numRequiredSignatures: number;
    if (firstMessageByte & 0x80) {
      const v = firstMessageByte & 0x7f;
      if (v !== 0) return { ok: false, error: `Unsupported message version ${v}.` };
      version = "v0";
      numRequiredSignatures = reader.u8();
    } else {
      numRequiredSignatures = firstMessageByte;
    }
    reader.u8(); // numReadonlySignedAccounts
    reader.u8(); // numReadonlyUnsignedAccounts

    const accountCount = reader.compactU16();
    if (accountCount > 64) return { ok: false, error: "Implausible account key count (>64)." };
    const accountKeys: string[] = [];
    for (let i = 0; i < accountCount; i += 1) {
      accountKeys.push(base58Encode(reader.bytes(32)));
    }

    reader.bytes(32); // recentBlockhash

    const instructionCount = reader.compactU16();
    if (instructionCount > 256) return { ok: false, error: "Implausible instruction count (>256)." };

    const programIds = new Set<string>();
    const dangerousCalls: DecodedTxSummary["dangerousCalls"] = [];

    for (let i = 0; i < instructionCount; i += 1) {
      const programIdIndex = reader.u8();
      const programId = accountKeys[programIdIndex];
      if (programId) programIds.add(programId);

      const accountIndexCount = reader.compactU16();
      reader.bytes(accountIndexCount);
      const dataLen = reader.compactU16();
      const data = reader.bytes(dataLen);

      if (programId) {
        const hit = classifyInstruction(programId, data);
        if (hit) dangerousCalls.push(hit);
      }
    }

    // ---- v0 address lookup tables ----
    if (version === "v0" && reader.remaining > 0) {
      const altCount = reader.compactU16();
      for (let i = 0; i < altCount; i += 1) {
        reader.bytes(32);
        const writable = reader.compactU16();
        reader.bytes(writable);
        const readonly = reader.compactU16();
        reader.bytes(readonly);
      }
    }

    // Header sanity: required signatures can never exceed the key count.
    if (numRequiredSignatures > accountKeys.length) truncated = true;
    if (reader.remaining > 0) truncated = true;

    return {
      ok: true,
      summary: {
        version,
        feePayer: accountKeys[0] ?? null,
        programIds: [...programIds],
        instructionCount,
        dangerousCalls,
        truncated,
        byteLength: bytes.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof RangeError
          ? "Payload truncated or malformed — could not finish decoding."
          : "Could not decode this transaction.",
    };
  }
}

export function programLabel(programId: string): string {
  return VETTED_PROGRAMS[programId] ?? "Unvetted program";
}

export function isVettedProgram(programId: string): boolean {
  return Boolean(VETTED_PROGRAMS[programId]);
}
