import { useState } from 'react';
import type { TaskBlock } from '../types';
import { PRIORITY_COLORS, OTHER_COLORS } from '../constants';
import { nanoid } from 'nanoid';
import './SetupForm.css';

interface TaskInput {
  id: string;
  label: string;
  hours: number;
  minutes: number;
}

interface Props {
  onComplete: (tasks: TaskBlock[]) => void;
}

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240];

function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function emptyTask(): TaskInput {
  return { id: nanoid(), label: '', hours: 0, minutes: 30 };
}

export default function SetupForm({ onComplete }: Props) {
  const [priorities, setPriorities] = useState<TaskInput[]>([emptyTask()]);
  const [others, setOthers] = useState<TaskInput[]>([]);

  const addPriority = () => {
    if (priorities.length < 3) {
      setPriorities([...priorities, emptyTask()]);
    }
  };

  const removePriority = (id: string) => {
    setPriorities(priorities.filter((t) => t.id !== id));
  };

  const updatePriority = (id: string, field: keyof TaskInput, value: string | number) => {
    setPriorities(priorities.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const addOther = () => {
    setOthers([...others, emptyTask()]);
  };

  const removeOther = (id: string) => {
    setOthers(others.filter((t) => t.id !== id));
  };

  const updateOther = (id: string, field: keyof TaskInput, value: string | number) => {
    setOthers(others.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const handleSubmit = () => {
    const validPriorities = priorities.filter((t) => t.label.trim());
    if (validPriorities.length === 0) return;

    let colorIdx = 0;
    const tasks: TaskBlock[] = [];

    for (const p of validPriorities) {
      const duration = p.hours * 60 + p.minutes;
      if (duration < 15) continue;
      tasks.push({
        id: p.id,
        label: p.label.trim(),
        duration: Math.round(duration / 15) * 15,
        type: 'priority',
        color: PRIORITY_COLORS[colorIdx % PRIORITY_COLORS.length],
      });
      colorIdx++;
    }

    let otherColorIdx = 0;
    for (const o of others) {
      if (!o.label.trim()) continue;
      const duration = o.hours * 60 + o.minutes;
      if (duration < 15) continue;
      tasks.push({
        id: o.id,
        label: o.label.trim(),
        duration: Math.round(duration / 15) * 15,
        type: 'other',
        color: OTHER_COLORS[otherColorIdx % OTHER_COLORS.length],
      });
      otherColorIdx++;
    }

    onComplete(tasks);
  };

  const hasPriority = priorities.some((t) => t.label.trim());

  return (
    <div className="setup">
      <div className="setup-card">
        <section className="setup-section">
          <h2>What are your most important tasks today?</h2>
          <p className="setup-hint">Choose 1 to 3 tasks you must accomplish.</p>

          <div className="task-list">
            {priorities.map((task, i) => (
              <div className="task-row" key={task.id}>
                <span className="task-number" style={{ background: PRIORITY_COLORS[i] }}>
                  {i + 1}
                </span>
                <input
                  className="task-input"
                  type="text"
                  placeholder={`Priority task ${i + 1}`}
                  value={task.label}
                  onChange={(e) => updatePriority(task.id, 'label', e.target.value)}
                  autoFocus={i === 0}
                />
                <div className="duration-group">
                  <select
                    value={task.hours * 60 + task.minutes}
                    onChange={(e) => {
                      const total = Number(e.target.value);
                      updatePriority(task.id, 'hours', Math.floor(total / 60));
                      updatePriority(task.id, 'minutes', total % 60);
                    }}
                    className="duration-select"
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {formatDuration(d)}
                      </option>
                    ))}
                  </select>
                </div>
                {priorities.length > 1 && (
                  <button className="btn-remove" onClick={() => removePriority(task.id)}>
                    &times;
                  </button>
                )}
              </div>
            ))}
          </div>

          {priorities.length < 3 && (
            <button className="btn-add" onClick={addPriority}>
              + Add priority task
            </button>
          )}
        </section>

        <section className="setup-section">
          <h2>Other commitments</h2>
          <p className="setup-hint">Meetings, lunch, breaks, errands — anything that takes up time.</p>

          <div className="task-list">
            {others.map((task, i) => (
              <div className="task-row" key={task.id}>
                <span className="task-dot" style={{ background: OTHER_COLORS[i % OTHER_COLORS.length] }} />
                <input
                  className="task-input"
                  type="text"
                  placeholder="e.g. Team standup, Lunch"
                  value={task.label}
                  onChange={(e) => updateOther(task.id, 'label', e.target.value)}
                />
                <div className="duration-group">
                  <select
                    value={task.hours * 60 + task.minutes}
                    onChange={(e) => {
                      const total = Number(e.target.value);
                      updateOther(task.id, 'hours', Math.floor(total / 60));
                      updateOther(task.id, 'minutes', total % 60);
                    }}
                    className="duration-select"
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {formatDuration(d)}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn-remove" onClick={() => removeOther(task.id)}>
                  &times;
                </button>
              </div>
            ))}
          </div>

          <button className="btn-add" onClick={addOther}>
            + Add commitment
          </button>
        </section>

        <button className="btn-primary" disabled={!hasPriority} onClick={handleSubmit}>
          Plan my day
        </button>
      </div>
    </div>
  );
}
