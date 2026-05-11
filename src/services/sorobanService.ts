import {
  Contract,
  TransactionBuilder,
  BASE_FEE,
  xdr,
  scValToNative,
  Address,
  nativeToScVal,
} from '@stellar/stellar-sdk';
import {
  sorobanServer,
  horizonServer,
  NETWORK_PASSPHRASE,
  FUNDING_POOL_CONTRACT_ID,
  PROJECT_REGISTRY_CONTRACT_ID,
} from '../config/stellar';
import { logger } from '../config/logger';

const fundingPool = new Contract(FUNDING_POOL_CONTRACT_ID);
const projectRegistry = new Contract(PROJECT_REGISTRY_CONTRACT_ID);

/**
 * Simulate a read-only contract call and return the parsed result.
 */
async function simulateRead(
  contract: Contract,
  method: string,
  args: xdr.ScVal[]
): Promise<unknown> {
  // Use a placeholder source account for simulation
  const sourceAccount = await sorobanServer.getAccount(
    process.env.SIMULATION_ACCOUNT ?? ''
  );

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const result = await sorobanServer.simulateTransaction(tx);

  if ('error' in result) {
    throw new Error(`Simulation failed: ${result.error}`);
  }

  const returnVal = (result as { result?: { retval: xdr.ScVal } }).result?.retval;
  if (!returnVal) return null;

  return scValToNative(returnVal);
}

/**
 * Build an unsigned transaction XDR for a contract call.
 * The frontend signs and submits this.
 */
async function buildUnsignedTx(
  sourceAddress: string,
  contract: Contract,
  method: string,
  args: xdr.ScVal[]
): Promise<string> {
  const sourceAccount = await horizonServer.loadAccount(sourceAddress);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const prepared = await sorobanServer.prepareTransaction(tx);
  return prepared.toXDR();
}

// ─── funding_pool reads ───────────────────────────────────────────────────────

export async function getPool(projectId: string): Promise<unknown> {
  return simulateRead(fundingPool, 'get_pool', [
    nativeToScVal(projectId, { type: 'symbol' }),
  ]);
}

// ─── funding_pool unsigned tx builders ───────────────────────────────────────

export async function buildCreatePool(
  maintainer: string,
  projectId: string,
  goalXlm: bigint,
  deadlineLedger: number
): Promise<string> {
  return buildUnsignedTx(maintainer, fundingPool, 'create_pool', [
    nativeToScVal(projectId, { type: 'symbol' }),
    new Address(maintainer).toScVal(),
    nativeToScVal(goalXlm, { type: 'i128' }),
    nativeToScVal(deadlineLedger, { type: 'u32' }),
  ]);
}

export async function buildFund(
  funder: string,
  projectId: string,
  amountXlm: bigint
): Promise<string> {
  return buildUnsignedTx(funder, fundingPool, 'fund', [
    new Address(funder).toScVal(),
    nativeToScVal(projectId, { type: 'symbol' }),
    nativeToScVal(amountXlm, { type: 'i128' }),
  ]);
}

export async function buildWithdraw(
  maintainer: string,
  projectId: string
): Promise<string> {
  return buildUnsignedTx(maintainer, fundingPool, 'withdraw', [
    new Address(maintainer).toScVal(),
    nativeToScVal(projectId, { type: 'symbol' }),
  ]);
}

export async function buildRefund(
  funder: string,
  projectId: string
): Promise<string> {
  return buildUnsignedTx(funder, fundingPool, 'refund', [
    new Address(funder).toScVal(),
    nativeToScVal(projectId, { type: 'symbol' }),
  ]);
}

// ─── project_registry reads ───────────────────────────────────────────────────

export async function getProject(projectId: string): Promise<unknown> {
  return simulateRead(projectRegistry, 'get_project', [
    nativeToScVal(projectId, { type: 'symbol' }),
  ]);
}

export async function listProjects(): Promise<unknown> {
  return simulateRead(projectRegistry, 'list_projects', []);
}

// ─── project_registry unsigned tx builders ───────────────────────────────────

export async function buildRegisterProject(
  maintainer: string,
  name: string,
  repoUrl: string
): Promise<string> {
  return buildUnsignedTx(maintainer, projectRegistry, 'register_project', [
    new Address(maintainer).toScVal(),
    nativeToScVal(name, { type: 'symbol' }),
    nativeToScVal(Buffer.from(repoUrl), { type: 'bytes' }),
  ]);
}

// ─── tx submission ────────────────────────────────────────────────────────────

export async function submitSignedXdr(signedXdr: string): Promise<string> {
  const { TransactionBuilder } = await import('@stellar/stellar-sdk');
  const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const result = await sorobanServer.sendTransaction(tx);

  if (result.status === 'ERROR') {
    logger.error({ result }, 'Transaction submission failed');
    throw new Error(`Submission failed: ${result.errorResult?.toXDR('base64')}`);
  }

  return result.hash;
}

export async function getTransactionStatus(hash: string): Promise<unknown> {
  return sorobanServer.getTransaction(hash);
}
