# wink-open-registry




[Blink V2 URL]
     │
     ▼
┌─────────────────────────────────────────────┐
│  1. WINK INSPECTOR (14-Point Integrity Gate)│
│     • 9x Solana Action Spec Checks          │
│     • 5x Sender / Domain / TX / Sim Checks  │
└─────────────────────────────────────────────┘
     │
     ├── FAIL (Red / Drainer) ──► BLOCK + Laporan Sebab
     │
     └── PASS (Score + Ed25519 Signed Attestation + txHash)
              │
              ├──► Mode A: WINK GUARD (DeFi / pm-AMM / Jupiter / NFT)
              │       Atomic balance-guard on-chain (tak sangkut CPI)
              │
              └──► Mode B: WINK ESCROW PDA (Payment / OTC / Ticket / Unverified)
                      Lock dalam PDA Vault → Release / Cooling-Off / Refund






[User Report + Stake 0.05 SOL Bond]
            │
            ▼
┌──────────────────────────────────────────────────────────┐
│  L2 STAGING ZONE — OPTIMISTIC CHALLENGE WINDOW (24–72j)  │
│  • Host critical -> SOFT-QUARANTINE serta-merta (warning │
│    live di Hub & Extension supaya user tak kena drain!)  │
│  • Wink Inspector re-check multi-region (tangkap cloak)  │
│  • Owner domain boleh submit APPEAL + counter-bond       │
└──────────────────────────────────────────────────────────┘
            │  Window tamat (tiada appeal menang)
            ▼
┌──────────────────────────────────────────────────────────┐
│  BATCH SETTLEMENT KE SOLANA L1 (BUKAN 1-BY-1!)           │
│  • Gabung 100+ verdict -> 1 Merkle Root (32 bytes)       │
│  • Bukti penuh (JSON, headers, sim diff) -> IPFS/Arweave │
│  • 1 TX sahaja ke Anchor Program (atau ZK Compression /  │
│    MagicBlock Ephemeral Rollup)                          │
└──────────────────────────────────────────────────────────┘
            │  Hujung Bulan (Epoch = 30 hari)
            ▼
┌──────────────────────────────────────────────────────────┐
│  MONTHLY EPOCH MERKLE DISTRIBUTOR (CLAIM SEKALI GUS)     │
│  • 100+ reporter sah kumpul poin sepanjang bulan         │
│  • Epoch tutup -> publish 1 `epoch_merkle_root`          │
│  • Setiap user klik 1x "Claim Epoch #N" (user bayar gas  │
│    + ATA rent sendiri) -> dapat semua $WINK (+ refund)   │
└──────────────────────────────────────────────────────────┘
