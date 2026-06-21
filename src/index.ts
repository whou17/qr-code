import { Router } from 'itty-router';
import type { ExecutionContext } from '@cloudflare/workers-types';
import { generateQR } from './qr';
import { createLink, getLink, incrementClick, getStats, type Env } from './shortlink';
import { isValidUrl, parseHexColor } from './utils';
import { renderHTML, type BrandConfig } from './html';

export { Env };

// Extend Request type for itty-router params
interface RequestWithParams extends Request {
  params?: Record<string, string>;
}

const router = Router();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function corsResponse(body: any, init?: ResponseInit): Response {
  const isJson = init?.headers && 'Content-Type' in (init.headers as Record<string, string>);
  return new Response(
    typeof body === 'string' && isJson ? body : JSON.stringify(body),
    {
      ...init,
      headers: {
        ...(init?.headers || {}),
        ...corsHeaders,
        'Content-Type': typeof body === 'string' && isJson
          ? (init.headers as Record<string, string>)['Content-Type']
          : 'application/json',
      },
    }
  );
}

// OPTIONS handler
router.options('*', () => new Response(null, { headers: corsHeaders }));

// GET / — Frontend SPA
router.get('/', (request: RequestWithParams, env: Env) => {
  const brand: BrandConfig = {
    title: env.SITE_TITLE || 'QR & Short Link · Cloudflare Worker',
    brand: env.BRAND_NAME || 'QR Tool',
    subtitle: env.BRAND_SUBTITLE || 'Cloudflare Workers',
  };
  return new Response(renderHTML(brand), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
});

// POST /api/qr — Generate QR code
router.post('/api/qr', async (request: RequestWithParams, env: Env) => {
  try {
    const body: any = await request.json();
    const url = body?.url?.trim();
    if (!url) {
      return corsResponse({ error: 'URL is required' }, { status: 400 });
    }
    if (!isValidUrl(url)) {
      return corsResponse({ error: 'Invalid URL' }, { status: 400 });
    }
    const dark = parseHexColor(body.dark) || '#000000';
    const light = parseHexColor(body.light) || '#FFFFFF';
    const size = Math.min(Math.max(parseInt(body.size || '300', 10), 100), 1000);

    const svg = await generateQR({ url, dark, light, size });
    return new Response(svg, {
      headers: { 'Content-Type': 'image/svg+xml', ...corsHeaders },
    });
  } catch {
    return corsResponse({ error: 'Invalid JSON body' }, { status: 400 });
  }
});

// GET /api/qr — Quick QR via query
router.get('/api/qr', async (request: RequestWithParams, env: Env) => {
  const url = new URL(request.url);
  const target = url.searchParams.get('url')?.trim();
  if (!target) {
    return corsResponse({ error: 'URL is required' }, { status: 400 });
  }
  if (!isValidUrl(target)) {
    return corsResponse({ error: 'Invalid URL' }, { status: 400 });
  }
  const dark = parseHexColor(url.searchParams.get('dark') || '') || '#000000';
  const light = parseHexColor(url.searchParams.get('light') || '') || '#FFFFFF';
  const size = Math.min(Math.max(parseInt(url.searchParams.get('size') || '300', 10), 100), 1000);

  const svg = await generateQR({ url: target, dark, light, size });
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml', ...corsHeaders },
  });
});

// POST /api/shorten — Create short link
router.post('/api/shorten', async (request: RequestWithParams, env: Env) => {
  try {
    const body: any = await request.json();
    const url = body?.url?.trim();
    const custom = body?.custom?.trim() || undefined;

    const result = await createLink(env, url, new URL(request.url).origin, custom);
    if (!result.ok) {
      const err = result as any;
      return corsResponse({ error: err.error }, { status: err.status });
    }
    return corsResponse(result.data, { status: 201 });
  } catch {
    return corsResponse({ error: 'Invalid JSON body' }, { status: 400 });
  }
});

// GET /s/:code — Redirect
router.get('/s/:code', async (request: RequestWithParams, env: Env) => {
  const code = request.params?.code;
  if (!code) {
    return corsResponse({ error: 'Code is required' }, { status: 400 });
  }
  const result = await getLink(env, code);
  if (!result.ok) {
    const err = result as any;
    return corsResponse({ error: err.error }, { status: err.status });
  }
  // Increment click counter (fire and forget)
  incrementClick(env, code).catch(() => {});
  return new Response(null, {
    status: 301,
    headers: { 'Location': result.data.url, ...corsHeaders },
  });
});

// GET /api/stats/:code — Link stats
router.get('/api/stats/:code', async (request: RequestWithParams, env: Env) => {
  const code = request.params?.code;
  if (!code) {
    return corsResponse({ error: 'Code is required' }, { status: 400 });
  }
  const result = await getStats(env, code);
  if (!result.ok) {
    const err = result as any;
    return corsResponse({ error: err.error }, { status: err.status });
  }
  return corsResponse(result.data);
});

// 404 fallback
router.all('*', () => corsResponse({ error: 'Not found' }, { status: 404 }));

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return router.fetch(request, env, ctx).catch((err: any) => {
      console.error(err);
      return corsResponse({ error: 'Internal server error' }, { status: 500 });
    });
  },
};
