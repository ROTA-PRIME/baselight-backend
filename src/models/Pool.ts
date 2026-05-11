export interface Pool {
  projectId: string;
  maintainer: string;
  goalXlm: bigint;
  raisedXlm: bigint;
  deadlineLedger: number;
  status: PoolStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type PoolStatus = 'Open' | 'GoalMet' | 'Expired';

export interface Funder {
  address: string;
  amountXlm: bigint;
  timestamp: Date;
}
