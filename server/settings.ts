import { Router } from 'express';
import { DEFAULT_SETTINGS } from '../src/constants/store';
import type { SettingsInput } from '../src/features/admin/schemas';
import type { StoreSettings } from '../src/types';
import type { DB } from './db';
import { notFound } from './http';

/** One row (id = 1): the editable fields as JSON, plus the logo kept apart so the settings payload stays small. */
interface Row { data: string; logo: string | null; logo_version: string | null; updated_at: string }

const read = (db: DB) => db.prepare('SELECT data, logo, logo_version, updated_at FROM settings WHERE id = 1').get() as Row | undefined;

export function getSettings(db: DB): StoreSettings {
  const row = read(db);
  let saved: Partial<StoreSettings> = {};
  try { saved = row ? JSON.parse(row.data) : {}; } catch { /* fall back to defaults */ }
  const s: StoreSettings = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof StoreSettings)[]) {
    if (k !== 'logoUrl' && k !== 'updatedAt' && typeof saved[k] === 'string') (s as unknown as Record<string, string>)[k] = saved[k] as string;
  }
  s.logoUrl = row?.logo ? `/api/settings/logo?v=${row.logo_version}` : DEFAULT_SETTINGS.logoUrl;
  s.updatedAt = row?.updated_at;
  return s;
}

export function saveSettings(db: DB, input: SettingsInput): StoreSettings {
  const { logo, ...fields } = input;
  const prev = read(db);
  const now = new Date().toISOString();
  const keepLogo = logo === undefined;
  db.prepare(`INSERT INTO settings (id, data, logo, logo_version, updated_at) VALUES (1, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, logo = excluded.logo, logo_version = excluded.logo_version, updated_at = excluded.updated_at`)
    .run(JSON.stringify(fields), keepLogo ? prev?.logo ?? null : logo || null, keepLogo ? prev?.logo_version ?? null : logo ? Date.now().toString(36) : null, now);
  return getSettings(db);
}

export function settingsRoutes(db: DB) {
  const r = Router();
  r.get('/settings', (_req, res) => { res.set('Cache-Control', 'no-cache').json({ settings: getSettings(db) }); });

  /** The logo as a real image, so it also works in emails and as an <img> without bloating /settings. */
  r.get('/settings/logo', (_req, res) => {
    const m = read(db)?.logo?.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
    if (!m) throw notFound('No logo uploaded.');
    res.set({
      'Content-Type': m[1],
      'Cache-Control': 'public, max-age=31536000, immutable', // the URL carries a version, so it changes on upload
      'Cross-Origin-Resource-Policy': 'cross-origin', // let webmail show it
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", // SVGs can't run script
    }).send(Buffer.from(m[2], 'base64'));
  });
  return r;
}
