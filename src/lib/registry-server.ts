import { loadRegistrySnapshot, demoRegistrySnapshot } from "@/lib/github";
import type { RegistrySnapshot } from "@/lib/types";

export type RegistryResult = {
  data: RegistrySnapshot;
  live: boolean;
  error: string | null;
};

const FALLBACK: RegistryResult = {
  data: demoRegistrySnapshot(),
  live: false,
  error: null,
};

/** Server-side snapshot loader. Never throws — always returns a usable snapshot. */
export async function getRegistry(): Promise<RegistryResult> {
  try {
    return await loadRegistrySnapshot();
  } catch {
    return FALLBACK;
  }
}
