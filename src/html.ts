// 🔧 Branding configuration — customize these for your own deployment
export interface BrandConfig {
  title: string;       // Browser tab title
  brand: string;       // Nav & footer brand text
  subtitle: string;    // Footer subtitle
}

const DEFAULT_BRAND: BrandConfig = {
  title: 'QR & Short Link · Cloudflare Worker',
  brand: 'QR Tool',
  subtitle: 'Cloudflare Workers',
};

export function renderHTML(brand: BrandConfig = DEFAULT_BRAND): string {
  const { title, brand: brandName, subtitle } = brand;
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, "PingFang SC", "SF Pro Display", "Helvetica Neue", sans-serif;
    background: #0a0a0f; color: #e0e0e0; min-height: 100vh; display: flex; flex-direction: column;
  }
  nav {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 24px; background: rgba(255,255,255,0.02);
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  nav .brand { display: flex; align-items: center; gap: 10px; font-size: 18px; font-weight: 600; }
  nav .brand .dot {
    width: 10px; height: 10px; border-radius: 50%;
    background: linear-gradient(135deg, #4f8cff, #34d399);
    box-shadow: 0 0 12px rgba(79,140,255,0.4);
  }
  nav .links { display: flex; gap: 20px; font-size: 14px; color: #888; }
  nav .links a { color: #888; text-decoration: none; transition: color .2s; }
  nav .links a:hover { color: #4f8cff; }

  .container { max-width: 640px; margin: 40px auto; padding: 0 20px; flex: 1; }

  .tabs { display: flex; gap: 8px; margin-bottom: 24px; }
  .tab-btn {
    flex: 1; padding: 12px 20px; border: 1px solid rgba(255,255,255,0.1);
    border-radius: 100px; background: transparent; color: #888;
    font-size: 15px; cursor: pointer; transition: all .2s;
    font-family: inherit;
  }
  .tab-btn.active {
    background: linear-gradient(135deg, rgba(79,140,255,0.15), rgba(52,211,153,0.15));
    border-color: #4f8cff; color: #e0e0e0;
  }
  .tab-btn:hover { border-color: rgba(79,140,255,0.4); }

  .tab-content { display: none; }
  .tab-content.active { display: block; }

  .card {
    background: rgba(255,255,255,0.03);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 16px; padding: 28px; margin-bottom: 20px;
  }

  .input-group { display: flex; gap: 10px; margin-bottom: 16px; }
  .input-group input {
    flex: 1; padding: 12px 16px; border: 1px solid rgba(255,255,255,0.1);
    border-radius: 10px; background: rgba(255,255,255,0.04);
    color: #e0e0e0; font-size: 15px; outline: none; transition: border .2s;
    font-family: inherit;
  }
  .input-group input:focus { border-color: #4f8cff; }
  .input-group input::placeholder { color: #555; }

  .btn-primary {
    padding: 12px 28px; border: none; border-radius: 10px;
    background: linear-gradient(135deg, #4f8cff, #34d399);
    color: #fff; font-size: 15px; font-weight: 600; cursor: pointer;
    transition: opacity .2s; white-space: nowrap; font-family: inherit;
  }
  .btn-primary:hover { opacity: 0.85; }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-primary.loading { position: relative; pointer-events: none; }
  .btn-primary.loading::after {
    content: ''; position: absolute; inset: 0; border-radius: 10px;
    background: linear-gradient(135deg, #4f8cff55, #34d39955);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse { 0%,100% { opacity: .5; } 50% { opacity: 1; } }

  .custom-field { margin-bottom: 12px; }
  .custom-field label { display: block; font-size: 13px; color: #888; margin-bottom: 6px; }
  .custom-field input { width: 100%; padding: 10px 14px; border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px; background: rgba(255,255,255,0.04); color: #e0e0e0;
    font-size: 14px; outline: none; font-family: inherit; }
  .custom-field input:focus { border-color: #4f8cff; }
  .custom-field input::placeholder { color: #555; }
  .custom-field .hint { font-size: 12px; color: #666; margin-top: 4px; }

  .result-area { margin-top: 16px; display: none; }
  .result-area.visible { display: block; }

  .qr-display {
    display: flex; justify-content: center; margin-bottom: 16px;
    background: rgba(255,255,255,0.02); border-radius: 12px; padding: 20px;
  }
  .qr-display svg { max-width: 100%; height: auto; border-radius: 8px; }

  .short-link-display {
    text-align: center; padding: 12px; margin-bottom: 12px;
    background: rgba(52,211,153,0.06); border: 1px solid rgba(52,211,153,0.2);
    border-radius: 10px; font-size: 16px; word-break: break-all;
  }
  .short-link-display a { color: #34d399; text-decoration: none; }
  .short-link-display a:hover { text-decoration: underline; }

  .action-buttons { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  .action-btn {
    padding: 8px 16px; border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px; background: rgba(255,255,255,0.04); color: #aaa;
    font-size: 13px; cursor: pointer; transition: all .2s; font-family: inherit;
  }
  .action-btn:hover { border-color: #4f8cff; color: #e0e0e0; background: rgba(79,140,255,0.08); }
  .action-btn.copied { border-color: #34d399; color: #34d399; }

  .error-msg { color: #ff6b6b; font-size: 14px; margin-top: 8px; display: none; }
  .error-msg.visible { display: block; }

  footer {
    text-align: center; padding: 24px; font-size: 13px; color: #555;
    border-top: 1px solid rgba(255,255,255,0.04); margin-top: auto;
  }
  footer span { color: #4f8cff; }
</style>
</head>
<body>
<nav>
  <div class="brand"><span class="dot"></span>${brandName}</div>
  <div class="links"><a href="/">QR</a><span style="color:#333">·</span><a href="https://github.com/dadu0699/qr-code">GitHub</a></div>
</nav>

<div class="container">
  <div class="tabs">
    <button class="tab-btn active" data-tab="qr">二维码生成</button>
    <button class="tab-btn" data-tab="shorten">短链生成</button>
  </div>

  <!-- QR Tab -->
  <div class="tab-content active" id="tab-qr">
    <div class="card">
      <div class="input-group">
        <input type="url" id="qr-url" placeholder="输入网址，例如 https://example.com" autocomplete="off">
        <button class="btn-primary" id="qr-btn">生成</button>
      </div>
      <div class="error-msg" id="qr-error"></div>
      <div class="result-area" id="qr-result">
        <div class="qr-display" id="qr-image"></div>
        <div class="action-buttons">
          <button class="action-btn" data-action="download-png">下载 PNG</button>
          <button class="action-btn" data-action="copy-svg">复制 SVG</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Shorten Tab -->
  <div class="tab-content" id="tab-shorten">
    <div class="card">
      <div class="input-group">
        <input type="url" id="shorten-url" placeholder="输入需要缩短的网址" autocomplete="off">
        <button class="btn-primary" id="shorten-btn">生成</button>
      </div>
      <div class="custom-field">
        <label>自定义短链（可选）</label>
        <input type="text" id="shorten-custom" placeholder="" maxlength="32">
        <div class="hint">留空自动生成，6-32位字母数字</div>
      </div>
      <div class="error-msg" id="shorten-error"></div>
      <div class="result-area" id="shorten-result">
        <div class="short-link-display">
          <a id="shorten-link" href="#" target="_blank"></a>
        </div>
        <div class="action-buttons">
          <button class="action-btn" data-action="copy-short">复制短链</button>
        </div>
      </div>
    </div>
  </div>
</div>

<footer>${brandName} · <span>${subtitle}</span></footer>

<script>
(function() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  let currentSvg = '';
  let currentShortUrl = '';

  function showError(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.add('visible');
  }
  function hideError(id) {
    document.getElementById(id).classList.remove('visible');
  }

  // QR Generation
  document.getElementById('qr-btn').addEventListener('click', async () => {
    const url = document.getElementById('qr-url').value.trim();
    if (!url) { showError('qr-error', '请输入网址'); return; }
    hideError('qr-error');
    const btn = document.getElementById('qr-btn');
    btn.classList.add('loading'); btn.disabled = true;
    document.getElementById('qr-result').classList.remove('visible');

    try {
      const res = await fetch('/api/qr?url=' + encodeURIComponent(url) + '&format=svg');
      if (!res.ok) { const e = await res.json(); showError('qr-error', e.error || '生成失败'); return; }
      const svg = await res.text();
      currentSvg = svg;
      document.getElementById('qr-image').innerHTML = svg;
      document.getElementById('qr-result').classList.add('visible');
    } catch(e) { showError('qr-error', '网络错误: ' + e.message); }
    finally { btn.classList.remove('loading'); btn.disabled = false; }
  });

  // Download PNG
  document.querySelector('[data-action="download-png"]')?.addEventListener('click', () => {
    if (!currentSvg) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    const blob = new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(b => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'qrcode.png';
        a.click();
        URL.revokeObjectURL(a.href);
      }, 'image/png');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });

  // Copy SVG
  document.querySelector('[data-action="copy-svg"]')?.addEventListener('click', async () => {
    if (!currentSvg) return;
    try {
      await navigator.clipboard.writeText(currentSvg);
      const btn = document.querySelector('[data-action="copy-svg"]');
      btn.textContent = '已复制!'; btn.classList.add('copied');
      setTimeout(() => { btn.textContent = '复制 SVG'; btn.classList.remove('copied'); }, 2000);
    } catch { showError('qr-error', '复制失败，请手动复制'); }
  });

  // Shorten
  document.getElementById('shorten-btn').addEventListener('click', async () => {
    const url = document.getElementById('shorten-url').value.trim();
    if (!url) { showError('shorten-error', '请输入网址'); return; }
    hideError('shorten-error');
    const custom = document.getElementById('shorten-custom').value.trim();
    const btn = document.getElementById('shorten-btn');
    btn.classList.add('loading'); btn.disabled = true;
    document.getElementById('shorten-result').classList.remove('visible');

    try {
      const body = { url };
      if (custom) body.custom = custom;
      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { showError('shorten-error', data.error || '生成失败'); return; }
      currentShortUrl = data.short;
      const linkEl = document.getElementById('shorten-link');
      linkEl.href = data.short; linkEl.textContent = data.short;
      document.getElementById('shorten-result').classList.add('visible');
    } catch(e) { showError('shorten-error', '网络错误: ' + e.message); }
    finally { btn.classList.remove('loading'); btn.disabled = false; }
  });

  // Copy short link
  document.querySelector('[data-action="copy-short"]')?.addEventListener('click', async () => {
    if (!currentShortUrl) return;
    try {
      await navigator.clipboard.writeText(currentShortUrl);
      const btn = document.querySelector('[data-action="copy-short"]');
      btn.textContent = '已复制!'; btn.classList.add('copied');
      setTimeout(() => { btn.textContent = '复制短链'; btn.classList.remove('copied'); }, 2000);
    } catch { showError('shorten-error', '复制失败，请手动复制'); }
  });

  document.getElementById('qr-url').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('qr-btn').click(); });
  document.getElementById('shorten-url').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('shorten-btn').click(); });
})();
</script>
</body>
</html>`;
}
