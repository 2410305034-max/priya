/* ============================================================
   SAVANA FASHION – script.js
   ============================================================ */

'use strict';

// ── State ──────────────────────────────────────────────────────────
let cart = [];
let wishlist = [];

// ── DOM helpers ────────────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ── On DOM Ready ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initCart();
  initWishlist();
  initFilterPills();
  initCountdown();
  initCoupon();
  initBottomNav();
  initNewsletter();
  initScrollAnimations();
  initSearchBar();
});

/* ============================================================
   HEADER (sticky + scroll class, hamburger)
   ============================================================ */
function initHeader() {
  const header = $('#header');
  const menuToggle = $('#menuToggle');
  const navMenu = $('#navMenu');

  // Sticky shadow on scroll
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // Hamburger toggle
  menuToggle && menuToggle.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    const spans = $$('span', menuToggle);
    const isOpen = navMenu.classList.contains('open');
    if (isOpen) {
      spans[0].style.transform = 'translateY(7px) rotate(45deg)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  // Close nav on nav-link click (mobile)
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      const spans = $$('span', menuToggle);
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });
}

/* ============================================================
   SEARCH BAR – live filter products
   ============================================================ */
function initSearchBar() {
  const searchInput = $('#searchInput');
  if (!searchInput) return;

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    $$('.product-card').forEach(card => {
      const name = card.querySelector('.product-name')?.textContent.toLowerCase() || '';
      card.style.display = (q === '' || name.includes(q)) ? '' : 'none';
    });
  });
}

/* ============================================================
   FILTER PILLS (category filter)
   ============================================================ */
function initFilterPills() {
  const pills = $$('.pill');
  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.filter;
      $$('.product-card').forEach(card => {
        const cat = card.dataset.category || '';
        const show = filter === 'all' || cat === filter;
        card.style.display = show ? '' : 'none';
        if (show) card.classList.add('fade-in-up');
      });
    });
  });
}

/* ============================================================
   CART
   ============================================================ */
function initCart() {
  const cartBtn = $('#cartBtn');
  const cartClose = $('#cartClose');
  const cartOverlay = $('#cartOverlay');
  const cartSidebar = $('#cartSidebar');

  // Open cart
  const openCart = (e) => {
    e && e.preventDefault();
    cartSidebar.classList.add('active');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  };
  const closeCart = () => {
    cartSidebar.classList.remove('active');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
  };

  cartBtn && cartBtn.addEventListener('click', openCart);
  cartClose && cartClose.addEventListener('click', closeCart);
  cartOverlay && cartOverlay.addEventListener('click', closeCart);

  // Bottom nav bag icon
  const bnBag = $('#bnBag');
  bnBag && bnBag.addEventListener('click', (e) => {
    e.preventDefault();
    openCart();
  });

  // "Start Shopping" inside empty cart
  const cartShopBtn = $('#cartShopBtn');
  cartShopBtn && cartShopBtn.addEventListener('click', closeCart);

  // Add to cart buttons
  $$('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const productCard = btn.closest('.product-card');
      addToCart({
        id: btn.dataset.id,
        name: btn.dataset.name,
        price: parseInt(btn.dataset.price, 10),
        emoji: productCard?.querySelector('.product-emoji')?.textContent || '🛍️',
        bg: productCard?.querySelector('.product-img')?.style.background || '#ffd6e7',
      });
      animateCartBtn(btn);
    });
  });
}

function addToCart(product) {
  const existing = cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  renderCart();
  updateCounts();
  showToast(`🛍️ "${product.name}" added to cart!`);
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  renderCart();
  updateCounts();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.max(0, item.qty + delta);
  if (item.qty === 0) removeFromCart(id);
  else { renderCart(); updateCounts(); }
}

