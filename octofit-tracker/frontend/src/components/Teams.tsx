import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((result) => active && setTeams(result.teams))
      .catch((failure: unknown) => active && setError(failure instanceof Error ? failure.message : 'Unable to load teams'));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members." loading={teams === null && !error}>
      {error ? <p role="alert">Unable to load teams: {error}</p> : null}
      {!error && teams?.length === 0 ? <p>No teams available.</p> : null}
      {!error && teams?.length ? (
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={`${team.name}-${index}`}>
              <strong>{team.name}</strong>{team.mascot ? ` - ${team.mascot}` : ''}
              {team.members?.length ? ` (${team.members.join(', ')})` : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </CapabilityCard>
  );
}
