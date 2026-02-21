import { useState, useRef, useCallback } from 'react';
import type { TaskBlock, PlacedBlock } from '../types';
import { TOTAL_SLOTS, SLOT_HEIGHT, SLOT_MINUTES, DAY_START_HOUR, slotToTime } from '../constants';
import './Planner.css';

interface Props {
  unplacedTasks: TaskBlock[];
  setUnplacedTasks: React.Dispatch<React.SetStateAction<TaskBlock[]>>;
  placedBlocks: PlacedBlock[];
  setPlacedBlocks: React.Dispatch<React.SetStateAction<PlacedBlock[]>>;
  onBack: () => void;
}

function slotsForDuration(duration: number): number {
  return Math.max(1, Math.round(duration / SLOT_MINUTES));
}

function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function hasOverlap(
  blocks: PlacedBlock[],
  startSlot: number,
  slotCount: number,
  excludeId?: string
): boolean {
  const endSlot = startSlot + slotCount;
  return blocks.some((b) => {
    if (b.id === excludeId) return false;
    const bEnd = b.startSlot + slotsForDuration(b.duration);
    return startSlot < bEnd && endSlot > b.startSlot;
  });
}

export default function Planner({
  unplacedTasks,
  setUnplacedTasks,
  placedBlocks,
  setPlacedBlocks,
  onBack,
}: Props) {
  const calendarRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    taskId: string;
    source: 'sidebar' | 'calendar';
    offsetSlots: number;
  } | null>(null);
  const [ghostSlot, setGhostSlot] = useState<number | null>(null);
  const [resizeState, setResizeState] = useState<{
    blockId: string;
    startY: number;
    originalDuration: number;
  } | null>(null);

  const getSlotFromY = useCallback(
    (clientY: number): number => {
      if (!calendarRef.current) return 0;
      const rect = calendarRef.current.getBoundingClientRect();
      const y = clientY - rect.top + calendarRef.current.scrollTop;
      const slot = Math.floor(y / SLOT_HEIGHT);
      return Math.max(0, Math.min(slot, TOTAL_SLOTS - 1));
    },
    []
  );

  // --- Sidebar drag handlers ---
  const handleSidebarDragStart = (taskId: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setDragState({ taskId, source: 'sidebar', offsetSlots: 0 });
  };

  // --- Calendar block drag handlers ---
  const handleBlockDragStart =
    (blockId: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const block = placedBlocks.find((b) => b.id === blockId);
      if (!block) return;
      const slot = getSlotFromY(e.clientY);
      const offsetSlots = slot - block.startSlot;
      setDragState({ taskId: blockId, source: 'calendar', offsetSlots });
      setGhostSlot(block.startSlot);
    };

  // --- Resize handlers ---
  const handleResizeStart =
    (blockId: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const block = placedBlocks.find((b) => b.id === blockId);
      if (!block) return;
      setResizeState({
        blockId,
        startY: e.clientY,
        originalDuration: block.duration,
      });
    };

  // --- Global mouse move / up ---
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragState) {
        const slot = getSlotFromY(e.clientY);
        const targetSlot = Math.max(0, slot - dragState.offsetSlots);
        setGhostSlot(targetSlot);
      }
      if (resizeState) {
        const dy = e.clientY - resizeState.startY;
        const deltaSlots = Math.round(dy / SLOT_HEIGHT);
        const newDuration = Math.max(
          SLOT_MINUTES,
          resizeState.originalDuration + deltaSlots * SLOT_MINUTES
        );
        setPlacedBlocks((prev) =>
          prev.map((b) => (b.id === resizeState.blockId ? { ...b, duration: newDuration } : b))
        );
      }
    },
    [dragState, resizeState, getSlotFromY, setPlacedBlocks]
  );

  const handleMouseUp = useCallback(() => {
    if (dragState && ghostSlot !== null) {
      const task =
        dragState.source === 'sidebar'
          ? unplacedTasks.find((t) => t.id === dragState.taskId)
          : placedBlocks.find((b) => b.id === dragState.taskId);

      if (task) {
        const slotCount = slotsForDuration(task.duration);
        const clampedSlot = Math.min(ghostSlot, TOTAL_SLOTS - slotCount);
        const finalSlot = Math.max(0, clampedSlot);

        if (!hasOverlap(placedBlocks, finalSlot, slotCount, task.id)) {
          if (dragState.source === 'sidebar') {
            setUnplacedTasks((prev) => prev.filter((t) => t.id !== task.id));
            setPlacedBlocks((prev) => [...prev, { ...task, startSlot: finalSlot }]);
          } else {
            setPlacedBlocks((prev) =>
              prev.map((b) => (b.id === task.id ? { ...b, startSlot: finalSlot } : b))
            );
          }
        }
      }
    }
    setDragState(null);
    setGhostSlot(null);
    setResizeState(null);
  }, [dragState, ghostSlot, unplacedTasks, placedBlocks, setUnplacedTasks, setPlacedBlocks]);

  // --- Remove from calendar back to sidebar ---
  const handleRemoveBlock = (blockId: string) => {
    const block = placedBlocks.find((b) => b.id === blockId);
    if (!block) return;
    const { startSlot: _, ...task } = block;
    setPlacedBlocks((prev) => prev.filter((b) => b.id !== blockId));
    setUnplacedTasks((prev) => [...prev, task]);
  };

  // --- Click on empty calendar slot to place first unplaced task ---
  const handleSlotClick = (slot: number) => {
    if (unplacedTasks.length === 0) return;
    const task = unplacedTasks[0];
    const slotCount = slotsForDuration(task.duration);
    if (slot + slotCount > TOTAL_SLOTS) return;
    if (hasOverlap(placedBlocks, slot, slotCount)) return;

    setUnplacedTasks((prev) => prev.slice(1));
    setPlacedBlocks((prev) => [...prev, { ...task, startSlot: slot }]);
  };

  // --- Build hour labels ---
  const hourLabels: { hour: number; label: string; slot: number }[] = [];
  for (let h = DAY_START_HOUR; h <= 22; h++) {
    const slot = ((h - DAY_START_HOUR) * 60) / SLOT_MINUTES;
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
    hourLabels.push({ hour: h, label: `${displayH} ${period}`, slot });
  }

  // Dragged task for ghost preview
  const draggedTask =
    dragState
      ? dragState.source === 'sidebar'
        ? unplacedTasks.find((t) => t.id === dragState.taskId)
        : placedBlocks.find((b) => b.id === dragState.taskId)
      : null;

  return (
    <div
      className="planner"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Sidebar */}
      <aside className="planner-sidebar">
        <button className="btn-back" onClick={onBack}>
          &larr; Edit tasks
        </button>

        <h3>Tasks</h3>
        {unplacedTasks.length === 0 && placedBlocks.length > 0 && (
          <p className="sidebar-empty">All tasks placed! Drag to rearrange.</p>
        )}
        <div className="sidebar-tasks">
          {unplacedTasks.map((task) => (
            <div
              key={task.id}
              className={`sidebar-block ${dragState?.taskId === task.id ? 'dragging' : ''}`}
              style={{ borderLeftColor: task.color }}
              onMouseDown={handleSidebarDragStart(task.id)}
            >
              <span className="sidebar-block-label">{task.label}</span>
              <span className="sidebar-block-duration">{formatDuration(task.duration)}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* Calendar */}
      <div className="calendar-wrapper">
        <div className="calendar" ref={calendarRef}>
          {/* Time gutter */}
          <div className="calendar-gutter">
            {hourLabels.map((h) => (
              <div
                key={h.hour}
                className="gutter-label"
                style={{ top: h.slot * SLOT_HEIGHT }}
              >
                {h.label}
              </div>
            ))}
          </div>

          {/* Slots area */}
          <div
            className="calendar-slots"
            style={{ height: TOTAL_SLOTS * SLOT_HEIGHT }}
          >
            {/* Grid lines */}
            {hourLabels.map((h) => (
              <div
                key={h.hour}
                className="hour-line"
                style={{ top: h.slot * SLOT_HEIGHT }}
              />
            ))}

            {/* Clickable slot overlays */}
            {Array.from({ length: TOTAL_SLOTS }, (_, i) => (
              <div
                key={i}
                className="slot-target"
                style={{ top: i * SLOT_HEIGHT, height: SLOT_HEIGHT }}
                onClick={() => handleSlotClick(i)}
              />
            ))}

            {/* Placed blocks */}
            {placedBlocks.map((block) => {
              const slotCount = slotsForDuration(block.duration);
              return (
                <div
                  key={block.id}
                  className={`calendar-block ${dragState?.taskId === block.id ? 'dragging' : ''}`}
                  style={{
                    top: block.startSlot * SLOT_HEIGHT,
                    height: slotCount * SLOT_HEIGHT,
                    backgroundColor: block.color,
                  }}
                  onMouseDown={handleBlockDragStart(block.id)}
                >
                  <div className="calendar-block-content">
                    <span className="calendar-block-label">{block.label}</span>
                    <span className="calendar-block-time">
                      {slotToTime(block.startSlot)} &ndash;{' '}
                      {slotToTime(block.startSlot + slotCount)}
                    </span>
                  </div>
                  <button
                    className="calendar-block-remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveBlock(block.id);
                    }}
                  >
                    &times;
                  </button>
                  <div
                    className="resize-handle"
                    onMouseDown={handleResizeStart(block.id)}
                  />
                </div>
              );
            })}

            {/* Ghost preview while dragging */}
            {dragState && ghostSlot !== null && draggedTask && (
              <div
                className="calendar-block ghost"
                style={{
                  top: Math.max(0, ghostSlot) * SLOT_HEIGHT,
                  height: slotsForDuration(draggedTask.duration) * SLOT_HEIGHT,
                  backgroundColor: draggedTask.color,
                }}
              >
                <div className="calendar-block-content">
                  <span className="calendar-block-label">{draggedTask.label}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
