import { z } from 'zod';

/** Input fields several tools share, so they're described to the model the same way. */

export const dateValueSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato YYYY-MM-DD.');

export const timeValueSchema = z.string().regex(/^\d{2}:\d{2}$/, 'Usa el formato HH:mm en 24 horas.');
