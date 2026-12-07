"use client";

import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { BackpackWalletAdapter } from "@solana/wallet-adapter-backpack";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { clusterApiUrl } from "@solana/web3.js";
import { useMemo, type ReactNode } from "react";

/**
 * Wallet discovery.
 *
 * `wallets={[]}` renders an empty modal, so we register the three adapters the
 * portal supports explicitly. Each adapter is only *used* when its extension is
 * present, so a browser without Phantom still lists Solflare / Backpack.
 * (This is also why the wallet-adapter stack is pinned and `.npmrc` sets
 * `legacy-peer-deps` — the mobile adapter's react-native peer range.)
 */
export function SolanaProvider({ children }: { children: ReactNode }) {
  const endpoint = useMemo(() => clusterApiUrl(WalletAdapterNetwork.Mainnet), []);

  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new BackpackWalletAdapter(),
    ],
    [],
  );

  return (
    <ConnectionProvider endpoint={endpoint} config={{ commitment: "confirmed" }}>
      <WalletProvider wallets={wallets} autoConnect={false}>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}

export const SOLANA_RPC = clusterApiUrl(WalletAdapterNetwork.Mainnet);
