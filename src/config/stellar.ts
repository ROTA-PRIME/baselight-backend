import { Horizon, SorobanRpc, Networks } from '@stellar/stellar-sdk';

const network = process.env.STELLAR_NETWORK ?? 'testnet';

export const NETWORK_PASSPHRASE =
  network === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;

export const horizonServer = new Horizon.Server(
  process.env.HORIZON_URL ?? 'https://horizon-testnet.stellar.org',
  { allowHttp: false }
);

export const sorobanServer = new SorobanRpc.Server(
  process.env.SOROBAN_RPC_URL ?? 'https://soroban-testnet.stellar.org',
  { allowHttp: false }
);

export const FUNDING_POOL_CONTRACT_ID =
  process.env.FUNDING_POOL_CONTRACT_ID ?? '';

export const PROJECT_REGISTRY_CONTRACT_ID =
  process.env.PROJECT_REGISTRY_CONTRACT_ID ?? '';
