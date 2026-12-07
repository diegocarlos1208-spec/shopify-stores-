/* Softbeat storefront JS: mobile menu, product page (gallery, options, quantity, add to cart), cart drawer, sticky bar.
   No dependencies. Every block is guarded so it is safe on pages without that element. */
(function () {
  'use strict';

  function money(cents) {
    var fmt = (window.Shopify && Shopify.currency && Shopify.currency.active) || 'USD';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: fmt }).format(cents / 100); }
    catch (e) { return '$' + (cents / 100).toFixed(2); }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Mobile menu ---------- */
  function initNav() {
    var btn = document.querySelector('[data-nav-toggle]');
    var nav = document.getElementById('site-nav');
    if (!btn || !nav) return;
    function setOpen(open) { nav.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.hdr')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---------- Cart drawer ---------- */
  var drawer, itemsEl, emptyEl, footEl, subtotalEl, lastFocus;

  function setCounts(n) {
    document.querySelectorAll('[data-cd-count]').forEach(function (el) {
      el.textContent = n;
      el.classList.toggle('is-zero', n === 0);
    });
  }
  function openDrawer() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('cd-lock');
    var c = drawer.querySelector('[data-cd-close]');
    if (c) c.focus();
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('cd-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function lineHTML(it) {
    var img = it.image ? it.image + (it.image.indexOf('?') > -1 ? '&' : '?') + 'width=140' : '';
    var variant = (it.variant_title && it.variant_title !== 'Default Title') ? '<div class="cd-item__meta">' + esc(it.variant_title) + '</div>' : '';
    return '<div class="cd-item" data-key="' + esc(it.key) + '">' +
      (img ? '<img class="cd-item__img" src="' + esc(img) + '" alt="" width="68" height="68">' : '<div class="cd-item__img"></div>') +
      '<div><div class="cd-item__title">' + esc(it.product_title) + '</div>' + variant +
      '<div class="cd-item__row"><div class="cd-qty"><button type="button" data-dec aria-label="Decrease">&minus;</button><span>' + it.quantity + '</span><button type="button" data-inc aria-label="Increase">+</button></div>' +
      '<span class="cd-item__price">' + money(it.final_line_price) + '</span></div>' +
      '<button type="button" class="cd-item__remove" data-remove>Remove</button></div></div>';
  }
  function render(cart) {
    setCounts(cart.item_count);
    if (!itemsEl) return;
    if (cart.item_count === 0) {
      itemsEl.innerHTML = '';
      emptyEl.hidden = false;
      footEl.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    footEl.hidden = false;
    itemsEl.innerHTML = cart.items.map(lineHTML).join('');
    if (subtotalEl) subtotalEl.textContent = money(cart.total_price);
  }
  function getCart() { return fetch('/cart.js', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }); }
  function changeLine(key, qty) {
    itemsEl.classList.add('is-busy');
    return fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: key, quantity: qty })
    }).then(function (r) { return r.json(); }).then(function (cart) { itemsEl.classList.remove('is-busy'); render(cart); });
  }
  function initDrawer() {
    drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    itemsEl = drawer.querySelector('[data-cd-items]');
    emptyEl = drawer.querySelector('[data-cd-empty]');
    footEl = drawer.querySelector('[data-cd-foot]');
    subtotalEl = drawer.querySelector('[data-cd-subtotal]');

    document.querySelectorAll('[data-cd-open]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); getCart().then(function (c) { render(c); openDrawer(); }); });
    });
    drawer.querySelectorAll('[data-cd-close]').forEach(function (b) { b.addEventListener('click', closeDrawer); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.getAttribute('aria-hidden') === 'false') closeDrawer(); });
    itemsEl.addEventListener('click', function (e) {
      var row = e.target.closest('.cd-item');
      if (!row) return;
      var key = row.getAttribute('data-key');
      var qty = parseInt((row.querySelector('.cd-qty span') || {}).textContent, 10) || 1;
      if (e.target.closest('[data-inc]')) changeLine(key, qty + 1);
      else if (e.target.closest('[data-dec]')) changeLine(key, Math.max(0, qty - 1));
      else if (e.target.closest('[data-remove]')) changeLine(key, 0);
    });
  }

  /* ---------- Product page ---------- */
  function initProduct() {
    var root = document.getElementById('pdp');
    if (!root) return;
    var form = document.getElementById('product-form');

    // gallery
    var mq = window.matchMedia('(max-width: 900px)');
    var strip = root.querySelector('.gallery__main');
    function showMedia(id) {
      root.querySelectorAll('[data-slide]').forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-slide') === String(id)); });
      root.querySelectorAll('[data-thumb]').forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-thumb') === String(id)); });
      // on phones the photos are a swipe strip, so scroll to the chosen one
      var target = root.querySelector('[data-slide="' + id + '"]');
      if (mq.matches && strip && target) strip.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
    }
    // keep the thumbnail highlight in step with swiping
    if (strip) {
      var ticking = false;
      strip.addEventListener('scroll', function () {
        if (!mq.matches || ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          var i = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
          var slides = strip.querySelectorAll('[data-slide]');
          if (slides[i]) {
            var id = slides[i].getAttribute('data-slide');
            root.querySelectorAll('[data-thumb]').forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-thumb') === id); });
          }
          ticking = false;
        });
      }, { passive: true });
    }
    root.querySelectorAll('[data-thumb]').forEach(function (t) {
      t.addEventListener('click', function () { showMedia(t.getAttribute('data-thumb')); });
    });

    if (!form) return;
    if (root.hasAttribute('data-holder')) {
      // Mock product: no checkout. Quantity still works; the button just shows the note.
      var q = form.querySelector('[data-qty]'), mi = form.querySelector('[data-qty-minus]'), pl = form.querySelector('[data-qty-plus]'), er = form.querySelector('[data-form-error]');
      if (mi) mi.addEventListener('click', function () { q.value = Math.max(1, (parseInt(q.value, 10) || 1) - 1); });
      if (pl) pl.addEventListener('click', function () { q.value = (parseInt(q.value, 10) || 1) + 1; });
      form.addEventListener('submit', function (e) { e.preventDefault(); if (er) er.hidden = false; });
      return;
    }
    var idEl = form.querySelector('[data-variant-id]');
    var qtyEl = form.querySelector('[data-qty]');
    var addBtns = [form.querySelector('[data-add]'), document.querySelector('[data-add-bar]')];
    var labelEl = form.querySelector('[data-add-label]');
    var nowEls = [root.querySelector('[data-price-now]'), root.querySelector('[data-price-now-bar]')];
    var wasEl = root.querySelector('[data-price-was]');
    var saveEl = root.querySelector('[data-price-save]');
    var errEl = form.querySelector('[data-form-error]');
    var addText = labelEl ? labelEl.textContent.trim() : 'Add to cart';

    // options
    form.querySelectorAll('input[name="variant-radio"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var price = parseInt(r.getAttribute('data-price'), 10);
        var compare = parseInt(r.getAttribute('data-compare'), 10) || 0;
        var ok = r.getAttribute('data-available') === 'true';
        idEl.value = r.value;
        var nowOpt = form.querySelector('[data-opt-now]'); var optT = r.parentNode.querySelector('.opt__t'); if (nowOpt && optT) nowOpt.textContent = optT.textContent;
        nowEls.forEach(function (el) { if (el) el.textContent = money(price); });
        if (wasEl) { wasEl.hidden = !(compare > price); wasEl.textContent = compare > price ? money(compare) : ''; }
        if (saveEl) {
          var pct = compare > price ? Math.round((compare - price) * 100 / compare) : 0;
          saveEl.hidden = !pct; saveEl.textContent = 'Save ' + pct + '%';
        }
        addBtns.forEach(function (b) { if (b) b.disabled = !ok; });
        if (labelEl) labelEl.textContent = ok ? addText : 'Sold out';
        var m = r.getAttribute('data-media');
        if (m) showMedia(m);
        var u = new URL(window.location.href); u.searchParams.set('variant', r.value);
        window.history.replaceState({}, '', u.toString());
      });
    });

    // quantity
    var minus = form.querySelector('[data-qty-minus]'), plus = form.querySelector('[data-qty-plus]');
    if (minus) minus.addEventListener('click', function () { qtyEl.value = Math.max(1, (parseInt(qtyEl.value, 10) || 1) - 1); });
    if (plus) plus.addEventListener('click', function () { qtyEl.value = (parseInt(qtyEl.value, 10) || 1) + 1; });

    // add to cart (ajax) then open the drawer
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      addBtns.forEach(function (b) { if (b) b.disabled = true; });
      fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: idEl.value, quantity: parseInt(qtyEl.value, 10) || 1 })
      }).then(function (r) {
        return r.json().then(function (d) { if (!r.ok) throw new Error(d.description || d.message || 'Could not add to cart'); return d; });
      }).then(function () { return getCart(); }).then(function (cart) {
        render(cart); openDrawer();
      }).catch(function (err) {
        if (errEl) { errEl.textContent = err.message; errEl.hidden = false; }
      }).then(function () {
        addBtns.forEach(function (b) { if (b) b.disabled = false; });
      });
    });

    // sticky add-to-cart bar: show once the main button has scrolled away
    var bar = root.querySelector('[data-abar]');
    var mainBtn = form.querySelector('[data-add]');
    if (bar && mainBtn && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var e = entries[0];
        var show = !e.isIntersecting && e.boundingClientRect.top < 0;
        bar.classList.toggle('is-visible', show);
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      }).observe(mainBtn);
    }
  }

  function init() { initNav(); initDrawer(); initProduct(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // video row: only one video plays at a time
  document.addEventListener('play', function (e) {
    if (!e.target || e.target.tagName !== 'VIDEO' || !e.target.closest('.vids')) return;
    document.querySelectorAll('.vids video').forEach(function (v) { if (v !== e.target) v.pause(); });
  }, true);
})();