function renderCart() {
  const cartItemsEl = $('#cartItems');
  const cartFooterEl = $('#cartFooter');
  const cartItemCount = $('#cartItemCount');
  const cartTotalEl = $('#cartTotal');

  if (!cartItemsEl) return;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛍️</div>
        <p>Your cart is empty</p>
        <a href="#products" class="btn btn-primary" id="cartShopBtn">Start Shopping</a>
      </div>`;
    cartFooterEl && (cartFooterEl.style.display = 'none');
    // Rebind
    const csb = $('#cartShopBtn');
    csb && csb.addEventListener('click', () => {
      $('#cartSidebar').classList.remove('active');
      $('#cartOverlay').classList.remove('active');
      document.body.style.overflow = '';
    });
    cartItemCount && (cartItemCount.textContent = '(0 items)');
    return;
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);

  cartItemCount && (cartItemCount.textContent = `(${totalItems} item${totalItems !== 1 ? 's' : ''})`);

  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-item" data-id="${item.id}">
      <div class="cart-item-img" style="background:${item.bg}">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₹${item.price.toLocaleString('en-IN')}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" data-action="dec" data-id="${item.id}">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" data-action="inc" data-id="${item.id}">+</button>
          <span class="cart-item-remove" data-remove="${item.id}">Remove</span>
        </div>
      </div>
    </div>`).join('');

  // Bind qty buttons
  $$('.qty-btn', cartItemsEl).forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const delta = btn.dataset.action === 'inc' ? 1 : -1;
      changeQty(id, delta);
    });
  });
  $$('.cart-item-remove', cartItemsEl).forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.remove));
  });

  if (cartFooterEl) {
    cartFooterEl.style.display = 'block';
    if (cartTotalEl) cartTotalEl.textContent = `₹${total.toLocaleString('en-IN')}`;
  }

  // Free shipping note
  const note = $('.cart-shipping-note');
  if (note) note.style.display = total >= 999 ? 'block' : 'none';
}

function animateCartBtn(btn) {
  btn.textContent = '✓ Added!';
  btn.style.background = 'linear-gradient(135deg,#4caf50,#2e7d32)';
  setTimeout(() => {
    btn.textContent = 'Add to Cart';
    btn.style.background = '';
  }, 1800);
}

/* ============================================================
   WISHLIST
   ============================================================ */
function initWishlist() {
  $$('.wishlist-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const productName = btn.closest('.product-card')?.querySelector('.product-name')?.textContent || 'Product';
      if (wishlist.includes(id)) {
        wishlist = wishlist.filter(w => w !== id);
        btn.classList.remove('active');
        showToast(`💔 Removed from wishlist`);
      } else {
        wishlist.push(id);
        btn.classList.add('active');
        showToast(`❤️ "${productName}" added to wishlist!`);
        // Heart pop animation
        btn.style.transform = 'scale(1.4)';
        setTimeout(() => { btn.style.transform = ''; }, 280);
      }
      updateCounts();
    });
  });
}

/* ============================================================
   UPDATE COUNTS (badges)
   ============================================================ */
function updateCounts() {
  const totalCartItems = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalWishlist = wishlist.length;

  // Header badges
  const cartCount = $('#cartCount');
  const wishlistCount = $('#wishlistCount');
  if (cartCount) cartCount.textContent = totalCartItems;
  if (wishlistCount) wishlistCount.textContent = totalWishlist;

  // Bottom nav badge
  const bnBadge = $('#bnBadge');
  if (bnBadge) {
    bnBadge.textContent = totalCartItems;
    bnBadge.style.display = totalCartItems > 0 ? 'flex' : 'none';
  }
}

/* ============================================================
   COUNTDOWN TIMER
   ============================================================ */
function initCountdown() {
  // Set end time 12 hours from page load
  const endTime = Date.now() + 12 * 60 * 60 * 1000;

  function tick() {
    const diff = Math.max(0, endTime - Date.now());
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    const hEl = $('#cd-hours');
    const mEl = $('#cd-mins');
    const sEl = $('#cd-secs');

    if (hEl) hEl.textContent = String(hours).padStart(2, '0');
    if (mEl) mEl.textContent = String(mins).padStart(2, '0');
    if (sEl) sEl.textContent = String(secs).padStart(2, '0');
  }

  tick();
  setInterval(tick, 1000);
}

/* ============================================================
   COUPON BADGE
   ============================================================ */
