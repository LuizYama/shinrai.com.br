/* Shinrai Pharma: app para celular (PWA).
   Registra o service worker e mostra o convite "Instalar app":
   Android/Chrome/Edge usam o pedido de instalação do próprio navegador;
   iPhone/iPad (Safari) mostram o passo a passo de "Adicionar à Tela de Início".
   Qualquer elemento com data-instalar-app também abre a instalação. */
(function () {
  'use strict';
  if (window.__shinraiApp) return;
  window.__shinraiApp = true;

  var doc = document.documentElement;
  var EN = /^en/i.test(doc.lang || '');
  var CHAVE = 'shinrai-app-fechado';
  var DIAS = 14;
  var ua = navigator.userAgent || '';
  var iOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var dentroDeApp = /FBAN|FBAV|Instagram|LinkedInApp|Line\/|WhatsApp|GSA\//.test(ua);
  var safari = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua) && !dentroDeApp;
  var instalado = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var pedido = null;

  var T = EN ? {
    titulo: 'Shinrai on your phone',
    texto: 'News, ANVISA and Premium in one tap.',
    instalar: 'Install app', fechar: 'Close', depois: 'Not now',
    iosTitulo: 'Add Shinrai to your Home Screen',
    ios1: 'Tap the Share button', ios2: 'Choose “Add to Home Screen”', ios3: 'Tap “Add”. Done!',
    inApp: 'Open this page in Safari to install the app.',
    ok: 'Got it'
  } : {
    titulo: 'A Shinrai no seu celular',
    texto: 'Notícias, ANVISA e Premium num toque.',
    instalar: 'Instalar app', fechar: 'Fechar', depois: 'Agora não',
    iosTitulo: 'Adicione a Shinrai à Tela de Início',
    ios1: 'Toque no botão Compartilhar', ios2: 'Escolha “Adicionar à Tela de Início”', ios3: 'Toque em “Adicionar”. Pronto!',
    inApp: 'Abra esta página no Safari para instalar o app.',
    ok: 'Entendi'
  };

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }

  // Barra de status do celular acompanha o tema claro/escuro escolhido no site.
  function corBarra() {
    var t = doc.getAttribute('data-theme');
    if (!t) return;
    var metas = document.querySelectorAll('meta[name="theme-color"][media]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', t === 'dark' ? '#0C2131' : '#FFFFFF');
  }
  if (window.MutationObserver) {
    new MutationObserver(corBarra).observe(doc, { attributes: true, attributeFilter: ['data-theme'] });
    corBarra();
  }

  if (instalado) { doc.classList.add('app-instalado'); return; }

  function fechadoRecente() {
    try { var t = +localStorage.getItem(CHAVE); return t && (Date.now() - t) < DIAS * 864e5; } catch (e) { return false; }
  }
  function lembrarFechado() { try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {} }

  var CSS = '' +
    '.sx-app{--sx-bg:#fff;--sx-ink:#0E2233;--sx-mut:#55687A;--sx-line:#DCE5EC;--sx-navy:#092D47;--sx-brass:#B5772B;' +
    'position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translate(-50%,140%);z-index:90;' +
    'width:min(460px,calc(100% - 24px));display:flex;gap:12px;align-items:center;padding:12px 12px 12px 14px;' +
    'background:var(--sx-bg);color:var(--sx-ink);border:1px solid var(--sx-line);border-radius:16px;' +
    'box-shadow:0 12px 32px rgba(9,29,47,.22);font:14px/1.35 "IBM Plex Sans",system-ui,sans-serif;' +
    'transition:transform .45s cubic-bezier(.2,.9,.25,1.15),opacity .3s;opacity:0}' +
    '.sx-app.sx-on{transform:translate(-50%,0);opacity:1}' +
    '.sx-app img{width:44px;height:44px;border-radius:11px;flex:none;box-shadow:0 0 0 1px var(--sx-line)}' +
    '.sx-app b{display:block;font-family:Sora,system-ui,sans-serif;font-size:14.5px;color:var(--sx-navy)}' +
    '.sx-app span{color:var(--sx-mut);font-size:12.5px}' +
    '.sx-app .sx-t{flex:1;min-width:0}' +
    '.sx-btn{flex:none;border:0;cursor:pointer;border-radius:999px;padding:10px 15px;font:600 13.5px/1 Sora,system-ui,sans-serif;' +
    'background:linear-gradient(135deg,#1F8A8A,#2363A0);color:#fff;box-shadow:0 4px 14px rgba(35,99,160,.35)}' +
    '.sx-btn:active{transform:scale(.97)}' +
    '.sx-x{flex:none;border:0;background:none;color:var(--sx-mut);font-size:22px;line-height:1;cursor:pointer;padding:4px 6px;border-radius:8px}' +
    '.sx-sheet{position:fixed;inset:0;z-index:110;background:rgba(6,20,31,.55);display:flex;align-items:flex-end;justify-content:center;' +
    'opacity:0;transition:opacity .25s}' +
    '.sx-sheet.sx-on{opacity:1}' +
    '.sx-sheet>div{--sx-bg:#fff;--sx-ink:#0E2233;--sx-mut:#55687A;--sx-line:#DCE5EC;--sx-navy:#092D47;' +
    'width:min(480px,100%);background:var(--sx-bg);color:var(--sx-ink);border-radius:20px 20px 0 0;' +
    'padding:22px 22px calc(22px + env(safe-area-inset-bottom,0px));font:15px/1.45 "IBM Plex Sans",system-ui,sans-serif;' +
    'transform:translateY(30px);transition:transform .3s}' +
    '.sx-sheet.sx-on>div{transform:none}' +
    '.sx-sheet h3{margin:0 0 14px;font:700 18px/1.25 Sora,system-ui,sans-serif;color:var(--sx-navy)}' +
    '.sx-sheet ol{margin:0 0 18px;padding:0;list-style:none;counter-reset:p}' +
    '.sx-sheet li{counter-increment:p;display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--sx-line)}' +
    '.sx-sheet li:before{content:counter(p);flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;' +
    'background:var(--sx-navy);color:var(--sx-bg);font:600 13px Sora,system-ui,sans-serif}' +
    '.sx-sheet li svg{flex:none;margin-left:auto;color:#2363A0}' +
    '.sx-sheet .sx-btn{width:100%;padding:13px}' +
    '.sx-dk,.sx-sheet>div.sx-dk{--sx-bg:#0C2131;--sx-ink:#E4EDF4;--sx-mut:#93A9BB;--sx-line:#1C3A50;--sx-navy:#CFE1EF}' +
    '@media (prefers-reduced-motion:reduce){.sx-app,.sx-sheet,.sx-sheet>div{transition:none}}' +
    '@media print{.sx-app,.sx-sheet{display:none!important}}';

  function escuro() {
    var t = doc.getAttribute('data-theme');
    if (t) return t === 'dark';
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  var estilo = false;
  function css() {
    if (estilo) return;
    estilo = true;
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var SHARE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/></svg>';
  var PLUS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';

  function folhaIOS() {
    css();
    var f = document.createElement('div');
    f.className = 'sx-sheet';
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-modal', 'true');
    var corpo = dentroDeApp
      ? '<p style="margin:0 0 18px">' + T.inApp + '</p>'
      : '<ol><li>' + T.ios1 + SHARE + '</li><li>' + T.ios2 + PLUS + '</li><li>' + T.ios3 + '</li></ol>';
    f.innerHTML = '<div class="' + (escuro() ? 'sx-dk' : '') + '"><h3>' + T.iosTitulo + '</h3>' + corpo +
      '<button class="sx-btn" type="button">' + T.ok + '</button></div>';
    function sair() { f.classList.remove('sx-on'); setTimeout(function () { f.remove(); }, 260); }
    f.addEventListener('click', function (ev) { if (ev.target === f || ev.target.classList.contains('sx-btn')) sair(); });
    document.body.appendChild(f);
    requestAnimationFrame(function () { f.classList.add('sx-on'); });
  }

  function instalar() {
    if (pedido) {
      var p = pedido;
      pedido = null;
      p.prompt();
      p.userChoice.then(function (r) { if (r && r.outcome === 'accepted') esconder(true); }).catch(function () {});
      return true;
    }
    if (iOS) { folhaIOS(); return true; }
    return false;
  }
  window.shinraiInstalarApp = instalar;

  var barra = null;
  function esconder(lembrar) {
    if (lembrar) lembrarFechado();
    if (!barra) return;
    var b = barra;
    barra = null;
    b.classList.remove('sx-on');
    setTimeout(function () { b.remove(); }, 450);
  }

  function mostrar() {
    if (barra || fechadoRecente() || !document.body) return;
    if (document.getElementById('pwModal') && getComputedStyle(document.getElementById('pwModal')).display !== 'none') return;
    css();
    barra = document.createElement('div');
    barra.className = 'sx-app' + (escuro() ? ' sx-dk' : '');
    barra.setAttribute('role', 'region');
    barra.setAttribute('aria-label', T.titulo);
    barra.innerHTML = '<img src="/app/icone-192.png" alt="" width="44" height="44">' +
      '<div class="sx-t"><b>' + T.titulo + '</b><span>' + T.texto + '</span></div>' +
      '<button class="sx-btn" type="button">' + T.instalar + '</button>' +
      '<button class="sx-x" type="button" aria-label="' + T.fechar + '">×</button>';
    barra.querySelector('.sx-btn').addEventListener('click', function () { if (instalar() && iOS) esconder(true); });
    barra.querySelector('.sx-x').addEventListener('click', function () { esconder(true); });
    document.body.appendChild(barra);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (barra) barra.classList.add('sx-on'); }); });
  }

  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    pedido = ev;
    doc.classList.add('app-instalavel');
    setTimeout(mostrar, 3500);
  });
  window.addEventListener('appinstalled', function () { pedido = null; esconder(true); doc.classList.remove('app-instalavel'); });

  if (iOS) {
    doc.classList.add('app-instalavel');
    if (safari) {
      var go = function () { setTimeout(mostrar, 4500); };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-instalar-app]');
    if (!a) return;
    ev.preventDefault();
    if (!instalar()) {
      alert(EN ? 'Open shinrai.com.br in Chrome (Android) or Safari (iPhone) to install the app.'
               : 'Abra shinrai.com.br no Chrome (Android) ou no Safari (iPhone) para instalar o app.');
    }
  });
})();
