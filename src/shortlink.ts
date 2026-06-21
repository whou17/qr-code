import { generateCode, isValidUrl, isValidCustomAlias } from './utils';
import type { KVNamespace } from '@cloudflare/workers-types';

export interface Env {
  QR_LINKS: KVNamespace;
  SITE_TITLE?: string;
  BRAND_NAME?: string;
  BRAND_SUBTITLE?: string;
}

export interface LinkData {
  url: string;
  created_at: string;
  clicks: number;
}

export interface CreateLinkResult {
  short: string;
  code: string;
}

export interface LinkError {
  error: string;
  status: number;
}

type LinkResult<T> = { ok: true; data: T } | { ok: false } & LinkError;

export async function createLink(
  env: Env,
  url: string,
  baseUrl: string,
  custom?: string
): Promise<LinkResult<CreateLinkResult>> {
  if (!url) {
    return { ok: false, error: 'URL is required', status: 400 } as any;
  }
  if (!isValidUrl(url)) {
    return { ok: false, error: 'Invalid URL (must start with http:// or https://)', status: 400 } as any;
  }

  let code: string;
  if (custom) {
    if (!isValidCustomAlias(custom)) {
      return { ok: false, error: 'Custom alias must be 6-32 alphanumeric characters', status: 400 } as any;
    }
    const existing = await env.QR_LINKS.get(`link:${custom}`);
    if (existing) {
      return { ok: false, error: 'Code already exists', status: 400 } as any;
    }
    code = custom;
  } else {
    let attempts = 0;
    code = generateCode();
    while (await env.QR_LINKS.get(`link:${code}`)) {
      if (++attempts >= 3) {
        return { ok: false, error: 'Could not generate unique code, try again', status: 500 } as any;
      }
      code = generateCode();
    }
  }

  const data: LinkData = {
    url,
    created_at: new Date().toISOString(),
    clicks: 0,
  };

  await env.QR_LINKS.put(`link:${code}`, JSON.stringify(data));
  await env.QR_LINKS.put(`click:${code}`, '0');

  return {
    ok: true,
    data: {
      short: `${baseUrl}/s/${code}`,
      code,
    },
  };
}

export async function getLink(
  env: Env,
  code: string
): Promise<LinkResult<LinkData>> {
  const raw = await env.QR_LINKS.get(`link:${code}`);
  if (!raw) {
    return { ok: false, error: 'Link not found', status: 404 } as any;
  }
  return { ok: true, data: JSON.parse(raw) as LinkData };
}

export async function incrementClick(env: Env, code: string): Promise<void> {
  const current = await env.QR_LINKS.get(`click:${code}`);
  const next = (parseInt(current || '0', 10) + 1).toString();
  await env.QR_LINKS.put(`click:${code}`, next);
  const raw = await env.QR_LINKS.get(`link:${code}`);
  if (raw) {
    const data: LinkData = JSON.parse(raw);
    data.clicks = parseInt(next, 10);
    await env.QR_LINKS.put(`link:${code}`, JSON.stringify(data));
  }
}

export async function getStats(
  env: Env,
  code: string
): Promise<LinkResult<{ code: string; url: string; clicks: number; created_at: string }>> {
  const raw = await env.QR_LINKS.get(`link:${code}`);
  if (!raw) {
    return { ok: false, error: 'Link not found', status: 404 } as any;
  }
  const data: LinkData = JSON.parse(raw);
  return {
    ok: true,
    data: {
      code,
      url: data.url,
      clicks: data.clicks,
      created_at: data.created_at,
    },
  };
}

// Helper to extract error from a failed result
export function getError(res: LinkResult<any>): LinkError {
  return res as any;
}
