export interface Project {
  id: string;
  maintainer: string;
  name: string;
  repoUrl: string;
  verified: boolean;
  createdLedger: number;
  createdAt: Date;
}

export interface ProjectWithPool extends Project {
  pool: PoolStats | null;
}

export interface PoolStats {
  goalXlm: bigint;
  raisedXlm: bigint;
  deadlineLedger: number;
  status: PoolStatus;
}

export type PoolStatus = 'Open' | 'GoalMet' | 'Expired';
