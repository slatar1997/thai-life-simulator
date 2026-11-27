import { createNewLife } from '../src/engine/core/index.ts';
import { TurnProcessor } from '../src/engine/core/index.ts';

interface SimulationResult {
  seed: number;
  finalAge: number;
  finalWealth: number;
  survived: boolean;
}

function runSingleLife(seed: number): SimulationResult {
  const state = createNewLife({
    lifeSeed: `seed_${seed}`,
    birthYearCE: 2000,
    mode: 'normal',
  });
  const processor = new TurnProcessor();
  let currentState = state;

  for (let i = 0; i < 80; i++) {
    const protagonist = currentState.people[currentState.protagonistId];
    if (!protagonist || !protagonist.isAlive) break;
    const res = processor.startAnnualTurn(currentState);
    if (!res.ok) break;
    currentState = res.state;
  }

  const finalProtagonist = currentState.people[currentState.protagonistId];
  return {
    seed,
    finalAge: finalProtagonist?.age ?? 0,
    finalWealth: currentState.finance.cashTHB,
    survived: finalProtagonist?.isAlive ?? false,
  };
}

async function main() {
  console.log('=== Starting 10,000-Life Simulation Runner (Milestone 6 F29) ===');
  const totalLives = 10000;
  let totalYears = 0;
  let totalWealth = 0;
  let survivors = 0;

  const startTime = Date.now();
  for (let i = 1; i <= totalLives; i++) {
    const res = runSingleLife(100000 + i);
    totalYears += res.finalAge;
    totalWealth += res.finalWealth;
    if (res.survived) survivors++;

    if (i % 2000 === 0) {
      console.log(`Progress: ${i}/${totalLives} lives simulated...`);
    }
  }
  const duration = Date.now() - startTime;

  console.log('=== 10,000-Life Simulation Results ===');
  console.log(`Total Lives: ${totalLives}`);
  console.log(`Average Final Age: ${(totalYears / totalLives).toFixed(2)} years`);
  console.log(`Average Final Wealth: ${(totalWealth / totalLives).toFixed(2)} THB`);
  console.log(`Survivors (Reached 80+ / Alive): ${survivors}`);
  console.log(`Execution Time: ${duration}ms`);
  console.log('SIMULATION RUN: SUCCESS');
}

main().catch((err) => {
  console.error('Simulation failed:', err);
  process.exit(1);
});
