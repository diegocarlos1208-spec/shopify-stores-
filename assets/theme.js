/* Softbeat storefront JS: mobile menu, product page (gallery, options, quantity, add to cart), cart drawer, sticky bar.
   No dependencies. Every block is guarded so it is safe on pages without that element. */
(function () {
  'use strict';

  function money(cents) {
    var fmt = (window.Shopify && Shopify.currency && Shopify.currency.active) || 'USD';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: fmt, currencyDisplay: 'narrowSymbol' }).format(cents / 100); }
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
    var img = it.image ? it.image + (it.image.indexOf('?') > -1 ? '&' : '?') + 'width=200' : '';
    var variant = (it.variant_title && it.variant_title !== 'Default Title') ? '<div class="cd-item__meta">' + esc(it.variant_title) + '</div>' : '';
    var was = it.original_line_price > it.final_line_price ? '<s>' + money(it.original_line_price) + '</s>' : '';
    return '<div class="cd-item" data-key="' + esc(it.key) + '">' +
      (img ? '<img class="cd-item__img" src="' + esc(img) + '" alt="" width="100" height="100">' : '<div class="cd-item__img"></div>') +
      '<div class="cd-item__main"><div class="cd-item__title">' + esc(it.product_title) + '</div>' + variant +
      '<div class="cd-item__price">' + money(it.final_line_price) + (was ? ' ' + was : '') + '</div>' +
      '<div class="cd-item__row"><div class="cd-qty"><button type="button" data-dec aria-label="Decrease">&minus;</button><span>' + it.quantity + '</span><button type="button" data-inc aria-label="Increase">+</button></div>' +
      '<button type="button" class="cd-item__remove" data-remove aria-label="Remove ' + esc(it.product_title) + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5M14 11v5"/></svg></button></div></div></div>';
  }
  // "2nd Doppler half price" card: shown while exactly one Echo Doppler is in the cart.
  // The half price itself is an automatic discount in Shopify, so this card only adds the 2nd unit.
  function renderUpsell(cart) {
    var up = drawer && drawer.querySelector('[data-up]');
    if (!up) return;
    var pid = parseInt(up.getAttribute('data-up-product'), 10);
    var have = 0, haveVariant = null, unit = 0;
    cart.items.forEach(function (it) { if (it.product_id === pid) { have += it.quantity; haveVariant = it.variant_id; unit = it.price; } });
    up.hidden = have !== 1;
    if (have !== 1) return;
    var sel = up.querySelector('[data-up-select]');
    if (!up.hasAttribute('data-up-ready')) {
      up.setAttribute('data-up-ready', '');
      for (var n = 0; n < sel.options.length; n++) { if (parseInt(sel.options[n].value, 10) !== haveVariant) { sel.selectedIndex = n; break; } }
    }
    var set = function (q, t) { var e = up.querySelector(q); if (e) e.textContent = t; };
    var second = function () { var o = sel.options[sel.selectedIndex]; var p2 = o ? parseInt(o.getAttribute('data-price'), 10) : unit; return p2 - Math.floor(Math.min(unit, p2) / 2); };
    var refresh = function () {
      var o = sel.options[sel.selectedIndex]; var p2 = o ? parseInt(o.getAttribute('data-price'), 10) : unit;
      var s2 = second();
      set('[data-up-second]', money(s2)); set('[data-up-second2]', money(s2)); set('[data-up-btn-price]', money(s2));
      var im = up.querySelector('[data-up-img]'); var src = o && o.getAttribute('data-img'); if (im && src && im.getAttribute('src') !== src) im.setAttribute('src', src);
      set('[data-up-one]', money(p2)); set('[data-up-total]', money(unit + s2)); set('[data-up-total2]', money(unit + s2)); set('[data-up-was]', money(unit + p2));
    };
    refresh();
    if (!sel.hasAttribute('data-bound')) { sel.setAttribute('data-bound', ''); sel.addEventListener('change', refresh); }
  }
  // The free gifts are shown whenever an Echo Doppler is in the cart.
  function renderGifts(cart) {
    var box = drawer && drawer.querySelector('[data-gifts]');
    if (!box) return;
    var pid = parseInt(box.getAttribute('data-gifts-product'), 10);
    box.hidden = !cart.items.some(function (it) { return it.product_id === pid; });
    var value = box.querySelector('[data-gifts-value]');
    var rate = parseFloat((window.Shopify && Shopify.currency && Shopify.currency.rate) || '1') || 1;
    // gel 9.99 + batteries 4.99 + guide 19.99 + workbook 29.99 (USD), as shown on the free-gifts photo
    if (value) value.textContent = 'Worth ' + money(Math.round(65 * rate) * 100).replace(/[.,]00(?!\d)/, '');
  }
  function render(cart) {
    renderGifts(cart);
    setCounts(cart.item_count);
    if (!itemsEl) return;
    if (cart.item_count === 0) {
      itemsEl.innerHTML = '';
      emptyEl.hidden = false;
      footEl.hidden = true;
      var u0 = drawer.querySelector('[data-up]'); if (u0) u0.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    footEl.hidden = false;
    itemsEl.innerHTML = cart.items.map(lineHTML).join('');
    if (subtotalEl) subtotalEl.textContent = money(cart.total_price);
    var go = drawer.querySelector('[data-cd-go-price]'); if (go) go.textContent = money(cart.total_price);
    var saved = (cart.original_total_price || cart.total_price) - cart.total_price;
    var saveRow = drawer.querySelector('[data-cd-save]');
    if (saveRow) { saveRow.hidden = saved <= 0; var sv = saveRow.querySelector('[data-cd-savings]'); if (sv) sv.textContent = '-' + money(saved); }
    renderUpsell(cart);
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
    var upAdd = drawer.querySelector('[data-up-add]');
    if (upAdd) upAdd.addEventListener('click', function () {
      var sel = drawer.querySelector('[data-up-select]');
      upAdd.disabled = true;
      fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ id: sel.value, quantity: 1 }) })
        .then(function (r) { return r.json(); }).then(function () { return getCart(); }).then(render)
        .then(function () { upAdd.disabled = false; }, function () { upAdd.disabled = false; });
    });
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
    // "Everything you get" box jumps to the free-gifts photo
    var incBox = root.querySelector('[data-show-media]');
    if (incBox) {
      var goGifts = function () {
        showMedia(incBox.getAttribute('data-show-media'));
        var g = root.querySelector('[data-gallery]');
        if (g) {
          var top = g.getBoundingClientRect().top;
          if (top < 0 || top > window.innerHeight * 0.4) {
            var header = document.querySelector('.hdr');
            var off = (header ? header.offsetHeight : 0) + 8;
            window.scrollTo({ top: window.pageYOffset + top - off, behavior: 'smooth' });
          }
        }
      };
      incBox.addEventListener('click', goGifts);
      incBox.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goGifts(); }
      });
    }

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

    // buy 1 / buy 2 offer (the 2nd Doppler is half price, applied by an automatic discount at checkout)
    var offerEls = form.querySelectorAll('[data-offer]');
    var pickBox = form.querySelector('[data-offer-pick]');
    var units = form.querySelectorAll('[data-unit]');
    var price2El = form.querySelector('[data-offer-price="2"]');
    var was2El = form.querySelector('[data-offer-was="2"]');
    var save2El = form.querySelector('[data-offer-save]');
    var barPriceEl = root.querySelector('[data-price-now-bar]');
    function offerQty() {
      var c = form.querySelector('[data-offer]:checked');
      return c ? parseInt(c.value, 10) : 1;
    }
    function unitPrice(sel) { var o = sel.options[sel.selectedIndex]; return o ? parseInt(o.getAttribute('data-price'), 10) : 0; }
    function offer2Totals() {
      var a = units[0] ? unitPrice(units[0]) : 0, b = units[1] ? unitPrice(units[1]) : a;
      var total = a + b - Math.floor(Math.min(a, b) / 2);
      return { was: a + b, total: total };
    }
    function refreshOffers() {
      var two = offerQty() === 2;
      form.querySelectorAll('.offer').forEach(function (l) { var i = l.querySelector('[data-offer]'); l.classList.toggle('is-on', !!(i && i.checked)); });
      if (pickBox) pickBox.hidden = !two;
      if (units.length) {
        var t = offer2Totals();
        if (price2El) price2El.textContent = money(t.total);
        if (was2El) was2El.textContent = money(t.was);
        if (save2El) save2El.innerHTML = '&middot; Save ' + money(t.was - t.total);
        if (barPriceEl) barPriceEl.textContent = money(two ? t.total : unitPrice(units[0]));
      }
    }
    offerEls.forEach(function (o) { o.addEventListener('change', refreshOffers); });
    units.forEach(function (u) { u.addEventListener('change', refreshOffers); });
    // the main color pills also drive Doppler 1 (and Doppler 2 follows unless changed)
    form.querySelectorAll('input[name="variant-radio"]').forEach(function (r) {
      r.addEventListener('change', function () { if (units[0]) { units[0].value = r.value; refreshOffers(); } });
    });
    if (units[1] && units[0]) {
      // default the second unit to the other color so a pair shows both
      for (var k = 0; k < units[1].options.length; k++) { if (units[1].options[k].value !== units[0].value) { units[1].selectedIndex = k; break; } }
    }
    refreshOffers();

    // add to cart (ajax) then open the drawer
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      addBtns.forEach(function (b) { if (b) b.disabled = true; });
      var payload = (offerQty() === 2 && units.length === 2)
        ? { items: [{ id: units[0].value, quantity: 1 }, { id: units[1].value, quantity: 1 }] }
        : { id: idEl.value, quantity: parseInt(qtyEl.value, 10) || 1 };
      fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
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
        var show = !e.isIntersecting;
        bar.classList.toggle('is-visible', show);
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      }).observe(mainBtn);
    }
  }

  // video carousel: arrows on desktop, dots everywhere
  function initVids() {
    document.querySelectorAll('[data-vids]').forEach(function (car) {
      var track = car.querySelector('[data-vids-track]');
      var items = track ? track.querySelectorAll('.vids__item') : [];
      var dotsBox = car.querySelector('[data-vids-dots]');
      var prev = car.querySelector('[data-vids-prev]');
      var next = car.querySelector('[data-vids-next]');
      if (!track || items.length < 2) return;
      var dots = [];
      var cur = 0;
      items.forEach(function (it, i) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'vids__dot'; d.setAttribute('aria-label', 'Go to video ' + (i + 1));
        d.addEventListener('click', function () { var pad = window.matchMedia('(max-width: 980px)').matches ? (track.clientWidth - it.offsetWidth) / 2 : 0; track.scrollTo({ left: it.offsetLeft - track.offsetLeft - pad, behavior: 'smooth' }); });
        if (dotsBox) dotsBox.appendChild(d);
        dots.push(d);
      });
      if (dotsBox) dotsBox.removeAttribute('aria-hidden');
      function step() { return items[0].offsetWidth + 22; }
      function update() {
        var scrollable = track.scrollWidth > track.clientWidth + 4;
        car.classList.toggle('is-scrollable', scrollable);
        var center = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
        items.forEach(function (it, i) {
          var c = it.offsetLeft - track.offsetLeft + it.offsetWidth / 2, d = Math.abs(c - center);
          if (d < bd) { bd = d; best = i; }
        });
        if (track.scrollLeft < 12) best = 0;
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) best = items.length - 1;
        cur = best;
        dots.forEach(function (d, i) { d.classList.toggle('is-on', i === best); });
        if (prev) prev.disabled = track.scrollLeft < 12;
        if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      }
      if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step() * 2, behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { track.scrollBy({ left: step() * 2, behavior: 'smooth' }); });
      track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
      window.addEventListener('resize', update);
      update();

      // autoplay: slide to the next video every few seconds, loop at the end
      function goTo(i) {
        var it = items[i];
        var pad = window.matchMedia('(max-width: 980px)').matches ? (track.clientWidth - it.offsetWidth) / 2 : 0;
        track.scrollTo({ left: it.offsetLeft - track.offsetLeft - pad, behavior: 'smooth' });
      }
      var pausedUntil = 0, hovering = false, inView = true;
      function hold(ms) { pausedUntil = Date.now() + ms; }
      ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) {
        car.addEventListener(ev, function () { hold(7000); }, { passive: true });
      });
      car.addEventListener('mouseenter', function () { hovering = true; });
      car.addEventListener('mouseleave', function () { hovering = false; hold(2000); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(car);
      }
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      setInterval(function () {
        if (reduce.matches || !inView || hovering || document.hidden || Date.now() < pausedUntil) return;
        if (!car.classList.contains('is-scrollable')) return;
        for (var k = 0; k < items.length; k++) {
          var v = items[k].querySelector('video');
          if (v && !v.paused && !v.ended) return;   // someone is watching a video
        }
        goTo(cur + 1 >= items.length ? 0 : cur + 1);
      }, 3500);
    });
  }

  function init() { initNav(); initDrawer(); initProduct(); initVids(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // video row: only one video plays at a time
  document.addEventListener('play', function (e) {
    if (!e.target || e.target.tagName !== 'VIDEO' || !e.target.closest('.vids')) return;
    document.querySelectorAll('.vids video').forEach(function (v) { if (v !== e.target) v.pause(); });
  }, true);
})();
