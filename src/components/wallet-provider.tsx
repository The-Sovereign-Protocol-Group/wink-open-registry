"use client";

import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { clusterApiUrl } from "@solana/web3.js";
import { useMemo, type ReactNode } from "react";

/**
 * Wallet standard discovery is on by default, which picks up Phantom,
 * Solflare and Backpack without importing their (heavy) adapter packages.
 */
export function SolanaProvider({ children }: { children: ReactNode }) {
  const endpoint = useMemo(
    () => clusterApiUrl(WalletAdapterNetwork.Mainnet),
    [],
  );
  const wallets = useMemo(() => [], []);

  return (
    <ConnectionProvider endpoint={endpoint} config={{ commitment: "confirmed" }}>
      <WalletProvider wallets={wallets} autoConnect={false}>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}

export const SOLANA_RPC = clusterApiUrl(WalletAdapterNetwork.Mainnet);
