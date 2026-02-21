import { useState } from 'react';
import './App.css';
import type { TaskBlock, PlacedBlock } from './types';
import SetupForm from './components/SetupForm';
import Planner from './components/Planner';

function App() {
  const [phase, setPhase] = useState<'setup' | 'planner'>('setup');
  const [unplacedTasks, setUnplacedTasks] = useState<TaskBlock[]>([]);
  const [placedBlocks, setPlacedBlocks] = useState<PlacedBlock[]>([]);

  const handleSetupComplete = (tasks: TaskBlock[]) => {
    setUnplacedTasks(tasks);
    setPlacedBlocks([]);
    setPhase('planner');
  };

  const handleBackToSetup = () => {
    setPhase('setup');
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Day Planner</h1>
        <p>Plan your day with intention. No account needed.</p>
      </header>
      {phase === 'setup' ? (
        <SetupForm onComplete={handleSetupComplete} />
      ) : (
        <Planner
          unplacedTasks={unplacedTasks}
          setUnplacedTasks={setUnplacedTasks}
          placedBlocks={placedBlocks}
          setPlacedBlocks={setPlacedBlocks}
          onBack={handleBackToSetup}
        />
      )}
    </div>
  );
}

export default App;
