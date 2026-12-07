import { sha256Hex } from "./canonical";

/**
 * Minimal, dependency-free Merkle tree over sorted leaf hashes.
 * Leaf = sha256("wink-leaf:" + host + ":" + status + ":" + caseId)
 * Node = sha256(leftHex + rightHex)
 * Odd node counts are promoted (not duplicated) and the tree is completely
 * deterministic because leaves are sorted before construction.
 */

export type MerkleNode = {
  hash: string;
  left?: MerkleNode;
  right?: MerkleNode;
};

export type MerkleTree = {
  root: string;
  leaves: { value: string; hash: string }[];
  layers: string[][];
};

export type MerkleProof = {
  leaf: string;
  index: number;
  siblings: { hash: string; position: "left" | "right" }[];
  root: string;
};

export async function buildMerkleTree(values: string[]): Promise<MerkleTree> {
  const sorted = [...values].sort();
  const leaves = await Promise.all(
    sorted.map(async (value) => ({ value, hash: await sha256Hex(`wink-leaf:${value}`) })),
  );

  const layers: string[][] = [leaves.map((l) => l.hash)];
  let current = layers[0]!;

  while (current.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i]!;
      const right = current[i + 1];
      next.push(right ? await sha256Hex(left + right) : left);
    }
    layers.push(next);
    current = next;
  }

  return { root: current[0] ?? "", leaves, layers };
}

export async function buildMerkleProof(tree: MerkleTree, value: string): Promise<MerkleProof | null> {
  const index = tree.leaves.findIndex((l) => l.value === value);
  if (index < 0) return null;

  const siblings: MerkleProof["siblings"] = [];
  let idx = index;

  for (let level = 0; level < tree.layers.length - 1; level += 1) {
    const layer = tree.layers[level]!;
    const isRightNode = idx % 2 === 1;
    const siblingIdx = isRightNode ? idx - 1 : idx + 1;
    const sibling = layer[siblingIdx];
    if (sibling) {
      siblings.push({ hash: sibling, position: isRightNode ? "left" : "right" });
    }
    idx = Math.floor(idx / 2);
  }

  return { leaf: tree.leaves[index]!.hash, index, siblings, root: tree.root };
}

/** Pure verifier — exactly what the on-chain program would run. */
export async function verifyMerkleProof(proof: MerkleProof, expectedRoot: string): Promise<boolean> {
  let hash = proof.leaf;
  for (const sibling of proof.siblings) {
    hash =
      sibling.position === "left"
        ? await sha256Hex(sibling.hash + hash)
        : await sha256Hex(hash + sibling.hash);
  }
  return hash === expectedRoot;
}

/** Browser-side convenience for the registry verifier widget. */
export async function verifyHostInTree(
  hosts: { host: string; status: string; caseId?: string }[],
  host: string,
  status: string,
  caseId?: string,
): Promise<{ ok: boolean; proof: MerkleProof | null; root: string; leafValue: string; size: number }> {
  const leafValue = `${host}:${status}:${caseId ?? "-"}`;
  const tree = await buildMerkleTree(
    hosts.map((h) => `${h.host}:${h.status}:${h.caseId ?? "-"}`),
  );
  const proof = await buildMerkleProof(tree, leafValue);
  if (!proof) return { ok: false, proof: null, root: tree.root, leafValue, size: tree.leaves.length };
  const ok = await verifyMerkleProof(proof, tree.root);
  return { ok, proof, root: tree.root, leafValue, size: tree.leaves.length };
}
