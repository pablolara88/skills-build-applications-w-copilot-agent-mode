import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((result) => active && setActivities(result.activities))
      .catch((failure: unknown) => active && setError(failure instanceof Error ? failure.message : 'Unable to load activities'));
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points." loading={activities === null && !error}>
      {error ? <p role="alert">Unable to load activities: {error}</p> : null}
      {!error && activities?.length === 0 ? <p>No activities recorded.</p> : null}
      {!error && activities?.length ? (
        <ul className="list-group">
          {activities.map((activity, index) => (
            <li className="list-group-item" key={`${activity.type}-${index}`}>
              {activity.type} - {activity.minutes} minutes - {activity.points} points
            </li>
          ))}
        </ul>
      ) : null}
    </CapabilityCard>
  );
}
