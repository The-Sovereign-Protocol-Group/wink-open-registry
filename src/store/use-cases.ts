"use client";

import { DEMO_CASES } from "@/lib/demo-cases";
import type { Cluster, RegistryCase } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "wink.registry.cases.v1";
const CLUSTER_KEY = "wink.registry.cluster.v1";

type Listener = (cases: RegistryCase[]) => void;

const listeners = new Set<Listener>();
let cache: RegistryCase[] | null = null;

function readStorage(): RegistryCase[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is RegistryCase =>
        Boolean(c) &&
        typeof c === "object" &&
        typeof (c as RegistryCase).caseId === "string" &&
        typeof (c as RegistryCase).target?.host === "string",
    );
  } catch {
    return [];
  }
}

function writeStorage(cases: RegistryCase[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  } catch {
    /* quota exceeded — non fatal, the case stays in memory for this tab */
  }
}

function emit(next: RegistryCase[]) {
  cache = next;
  listeners.forEach((fn) => fn(next));
}

export function loadLocalCases(): RegistryCase[] {
  if (cache) return cache;
  const stored = readStorage();
  cache = stored;
  return stored;
}

export function addLocalCase(next: RegistryCase) {
  const existing = loadLocalCases().filter((c) => c.caseId !== next.caseId);
  const merged = [next, ...existing];
  writeStorage(merged);
  emit(merged);
}

export function updateLocalCase(caseId: string, patch: Partial<RegistryCase>) {
  const merged = loadLocalCases().map((c) =>
    c.caseId === caseId ? { ...c, ...patch } : c,
  );
  writeStorage(merged);
  emit(merged);
}

export function removeLocalCase(caseId: string) {
  const merged = loadLocalCases().filter((c) => c.caseId !== caseId);
  writeStorage(merged);
  emit(merged);
}

export function useLocalCases() {
  const [cases, setCases] = useState<RegistryCase[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const initial = loadLocalCases();
    setCases(initial);
    setHydrated(true);
    const listener: Listener = (next) => setCases(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { cases, hydrated };
}

/**
 * Merged view, in priority order:
 *   1. local (browser-staged) cases
 *   2. cases committed to the GitHub repo (cases/pending|finalized/*.json)
 *   3. bundled DEMO fixtures
 * Later sources never shadow earlier ones on caseId.
 */
export function useMergedCases(): {
  cases: RegistryCase[];
  localCount: number;
  demoCount: number;
  githubCount: number;
  githubLive: boolean;
  hydrated: boolean;
} {
  const { cases: local, hydrated } = useLocalCases();
  const { remote, live } = useRemoteCases();

  const merged = useMemo(() => {
    const ids = new Set<string>();
    const out: RegistryCase[] = [];
    for (const source of [local, remote, DEMO_CASES]) {
      for (const c of source) {
        if (ids.has(c.caseId)) continue;
        ids.add(c.caseId);
        out.push(c);
      }
    }
    return out;
  }, [local, remote]);

  return {
    cases: merged,
    localCount: local.length,
    demoCount: DEMO_CASES.length,
    githubCount: remote.length,
    githubLive: live,
    hydrated,
  };
}

type RemoteState = { remote: RegistryCase[]; live: boolean };

let remoteCache: RemoteState | null = null;
const remoteListeners = new Set<(s: RemoteState) => void>();

function publishRemote(next: RemoteState) {
  remoteCache = next;
  remoteListeners.forEach((fn) => fn(next));
}

/** Fetches the GitOps case directory once per page load. */
export function useRemoteCases(): RemoteState {
  const [state, setState] = useState<RemoteState>(remoteCache ?? { remote: [], live: false });

  useEffect(() => {
    if (remoteCache) return;
    let cancelled = false;
    const listener = (next: RemoteState) => setState(next);
    remoteListeners.add(listener);

    fetch("/api/cases")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("bad status"))))
      .then((data: { cases?: RegistryCase[]; live?: boolean }) => {
        if (cancelled) return;
        publishRemote({ remote: Array.isArray(data.cases) ? data.cases : [], live: Boolean(data.live) });
      })
      .catch(() => {
        if (!cancelled) publishRemote({ remote: [], live: false });
      });

    return () => {
      cancelled = true;
      remoteListeners.delete(listener);
    };
  }, []);

  return state;
}

/**
 * Cluster toggle, shared across every mounted consumer and persisted per browser.
 */
let clusterCache: Cluster | null = null;
const clusterListeners = new Set<(c: Cluster) => void>();

function readCluster(): Cluster {
  if (clusterCache) return clusterCache;
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(CLUSTER_KEY);
      if (stored === "devnet" || stored === "mainnet-beta") {
        clusterCache = stored;
        return stored;
      }
    } catch {
      /* ignore */
    }
  }
  clusterCache = "mainnet-beta";
  return clusterCache;
}

export function useCluster(): [Cluster, (c: Cluster) => void] {
  const [cluster, setCluster] = useState<Cluster>("mainnet-beta");

  useEffect(() => {
    setCluster(readCluster());
    const listener = (next: Cluster) => setCluster(next);
    clusterListeners.add(listener);
    return () => {
      clusterListeners.delete(listener);
    };
  }, []);

  const update = useCallback((next: Cluster) => {
    clusterCache = next;
    setCluster(next);
    clusterListeners.forEach((fn) => fn(next));
    try {
      window.localStorage.setItem(CLUSTER_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  return [cluster, update];
}