function initCoupon() {
  const couponClose = $('#couponClose');
  const couponBadge = $('#couponBadge');
  couponClose && couponClose.addEventListener('click', () => {
    couponBadge.style.transition = 'opacity .3s, transform .3s';
    couponBadge.style.opacity = '0';
    couponBadge.style.transform = 'scale(.8)';
    setTimeout(() => { couponBadge.style.display = 'none'; }, 350);
  });

  // Copy code on badge click
  couponBadge && couponBadge.addEventListener('click', (e) => {
    if (e.target.id === 'couponClose') return;
    navigator.clipboard?.writeText('SAVANA25').then(() => {
      showToast('🎉 Coupon code SAVANA25 copied!');
    }).catch(() => {
      showToast('Use code: SAVANA25 for 25% off!');
    });
  });
}

/* ============================================================
   BOTTOM NAV
   ============================================================ */
function initBottomNav() {
  const items = $$('.bottom-nav-item');
  items.forEach(item => {
    item.addEventListener('click', () => {
      // Only set active for non-cart, non-profile items
      if (item.id === 'bnBag' || item.id === 'bnProfile') return;
      items.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Profile click
  const bnProfile = $('#bnProfile');
  bnProfile && bnProfile.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('👤 Sign in to access your profile');
  });
}

/* ============================================================
   NEWSLETTER FORM
   ============================================================ */
function initNewsletter() {
  const nlForm = $('#nlForm');
  nlForm && nlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = nlForm.querySelector('input[type="email"]');
    const email = input?.value?.trim();
    if (email) {
      showToast(`🎉 Subscribed! Welcome to Savana, ${email.split('@')[0]}!`);
      if (input) {
        input.value = '';
        input.blur();
      }
    }
  });
}

/* ============================================================
   TOAST NOTIFICATION
   ============================================================ */
let toastTimeout;
function showToast(msg) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ============================================================
   SCROLL ANIMATIONS (Intersection Observer)
   ============================================================ */
function initScrollAnimations() {
  if (!('IntersectionObserver' in window)) return;

  const animatables = $$('.product-card, .category-card, .feature-item, .stat-card');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-in-up');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  animatables.forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}

/* ============================================================
   CATEGORY CARD CLICK
   ============================================================ */
document.addEventListener('click', (e) => {
  const catCard = e.target.closest('.category-card');
  if (catCard) {
    e.preventDefault();
    const cat = catCard.dataset.cat?.toLowerCase() || '';
    // Map category name to filter pill
    const filterMap = {
      'dresses': 'dress',
      'tops & blouses': 'top',
      'bottoms': 'top',
      'denim': 'denim',
      'accessories': 'accessories',
      'activewear': 'top',
      'bags': 'bags',
      'beauty': 'accessories',
    };
    const filterVal = filterMap[cat.toLowerCase()] || 'all';
    // Scroll to products
    document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' });
    // Activate filter
    setTimeout(() => {
      const pills = $$('.pill');
      pills.forEach(p => p.classList.remove('active'));
      const target = pills.find(p => p.dataset.filter === filterVal);
      if (target) {
        target.classList.add('active');
        target.click();
      }
    }, 600);
  }
});

/* ============================================================
   LOAD MORE BUTTON
   ============================================================ */
const loadMoreBtn = document.querySelector('.load-more-btn');
if (loadMoreBtn) {
  loadMoreBtn.addEventListener('click', () => {
    showToast('🛍️ Loading more products…');
    loadMoreBtn.textContent = 'Loading…';
    loadMoreBtn.disabled = true;
    setTimeout(() => {
      loadMoreBtn.textContent = 'No more products';
      loadMoreBtn.disabled = true;
      loadMoreBtn.style.opacity = '0.5';
    }, 1500);
  });
}

/* ============================================================
   CHECKOUT BUTTON
   ============================================================ */
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('checkout-btn')) {
    if (cart.length === 0) {
      showToast('🛒 Your cart is empty!');
      return;
    }
    showToast('🎉 Proceeding to checkout…');
    e.target.textContent = 'Processing…';
    e.target.disabled = true;
    setTimeout(() => {
      e.target.textContent = 'Proceed to Checkout';
      e.target.disabled = false;
    }, 2000);
  }
});

/* ============================================================
   QUICK VIEW BUTTONS
   ============================================================ */
$$('.quick-view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.product-card');
    const name = card?.querySelector('.product-name')?.textContent || 'Product';
    showToast(`👗 Quick view: ${name}`);
  });
});
