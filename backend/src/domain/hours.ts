import { z } from 'zod';
import type { Hours } from '../types.ts';
import { minutesOfDay } from './watched.ts';

export const hoursSchema = z
  .tuple([z.number().int().min(0).max(23), z.number().int().min(1).max(24)])
  .refine(([from, to]) => from < to, 'hours must be in order');

export const inHours = (time: string, [from, to]: Hours) => minutesOfDay(time) >= from * 60 && minutesOfDay(time) < to * 60;

/**
 * The single departure time everything older than rough hours goes by. The one they had stays
 * when it fits the hours, otherwise it's the middle of them.
 */
export function timeWithin(time: string | undefined, hours: Hours): string;
export function timeWithin(time: string | undefined, hours: Hours | undefined): string | undefined;
export function timeWithin(time: string | undefined, hours: Hours | undefined): string | undefined {
  if (!hours || (time && inHours(time, hours))) return time;
  const mid = (hours[0] + hours[1]) * 30;
  return `${String(Math.floor(mid / 60)).padStart(2, '0')}:${String(mid % 60).padStart(2, '0')}`;
}
