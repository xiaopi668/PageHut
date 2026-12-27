/* ============================================================================
   PageHut 面板 · 液态玻璃的“活”部件（零依赖，直接 <script> 引入）
   ----------------------------------------------------------------------------
   mountProgressiveBlur：顶栏 9 层递进模糊
   算法与 Agents Anywhere 站内实现逐参数一致：
     height 56 / layerCount 9 / maxBlur 10 / minBlur 0 / overlap 8 / gamma 1.85
     每层 top    = max(0, round(i*step - overlap/2))
          height = min(H, round((i+1)*step + overlap)) - top
          blur   = minBlur + (maxBlur-minBlur) * (1 - i/(N-1))^gamma
     mask_0   = linear-gradient(black 0%, black 76%, transparent 100%)
     mask_i   = linear-gradient(transparent 0%, black 26%, black 76%, transparent 100%)
     mask_末  = ... black 72% ...
   效果：顶栏“越靠上越糊、越靠下越清”，解决单层大 blur 的边缘硬切。
   ========================================================================= */
(function () {
  'use strict';

  function createProgressiveBlur(options) {
    options = options || {};
    var height = options.height || 56;
    var layerCount = options.layerCount || 9;
    var maxBlur = options.maxBlur == null ? 10 : options.maxBlur;
    var minBlur = options.minBlur == null ? 0 : options.minBlur;
    var overlap = options.overlap == null ? 8 : options.overlap;
    var gamma = options.gamma == null ? 1.85 : options.gamma;
    var step = height / layerCount;
    var layers = [];
    for (var i = 0; i < layerCount; i++) {
      var top = Math.max(0, Math.round(i * step - 0.5 * overlap));
      var bottom = Math.min(height, Math.round((i + 1) * step + overlap));
      var blur = minBlur + (maxBlur - minBlur) * Math.pow(1 - i / Math.max(1, layerCount - 1), gamma);
      var stop = i === layerCount - 1 ? 72 : 76;
      var mask = i === 0
        ? 'linear-gradient(to bottom, black 0%, black ' + stop + '%, transparent 100%)'
        : 'linear-gradient(to bottom, transparent 0%, black 26%, black ' + stop + '%, transparent 100%)';
      layers.push({ top: top, height: Math.max(1, bottom - top), blur: Number(blur.toFixed(2)), mask: mask });
    }
    return layers;
  }

  function mountProgressiveBlur(container, options) {
    if (!container || container.querySelector('.lg-header__layers')) return null;
    var layers = createProgressiveBlur(options);
    var host = document.createElement('div');
    host.className = 'lg-header__layers';
    host.setAttribute('aria-hidden', 'true');
    layers.forEach(function (layer) {
      var el = document.createElement('div');
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = [
        'position:absolute',
        'left:0',
        'right:0',
        'top:' + layer.top + 'px',
        'height:' + layer.height + 'px',
        '-webkit-backdrop-filter:blur(' + layer.blur + 'px)',
        'backdrop-filter:blur(' + layer.blur + 'px)',
        '-webkit-mask-image:' + layer.mask,
        'mask-image:' + layer.mask,
        'pointer-events:none'
      ].join(';');
      host.appendChild(el);
    });
    container.insertBefore(host, container.firstChild);
    return layers;
  }

  function init() {
    var nodes = document.querySelectorAll('[data-progressive-blur]');
    for (var i = 0; i < nodes.length; i++) {
      mountProgressiveBlur(nodes[i], { height: nodes[i].clientHeight || 56 });
    }
  }

  /* 内联 onsubmit / onclick 会被 CSP（script-src 'self'）拦掉。
     统一改成 data-confirm 属性，在这里做事件委托：
       - <form data-confirm="...">           提交前确认
       - <button data-confirm="...">         点击时确认，取消则不提交 */
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-confirm]') : null;
    if (!btn) return;
    if (!window.confirm(btn.getAttribute('data-confirm'))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var msg = form.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  window.LiquidGlass = { createProgressiveBlur: createProgressiveBlur, mountProgressiveBlur: mountProgressiveBlur };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
