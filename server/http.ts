import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny, type z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

export const notFound = (what = 'Not found') => new HttpError(404, what);

/** Parse a request body with a shared zod schema, turning issues into a 400 with per-field messages. */
export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw validationError(r.error);
}

export function validationError(e: ZodError) {
  const fields: Record<string, string> = {};
  for (const i of e.issues) { const k = i.path.join('.') || '_'; if (!fields[k]) fields[k] = i.message; }
  return new HttpError(400, Object.values(fields)[0] ?? 'Invalid request.', fields);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, fields: err.fields });
  if (err instanceof ZodError) { const v = validationError(err); return res.status(400).json({ error: v.message, fields: v.fields }); }
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Malformed JSON body.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}

/** Integer query parameter with bounds. */
export const intParam = (v: unknown, def: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : def;
};
export const strParam = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Express 4 does not catch rejected promises: route async handlers through this. */
export const ah = <Q extends Request>(fn: (req: Q, res: Response, next: NextFunction) => unknown) =>
  (req: Q, res: Response, next: NextFunction) => { Promise.resolve(fn(req, res, next)).catch(next); };
