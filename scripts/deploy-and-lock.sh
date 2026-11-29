#!/usr/bin/env bash
# Deploy to a cluster, then PERMANENTLY revoke the upgrade authority.
# Usage: ./scripts/deploy-and-lock.sh devnet|mainnet-beta
set -euo pipefail
CLUSTER="${1:?usage: deploy-and-lock.sh <devnet|mainnet-beta>}"
anchor build --verifiable
PROGRAM_ID=$(solana address -k target/deploy/drip_vault-keypair.json)
echo "Program ID: $PROGRAM_ID  cluster: $CLUSTER"
anchor deploy --provider.cluster "$CLUSTER"
read -r -p "Type LOCK to revoke upgrade authority forever: " ANS
[ "$ANS" = "LOCK" ] || { echo "aborted; program is still upgradeable"; exit 1; }
solana program set-upgrade-authority "$PROGRAM_ID" --final --url "$CLUSTER"
solana program show "$PROGRAM_ID" --url "$CLUSTER"   # Authority should read "none"
