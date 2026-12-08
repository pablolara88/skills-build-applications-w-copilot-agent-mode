import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Suggestion = { title: string; reason: string; focus?: string; minutes?: number };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const email = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${email}`)
      .then((result) => active && setSuggestions(result.suggestions))
      .catch((failure: unknown) => active && setError(failure instanceof Error ? failure.message : 'Unable to load workout suggestions'));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns." loading={suggestions === null && !error}>
      {error ? <p role="alert">Unable to load workout suggestions: {error}</p> : null}
      {!error && suggestions?.length === 0 ? <p>No workout suggestions available.</p> : null}
      {!error && suggestions?.length ? (
        <ul className="list-group">
          {suggestions.map((suggestion, index) => (
            <li className="list-group-item" key={`${suggestion.title}-${index}`}>
              <strong>{suggestion.title}</strong>
              {suggestion.reason ? <p className="mb-0">{suggestion.reason}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </CapabilityCard>
  );
}
