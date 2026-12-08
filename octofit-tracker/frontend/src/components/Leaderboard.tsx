import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((result) => active && setLeaderboard(result.leaderboard))
      .catch((failure: unknown) => active && setError(failure instanceof Error ? failure.message : 'Unable to load leaderboard'));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals." loading={leaderboard === null && !error}>
      {error ? <p role="alert">Unable to load leaderboard: {error}</p> : null}
      {!error && leaderboard?.length === 0 ? <p>No leaderboard rankings or scores available.</p> : null}
      {!error && leaderboard?.length ? (
        <ol className="list-group list-group-numbered">
          {leaderboard.map((entry) => (
            <li className="list-group-item d-flex justify-content-between" key={`${entry.teamName}-${entry.rank}`}>
              <span>{entry.teamName}</span><strong>{entry.totalPoints} points</strong>
            </li>
          ))}
        </ol>
      ) : null}
    </CapabilityCard>
  );
}
