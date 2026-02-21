export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 22; // 10 PM
export const SLOT_MINUTES = 15;
export const TOTAL_SLOTS = ((DAY_END_HOUR - DAY_START_HOUR) * 60) / SLOT_MINUTES; // 64 slots
export const SLOT_HEIGHT = 20; // px per 15-min slot

export const PRIORITY_COLORS = ['#4F86F7', '#FF6B6B', '#51C490'];
export const OTHER_COLORS = ['#A78BFA', '#F59E0B', '#EC4899', '#14B8A6', '#8B5CF6', '#F97316'];

export function slotToTime(slot: number): string {
  const totalMinutes = DAY_START_HOUR * 60 + slot * SLOT_MINUTES;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
}
