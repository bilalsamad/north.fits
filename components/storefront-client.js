import { PRINT_FEE, MAX_REFERENCE_BYTES, MAX_ORDER_REFERENCE_LENGTH, REFERENCE_ACCEPT, isPrintReference, customizationTotal } from '../lib/customization';
import { couponDiscount, couponError, normalizeCoupon, SALE_END, SALE_RATE } from '../lib/promotion';
import { NF_PAKISTAN_CITIES } from '../lib/pakistan-cities';
import { deliveryPrice, formatPrice, isCheckoutEmail, productPath, CASH_ON_DELIVERY, ONLINE_TRANSFER, isKarachi, paymentAllowed, paymentLabel } from '../lib/shop';

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

export function mountStorefront(PRODUCTS) {
  const SIZES = {
    Trousers: ['28', '30', '32', '34', '36'],
    Outfit: ['S', 'M', 'L', 'XL', 'XXL']
  };

  const CURRENCY = 'Rs. ';

  /* Badge: custom (bg/text colour) ya classic type (new/hot) */
  function badgeHtml(b) {
    if (!b || !b.label) return '';
    const cls = b.type ? ' badge ' + b.type : ' badge';
    const style = (b.bg || b.color)
      ? ' style="background:' + (b.bg || '#122b1e') + ';color:' + (b.color || '#f6f1e6') + ';border:0"'
      : '';
    return '<span class="' + cls.trim() + '"' + style + '>' + escapeHtml(b.label) + '</span>';
  }

  function productBadge(product) {
    if (product.inStock === false) return '<span class="badge sold-out-badge">Out of stock</span>';
    return badgeHtml(product.badge) || (product.new ? '<span class="badge new">New</span>' : '');
  }

  /* Gahra colour hai? — tooltip pill ka background dark/light karne ke liye */
  function isDarkColor(hex) {
    const h = String(hex || '').replace('#', '');
    const n = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h;
    if (!/^[0-9a-f]{6}$/i.test(n)) return false;
    const r = parseInt(n.slice(0, 2), 16);
    const g = parseInt(n.slice(2, 4), 16);
    const b = parseInt(n.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 150;
  }

  /* ---------- Product grid ---------- */
  function productCard(p) {
    const badge = productBadge(p);
    const old = p.oldPrice ? `<del>${CURRENCY}${p.oldPrice.toLocaleString()}</del>` : '';
    const imgs = (p.images && p.images.length) ? p.images.slice(0, 3) : [];
    const img = imgs.length
      ? `<img class="product-img" src="${escapeHtml(imgs[0])}" data-srcs="${imgs.map(encodeURIComponent).join('|')}" alt="${escapeHtml(p.name)}" loading="lazy" />`
      : '';
    const dots = (p.colors && p.colors.length)
      ? `<div class="color-dots">${p.colors.slice(0, 4).map((c) => `<span class="color-dot" style="background:${c.hex};color:${c.hex}" data-tip="${escapeHtml(c.name)}" data-tip-dark="${isDarkColor(c.hex) ? 1 : 0}" aria-label="Colour ${escapeHtml(c.name)}"></span>`).join('')}${p.colors.length > 4 ? `<span class="color-dot more">+${p.colors.length - 4}</span>` : ''}</div>`
      : '';

    return `
      <a class="product-card" href="${productPath(p.slug)}">
        <div class="product-visual ${escapeHtml(p.visual)}${img ? ' has-image' : ''}">${img}${badge}<span class="product-name">${escapeHtml(p.name)}</span></div>
        <div class="product-info">
          <p class="product-cat">${escapeHtml(p.category)}</p>
          <h4>${escapeHtml(p.name)}</h4>
          ${dots}
          <div class="product-bottom">
            <span class="price">${CURRENCY}${p.price.toLocaleString()}${old}</span>
          </div>
        </div>
      </a>`;
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-products] .product-img[data-srcs]').forEach(image => {
      const [cover, detail] = image.dataset.srcs.split('|').map(decodeURIComponent);
      if (!detail) return;
      image.addEventListener('mouseenter', () => { image.src = detail; });
      image.addEventListener('mouseleave', () => { image.src = cover; });
    });
  }

  /* ---------- Cart ---------- */
  const cartItems = new Map();
  const cartEl = document.querySelector('[data-cart]');
  const backdropEl = document.querySelector('[data-cart-backdrop]');
  const cartListEl = document.querySelector('[data-cart-list]');
  const cartCountEl = document.querySelector('[data-cart-count]');
  const cartTotalEl = document.querySelector('[data-cart-total]');
  let toastEl = document.querySelector('[data-toast]');
  let toastTimer = null;

  const CART_KEY = 'nf-cart';
  const COUPON_KEY = 'nf-cart-coupon';
  let activeCoupon = '';
  try { activeCoupon = normalizeCoupon(sessionStorage.getItem(COUPON_KEY)); } catch {}
  if (couponError(activeCoupon)) activeCoupon = '';

  function setCoupon(code) {
    activeCoupon = code;
    document.querySelectorAll('[data-coupon-form]').forEach(form => { form.elements.coupon.value = code; });
    try {
      if (code) sessionStorage.setItem(COUPON_KEY, code);
      else sessionStorage.removeItem(COUPON_KEY);
    } catch {}
  }

  function renderCouponForms(message = '') {
    document.querySelectorAll('[data-coupon-form]').forEach(form => {
      form.querySelector('[data-coupon-remove]').hidden = !activeCoupon;
      form.querySelector('[data-coupon-status]').textContent = message ||
        (activeCoupon ? activeCoupon + ' applied · ' + SALE_RATE + '% off products' : '');
    });
    document.querySelectorAll('[data-coupon-price]').forEach(preview => {
      const price = Number(preview.dataset.couponPrice);
      const discount = couponDiscount(price, activeCoupon);
      const result = preview.querySelector('[data-coupon-price-result]');
      preview.classList.toggle('coupon-active', Boolean(discount));
      result.hidden = !discount;
      result.textContent = discount ? formatPrice(price - discount) + ' after coupon' : '';
    });
  }

  document.addEventListener('submit', event => {
    const form = event.target.closest('[data-coupon-form]');
    if (!form) return;
    event.preventDefault();
    if (Date.now() >= SALE_END) {
      expireCoupon();
      return;
    }
    const code = normalizeCoupon(form.elements.coupon.value);
    const error = code ? couponError(code) : 'Enter a coupon code.';
    if (!error) setCoupon(code);
    updateCartUI();
    if (error) {
      form.querySelector('[data-coupon-status]').textContent = error;
      return;
    }
    showToast('Coupon applied · 12% off products');
    const feedback = form.querySelector('[data-coupon-status]');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feedback.animate([{ opacity: .3, transform: 'translateY(4px) scale(.97)' }, { opacity: 1, transform: 'none' }], 260);
    }
  });

  document.addEventListener('click', event => {
    const remove = event.target.closest('[data-coupon-remove]');
    if (!remove) return;
    setCoupon('');
    updateCartUI();
    remove.closest('[data-coupon-form]').querySelector('[data-coupon-status]').textContent = 'Coupon removed.';
  });

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify([...cartItems.entries()]));
    } catch (e) { /* storage unavailable */ }
  }

  function updateCartUI() {
    const count = [...cartItems.values()].reduce((a, b) => a + b.qty, 0);
    const total = [...cartItems.values()].reduce((a, b) => a + b.qty * b.price, 0);

    if (cartCountEl) {
      cartCountEl.textContent = count;
      /* Khaali cart par badge chhupa rehta hai — number sirf tab dikhe
         jab kuch add ho. */
      cartCountEl.classList.toggle('is-empty', count === 0);
    }
    const printCharges = customizationTotal([...cartItems.values()]);
    const printRow = cartEl.querySelector('[data-cart-customization]');
    printRow.hidden = !printCharges;
    printRow.lastElementChild.textContent = formatPrice(printCharges);
    if (cartTotalEl) cartTotalEl.textContent = formatPrice(total);
    const expired = couponError(activeCoupon);
    if (expired) setCoupon('');
    const discount = couponDiscount(total, activeCoupon);
    const discountRow = cartEl.querySelector('[data-cart-discount]');
    const discountedRow = cartEl.querySelector('[data-cart-discounted]');
    discountRow.hidden = discountedRow.hidden = !discount;
    discountRow.lastElementChild.textContent = '−' + formatPrice(discount);
    discountedRow.lastElementChild.textContent = formatPrice(total - discount);
    renderCouponForms(expired);

    if (cartListEl) {
      if (count === 0) {
        cartListEl.innerHTML = '<p class="cart-empty">Your cart is empty.<br />Start exploring the collection.</p>';
        return;
      }
      cartListEl.innerHTML = [...cartItems.entries()]
        .map(([key, item]) => {
          const col = item.colorName
            ? `<span class="color-dot-sm" style="background:${item.colorHex || '#999999'}"></span>${escapeHtml(item.colorName)}`
            : '';
          const detail = [escapeHtml(item.size), col].filter(Boolean).join(' · ');
          const thumb = (item.images && item.images.length)
            ? `<div class="cart-thumb has-img"><img src="${escapeHtml(item.images[0])}" alt="${escapeHtml(item.name)}" /></div>`
            : `<div class="cart-thumb ${escapeHtml(item.visual)}"></div>`;
          return `
          <li class="cart-item">
            ${thumb}
            <div class="cart-item-info">
              <h4>${escapeHtml(item.name)}</h4>
              <p>${escapeHtml(item.category)}${detail ? ' · ' + detail : ''} &times; ${item.qty}</p>
              ${referencePreview(item)}
            </div>
            <span class="cart-item-price">${formatPrice(item.price * item.qty)}</span>
            <button class="remove-btn" aria-label="Remove ${escapeHtml(item.name)}" data-remove="${escapeHtml(key)}">&times;</button>
          </li>`;
        })
        .join('');
    }
  }

  function referencePreview(item) {
    return isPrintReference(item.printReference)
      ? `<p>Custom back print · ${formatPrice(item.customizationFee * item.qty)}</p>
        <p>Custom prints are final sale for change-of-mind returns or exchanges.</p>
        <img src="${escapeHtml(item.printReference)}" alt="Back print reference" style="width:64px;height:64px;object-fit:contain" />`
      : '';
  }

  const acceptedPrintFiles = new WeakMap();
  let printPolicyDialog;

  function getPrintPolicyDialog() {
    if (printPolicyDialog) return printPolicyDialog;
    const dialog = document.createElement('dialog');
    dialog.className = 'print-policy-dialog';
    dialog.setAttribute('aria-labelledby', 'print-policy-title');
    dialog.setAttribute('aria-describedby', 'print-policy-description');
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="print-policy-title">Custom print policy</h2>
        <p id="print-policy-description">Your hoodie is printed with your design. After delivery, custom-printed items cannot be returned for a refund or exchanged for a change of mind.</p>
        <p>If your item arrives damaged, defective, or different from what you ordered, contact North Fits. Your consumer rights still apply.</p>
        <div class="print-policy-actions">
          <button class="btn btn-ghost" value="cancel" autofocus>Remove photo</button>
          <button class="btn btn-solid" value="accept">I agree, keep photo</button>
        </div>
      </form>`;
    document.body.appendChild(dialog);
    printPolicyDialog = dialog;
    return dialog;
  }

  document.addEventListener('change', async event => {
    const input = event.target;
    if (!input.matches('input[type="file"][name="printReference"], [data-qv-print] input[type="file"]')) return;
    acceptedPrintFiles.delete(input);
    const file = input.files[0];
    if (!file) return;
    const product = input.closest('[data-qv-print]')
      ? PRODUCTS[qv.index] : PRODUCTS.find(p => p.slug === input.form?.dataset.productOrder);
    if (!product?.customizable) return;

    if (!file.size || file.size > MAX_REFERENCE_BYTES || !REFERENCE_ACCEPT.split(',').includes(file.type)) {
      input.value = '';
      showToast('Choose a JPEG, PNG or WebP reference image up to 1 MB.', 'error');
      return;
    }
    const dialog = getPrintPolicyDialog();
    dialog.returnValue = '';
    const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
    dialog.showModal();
    await closed;
    if (input.files[0] !== file) return;
    if (dialog.returnValue === 'accept') acceptedPrintFiles.set(input, file);
    else input.value = '';
  });

  async function readAcceptedReference(input) {
    const file = input?.files[0];
    if (file && acceptedPrintFiles.get(input) !== file) {
      throw new Error('Confirm the custom print policy before adding your photo.');
    }
    return readReference(file);
  }

  async function readReference(file) {
    if (!file?.size) return null;
    if (file.size > MAX_REFERENCE_BYTES || !REFERENCE_ACCEPT.split(',').includes(file.type)) {
      throw new Error('Choose a JPEG, PNG or WebP reference image up to 1 MB.');
    }
    const used = [...cartItems.values()].reduce((sum, item) => sum + (item.printReference?.length || 0), 0);
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the reference image.'));
      reader.readAsDataURL(file);
    });
    if (!isPrintReference(data)) throw new Error('Choose a valid reference image.');
    if (used + data.length > MAX_ORDER_REFERENCE_LENGTH) throw new Error('The print references are too large for one order.');
    return data;
  }

  function addToCart(index, opts = {}) {
    ensureAudio();
    const p = PRODUCTS[index];
    if (!p || p.inStock === false) {
      showToast('This product is out of stock.', 'error');
      return;
    }
    const printReference = opts.printReference || null;
    const key = printReference ? crypto.randomUUID() : JSON.stringify([p.slug, opts.size, opts.colorName]);
    const existing = cartItems.get(key);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, 50);
    } else {
      cartItems.set(key, { ...p, index, size: opts.size || null, colorName: opts.colorName || null, colorHex: opts.colorHex || null, printReference, customizationFee: printReference ? PRINT_FEE : 0, qty: 1 });
    }
    updateCartUI();
    saveCart();
    const detail = [opts.size, opts.colorName].filter(Boolean).join(' · ');
    showToast(detail ? `${p.name} (${detail}) added to cart` : `${p.name} added to cart`);
  }

  /* ---------- Add-to-cart feedback (cart drawer khud NA khule) ----------
     Product add hote hi ek chhoti si product photo button se ud kar cart
     icon tak jati hai, cart icon halka bounce karta hai aur number pop
     hota hai. Cart drawer sirf cart icon par click se khulta hai. */

  function popCartBadge() {
    if (cartCountEl) {
      cartCountEl.classList.remove('pop');
      void cartCountEl.offsetWidth;
      cartCountEl.classList.add('pop');
    }
    const cartBtn = document.querySelector('[data-cart-open]');
    if (cartBtn) {
      cartBtn.classList.remove('bump');
      void cartBtn.offsetWidth;
      cartBtn.classList.add('bump');
      clearTimeout(cartBtn._bumpTimer);
      cartBtn._bumpTimer = setTimeout(() => cartBtn.classList.remove('bump'), 800);
    }
  }

  function flyToCart(sourceEl, imgSrc) {
    const cartBtn = document.querySelector('[data-cart-open]');
    if (!sourceEl || !cartBtn || typeof Element.prototype.animate !== 'function') {
      popCartBadge();
      return;
    }

    const from = sourceEl.getBoundingClientRect();
    const to = cartBtn.getBoundingClientRect();
    const size = 76;

    const flyer = document.createElement('div');
    flyer.className = 'fly-to-cart';
    if (imgSrc) {
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = '';
      flyer.appendChild(img);
    }
    flyer.style.width = size + 'px';
    flyer.style.height = size + 'px';
    flyer.style.left = (from.left + from.width / 2 - size / 2) + 'px';
    flyer.style.top = (from.top + from.height / 2 - size / 2) + 'px';
    document.body.appendChild(flyer);

    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);

    const anim = flyer.animate([
      { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.4 - 70}px) scale(0.66)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.14)`, opacity: 0.2 }
    ], {
      duration: 760,
      easing: 'cubic-bezier(0.35, 0.05, 0.35, 1)'
    });

    const done = () => {
      flyer.remove();
      popCartBadge();
    };
    anim.onfinish = done;
    anim.oncancel = () => flyer.remove();
  }

  function showToast(msg, type = 'success') {
    /* Toast ka element HTML pages mein nahi hai — pehli dafa khud bana lo.
       (Isse kisi page ki HTML chhedne ki zaroorat nahi.) */
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('data-toast', '');
      document.body.appendChild(toastEl);
    }
    toastEl.dataset.type = type;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ---------- Quick view — product modal ---------- */
  function buildQuickView() {
    if (document.querySelector('[data-qv]')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="qv-backdrop" data-qv-backdrop></div>
      <aside class="qv" data-qv role="dialog" aria-modal="true" aria-labelledby="qv-name">
        <button class="qv-close" data-qv-close aria-label="Close">&times;</button>
        <div class="qv-gallery">
          <span class="qv-badge" data-qv-badge></span>
          <div class="qv-stage" data-qv-stage>
            <div class="qv-imgs" data-qv-imgs></div>
            <div class="qv-dots" data-qv-dots></div>
            <button type="button" class="photo-expand" data-qv-expand aria-label="Open full-size product image" aria-haspopup="dialog" hidden></button>
          </div>
        </div>
        <div class="qv-info">
          <div class="qv-body">
            <p class="product-cat" data-qv-cat></p>
            <h3 id="qv-name" data-qv-name></h3>
            <div class="qv-price coupon-price-preview" data-coupon-price>
              <span class="price" data-qv-price></span>
              <span class="qv-save" data-qv-save></span>
              <strong data-coupon-price-result hidden></strong>
            </div>
            ${Date.now() < SALE_END ? `<form class="cart-coupon product-coupon" data-coupon-form hidden>
              <label for="qv-coupon-code">Coupon code</label>
              <div class="cart-coupon-field">
                <input id="qv-coupon-code" name="coupon" placeholder="Enter coupon" maxlength="32" autocomplete="off" />
                <button class="btn btn-ghost" type="submit">Apply</button>
                <button class="btn btn-ghost" type="button" data-coupon-remove hidden>Remove</button>
              </div>
              <p data-coupon-status role="status"></p>
            </form>` : ''}
            <p class="qv-desc" data-qv-desc></p>
            <div class="qv-row">
              <span class="qv-label">Colour</span>
              <div class="qv-colors" data-qv-colors></div>
            </div>
            <div class="qv-row">
              <span class="qv-label">Size</span>
              <div class="qv-sizes" data-qv-sizes></div>
              <p class="qv-note" data-qv-note></p>
            </div>
            <label class="co-field" data-qv-print hidden>
              <strong>Customization available</strong>
              Add reference picture for print (optional)
              <input type="file" accept="${REFERENCE_ACCEPT}" />
              <small>Customization charges are extra: Rs. ${PRINT_FEE} per hoodie. JPEG, PNG or WebP, up to 1 MB.</small>
            </label>
            <a class="qv-insta" data-qv-insta href="#" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1"/></svg>
              <span data-qv-link-label>View on Instagram</span>
            </a>
          </div>
          <button class="btn btn-solid qv-add" data-qv-add>Add to Cart</button>
        </div>
      </aside>`;

    document.body.appendChild(wrap);
    wrap.querySelector('[data-qv-close]').addEventListener('click', closeQuickView);
    wrap.querySelector('[data-qv-backdrop]').addEventListener('click', closeQuickView);

    const stageEl = wrap.querySelector('[data-qv-stage]');
    let pointX = null;
    let pointY = null;
    stageEl.addEventListener('pointerdown', (e) => {
      pointX = e.clientX;
      pointY = e.clientY;
      qvSwipeGuard = false;
    }, { passive: true });
    stageEl.addEventListener('pointerup', (e) => {
      if (pointX === null) return;
      const dx = e.clientX - pointX;
      const dy = e.clientY - pointY;
      pointX = null;
      pointY = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        /* Swipe = image change; click par lightbox mat kholo */
        if (qv.index === null || !PRODUCTS[qv.index]) return;
        qvSwipeGuard = true;
        const total = galleryVisuals(PRODUCTS[qv.index]).length;
        const next = dx < 0 ? Math.min(qv.imgIdx + 1, total - 1) : Math.max(qv.imgIdx - 1, 0);
        setQvImage(next);
      }
    });
  }

  const qv = { index: null, size: null, colorIdx: 0, imgIdx: 0 };
  /* Swipe ke baad aane wali click ko ignore karne ke liye */
  let qvSwipeGuard = false;

  function galleryVisuals(p) {
    /* Khaas colour photo — agar selected colour ke liye colorImages set ho
       to SIRF wohi image dikhe (normal slides mein yeh kabhi nahi aati) */
    const sel = (p.colors && p.colors[qv.colorIdx]) || null;
    const cmap = p.colorImages || {};
    const special = sel ? (cmap[sel.name] || cmap[sel.hex] || null) : null;
    if (special) return [special, p.colorBackImages?.[sel.name]].filter(Boolean).map(src => ({ visual: 'visual-img', variant: '', src }));
    if (p.images && p.images.length) {
      return p.images.slice(0, 3).map((src) => ({ visual: 'visual-img', variant: '', src }));
    }
    return [
      { visual: p.visual, variant: '' },
      { visual: p.visual, variant: ' qv-v2' },
      { visual: p.visual, variant: ' qv-v3' }
    ];
  }

  /* Gallery dobara banao — colour change hone par bhi yehi call hota hai */
  function renderQvGallery() {
    const p = PRODUCTS[qv.index];
    const el = document.querySelector('[data-qv]');
    if (!p || !el) return;
    const imgs = galleryVisuals(p);
    el.querySelector('[data-qv-imgs]').innerHTML = imgs
      .map((g, i) => g.src
        ? `<div class="qv-img visual-img${i === 0 ? ' active' : ''}" data-qv-img="${i}"><img class="qv-photo" src="${escapeHtml(g.src)}" alt="${escapeHtml(p.name)}" /></div>`
        : `<div class="qv-img ${g.visual}${g.variant}${i === 0 ? ' active' : ''}" data-qv-img="${i}"></div>`)
      .join('');
    const dotsEl = el.querySelector('[data-qv-dots]');
    dotsEl.innerHTML = imgs
      .map((g, i) => `<button class="qv-dot${i === 0 ? ' active' : ''}" data-qv-dot="${i}" aria-label="Image ${i + 1}"></button>`)
      .join('');
    dotsEl.style.display = imgs.length < 2 ? 'none' : '';
    el.querySelector('[data-qv-expand]').hidden = !imgs.some(image => image.src);
    setQvImage(0);
  }

  function setQvImage(i) {
    qv.imgIdx = i;
    document.querySelectorAll('[data-qv-img]').forEach((img, k) => img.classList.toggle('active', k === i));
    document.querySelectorAll('[data-qv-dot]').forEach((dot, k) => dot.classList.toggle('active', k === i));
  }

  function openQuickView(index) {
    buildQuickView();
    /* Validate — ghalat/NaN index ya product na mile to KUCH MAT KHOLO.
       Purani/stale content kabhi na dikhe — is liye fail par modal band. */
    index = Number(index);
    const p = Number.isInteger(index) && index >= 0 && index < PRODUCTS.length
      ? PRODUCTS[index]
      : null;
    if (!p) { closeQuickView(); return; }

    /* Har naye open par purane state ko saaf karo — yehi "kabhi kabhi
       pichli product ki image dikhti thi" wali stale-state thi:
       - qvSwipeGuard: swipe ke baad photo-click ko ignore karta tha
       - qv.index: close ke baad bhi purana reh jata tha (lightbox/stage) */
    qvSwipeGuard = false;
    closeZoom();

    qv.index = index;
    qv.size = null;
    qv.colorIdx = 0;
    qv.imgIdx = 0;

    const el = document.querySelector('[data-qv]');
    const badge = productBadge(p);
    el.querySelector('.qv-badge').innerHTML = badge;
    el.querySelector('[data-qv-cat]').textContent = p.category;
    el.querySelector('[data-qv-name]').textContent = p.name;
    el.querySelector('[data-qv-price]').innerHTML =
      `<span data-coupon-base>${formatPrice(p.price)}</span>` + (p.oldPrice ? `<del>${formatPrice(p.oldPrice)}</del>` : '');
    el.querySelector('[data-qv-save]').textContent = p.oldPrice
      ? `Save ${CURRENCY}${(p.oldPrice - p.price).toLocaleString()}`
      : '';
    el.querySelector('[data-qv-desc]').textContent = p.desc || '';
    el.querySelector('[data-coupon-price]').dataset.couponPrice = p.inStock === false ? '0' : p.price;
    const productCoupon = el.querySelector('[data-coupon-form]');
    if (productCoupon) {
      productCoupon.hidden = p.inStock === false || Date.now() >= SALE_END;
      productCoupon.elements.coupon.value = activeCoupon;
    }
    updateCartUI();

    const print = el.querySelector('[data-qv-print]');
    print.hidden = !p.customizable;
    print.querySelector('input').value = '';
    el.querySelector('[data-qv-link-label]').textContent = p.customizable ? 'View Detailing' : 'View on Instagram';
    const instaLink = el.querySelector('[data-qv-insta]');
    if (instaLink) {
      const url = (p.insta || '').trim();
      if (url) {
        instaLink.href = /^https?:\/\//i.test(url) ? url : 'https://' + url;
        instaLink.style.display = '';
      } else {
        instaLink.style.display = 'none';
      }
    }

    const qvColors = Array.isArray(p.colors) ? p.colors : [];
    el.querySelector('[data-qv-colors]').innerHTML = qvColors
      .map((c, i) => `<button type="button" class="qv-color-choice${i === 0 ? ' active' : ''}" data-qv-color="${i}" aria-pressed="${i === 0}"><span style="background:${c.hex}" aria-hidden="true"></span>${escapeHtml(c.name)}</button>`)
      .join('');

    renderQvGallery();

    const pSizes = (p.sizes && p.sizes.length) ? p.sizes : (SIZES[p.category] || []);
    el.querySelector('[data-qv-sizes]').innerHTML = pSizes
      .map((s) => `<button type="button" class="qv-size" data-qv-size="${escapeHtml(s)}" aria-pressed="false">${escapeHtml(s)}</button>`)
      .join('');
    el.querySelector('[data-qv-note]').textContent = '';
    el.querySelector('[data-qv-add]').disabled = true;

    document.querySelector('[data-qv-backdrop]').classList.add('open');
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    const el = document.querySelector('[data-qv]');
    const backdrop = document.querySelector('[data-qv-backdrop]');
    if (el) {
      el.classList.remove('open');
      backdrop?.classList.remove('open');
    }
    /* Stale state hamesha saaf — doosri product khulte waqt purani
       index/guard/lightbox ki wajah se purani image na aaye */
    qv.index = null;
    qvSwipeGuard = false;
    closeZoom();
    document.body.style.overflow = '';
  }

  document.addEventListener('click', async (e) => {
    const qvDot = e.target.closest('[data-qv-dot]');
    if (qvDot) { setQvImage(Number(qvDot.dataset.qvDot)); return; }

    const qvColor = e.target.closest('[data-qv-color]');
    if (qvColor) {
      qv.colorIdx = Number(qvColor.dataset.qvColor);
      document.querySelectorAll('[data-qv-color]').forEach((b, i) => {
        b.classList.toggle('active', i === qv.colorIdx);
        b.setAttribute('aria-pressed', String(i === qv.colorIdx));
      });
      /* Colour badla → image area refresh (colour-wise khaas photo aati hai) */
      renderQvGallery();
      return;
    }

    const qvSize = e.target.closest('[data-qv-size]');
    if (qvSize) {
      qv.size = qvSize.dataset.qvSize;
      document.querySelectorAll('[data-qv-size]').forEach(b => {
        b.classList.toggle('active', b === qvSize);
        b.setAttribute('aria-pressed', String(b === qvSize));
      });
      const addBtn = document.querySelector('[data-qv-add]');
      if (addBtn) addBtn.disabled = PRODUCTS[qv.index]?.inStock === false;
      const note = document.querySelector('[data-qv-note]');
      if (note) note.textContent = '';
      return;
    }

    const qvAdd = e.target.closest('[data-qv-add]');
    if (qvAdd) {
      if (!qv.size) {
        const note = document.querySelector('[data-qv-note]');
        if (note) note.textContent = 'Please select a size first.';
        return;
      }
      const p = PRODUCTS[qv.index];
      if (!p) return;
      const selColor = (p.colors && p.colors[qv.colorIdx]) || null;
      const cmap = p.colorImages || {};
      const colorImg = selColor ? (cmap[selColor.name] || cmap[selColor.hex] || '') : '';
      const flyImg = colorImg || (p.images && p.images[0]) || '';
      const { index, size } = qv;
      try {
        const printReference = p.customizable ? await readAcceptedReference(document.querySelector('[data-qv-print] input')) : null;
        if (qv.index !== index) return;
        addToCart(index, { size, colorName: selColor?.name ?? null, colorHex: selColor?.hex, printReference });
      } catch (error) {
        showToast(error.message, 'error');
        return;
      }
      /* Product add → cart drawer NA kholo. Sirf photo cart tak udi aur
         cart icon par number + animation. Drawer cart icon se khulega. */
      flyToCart(qvAdd, flyImg);
      qvAdd.classList.remove('pop');
      void qvAdd.offsetWidth;
      qvAdd.classList.add('pop');
      setTimeout(() => closeQuickView(), 300);
      return;
    }

    const product = e.target.closest('[data-product]');
    if (product) {
      search?.close();
      openQuickView(Number(product.dataset.index));
      return;
    }

    const remove = e.target.closest('[data-remove]');
    if (remove) {
      cartItems.delete(remove.dataset.remove);
      updateCartUI();
      saveCart();

    }
  });

  /* =========================================================
     Image Lightbox — quick view ki photo par click → fullscreen
     zoom in/out, drag-pan, mouse-wheel zoom, prev/next
     ========================================================= */
  const zb = { el: null, img: null, srcs: [], idx: 0, scale: 1, tx: 0, ty: 0, min: 1, max: 4 };

  function buildZoomBox() {
    if (zb.el) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="zb" data-zb role="dialog" aria-modal="true" aria-label="Image viewer">
        <p class="zb-hint">Scroll to zoom · Drag to move · Double-click to reset</p>
        <button class="zb-close" data-zb-close aria-label="Close image viewer">&times;</button>
        <p class="zb-count" data-zb-count></p>
        <button class="zb-nav zb-prev" data-zb-prev aria-label="Previous image">&#10094;</button>
        <button class="zb-nav zb-next" data-zb-next aria-label="Next image">&#10095;</button>
        <div class="zb-stage" data-zb-stage>
          <img class="zb-img" data-zb-img alt="Product image" draggable="false" />
        </div>
        <div class="zb-bar">
          <button class="zb-btn" data-zb-out aria-label="Zoom out">&#8722;</button>
          <span class="zb-zoom" data-zb-zoom>100%</span>
          <button class="zb-btn" data-zb-in aria-label="Zoom in">+</button>
          <button class="zb-btn" data-zb-reset aria-label="Reset zoom">Reset</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    zb.el = wrap.querySelector('[data-zb]');
    zb.img = wrap.querySelector('[data-zb-img]');
    const stage = wrap.querySelector('[data-zb-stage]');
    const zoomLabel = wrap.querySelector('[data-zb-zoom]');

    let panning = false;
    let panStart = null;
    let startTX = 0;
    let startTY = 0;
    let suppressClick = false;
    let swipeX = null;
    let swipeY = null;

    function applyZoom() {
      zb.img.style.transform = `translate(${zb.tx}px, ${zb.ty}px) scale(${zb.scale})`;
      zoomLabel.textContent = Math.round(zb.scale * 100) + '%';
    }

    function clampPan() {
      if (!zb.img.naturalWidth) return;
      const iw = zb.img.naturalWidth * zb.scale;
      const ih = zb.img.naturalHeight * zb.scale;
      const maxX = Math.max(0, (iw - zb.el.clientWidth) / 2 + 60);
      const maxY = Math.max(0, (ih - zb.el.clientHeight) / 2 + 60);
      zb.tx = Math.max(-maxX, Math.min(maxX, zb.tx));
      zb.ty = Math.max(-maxY, Math.min(maxY, zb.ty));
    }

    function resetZoom() {
      zb.scale = 1; zb.tx = 0; zb.ty = 0;
      applyZoom();
    }

    function zoomAt(cx, cy, factor) {
      const ns = Math.max(zb.min, Math.min(zb.max, zb.scale * factor));
      const k = ns / zb.scale;
      zb.tx = cx - (cx - zb.tx) * k;
      zb.ty = cy - (cy - zb.ty) * k;
      zb.scale = ns;
      if (zb.scale <= 1) { zb.tx = 0; zb.ty = 0; }
      clampPan();
      applyZoom();
    }

    function setZbImage(i) {
      if (!zb.srcs.length) return;
      zb.idx = (i + zb.srcs.length) % zb.srcs.length;
      zb.img.src = zb.srcs[zb.idx];
      resetZoom();
      wrap.querySelector('[data-zb-count]').textContent = `${zb.idx + 1} / ${zb.srcs.length}`;
      wrap.querySelector('[data-zb-prev]').hidden = zb.srcs.length < 2;
      wrap.querySelector('[data-zb-next]').hidden = zb.srcs.length < 2;
    }
    zb.setImage = setZbImage;

    wrap.querySelector('[data-zb-close]').addEventListener('click', closeZoom);
    wrap.querySelector('[data-zb-in]').addEventListener('click', () => zoomAt(0, 0, 1.25));
    wrap.querySelector('[data-zb-out]').addEventListener('click', () => zoomAt(0, 0, 0.8));
    wrap.querySelector('[data-zb-reset]').addEventListener('click', resetZoom);
    wrap.querySelector('[data-zb-prev]').addEventListener('click', (e) => {
      e.stopPropagation();
      setZbImage(zb.idx - 1);
      if (qv.index !== null) setQvImage(zb.idx);
    });
    wrap.querySelector('[data-zb-next]').addEventListener('click', (e) => {
      e.stopPropagation();
      setZbImage(zb.idx + 1);
      if (qv.index !== null) setQvImage(zb.idx);
    });

    stage.addEventListener('click', (e) => {
      if (suppressClick) { suppressClick = false; return; }
      if (e.target === stage) closeZoom();
    });

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      zoomAt(
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
        e.deltaY < 0 ? 1.18 : 1 / 1.18
      );
    }, { passive: false });

    zb.img.addEventListener('dblclick', () => {
      if (zb.scale > 1) { resetZoom(); } else { zoomAt(0, 0, 2.4); }
    });

    stage.addEventListener('pointerdown', (e) => {
      /* Zoom na ho to swipe = prev/next image (mobile) */
      if (zb.scale <= 1) {
        swipeX = e.clientX;
        swipeY = e.clientY;
        return;
      }
      panning = true;
      panStart = { x: e.clientX, y: e.clientY };
      startTX = zb.tx; startTY = zb.ty;
      stage.classList.add('panning');
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!panning || !panStart) return;
      zb.tx = startTX + (e.clientX - panStart.x);
      zb.ty = startTY + (e.clientY - panStart.y);
      clampPan();
      applyZoom();
    });
    function endPan(e) {
      /* Zoom na ho to horizontal swipe se image change */
      if (!panning && swipeX !== null && e) {
        const dx = e.clientX - swipeX;
        const dy = e.clientY - swipeY;
        swipeX = null; swipeY = null;
        if (zb.srcs.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          setZbImage(zb.idx + (dx < 0 ? 1 : -1));
          if (qv.index !== null) setQvImage(zb.idx);
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 0);
        }
        return;
      }
      swipeX = null; swipeY = null;
      if (!panning) return;
      panning = false;
      stage.classList.remove('panning');
      if (panStart && (Math.abs(zb.tx - startTX) > 4 || Math.abs(zb.ty - startTY) > 4)) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
      }
      panStart = null;
    }
    stage.addEventListener('pointerup', endPan);
    stage.addEventListener('pointercancel', endPan);
  }

  function openZoom(srcs, idx, opener = document.activeElement) {
    buildZoomBox();
    if (!zb.el || !srcs || !srcs.length) return;
    zb.srcs = srcs;
    zb.setImage(idx || 0);
    zb.opener = opener;
    zb.el.classList.add('open');
    document.body.style.overflow = 'hidden';
    zb.el.querySelector('[data-zb-close]').focus();
  }

  function closeZoom() {
    if (!zb.el?.classList.contains('open')) return;
    zb.el.classList.remove('open');
    zb.opener?.focus();
    zb.opener = null;
    if (!document.querySelector('.qv.open')) {
      document.body.style.overflow = '';
    }
  }

  /* Quick view ki photo par click → fullscreen lightbox */
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-gallery-expand]');
    if (trigger) {
      const gallery = trigger.closest('[data-image-gallery]');
      const thumbnails = [...gallery.querySelectorAll('[data-gallery-thumbnail]')];
      const sources = thumbnails.length ? thumbnails : [gallery.querySelector('[data-gallery-main]')];
      openZoom(sources.map(image => image.getAttribute('src')), Number(trigger.dataset.galleryExpand), trigger);
      return;
    }

    const expand = e.target.closest('[data-qv-expand]');
    const photo = e.target.closest('.qv-img.active .qv-photo');
    if ((expand || photo) && qv.index !== null) {
      if (photo && qvSwipeGuard) { qvSwipeGuard = false; return; } // swipe tha, tap nahi
      const p = PRODUCTS[qv.index];
      if (!p) return;
      const srcs = galleryVisuals(p).map((g) => g.src).filter(Boolean);
      if (srcs.length) openZoom(srcs, qv.imgIdx, expand || document.querySelector('[data-qv-expand]'));
    }
  });

  /* ---------- Search ---------- */
  function matchesQuery(p, term) {
    const hay = [
      p.name,
      p.category,
      p.desc,
      p.badge ? p.badge.label : '',
      ...((Array.isArray(p.colors) ? p.colors : []).map((c) => c.name))
    ].join(' ').toLowerCase();
    return term.split(/\s+/).every((w) => hay.includes(w));
  }

  function buildSearch() {
    if (document.querySelector('[data-search]')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="search-backdrop" data-search-backdrop></div>
      <section class="search-panel" data-search role="dialog" aria-modal="true" aria-label="Search products">
        <div class="search-bar">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
          <input class="search-input" data-search-input type="text" placeholder="Search trousers, outfits, co-ords, colours…" aria-label="Search products" autocomplete="off" spellcheck="false" />
          <button class="search-clear" data-search-clear aria-label="Clear search" tabindex="-1">&times;</button>
        </div>
        <p class="search-meta" data-search-meta>Type a keyword to search the collection.</p>
        <div class="search-grid" data-search-grid></div>
      </section>`;

    document.body.appendChild(wrap);

    const panel = wrap.querySelector('[data-search]');
    const backdrop = wrap.querySelector('[data-search-backdrop]');
    const input = wrap.querySelector('[data-search-input]');
    const grid = wrap.querySelector('[data-search-grid]');
    const meta = wrap.querySelector('[data-search-meta]');
    const clearBtn = wrap.querySelector('[data-search-clear]');

    function render(q) {
      const raw = q.trim();
      const term = raw.toLowerCase();
      if (!term) {
        meta.textContent = 'Type a keyword to search the collection.';
        grid.innerHTML = '';
        clearBtn.style.visibility = 'hidden';
        return;
      }
      clearBtn.style.visibility = 'visible';
      const matches = PRODUCTS.filter((p) => matchesQuery(p, term));
      if (matches.length === 0) {
        meta.textContent = `\u201C${raw}\u201D \u2014 no results found.`;
        grid.innerHTML = '';
        return;
      }
      meta.textContent = `${matches.length} result${matches.length === 1 ? '' : 's'} for \u201C${raw}\u201D`;
      grid.innerHTML = matches.map(productCard).join('');
    }

    function openSearch() {
      backdrop.classList.add('open');
      panel.classList.add('open');
      document.body.style.overflow = 'hidden';
      input.value = '';
      render('');
      input.focus();
    }

    function closeSearch() {
      backdrop.classList.remove('open');
      panel.classList.remove('open');
      document.body.style.overflow = '';
    }

    backdrop.addEventListener('click', closeSearch);
    clearBtn.addEventListener('click', () => { input.value = ''; render(''); input.focus(); });
    input.addEventListener('input', () => render(input.value));

    document.querySelectorAll('.icon-btn[aria-label="Search"]').forEach((btn) => {
      if (btn.dataset.searchBound) return;
      btn.dataset.searchBound = '1';
      btn.addEventListener('click', openSearch);
    });

    return { open: openSearch, close: closeSearch };
  }

  const search = buildSearch();

  function openCart() {
    ensureAudio();
    updateCartUI();
    cartEl?.classList.add('open');
    backdropEl?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartEl?.classList.remove('open');
    backdropEl?.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.querySelector('[data-cart-open]')?.addEventListener('click', openCart);
  document.querySelector('[data-cart-close]')?.addEventListener('click', closeCart);
  backdropEl?.addEventListener('click', closeCart);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && printPolicyDialog?.open) return;
    if (e.key === 'Escape' && zb.el?.classList.contains('open')) {
      closeZoom();
      return;
    }
    if (e.key === 'Escape') { search?.close(); closeQuickView(); closeZoom(); closeCart(); closeCheckout(); if (document.querySelector('[data-rc]')?.classList.contains('open')) closeReceiptGoHome(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (!e.target.closest('.co input, .co textarea')) return;
    e.preventDefault();
    const focusables = [...document.querySelectorAll('.co input, .co textarea')]
      .filter((el) => !el.disabled && el.offsetParent !== null);
    const idx = focusables.indexOf(e.target);
    const next = focusables[idx + 1];
    if (next) next.focus();
    else e.target.blur();
  });

  /* ---------- Mobile menu ---------- */
  const navToggle = document.querySelector('.nav-toggle');
  const mobileMenu = document.querySelector('[data-mobile-menu]');

  if (navToggle && mobileMenu) {
    const mobileNavViewport = window.matchMedia('(max-width: 768px)');

    navToggle.addEventListener('click', () => {
      mobileMenu.showModal();
      navToggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('nav-open');
    });

    mobileMenu.addEventListener('click', (event) => {
      const outside = event.target === mobileMenu && event.clientX > mobileMenu.getBoundingClientRect().right;
      if (outside || event.target.closest('[data-mobile-menu-close], a')) mobileMenu.close();
    });

    mobileMenu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') event.stopPropagation();
    });

    mobileMenu.addEventListener('close', () => {
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('nav-open');
    });

    mobileNavViewport.addEventListener('change', (event) => {
      if (!event.matches && mobileMenu.open) mobileMenu.close();
    });
  }

  /* ---------- Inquiry form ----------
     Har page ke bottom par "Send Inquiry" form — customer apni
     unique/different inquiry text likh kar bhejta hai aur woh
     email (salels.northfits@gmail.com) par receive hoti hai
     FormSubmit ke zariye (koi backend nahi chahiye). */
  const INQUIRY_EMAIL = process.env.NEXT_PUBLIC_INQUIRY_EMAIL || '';
  const FORMSUBMIT_URL = 'https://formsubmit.co/ajax/' + INQUIRY_EMAIL;
  const EMAIL_SOURCE_URL = location.origin + location.pathname;
  const EMAIL_QUEUE_KEY = 'nf-email-queue-v1';

  /* FormSubmit kabhi-kabhi HTTP 200 ke saath bhi
     {"success":"false"} return karta hai. Is liye sirf fetch chalna
     nahi — actual response bhi check karna zaroori hai. */
  async function postToFormSubmit(payload) {
    try {
      const res = await fetch(FORMSUBMIT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          ...payload,
          _template: 'table',
          _captcha: 'false',
          _url: EMAIL_SOURCE_URL
        })
      });
      const raw = await res.text();
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch (e) { /* plain text response */ }
      const ok = res.ok && String(parsed && parsed.success).toLowerCase() === 'true';
      if (!ok) console.warn('FormSubmit ne email accept nahi ki:', raw || ('HTTP ' + res.status));
      return ok;
    } catch (e) {
      console.warn('FormSubmit request fail:', e && e.message ? e.message : e);
      return false;
    }
  }

  /* Jo email temporarily fail ho, usse browser mein rakho aur agle
     load / online event par dobara bhejo — order email zaya na ho. */
  function queueEmail(payload) {
    try {
      const q = JSON.parse(localStorage.getItem(EMAIL_QUEUE_KEY) || '[]');
      if (!Array.isArray(q)) return;
      q.push({ payload, at: Date.now() });
      localStorage.setItem(EMAIL_QUEUE_KEY, JSON.stringify(q.slice(-20)));
    } catch (e) { /* storage unavailable */ }
  }

  async function flushEmailQueue() {
    if (!INQUIRY_EMAIL) return;
    let q = [];
    try { q = JSON.parse(localStorage.getItem(EMAIL_QUEUE_KEY) || '[]'); } catch (e) { return; }
    if (!Array.isArray(q) || !q.length) return;

    const pending = [];
    for (const item of q) {
      const ok = await postToFormSubmit(item.payload);
      if (!ok) pending.push(item);
    }
    try {
      if (pending.length) localStorage.setItem(EMAIL_QUEUE_KEY, JSON.stringify(pending.slice(-20)));
      else localStorage.removeItem(EMAIL_QUEUE_KEY);
    } catch (e) { /* ignore */ }
  }

  window.addEventListener('online', flushEmailQueue);
  flushEmailQueue();

  document.querySelectorAll('[data-inquiry]').forEach((form) => {
    const note = form.parentElement.querySelector('[data-inquiry-note]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input, textarea');
      const msg = (input && input.value || '').trim();
      if (!msg) return;
      if (!INQUIRY_EMAIL) {
        if (note) note.textContent = 'Online inquiries are currently unavailable.';
        return;
      }

      if (note) note.textContent = 'Sending your inquiry…';

      const sent = await postToFormSubmit({
        _subject: 'North Fits - New Customer Inquiry',
        Inquiry: msg,
        Page: location.pathname.split('/').pop() || 'index.html',
        Sent: new Date().toLocaleString()
      });

      if (note) {
        note.textContent = sent
          ? 'Inquiry sent.'
          : 'Could not send — please try again in a moment.';
      }
      /* Fail hon par text bhi rehne do taake customer dobara na likhe */
      if (sent) form.reset();
      else queueEmail({
        _subject: 'North Fits - New Customer Inquiry',
        Inquiry: msg,
        Page: location.pathname.split('/').pop() || 'index.html',
        Sent: new Date().toLocaleString()
      });
    });
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Header shadow on scroll ---------- */
  window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    if (!header) return;
    if (window.scrollY > 8) {
      header.style.boxShadow = '0 8px 30px rgba(14, 35, 24, 0.08)';
    } else {
      header.style.boxShadow = 'none';
    }
  });

  updateCartUI();
  /* =========================================================
     NORTH FITS — Checkout Flow
     ========================================================= */

  const CO_STEPS = ['Items', 'Contact', 'Address', 'Confirm'];

  /* =========================================================
     CHECKOUT — normal order flow (pre-order / lucky-draw / VIP
     15% discount system website se hata diya gaya hai).
     ========================================================= */
  const checkout = { step: 0, processing: false, city: null };

  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTransactionSound() {
    ensureAudio();
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t = now + i * 0.11;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  function buildCheckout() {
    if (document.querySelector('[data-co]')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="co-backdrop" data-co-backdrop></div>
      <section class="co" data-co role="dialog" aria-modal="true" aria-label="Checkout">
        <button class="co-close" data-co-close aria-label="Close checkout">&times;</button>
        <header class="co-head">
          <p class="co-kicker" data-co-kicker>Secure Checkout</p>
          <h3 data-co-title>Checkout</h3>
          <div class="co-steps" data-co-steps></div>
        </header>

        <div class="co-track">
          <div class="co-track-inner" data-co-track>
            <section class="co-slide" data-co-slide="0">
              <p class="co-kicker">Your Order</p>
              <h4 class="co-slide-title">Item Summary</h4>
              <ul class="co-items" data-co-items></ul>
              <div class="co-total-row"><span>Subtotal</span><strong data-co-subtotal>Rs. 0</strong></div>
              <div class="co-total-row" data-co-customization hidden><span>Customization charges</span><strong></strong></div>
            </section>

            <section class="co-slide" data-co-slide="1">
              <p class="co-kicker">Contact</p>
              <h4 class="co-slide-title">Your Details</h4>
              <div class="co-form">
                <label class="co-field">Full Name
                  <input data-co-name type="text" placeholder="e.g. Ahsan Raza" autocomplete="name" />
                </label>
                <label class="co-field">WhatsApp Number
                  <input data-co-whatsapp type="tel" inputmode="numeric" placeholder="03xx-xxxxxxx" autocomplete="tel" />
                </label>
                <label class="co-field">Contact Number
                  <input data-co-contact type="tel" inputmode="numeric" placeholder="03xx-xxxxxxx" autocomplete="tel" />
                </label>
                <label class="co-field">Email address
                  <input data-co-email type="email" autocomplete="email" autocapitalize="none" maxlength="254" required placeholder="you@example.com" />
                  <small>We’ll send your order confirmation to this address.</small>
                </label>
              </div>
              <p class="co-error" data-co-error aria-live="polite"></p>
            </section>

            <section class="co-slide" data-co-slide="2">
              <p class="co-kicker">Delivery</p>
              <h4 class="co-slide-title">Shipping Address</h4>
              <div class="co-form">
                <label class="co-field">Full Address
                  <textarea data-co-address rows="3" placeholder="House, Street, Block, Area / City"></textarea>
                </label>
                <label class="co-field">Nearest Landmark
                  <input data-co-landmark type="text" placeholder="e.g. Near Al-Falah Market" />
                </label>
                <label class="co-field">Postal Code <span class="co-req-opt">(optional)</span>
                  <input data-co-postal type="text" inputmode="numeric" placeholder="e.g. 54000" />
                </label>
              </div>
              <p class="co-error" data-co-error2></p>
            </section>

            <section class="co-slide" data-co-slide="3">
              <p class="co-kicker">Confirm</p>
              <h4 class="co-slide-title">Order Summary</h4>
              <ul class="co-items" data-co-review></ul>
              <div class="co-delivery">
                <div class="co-field">
                  <label for="co-city">Delivery City</label>
                  <input id="co-city" data-co-city type="text" role="combobox" aria-autocomplete="list"
                    aria-controls="co-city-options" aria-expanded="false" aria-required="true"
                    aria-describedby="co-city-error" autocomplete="off" placeholder="Search city" maxlength="100" />
                  <div id="co-city-options" class="co-city-options" role="listbox" aria-label="Delivery cities" hidden></div>
                </div>
                <label class="co-field" data-co-city-other-field hidden>
                  City or Town Name
                  <input data-co-city-other type="text" autocomplete="off" maxlength="100"
                    aria-describedby="co-city-error" placeholder="Enter your city or town" />
                </label>
                <p id="co-city-error" class="co-error" data-co-city-error aria-live="polite"></p>
                <fieldset class="co-field" data-co-payment hidden>
                  <legend>Payment method</legend>
                  <label data-co-cod><input type="radio" name="co-payment" value="${CASH_ON_DELIVERY}" /> Cash on Delivery</label>
                  <label><input type="radio" name="co-payment" value="${ONLINE_TRANSFER}" /> Online Transfer</label>
                  <small data-co-payment-note aria-live="polite"></small>
                </fieldset>
                <p class="co-error" data-co-submit-error role="alert"></p>
                <div class="co-del-row">
                  <span>Subtotal</span>
                  <strong data-co-review-subtotal>Rs. 0</strong>
                </div>
                <div class="co-del-row" data-co-customization hidden><span>Customization charges</span><strong></strong></div>
                <div class="co-del-row" data-co-discount hidden>
                  <span>12.12 · 12% discount</span><strong></strong>
                </div>
                <div class="co-del-row">
                  <span>Delivery Charges</span>
                  <strong data-co-ship aria-live="polite">—</strong>
                </div>
              </div>
              <div class="co-total-row co-net-row">
                <span>Total</span><strong data-co-net aria-live="polite">—</strong>
              </div>
            </section>
          </div>
        </div>

        <footer class="co-foot">
          <button class="btn btn-ghost co-back-btn" data-co-back>Back</button>
          <button class="btn btn-solid co-next-btn" data-co-next>Continue</button>
        </footer>

        <div class="co-success" data-co-success>
          <div class="co-loading" data-co-loading>
            <div class="co-loader">
              <span class="co-loader-ring r1"></span>
              <span class="co-loader-ring r2"></span>
              <img src="/NORTH%20FITS%20LOGO.png" alt="North Fits" />
            </div>
            <p>Processing your order…</p>
          </div>
          <div class="co-tick" data-co-tick style="display:none">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle class="co-tick-circle" cx="50" cy="50" r="45" />
              <path class="co-tick-check" d="M28 52 L45 68 L73 38" />
            </svg>
            <p>Order Confirmed</p>
            <p class="co-tick-ref" data-co-tick-ref style="display:none">Order <span>NF0001</span></p>
          </div>
        </div>
      </section>`;

    document.body.appendChild(wrap);

    const stepsEl = wrap.querySelector('[data-co-steps]');
    stepsEl.innerHTML = CO_STEPS.map((label, i) =>
      `<div class="co-step" data-co-step="${i}"><span class="co-step-dot">${i + 1}</span><span class="co-step-label">${label}</span></div>` +
      (i < CO_STEPS.length - 1 ? `<div class="co-step-bar" data-co-bar="${i}"></div>` : '')
    ).join('');

    bindDeliveryCity(wrap);

    wrap.querySelector('[data-co-close]').addEventListener('click', closeCheckout);
    wrap.querySelector('[data-co-backdrop]').addEventListener('click', closeCheckout);
    wrap.querySelector('[data-co-back]').addEventListener('click', () => goCoStep(checkout.step - 1));
    wrap.querySelector('[data-co-next]').addEventListener('click', nextCoStep);
    wrap.querySelectorAll('.co-field input[type="tel"]').forEach(bindPkPhoneFormat);
    wrap.querySelector('[data-co-payment]').addEventListener('change', () => {
      wrap.querySelector('[data-co-submit-error]').textContent = '';
      renderCoSummary();
    });
  }

  function bindDeliveryCity(wrap) {
    const input = wrap.querySelector('[data-co-city]');
    const options = wrap.querySelector('#co-city-options');
    const otherField = wrap.querySelector('[data-co-city-other-field]');
    const other = wrap.querySelector('[data-co-city-other]');
    const error = wrap.querySelector('[data-co-city-error]');
    let activeIndex = -1;

    function closeOptions() {
      options.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function updateCity() {
      error.textContent = '';
      input.removeAttribute('aria-invalid');
      other.removeAttribute('aria-invalid');
      renderCoSummary();
    }

    function showOptions() {
      const query = checkout.city === null ? input.value.trim().toLowerCase() : '';
      const startsWithQuery = (city) => city.toLowerCase().startsWith(query);
      const matches = NF_PAKISTAN_CITIES.filter((city) => city.toLowerCase().includes(query));
      matches.sort((a, b) => Number(startsWithQuery(b)) - Number(startsWithQuery(a)));
      matches.push('');
      options.replaceChildren(...matches.map((city, index) => {
        const option = document.createElement('div');
        option.id = 'co-city-option-' + index;
        option.className = 'co-city-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.dataset.city = city;
        option.textContent = city || 'Other city or town';
        return option;
      }));
      activeIndex = -1;
      options.scrollTop = 0;
      options.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.removeAttribute('aria-activedescendant');
    }

    function selectOption(option) {
      checkout.city = option.dataset.city;
      input.value = option.textContent;
      otherField.hidden = checkout.city !== '';
      other.value = '';
      closeOptions();
      updateCity();
      if (!otherField.hidden) other.focus();
    }

    input.addEventListener('focus', showOptions);
    input.addEventListener('click', () => {
      if (options.hidden) showOptions();
    });
    input.addEventListener('blur', closeOptions);
    input.addEventListener('input', () => {
      checkout.city = null;
      otherField.hidden = true;
      other.value = '';
      showOptions();
      updateCity();
    });
    other.addEventListener('input', updateCity);
    options.addEventListener('mousedown', (event) => event.preventDefault());
    options.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (option) selectOption(option);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !options.hidden) {
        event.stopPropagation();
        closeOptions();
      } else if (event.key === 'Enter' && !options.hidden && activeIndex >= 0) {
        event.preventDefault();
        selectOption(options.children[activeIndex]);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (options.hidden) showOptions();
        const previous = options.children[activeIndex];
        if (previous) previous.setAttribute('aria-selected', 'false');
        if (event.key === 'ArrowDown') {
          activeIndex = Math.min(activeIndex + 1, options.children.length - 1);
        } else {
          activeIndex = activeIndex < 0 ? options.children.length - 1 : Math.max(activeIndex - 1, 0);
        }
        const active = options.children[activeIndex];
        active.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', active.id);
        active.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function resetDeliveryCity() {
    checkout.city = null;
    const input = document.querySelector('[data-co-city]');
    if (!input) return;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    input.removeAttribute('aria-invalid');
    document.querySelector('[data-co-city-other]').removeAttribute('aria-invalid');
    document.querySelector('#co-city-options').hidden = true;
    document.querySelector('[data-co-city-other-field]').hidden = true;
    document.querySelector('[data-co-city-error]').textContent = '';
  }

  function getDeliveryCity() {
    return checkout.city === '' ? getCoValue('[data-co-city-other]').replace(/\s+/g, ' ') : checkout.city;
  }

  function bindPkPhoneFormat(el) {
    el.addEventListener('input', () => {
      let d = el.value.replace(/\D/g, '').slice(0, 11);
      el.value = d.length > 4 ? d.slice(0, 4) + '-' + d.slice(4) : d;
    });
  }

  function validPkNumber(v) {
    return /^03\d{9}$/.test(v.replace(/\D/g, ''));
  }

  function coItemRow(item) {
    const col = item.colorName
      ? `<span class="color-dot-sm" style="background:${item.colorHex || '#999999'}"></span>${escapeHtml(item.colorName)}`
      : '';
    const detail = [escapeHtml(item.size), col].filter(Boolean).join(' · ');
    const thumb = (item.images && item.images.length)
      ? `<div class="co-thumb has-img"><img src="${escapeHtml(item.images[0])}" alt="${escapeHtml(item.name)}" /></div>`
      : `<div class="co-thumb ${escapeHtml(item.visual)}"></div>`;
    return `
      <li class="co-item">
        ${thumb}
        <div class="co-item-info">
          <h4>${escapeHtml(item.name)}</h4>
          <p>${escapeHtml(item.category)}${detail ? ' · ' + detail : ''} &times; ${item.qty}</p>
              ${referencePreview(item)}
        </div>
        <span class="co-item-price">${formatPrice(item.price * item.qty)}</span>
      </li>`;
  }

  function calculateOrderTotals(items, city) {
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    const delivery = city ? deliveryPrice(city) : null;
    const discount = couponDiscount(subtotal, activeCoupon);
    const printCharges = customizationTotal(items);
    return { subtotal, delivery, discount, printCharges, total: delivery === null ? null : subtotal - discount + delivery + printCharges };
  }

  function renderCoSummary() {
    const city = getDeliveryCity();
    const { subtotal, delivery, discount, total, printCharges } = calculateOrderTotals([...cartItems.values()], city);
    const payment = document.querySelector('[data-co-payment]');
    const cod = payment.querySelector('[value="' + CASH_ON_DELIVERY + '"]');
    const transfer = payment.querySelector('[value="' + ONLINE_TRANSFER + '"]');
    const karachi = isKarachi(city);
    payment.hidden = !city;
    payment.disabled = !city;
    cod.disabled = !karachi;
    payment.querySelector('[data-co-cod]').hidden = !karachi;
    if (!karachi) cod.checked = false;
    if (!city) transfer.checked = false;
    else if (!karachi) transfer.checked = true;
    payment.querySelector('[data-co-payment-note]').textContent = !karachi && city
      ? 'Full payment in advance by online transfer is required before dispatch.'
      : transfer.checked ? 'Transfer instructions are available by replying to your order confirmation email.' : '';
    document.querySelector('[data-co-subtotal]').textContent = formatPrice(subtotal);
    document.querySelector('[data-co-review-subtotal]').textContent = formatPrice(subtotal);
    for (const printRow of document.querySelectorAll('[data-co-customization]')) {
      printRow.hidden = !printCharges;
      printRow.lastElementChild.textContent = formatPrice(printCharges);
    }
    const promoRow = document.querySelector('[data-co-discount]');
    promoRow.hidden = !discount;
    promoRow.lastElementChild.textContent = '−' + formatPrice(discount);
    document.querySelector('[data-co-ship]').textContent = delivery === null ? '—' : formatPrice(delivery);
    document.querySelector('[data-co-net]').textContent = total === null ? '—' : formatPrice(total);
  }

  function renderCo() {
    const items = [...cartItems.values()];
    document.querySelector('[data-co-items]').innerHTML = items.map(coItemRow).join('');
    document.querySelector('[data-co-review]').innerHTML = items.map(coItemRow).join('');
    renderCoSummary();
  }

  function clearCoErrors() {
    document.querySelectorAll('[data-co-error], [data-co-error2], [data-co-submit-error]').forEach((el) => (el.textContent = ''));
    document.querySelectorAll('.co-field input, .co-field textarea').forEach((el) => el.classList.remove('co-invalid'));
  }

  function goCoStep(n) {
    n = Math.max(0, Math.min(CO_STEPS.length - 1, n || 0));
    checkout.step = n;

    document.querySelectorAll('.co input, .co textarea').forEach((el) => {
      el.classList.remove('co-invalid');
    });

    document.querySelectorAll('[data-co-slide]').forEach((el, i) => {
      el.classList.toggle('active', i === n);
    });

    document.querySelectorAll('[data-co-step]').forEach((el, i) => {
      el.classList.toggle('done', i < n);
      el.classList.toggle('active', i === n);
    });
    document.querySelectorAll('[data-co-bar]').forEach((bar, i) => {
      bar.classList.toggle('done', i < n);
    });

    const back = document.querySelector('[data-co-back]');
    if (back) back.hidden = n === 0;
    const next = document.querySelector('[data-co-next]');
    if (next) next.textContent = n === CO_STEPS.length - 1 ? 'Place Order' : 'Continue';

    clearCoErrors();
  }

  function validateCoForm(sels) {
    const err1 = document.querySelector('[data-co-error]');
    const err2 = document.querySelector('[data-co-error2]');
    let empty = false;
    sels.forEach((s) => {
      const el = document.querySelector(`[${s}]`);
      const v = el && el.value.trim();
      if (!v) { el.classList.add('co-invalid'); empty = true; }
      else el.classList.remove('co-invalid');
    });
    if (empty) {
      if (err1) err1.textContent = 'Please fill all the required fields.';
      if (err2) err2.textContent = '';
      return false;
    }
    const whatsapp = document.querySelector('[data-co-whatsapp]');
    if (whatsapp) {
      if (!validPkNumber(whatsapp.value)) {
        whatsapp.classList.add('co-invalid');
        if (err1) err1.textContent = 'WhatsApp number must start with 03 and be 11 digits (e.g. 0300-1234567).';
        return false;
      }
      whatsapp.classList.remove('co-invalid');
    }
    const contact = document.querySelector('[data-co-contact]');
    if (contact) {
      if (!validPkNumber(contact.value)) {
        contact.classList.add('co-invalid');
        if (err1) err1.textContent = 'Contact number must start with 03 and be 11 digits (e.g. 0300-1234567).';
        return false;
      }
      contact.classList.remove('co-invalid');
    }
    if (sels.includes('data-co-email')) {
      const email = document.querySelector('[data-co-email]');
      if (!isCheckoutEmail(email.value.trim())) {
        email.classList.add('co-invalid');
        email.focus();
        if (err1) err1.textContent = 'Enter a valid email address for your order confirmation.';
        return false;
      }
    }
    if (err1) err1.textContent = '';
    if (err2) err2.textContent = '';
    return true;
  }

  function nextCoStep() {
    if (checkout.processing) return;
    ensureAudio();

    if (checkout.step === 1 && !validateCoForm(['data-co-name', 'data-co-whatsapp', 'data-co-contact', 'data-co-email'])) return;
    if (checkout.step === 2 && !validateCoForm(['data-co-address', 'data-co-landmark'])) return;

    if (checkout.step === 3) {
      const city = getDeliveryCity();
      if (!city) {
        const other = checkout.city === '';
        const field = document.querySelector(other ? '[data-co-city-other]' : '[data-co-city]');
        document.querySelector('[data-co-city-error]').textContent = other ? 'Enter your city or town.' : 'Select your delivery city.';
        field.setAttribute('aria-invalid', 'true');
        field.focus();
        return;
      }
      const choice = document.querySelector('input[name="co-payment"]:checked');
      if (!paymentAllowed(city, choice?.value)) {
        document.querySelector('[data-co-submit-error]').textContent = 'Choose a payment method to place your order.';
        document.querySelector('input[name="co-payment"]:enabled')?.focus();
        return;
      }
      completeOrder(city, choice.value);
      return;
    }
    goCoStep(checkout.step + 1);
  }

  function openCheckout() {
    if (cartItems.size === 0) {
      showToast('Your cart is empty.', 'error');
      return;
    }
    ensureAudio();
    buildCheckout();
    closeCart();

    document.querySelectorAll('[data-co] input:not([type=radio]), [data-co] textarea').forEach((el) => (el.value = ''));
    resetDeliveryCity();
    clearCoErrors();
    document.querySelector('[data-co-success]').classList.remove('show');
    document.querySelector('[data-co-loading]').style.display = 'grid';
    document.querySelector('[data-co-tick]').style.display = 'none';

    checkout.processing = false;
    renderCo();
    goCoStep(0);

    document.querySelector('[data-co]').classList.add('open');
    document.querySelector('[data-co-backdrop]').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCheckout() {
    if (checkout.processing) return;
    document.querySelector('[data-co]')?.classList.remove('open');
    document.querySelector('[data-co-backdrop]')?.classList.remove('open');
    document.body.style.overflow = '';

    document.querySelectorAll('[data-co] input:not([type=radio]), [data-co] textarea').forEach((el) => (el.value = ''));
    resetDeliveryCity();
    clearCoErrors();
    goCoStep(0);
  }

  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  function getCoValue(sel) {
    const el = document.querySelector(sel);
    return el ? String(el.value || '').trim() : '';
  }

  /* =========================================================
     ORDER RECEIPT — full-screen popup
     Tick animation ke saath hi customer ko poora receipt
     dikhta hai (customer info + products + totals) aur
     Download ka option hota hai. Footer par brand socials.
     ========================================================= */

  function buildReceiptData(items, city) {
    return {
      date: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      customer: {
        name: getCoValue('[data-co-name]'),
        whatsapp: getCoValue('[data-co-whatsapp]'),
        contact: getCoValue('[data-co-contact]'),
        email: getCoValue('[data-co-email]'),
        address: getCoValue('[data-co-address]'),
        landmark: getCoValue('[data-co-landmark]'),
        postal: getCoValue('[data-co-postal]'),
        city
      },
      items,
      ...calculateOrderTotals(items, city)
    };
  }

  function buildReceiptPopup(d) {
    if (document.querySelector('[data-rc]')) return;

    const detail = (it) => {
      const parts = [];
      if (it.size) parts.push('Size ' + it.size);
      if (it.colorName) parts.push(it.colorName);
      return parts.join(' · ');
    };

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="rc" data-rc role="dialog" aria-modal="true" aria-label="Order receipt">
        <button class="rc-close" data-rc-close aria-label="Close receipt">&times;</button>
        <div class="rc-inner">
          <div class="rc-paper" data-rc-paper>
            <header class="rc-head">
              <span class="rc-logo"><img src="/NORTH%20FITS%20LOGO.png" alt="North Fits" /></span>
              <div class="rc-brand">
                <h3>North Fits</h3>
                <p>Premium Outfits &amp; Tailored Trousers</p>
              </div>
              <div class="rc-ref">
                <small>Order Receipt</small>
                <strong>${d.orderNumber}</strong>
              </div>
            </header>

            <div class="rc-body">
              <div class="rc-meta">
                <span><small>Date</small>${d.date}</span>
                <span><small>Payment Method</small>${escapeHtml(paymentLabel(d.paymentMethod, d.customer.city))}</span>
              </div>

              <p class="rc-label">Customer Details</p>
              <div class="rc-rows">
                <div class="rc-row"><span>Name</span><b>${escapeHtml(d.customer.name)}</b></div>
                <div class="rc-row"><span>WhatsApp</span><b>${escapeHtml(d.customer.whatsapp)}</b></div>
                <div class="rc-row"><span>Contact</span><b>${escapeHtml(d.customer.contact)}</b></div>
              </div>

              <p class="rc-label">Delivery Address</p>
              <div class="rc-rows">
                <div class="rc-row rc-row-top"><span>Address</span><b>${escapeHtml(d.customer.address)}</b></div>
                ${d.customer.landmark ? `<div class="rc-row"><span>Landmark</span><b>${escapeHtml(d.customer.landmark)}</b></div>` : ''}
                ${d.customer.postal ? `<div class="rc-row"><span>Postal Code</span><b>${escapeHtml(d.customer.postal)}</b></div>` : ''}
                <div class="rc-row"><span>City</span><b data-rc-city></b></div>
              </div>

              <p class="rc-label">Order Items</p>
              <ul class="rc-items">
                ${d.items.map((it) => `
                  <li class="rc-item">
                    <div class="rc-item-top"><h4>${escapeHtml(it.name)}</h4><span>${formatPrice(it.price * it.qty)}</span></div>
                    <p>${escapeHtml([detail(it), 'Qty ' + it.qty].filter(Boolean).join(' · '))}</p>
                  </li>`).join('')}
              </ul>

              ${d.discount ? `<div class="receipt-sale-shield">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5l-8-3Z"/><path d="m8 12 3 3 5-6"/></svg>
                <strong>12.12 · 12% discount</strong>
              </div>` : ''}
              <div class="rc-totals">
                <div class="rc-row"><span>Subtotal</span><b>${formatPrice(d.subtotal)}</b></div>
                ${d.printCharges ? `<div class="rc-row"><span>Customization charges</span><b>${formatPrice(d.printCharges)}</b></div>` : ""}
                ${d.discount ? `<div class="rc-row"><span>Discount · ${escapeHtml(d.coupon)}</span><b>−${formatPrice(d.discount)}</b></div>` : ''}
                <div class="rc-row"><span>Delivery Charges</span><b>${formatPrice(d.delivery)}</b></div>
                <div class="rc-row rc-total"><span>Total</span><b>${formatPrice(d.total)}</b></div>
              </div>

              ${d.customer.email ? `<p class="rc-note rc-email-note">Confirmation email requested for <strong>${escapeHtml(d.customer.email)}</strong>.</p>` : ''}
            </div>

            <footer class="rc-foot">
              <h4>Thank You for Shopping with North Fits!</h4>
              <p>${d.paymentMethod === ONLINE_TRANSFER
                ? (!isKarachi(d.customer.city) ? 'Full advance payment is required before dispatch. Reply to your confirmation email for transfer instructions.'
                  : 'Reply to your confirmation email for online transfer instructions.')
                : 'Your order has been received. Payment is due on delivery.'}</p>
              <div class="rc-social">
                <small>— Follow Us —</small>
                <a href="https://instagram.com/north._fits" target="_blank" rel="noopener noreferrer">Instagram · north._fits</a>
                <a href="https://facebook.com/north.fits" target="_blank" rel="noopener noreferrer">Facebook · north.fits</a>
                <a href="https://tiktok.com/@north._fits" target="_blank" rel="noopener noreferrer">TikTok · north._fits</a>
                <span>WhatsApp Channel · NORTH FITS</span>
              </div>
            </footer>
          </div>

          <div class="rc-actions">
            <button class="btn btn-solid" data-rc-download>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5"/><path d="M4 19h16"/></svg>
              Download Receipt
            </button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(wrap);

    wrap.querySelector('[data-rc-city]').textContent = d.customer.city;
    wrap.querySelector('[data-rc-close]').addEventListener('click', closeReceiptGoHome);
    wrap.querySelector('[data-rc-download]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const old = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = 'Preparing receipt…';
      try {
        const url = await makeReceiptPng(d);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'North-Fits-Receipt-' + d.orderNumber + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (err) {
        showToast('Could not download the receipt — please try again.', 'error');
      }
      btn.disabled = false;
      btn.innerHTML = old;
    });
  }

  function showReceiptPopup(d) {
    buildReceiptPopup(d);
    const el = document.querySelector('[data-rc]');
    if (!el) return;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';

  }

  function closeReceipt() {
    document.querySelector('[data-rc]')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function closeReceiptGoHome() {
    closeReceipt();
    closeCheckout();
    window.location.href = '/';
  }

  /* ---------- Receipt PNG (download) — canvas par draw kar ke ---------- */
  function loadReceiptImg(src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  function renderReceiptToCanvas(ctx, d, logo, W) {
    const PAD = 46;
    const CW = W - PAD * 2;
    const DARK = '#0e2318';
    const GOLD = '#f2d98d';
    const GREEN = '#12352a';
    const MUTED = 'rgba(18, 43, 30, 0.62)';

    ctx.textBaseline = 'alphabetic';

    const text = (t, x, yy, font, color, align = 'left') => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(String(t == null ? '' : t), x, yy);
    };
    const wrapText = (t, font, maxW) => {
      ctx.font = font;
      const words = String(t || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let line = '';
      words.forEach((w) => {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
        else line = test;
      });
      if (line) lines.push(line);
      return lines.length ? lines : [''];
    };
    const dash = (yy) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(18, 43, 30, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, yy);
      ctx.lineTo(W - PAD, yy);
      ctx.stroke();
      ctx.restore();
    };

    /* Paper background */
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, W, 5000);

    /* Header band */
    const HEAD_H = 150;
    ctx.fillStyle = DARK;
    ctx.fillRect(0, 0, W, HEAD_H);

    const LR = 36;
    const LX = PAD + LR;
    const LY = HEAD_H / 2;
    if (logo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(LX, LY, LR, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max((LR * 2) / logo.width, (LR * 2) / logo.height);
      ctx.drawImage(logo, LX - (logo.width * s) / 2, LY - (logo.height * s) / 2, logo.width * s, logo.height * s);
      ctx.restore();
    } else {
      ctx.fillStyle = '#f6f1e6';
      ctx.beginPath();
      ctx.arc(LX, LY, LR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(LX, LY, LR + 4, 0, Math.PI * 2);
    ctx.stroke();

    const BX = LX + LR + 18;
    text('NORTH FITS', BX, LY - 4, '600 26px "Playfair Display", Georgia, serif', '#f6f1e6');
    text('Premium Outfits & Tailored Trousers', BX, LY + 20, '400 12px Jost, Arial, sans-serif', GOLD);

    text('ORDER RECEIPT', W - PAD, LY - 18, '600 11px Jost, Arial, sans-serif', GOLD, 'right');
    text(d.orderNumber, W - PAD, LY + 10, '600 25px Jost, Arial, sans-serif', '#ffffff', 'right');

    /* Date / type */
    let y = HEAD_H + 34;
    text('DATE', PAD, y, '600 10.5px Jost, Arial, sans-serif', MUTED);
    text('PAYMENT METHOD', W - PAD, y, '600 10.5px Jost, Arial, sans-serif', MUTED, 'right');
    y += 16;
    text(d.date, PAD, y, '400 13.5px Jost, Arial, sans-serif', GREEN);
    text(paymentLabel(d.paymentMethod, d.customer.city), W - PAD, y, '400 13.5px Jost, Arial, sans-serif', GREEN, 'right');
    y += 20;
    dash(y);

    const label = (t) => { y += 30; text(t.toUpperCase(), PAD, y, '700 12px Jost, Arial, sans-serif', 'rgba(18,43,30,0.55)'); y += 18; };
    const row = (k, v) => {
      text(k, PAD, y, '400 13.5px Jost, Arial, sans-serif', MUTED);
      text(v, W - PAD, y, '500 13.5px Jost, Arial, sans-serif', GREEN, 'right');
      y += 20;
    };

    label('Customer Details');
    row('Name', d.customer.name);
    row('WhatsApp', d.customer.whatsapp);
    row('Contact', d.customer.contact);

    label('Delivery Address');
    wrapText(d.customer.address, '400 13.5px Jost, Arial, sans-serif', CW).forEach((ln) => {
      text(ln, PAD, y, '400 13.5px Jost, Arial, sans-serif', GREEN);
      y += 19;
    });
    if (d.customer.landmark) row('Landmark', d.customer.landmark);
    if (d.customer.postal) row('Postal Code', d.customer.postal);
    row('City', d.customer.city);

    label('Order Items');
    d.items.forEach((it) => {
      text(it.name, PAD, y, '600 15px Jost, Arial, sans-serif', GREEN);
      text(formatPrice(it.price * it.qty), W - PAD, y, '600 15px Jost, Arial, sans-serif', GREEN, 'right');
      y += 18;
      const parts = [];
      if (it.size) parts.push('Size ' + it.size);
      if (it.colorName) parts.push(it.colorName);
      parts.push('Qty ' + it.qty);
      text(parts.join(' · '), PAD, y, '400 12.5px Jost, Arial, sans-serif', MUTED);
      y += 24;
    });

    y += 4;
    dash(y);
    y += 30;
    const trow = (k, v, strong) => {
      text(k, PAD, y, (strong ? '700 15px' : '400 14px') + ' Jost, Arial, sans-serif', strong ? GREEN : MUTED);
      text(v, W - PAD, y, (strong ? '700 17px' : '500 14px') + ' Jost, Arial, sans-serif', GREEN, 'right');
      y += strong ? 28 : 22;
    };
    trow('Subtotal', formatPrice(d.subtotal));
    if (d.printCharges) trow('Customization charges', formatPrice(d.printCharges));
    if (d.discount) {
      ctx.save();
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(PAD, y - 12);
      ctx.lineTo(PAD + 12, y - 12);
      ctx.lineTo(PAD + 12, y - 5);
      ctx.lineTo(PAD + 6, y + 1);
      ctx.lineTo(PAD, y - 5);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      text('12.12 · 12% discount', PAD + 20, y, '700 14px Jost, Arial, sans-serif', GREEN);
      text('−' + formatPrice(d.discount), W - PAD, y, '500 14px Jost, Arial, sans-serif', GREEN, 'right');
      y += 22;
    }
    trow('Delivery Charges', formatPrice(d.delivery));
    y += 2;
    trow('TOTAL', formatPrice(d.total));
    y += 16;
    dash(y);

    /* Footer band */
    y += 24;
    const fY = y;
    y += 24; const l1 = y; y += 22; const l2 = y; y += 28; const l3 = y; y += 22;
    const sl = [];
    ['Instagram  ·  north._fits', 'Facebook  ·  north.fits', 'TikTok  ·  north._fits', 'WhatsApp Channel  ·  NORTH FITS'].forEach(() => {
      sl.push(y);
      y += 21;
    });
    y += 8; const dom = y; y += 26;

    ctx.fillStyle = DARK;
    ctx.fillRect(0, fY, W, y - fY);

    text('THANK YOU FOR SHOPPING WITH NORTH FITS!', W / 2, l1, '600 17px Jost, Arial, sans-serif', '#f6f1e6', 'center');
    text('Your order has been received — our team will contact you.', W / 2, l2, '400 12.5px Jost, Arial, sans-serif', GOLD, 'center');
    text('— FOLLOW US —', W / 2, l3, '600 11px Jost, Arial, sans-serif', GOLD, 'center');
    ['Instagram  ·  north._fits', 'Facebook  ·  north.fits', 'TikTok  ·  north._fits', 'WhatsApp Channel  ·  NORTH FITS'].forEach((s, i) => {
      text(s, W / 2, sl[i], '400 13px Jost, Arial, sans-serif', '#f6f1e6', 'center');
    });
    text(location.host, W / 2, dom, '400 11px Jost, Arial, sans-serif', 'rgba(246,241,230,0.55)', 'center');

    return y;
  }

  async function makeReceiptPng(d) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* ignore */ }
    const logo = await loadReceiptImg('/NORTH%20FITS%20LOGO.png');

    const W = 760;
    const S = 2;
    const tmp = document.createElement('canvas');
    tmp.width = W * S;
    tmp.height = 5000 * S;
    const tctx = tmp.getContext('2d');
    tctx.scale(S, S);
    const h = renderReceiptToCanvas(tctx, d, logo, W);

    const c = document.createElement('canvas');
    c.width = W * S;
    c.height = Math.ceil((h + 6) * S);
    const ctx = c.getContext('2d');
    ctx.scale(S, S);
    renderReceiptToCanvas(ctx, d, logo, W);
    return c.toDataURL('image/png');
  }

  async function completeOrder(city, paymentMethod) {
    if (checkout.processing) return;
    checkout.processing = true;
    const success = document.querySelector('[data-co-success]');
    const loading = document.querySelector('[data-co-loading]');
    const tick = document.querySelector('[data-co-tick]');
    const reference = document.querySelector('[data-co-tick-ref]');
    const error = document.querySelector('[data-co-submit-error]');
    error.textContent = '';
    success.classList.add('show');
    loading.style.display = 'grid';
    tick.style.display = 'none';
    reference.style.display = 'none';
    try {
      const items = [...cartItems.values()];
      const expired = couponError(activeCoupon);
      if (expired) {
        setCoupon('');
        updateCartUI();
        renderCoSummary();
        throw new Error(expired + ' Review your updated total before placing the order.');
      }
      const coupon = activeCoupon;
      const { customer, total } = buildReceiptData(items, city);
      const lines = items.map(({ slug, size, colorName, qty, printReference }) => ({ slug, size, colorName, qty, ...(printReference && { printReference }) }));
      const orderFingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(JSON.stringify([customer, lines, paymentMethod, coupon])))), byte => byte.toString(16).padStart(2, '0')).join('');
      const storageKey = 'nf-order-' + orderFingerprint;
      let key = crypto.randomUUID();
      try {
        key = sessionStorage.getItem(storageKey) || key;
        sessionStorage.setItem(storageKey, key);
      } catch {}
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer, items: lines, key, expectedTotal: total, paymentMethod, coupon }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not place the order.');
      const receipt = result.order;
      loading.style.display = 'none';
      tick.style.display = 'grid';
      reference.querySelector('span').textContent = receipt.orderNumber;
      reference.style.display = 'block';
      playTransactionSound();
      cartItems.clear();
      setCoupon('');
      saveCart();
      updateCartUI();
      try { sessionStorage.removeItem(storageKey); } catch {}
      await delay(650);
      showReceiptPopup(receipt);
    } catch (failure) {
      success.classList.remove('show');
      error.textContent = failure.name === 'TimeoutError' ? 'The request timed out. Please try again.' : failure.message;
    } finally {
      checkout.processing = false;
    }
  }

  function restoreCart() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(CART_KEY) || 'null'); } catch { return; }
    if (!Array.isArray(saved)) return;
    for (const entry of saved) {
      if (!Array.isArray(entry)) continue;
      const item = entry[1];
      if (!item || !Number.isInteger(item.qty) || item.qty < 1) continue;
      const product = PRODUCTS.find(p => item.slug ? p.slug === item.slug : p.name === item.name);
      if (!product || !product.sizes.includes(item.size)) continue;
      const color = product.colors.find(c => c.name === item.colorName);
      if (product.colors.length && !color) continue;
      const colorName = color?.name ?? null;
      const printReference = product.customizable && isPrintReference(item.printReference) ? item.printReference : null;
      const key = printReference ? crypto.randomUUID() : JSON.stringify([product.slug, item.size, colorName]);
      cartItems.set(key, { ...product, size: item.size, colorName, colorHex: color?.hex, printReference, customizationFee: printReference ? PRINT_FEE : 0, qty: Math.min(item.qty, 50) });
    }
  }

  function showResumePopup() {
    /* ?autoco (demo) ho to resume-popup nahi — warna auto-khula
       checkout ke upar chala jata tha */
    if (new URLSearchParams(location.search).has('autoco')) return;
    if (cartItems.size === 0 || document.querySelector('[data-rs]')) return;

    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="rs-backdrop" data-rs-backdrop></div>
      <div class="rs-card" data-rs role="dialog" aria-modal="true" aria-labelledby="rs-title">
        <span class="rs-logo"><img src="/NORTH%20FITS%20LOGO.png" alt="North Fits" /></span>
        <h3 id="rs-title">Welcome Back</h3>
        <p>You have an unfinished order in your cart. Do you want to continue it or start a new one?</p>
        <button class="btn btn-solid rs-continue" data-rs-continue>Continue Previous Order</button>
        <button class="btn btn-ghost rs-new" data-rs-new>Start New Order</button>
      </div>`;
    document.body.appendChild(wrap);

    const card = wrap.querySelector('[data-rs]');
    const backdrop = wrap.querySelector('[data-rs-backdrop]');

    const close = () => {
      card.classList.remove('open');
      backdrop.classList.remove('open');
      document.body.style.overflow = '';
    };

    wrap.querySelector('[data-rs-continue]').addEventListener('click', () => {
      close();
      openCart();
    });
    wrap.querySelector('[data-rs-new]').addEventListener('click', () => {
      cartItems.clear();
      localStorage.removeItem(CART_KEY);
      updateCartUI();
      close();
    });

    card.classList.add('open');
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function expireCoupon() {
    const hadCoupon = Boolean(activeCoupon);
    setCoupon('');
    document.querySelectorAll('[data-coupon-form]').forEach(form => form.remove());
    updateCartUI();
    if (hadCoupon && document.querySelector('[data-co].open')) {
      renderCoSummary();
      document.querySelector('[data-co-submit-error]').textContent =
        'The 12.12 coupon has expired. Review your updated total before placing the order.';
    }
    document.removeEventListener('visibilitychange', checkCouponExpiry);
  }

  function checkCouponExpiry() {
    if (Date.now() >= SALE_END) expireCoupon();
  }

  restoreCart();
  setCoupon(activeCoupon);
  updateCartUI();
  const timeUntilExpiry = SALE_END - Date.now();
  if (timeUntilExpiry > 0) {
    window.setTimeout(checkCouponExpiry, timeUntilExpiry);
    document.addEventListener('visibilitychange', checkCouponExpiry);
  } else {
    expireCoupon();
  }
  if (document.readyState === 'complete') showResumePopup();
  else window.addEventListener('load', showResumePopup, { once: true });

  document.querySelectorAll('[data-checkout]').forEach((btn) => {
    btn.addEventListener('click', openCheckout);
  });

  document.querySelector('[data-product-order]')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const productIndex = PRODUCTS.findIndex(product => product.slug === form.dataset.productOrder);
    if (productIndex < 0) return;
    const product = PRODUCTS[productIndex];
    const input = new FormData(form);
    const color = product.colors.find(option => option.name === input.get('color'));
    try {
      const printReference = product.customizable ? await readAcceptedReference(form.elements.printReference) : null;
      addToCart(productIndex, { size: input.get('size'), colorName: color?.name ?? null, colorHex: color?.hex, printReference });
    } catch (error) {
      showToast(error.message, 'error');
      return;
    }
    openCart();
  });
}
