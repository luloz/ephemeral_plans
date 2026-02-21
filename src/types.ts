export type BlockType = 'priority' | 'other';

export interface TaskBlock {
  id: string;
  label: string;
  /** Duration in minutes (multiples of 15) */
  duration: number;
  type: BlockType;
  color: string;
}

export interface PlacedBlock extends TaskBlock {
  /** Start slot index (0 = 6:00 AM) */
  startSlot: number;
}

export interface AppState {
  phase: 'setup' | 'planner';
  tasks: TaskBlock[];
}
