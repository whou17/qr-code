const BASE_URL = process.env.BASE_URL || 'http://localhost:8787';
let pass = 0;
let fail = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    pass++;
  } catch (e) {
    console.log(`  ✗ ${name}: ${e.message}`);
    fail++;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

async function main() {
  console.log(`\nSmoke Testing: ${BASE_URL}\n`);

  // 1. GET / returns 200 HTML
  await test('GET / returns 200 with HTML', async () => {
    const res = await fetch(BASE_URL + '/');
    assert(res.status === 200, `status ${res.status}`);
    const text = await res.text();
    assert(text.includes('二维码'), 'should contain Chinese title');
    assert(text.includes('QR Tool'), 'should contain branding');
  });

  // 2. POST /api/qr with URL returns SVG
  await test('POST /api/qr with URL returns SVG', async () => {
    const res = await fetch(BASE_URL + '/api/qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com' }),
    });
    assert(res.status === 200, `status ${res.status}`);
    const text = await res.text();
    assert(text.startsWith('<svg'), 'should start with <svg');
  });

  // 3. POST /api/qr without URL returns 400
  await test('POST /api/qr without URL returns 400', async () => {
    const res = await fetch(BASE_URL + '/api/qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert(res.status === 400, `status ${res.status}`);
    const json = await res.json();
    assert(json.error, 'should have error field');
  });

  // 4. GET /api/qr?url=xxx returns SVG
  await test('GET /api/qr?url=xxx returns SVG', async () => {
    const res = await fetch(BASE_URL + '/api/qr?url=https://example.com');
    assert(res.status === 200, `status ${res.status}`);
    const text = await res.text();
    assert(text.startsWith('<svg'), 'should start with <svg');
  });

  // 5. POST /api/shorten returns short URL with code
  let code1;
  await test('POST /api/shorten returns short URL with 6-char code', async () => {
    const res = await fetch(BASE_URL + '/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com' }),
    });
    assert(res.status === 201, `status ${res.status}`);
    const json = await res.json();
    assert(json.short, 'should have short field');
    assert(json.code, 'should have code field');
    assert(json.code.length === 6, `code should be 6 chars, got ${json.code.length}`);
    code1 = json.code;
  });

  // 6. Same URL twice → different codes
  await test('Same URL twice → different codes', async () => {
    const res = await fetch(BASE_URL + '/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://example.com' }),
    });
    assert(res.status === 201, `status ${res.status}`);
    const json = await res.json();
    assert(json.code !== code1, `codes should differ: ${json.code} vs ${code1}`);
  });

  // 7. Custom alias works
  let customCode;
  await test('Custom alias works', async () => {
    const res = await fetch(BASE_URL + '/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://test.com', custom: 'gaokaoTest' }),
    });
    assert(res.status === 201, `status ${res.status}`);
    const json = await res.json();
    assert(json.code === 'gaokaoTest', `code should be 'gaokaoTest', got '${json.code}'`);
    assert(json.short.includes('/s/gaokaoTest'), `short should end with /s/gaokaoTest`);
    customCode = json.code;
  });

  // 8. Duplicate custom → 400
  await test('Duplicate custom → 400', async () => {
    const res = await fetch(BASE_URL + '/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://test2.com', custom: 'gaokaoTest' }),
    });
    assert(res.status === 400, `status ${res.status}`);
    const json = await res.json();
    assert(json.error, 'should have error field');
  });

  // 9. GET /s/:code → 301
  await test('GET /s/:code → 301', async () => {
    const res = await fetch(BASE_URL + '/s/' + customCode, { redirect: 'manual' });
    assert(res.status === 301, `status ${res.status}`);
    const loc = res.headers.get('location');
    assert(loc === 'https://test.com', `location: ${loc}`);
  });

  // 10. GET /s/nonexistent → 404
  await test('GET /s/nonexistent → 404', async () => {
    const res = await fetch(BASE_URL + '/s/nonexistent123');
    assert(res.status === 404, `status ${res.status}`);
    const json = await res.json();
    assert(json.error, 'should have error field');
  });

  // 11. GET /api/stats/:code returns clicks
  await test('GET /api/stats/:code returns clicks', async () => {
    const res = await fetch(BASE_URL + '/api/stats/' + customCode);
    assert(res.status === 200, `status ${res.status}`);
    const json = await res.json();
    assert(json.code === 'gaokaoTest', `code: ${json.code}`);
    assert(json.url === 'https://test.com', `url: ${json.url}`);
    assert(typeof json.clicks === 'number', `clicks: ${json.clicks}`);
    assert(json.created_at, 'should have created_at');
  });

  console.log(`\n${pass}/${pass+fail} tests passed${fail ? `, ${fail} failed` : ''}\n`);
  process.exit(fail ? 1 : 0);
}

main().catch(e => {
  console.error('Fatal:', e.message);
  process.exit(1);
});
