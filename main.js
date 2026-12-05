/* Presell de review: main.js (sem dependências).
   1) Mede cliques nos botões (opcional, Google Ads / GTM).
   2) Mostra a barra fixa de CTA no celular (a partir da seção do produto).
   3) Mostra espaços amarelos onde falta imagem oficial.
   4) "Modo rascunho": lista o que falta trocar antes de publicar. */
(function () {
  'use strict';

  /* ======================== CONFIGURAÇÃO (edite aqui) ========================
     Conversão de clique no botão (opcional). Cole o valor "send_to" da sua ação de
     conversão no Google Ads (Metas > Conversões > sua conversão > Configuração da tag).
     Formato: 'AW-<número da conta>/<rótulo da conversão>'. Deixe '' para desativar.
     Só funciona com a tag do Google Ads (gtag.js) instalada no <head>. Não invente IDs. */
  var ADS_CTA_SEND_TO = '';
  /* ============================================================================ */

  // Qualquer texto entre colchetes com uma destas palavras é pendência: [.. INSERIR], [.. CONFIRMAR ..],
  // [TO CONFIRM ..], [LEGENDA — CONFERIR ..], [MY EXPERIENCE — .. FILL IN ..], [.. PREENCHER] etc.
  var PH_RE = /\[[^\]]*?(?:INSERIR|CONFIRM|CONFERIR|PREENCHER|FILL IN|FALTANDO|AQUI)[^\]]*\]/g;
  var IS_LOCAL = location.protocol === 'file:' ||
    /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
  var IS_PREVIEW = /\.github\.io$/i.test(location.hostname); // prévia no GitHub Pages
  var CHECK_MODE = IS_LOCAL || /[?&]preflight=1\b/.test(location.search);

  var missingAssets = {};
  var renderTimer = null;

  /* ---------- 1) Cliques nos CTAs ---------- */
  function onCtaClick(e) {
    var pos = e.currentTarget.getAttribute('data-cta') || 'cta';
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'cta_click', cta_position: pos });
      if (ADS_CTA_SEND_TO && typeof window.gtag === 'function') {
        window.gtag('event', 'conversion', { send_to: ADS_CTA_SEND_TO, transport_type: 'beacon' });
      }
    } catch (err) { /* medir nunca pode impedir o clique */ }
  }

  /* ---------- 2) Barra fixa no celular ----------
     Aparece só depois que o leitor chega à seção do produto (o produto só entra no bloco 5)
     e some quando ele chega ao veredito, que já tem o botão final. */
  function initSticky() {
    var bar = document.getElementById('sticky-cta');
    var start = document.getElementById('product');
    var verdict = document.getElementById('verdict');
    if (!bar || !start || !verdict) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      // Liga quando o topo da seção do produto entra na tela; desliga quando o veredito começa a aparecer.
      // (Medido a cada rolagem: também funciona quando o leitor pula direto de um ponto a outro da página.)
      var on = start.getBoundingClientRect().top < vh && verdict.getBoundingClientRect().top >= vh;
      bar.classList.toggle('is-on', on);
      bar.setAttribute('aria-hidden', on ? 'false' : 'true');
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ---------- 3) Imagens oficiais que ainda faltam ---------- */
  function assetName(img) {
    return (img.getAttribute('src') || '').replace(/^\.?\//, '');
  }
  function markMissing(fig, img) {
    if (fig.classList.contains('is-missing')) return;
    var name = assetName(img);
    fig.classList.add('is-missing');
    fig.setAttribute('data-ph', '[ASSET FALTANDO: ' + name + ']\n' + (fig.getAttribute('data-asset-desc') || ''));
    missingAssets[name] = true;
    scheduleRender();
  }
  function initAssets() {
    var figs = document.querySelectorAll('.asset');
    Array.prototype.forEach.call(figs, function (fig) {
      var img = fig.querySelector('img');
      if (!img) return;
      img.addEventListener('error', function () { markMissing(fig, img); });
      // Imagens "lazy" ainda não pedidas não contam como quebradas; o evento "error" cuida delas.
      if (img.loading !== 'lazy' && img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(fig, img);
      if (CHECK_MODE) {
        // Em teste, carrega já todas as imagens para a lista de pendências vir completa.
        var probe = new Image();
        probe.onerror = function () { markMissing(fig, img); };
        probe.src = img.src;
      }
    });
  }

  /* ---------- 4) Modo rascunho ---------- */
  function collectIssues() {
    var issues = [];
    var counts = {};
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentNode;
      if (parent && parent.closest && parent.closest('#preflight, script, style')) continue;
      var found = node.nodeValue.match(PH_RE);
      if (found) found.forEach(function (s) { counts[s] = (counts[s] || 0) + 1; });
    }
    Object.keys(counts).forEach(function (s) {
      issues.push('Texto pendente ' + s + ' aparece ' + counts[s] + 'x na página.');
    });

    var ctas = document.querySelectorAll('a[data-cta]');
    var placeholderLinks = 0;
    var hrefs = {};
    Array.prototype.forEach.call(ctas, function (a) {
      var h = a.getAttribute('href') || '';
      if (PH_RE.test(h)) placeholderLinks++;
      PH_RE.lastIndex = 0;
      hrefs[h] = true;
    });
    if (placeholderLinks) issues.push('HopLink não inserido em ' + placeholderLinks + ' de ' + ctas.length + ' botões/links. Troque [LINK OFICIAL / HOPLINK — INSERIR] pelo seu HopLink.');

    Object.keys(missingAssets).forEach(function (name) {
      issues.push('Imagem oficial faltando: ' + name + ' (ver _interno/02-checklist-assets.md).');
    });

    if (CHECK_MODE) {
      var unique = Object.keys(hrefs);
      if (!placeholderLinks && unique.length > 1) issues.push('Os botões apontam para links diferentes entre si. Todos devem usar o mesmo HopLink.');
      if (!placeholderLinks && unique.length === 1 && !/^https:\/\//i.test(unique[0])) issues.push('O HopLink não começa com https://. Confira se colou o link completo.');
      if (!placeholderLinks && unique.length === 1 && !/clickbank/i.test(unique[0])) issues.push('Aviso: o link dos botões não contém "clickbank". Confirme se é mesmo o seu HopLink.');
      var hasTag = document.querySelector('script[src*="googletagmanager.com/gtag/js"], script[src*="googletagmanager.com/gtm.js"]') || typeof window.gtag === 'function' || (window.google_tag_manager && true);
      if (!hasTag) issues.push('Tag do Google Ads / GTM não encontrada. Pode publicar para a crítica sem ela, mas não ligue tráfego pago sem tracking.');
      // O noindex é só para a prévia: no domínio final, a página deve poder ser indexada.
      var robots = document.querySelector('meta[name="robots"]');
      if (!IS_LOCAL && !IS_PREVIEW && robots && /noindex/i.test(robots.getAttribute('content') || '')) issues.push('A página está com noindex, que serve só para a prévia no GitHub Pages. No domínio final, apague a linha <meta name="robots" content="noindex"> do index.html.');
    }
    return issues;
  }

  function render() {
    renderTimer = null;
    var issues = collectIssues();
    var box = document.getElementById('preflight');
    if (!issues.length) { if (box) box.parentNode.removeChild(box); return; }
    if (!box) {
      box = document.createElement('div');
      box.id = 'preflight';
      box.setAttribute('role', 'status');
      document.body.insertBefore(box, document.body.firstChild);
    }
    while (box.firstChild) box.removeChild(box.firstChild);
    var details = document.createElement('details');
    var summary = document.createElement('summary');
    summary.textContent = '⚠ MODO RASCUNHO: ' + issues.length + ' pendência(s) antes de publicar. Toque para ver a lista.';
    details.appendChild(summary);
    var ul = document.createElement('ul');
    issues.forEach(function (text) {
      var li = document.createElement('li');
      li.textContent = text;
      ul.appendChild(li);
    });
    details.appendChild(ul);
    var p = document.createElement('p');
    p.textContent = 'Esta faixa é só para você e some sozinha quando tudo estiver resolvido. Para conferir a página publicada, abra o endereço com ?preflight=1 no final.';
    details.appendChild(p);
    box.appendChild(details);
  }
  function scheduleRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(render, 150);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('a[data-cta]'), function (a) {
      a.addEventListener('click', onCtaClick);
    });
    initSticky();
    initAssets();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
