import { PrismaClient } from '@prisma/client';
import { sorobanServer } from '../config/stellar';
import { logger } from '../config/logger';
import {
  FUNDING_POOL_CONTRACT_ID,
  PROJECT_REGISTRY_CONTRACT_ID,
} from '../config/stellar';

const prisma = new PrismaClient();
const POLL_INTERVAL_MS = 5_000;
const CONTRACT_IDS = [FUNDING_POOL_CONTRACT_ID, PROJECT_REGISTRY_CONTRACT_ID];

let latestLedger = 0;
let pollTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Fetch and index contract events from the latest ledger window.
 */
async function poll(): Promise<void> {
  try {
    const ledgerResponse = await sorobanServer.getLatestLedger();
    const currentLedger = ledgerResponse.sequence;

    if (currentLedger <= latestLedger) return;

    const startLedger = latestLedger === 0 ? currentLedger - 100 : latestLedger + 1;

    const eventsResponse = await sorobanServer.getEvents({
      startLedger,
      filters: [
        {
          type: 'contract',
          contractIds: CONTRACT_IDS.filter(Boolean),
        },
      ],
      limit: 100,
    });

    for (const event of eventsResponse.events) {
      await indexEvent(event);
    }

    latestLedger = currentLedger;
    logger.debug({ latestLedger, events: eventsResponse.events.length }, 'Indexed ledger');
  } catch (err) {
    logger.error({ err }, 'Indexer poll error');
  } finally {
    pollTimer = setTimeout(poll, POLL_INTERVAL_MS);
  }
}

async function indexEvent(event: {
  type: string;
  contractId: string;
  id: string;
  pagingToken: string;
  inSuccessfulContractCall: boolean;
  txHash: string;
  ledger: number;
  ledgerClosedAt: string;
  topic: unknown[];
  value: unknown;
}): Promise<void> {
  // Topic[0] is the event name as a Symbol scVal
  const topics = event.topic as Array<{ type: string; value: string }>;
  const eventName = topics[0]?.value;

  if (!['Funded', 'Withdrawn', 'Refunded'].includes(eventName)) return;

  // Topic[1] is the project_id Symbol
  const projectId = topics[1]?.value;
  if (!projectId) return;

  // Topic[2] is the funder/maintainer address (for Funded/Refunded)
  const actor = topics[2]?.value ?? null;

  // Value is the XLM amount as i128
  const amountXlm = BigInt((event.value as { value: string })?.value ?? 0);

  try {
    await prisma.fundingEvent.upsert({
      where: { id: event.id },
      update: {},
      create: {
        id: event.id,
        projectId,
        eventType: eventName,
        funder: actor,
        amountXlm,
        txHash: event.txHash,
        ledger: event.ledger,
        timestamp: new Date(event.ledgerClosedAt),
      },
    });
  } catch (err) {
    logger.warn({ err, eventId: event.id }, 'Failed to index event');
  }
}

export const indexerService = {
  start(): void {
    logger.info('Indexer started');
    void poll();
  },

  stop(): void {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
      logger.info('Indexer stopped');
    }
  },
};
