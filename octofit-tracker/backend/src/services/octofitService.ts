import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  const body = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (!isObjectId(body.userId) || !isObjectId(body.teamId)) {
    throw httpError(400, 'Valid userId and teamId are required');
  }
  if (typeof body.type !== 'string' || !body.type.trim()) {
    throw httpError(400, 'Activity type is required');
  }
  if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes) || body.minutes < 1) {
    throw httpError(400, 'Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([
    User.findById(body.userId).lean(),
    Team.findById(body.teamId).lean(),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: body.type.trim(),
    minutes: body.minutes,
    points: body.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  const body = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw httpError(400, 'Team name is required');
  }
  if (typeof body.mascot !== 'string' || !body.mascot.trim()) {
    throw httpError(400, 'Team mascot is required');
  }

  const memberIds = Array.isArray(body.members) ? body.members : [];
  if (memberIds.some((member) => !isObjectId(member))) {
    throw httpError(400, 'All team members must be valid user IDs');
  }
  if (memberIds.length) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }

  return Team.create({
    name: body.name.trim(),
    mascot: body.mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const [teams, activities] = await Promise.all([
    Team.find().lean(),
    Activity.find().lean(),
  ]);
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recent = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(1).lean();
  const activityType = recent[0]?.type?.toLowerCase();
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    walk: 'mobility',
    strength: 'strength',
  };
  const desiredFocus = (activityType && activityFocus[activityType]) || user.fitnessGoal;

  const workouts = await Workout.find().lean();
  const matching = workouts.filter((workout) => workout.focus === desiredFocus);
  const ordered = matching.length ? [...matching, ...workouts.filter((workout) => workout.focus !== desiredFocus)] : workouts;
  if (!ordered.length) return [];

  const reason = activityType
    ? `Recent ${activityType} activity suggests ${desiredFocus} training.`
    : `Your fitness goal is ${desiredFocus}, so this workout matches your goal.`;
  return ordered.map((workout) => ({ ...workout, reason }));
}

export { User };
