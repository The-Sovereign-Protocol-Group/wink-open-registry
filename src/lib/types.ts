export type Tier0to3 = 0 | 1 | 2 | 3;

export type Cluster = "mainnet-beta" | "devnet";

export type TargetType =
  | "blink_url"
  | "apex_host"
  | "program_id"
  | "drainer_wallet";

export type ThreatCategory =
  | "wallet_drainer"
  | "set_authority_trap"
  | "typosquat_homograph"
  | "bait_switch_redirect"
  | "chained_malicious_action"
  | "fake_airdrop_phishing";

export type Severity = "critical" | "high" | "medium" | "low";

export type CaseStatus =
  | "staged_l2"
  | "challenged"
  | "confirmed_malicious"
  | "watchlist"
  | "rejected_false";

export type LayerId = "A" | "B" | "C" | "D";

export type CheckId =
  | "HTTPS_STRICT"
  | "SSRF_SAFE_HOST"
  | "CORS_PREFLIGHT"
  | "ACTIONS_JSON_BIND"
  | "SCHEMA_VALID"
  | "HOMOGRAPH_GUARD"
  | "HREF_ORIGIN_MATCH"
  | "TX_DECODE_CLEAN"
  | "PROGRAM_ALLOWLIST"
  | "AUTHORITY_TRAP_SCAN"
  | "FEE_PAYER_ISOLATION"
  | "RPC_SIM_STATE_DIFF"
  | "CHAINED_NEXT_AUDIT"
  | "REGISTRY_REPUTATION";

export type Layer = {
  id: LayerId;
  title: string;
  subtitle: string;
  maxPoints: number;
};

export type Check = {
  id: CheckId;
  label: string;
  points: number;
  layer: LayerId;
  help: string;
  failHint: string;
};

export type VerdictBand = {
  key: "safe" | "caution" | "watchlist" | "jailed";
  label: string;
  min: number;
  max: number;
  tone: "emerald" | "amber" | "violet" | "rose";
  blurb: string;
};

export type Evidence = {
  checklist: Record<CheckId, boolean>;
  riskScore: number;
  failedChecks: CheckId[];
  summary: string;
  victimTxSignature?: string | null;
  decodedTx?: DecodedTxSummary | null;
  proofs: ProofFile[];
};

export type ProofFile = {
  name: string;
  mime: "image/png" | "image/webp" | "image/jpeg";
  sizeBytes: number;
  width: number;
  height: number;
  /** SHA-256 of the binary. We never store the raw image in the registry JSON. */
  sha256: string;
};

export type Reporter = {
  wallet: string | null;
  tier: 0 | 1 | 2 | 3;
  bondSol: number;
  signed: boolean;
  signature?: string | null;
  signedMessage?: string | null;
};

export type OptimisticWindow = {
  hours: 24 | 48 | 72;
  reason: string;
  startedAt: string;
  deadline: string;
};

export type RegistryCase = {
  caseId: string;
  submittedAt: string;
  cluster: Cluster;
  target: {
    type: TargetType;
    raw: string;
    host: string;
    url: string | null;
  };
  classification: {
    category: ThreatCategory;
    severity: Severity;
  };
  evidence: Evidence;
  reporter: Reporter;
  optimisticWindow: OptimisticWindow;
  status: CaseStatus;
  /** Set when status is confirmed_malicious / watchlist / rejected_false. */
  resolution?: {
    decidedAt: string;
    verdict: "confirmed_malicious" | "watchlist" | "rejected_false";
    feePct: number;
    refundPct: number;
    slashPct: number;
    bondPayoutSol: number;
    note: string;
  } | null;
  source: "demo" | "local" | "github";
  merkleRoot?: string | null;
  challenged?: boolean;
};

export type DecodedTxSummary = {
  version: "legacy" | "v0";
  feePayer: string | null;
  programIds: string[];
  instructionCount: number;
  dangerousCalls: {
    kind: "SetAuthority" | "Approve" | "CloseAccount" | "Assign";
    programId: string;
  }[];
  truncated: boolean;
  byteLength: number;
};

export type RegistrySnapshot = {
  version: string;
  updatedAt: string;
  trusted: RegistryHost[];
  watchlist: RegistryHost[];
  malicious: RegistryHost[];
};

export type RegistryHost = {
  host: string;
  name: string;
  status: "trusted" | "watchlist" | "malicious";
  category: string;
  scope: string[];
  notes: string;
  caseId?: string;
};

export type EpochReward = {
  epoch: string;
  wallet: string;
  tier: 0 | 1 | 2 | 3;
  confirmedCases: number;
  weightedPoints: number;
  winkAmount: number;
  merkleRoot: string;
};
