import { horizonServer } from '../config/stellar';
import { logger } from '../config/logger';

/**
 * Fetch the XLM balance for a given Stellar account address.
 */
export async function getAccountBalance(address: string): Promise<string> {
  const account = await horizonServer.loadAccount(address);
  const native = account.balances.find((b) => b.asset_type === 'native');
  return native?.balance ?? '0';
}

/**
 * Fetch recent transactions for an account.
 */
export async function getAccountTransactions(
  address: string,
  limit = 20
): Promise<Horizon.ServerApi.TransactionRecord[]> {
  const response = await horizonServer
    .transactions()
    .forAccount(address)
    .limit(limit)
    .order('desc')
    .call();

  return response.records;
}

/**
 * Fetch a single transaction by hash.
 */
export async function getTransaction(
  hash: string
): Promise<Horizon.ServerApi.TransactionRecord | null> {
  try {
    return await horizonServer.transactions().transaction(hash).call();
  } catch (err) {
    logger.warn({ hash, err }, 'Transaction not found on Horizon');
    return null;
  }
}

/**
 * Stream contract events from Horizon for a given contract ID.
 * Returns an EventSource-like object — call .close() to stop.
 */
export function streamContractEvents(
  contractId: string,
  onEvent: (event: Horizon.ServerApi.EffectRecord) => void
) {
  return horizonServer
    .effects()
    .forAccount(contractId)
    .stream({
      onmessage: onEvent,
      onerror: (err) => logger.error({ contractId, err }, 'Horizon stream error'),
    });
}

// Re-export Horizon namespace for use in other modules
import { Horizon } from '@stellar/stellar-sdk';
export { Horizon };
