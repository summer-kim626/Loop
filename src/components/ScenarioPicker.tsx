import { SCENARIOS, type ScenarioId } from '../data/scenarios';

export function ScenarioPicker({ onPick }: { onPick: (id: ScenarioId) => void }) {
  return (
    <div className="stack">
      {SCENARIOS.map((s) => (
        <button key={s.id} type="button" className="decision" onClick={() => onPick(s.id)}>
          <span>{s.label}</span>
          <span className="muted small">{s.description}</span>
        </button>
      ))}
    </div>
  );
}
