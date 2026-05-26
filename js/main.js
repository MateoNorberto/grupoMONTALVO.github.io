/* ============================================================
   MONTALVO TEXTIL — Main JavaScript (main.js)
   ============================================================ */

'use strict';

// ============================================================
// STATE
// ============================================================
let products = [...initialProducts];
let cart = [];
let wishlist = [];
let visibleCount = 8;
let currentFilter = 'all';
let editingProductId = null;
let selectedTag = '';
let activeSizes = [];

// ============================================================
// PRELOADER
// ============================================================
window.addEventListener('load', () => {
  setTimeout(() => {
    const preloader = document.getElementById('preloader');
    if (preloader) {
      preloader.classList.add('hidden');
      setTimeout(() => preloader.remove(), 600);
    }
    AOS.init({ duration: 800, easing: 'ease-out-cubic', once: true, offset: 60 });
    initCharts();
    renderProducts();
    renderAdminProducts();
    renderInventory();
    renderTopProducts();
    initSwiper();
  }, 2200);
});

// ============================================================
// NAVBAR SCROLL
// ============================================================
const mainNav = document.getElementById('mainNav');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) mainNav.classList.add('scrolled');
  else mainNav.classList.remove('scrolled');

  const backToTop = document.getElementById('backToTop');
  if (window.scrollY > 400) backToTop.classList.add('visible');
  else backToTop.classList.remove('visible');
});

function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

// ============================================================
// HERO SLIDER
// ============================================================
let currentSlide = 0;
const slides = document.querySelectorAll('.hero-slide');
const dots = document.querySelectorAll('.hero-dot');

function goToSlide(idx) {
  slides[currentSlide].classList.remove('active');
  dots[currentSlide].classList.remove('active');
  currentSlide = idx;
  slides[currentSlide].classList.add('active');
  dots[currentSlide].classList.add('active');
}

setInterval(() => {
  goToSlide((currentSlide + 1) % slides.length);
}, 5000);

// ============================================================
// THEME TOGGLE
// ============================================================
const themeToggle = document.getElementById('themeToggle');
let isDark = true;
themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  themeToggle.innerHTML = isDark ? '<i class="bi bi-moon-stars"></i>' : '<i class="bi bi-sun"></i>';
});

// ============================================================
// SEARCH
// ============================================================
function openSearch() {
  document.getElementById('searchOverlay').classList.add('active');
  setTimeout(() => document.getElementById('searchInput').focus(), 300);
}
function closeSearch() {
  document.getElementById('searchOverlay').classList.remove('active');
  document.getElementById('searchInput').value = '';
  document.getElementById('searchResults').innerHTML = '';
}

document.getElementById('searchToggle').addEventListener('click', openSearch);

document.getElementById('searchInput').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  const results = document.getElementById('searchResults');
  if (!q) { results.innerHTML = ''; return; }
  const matches = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  if (!matches.length) {
    results.innerHTML = `<p style="color:var(--gray-mid);font-size:0.8rem;padding:1rem 0;">No se encontraron productos para "${e.target.value}"</p>`;
    return;
  }
  results.innerHTML = matches.slice(0, 5).map(p => `
    <div class="search-result-item" onclick="closeSearch()">
      <img src="${p.image}" alt="${p.name}" class="search-result-img" />
      <div class="search-result-info">
        <h6>${p.name}</h6>
        <span>${formatPrice(p.salePrice || p.price)}</span>
      </div>
    </div>
  `).join('');
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSearch();
});

// ============================================================
// CART
// ============================================================
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(item => item.id === productId);
  if (existing) existing.qty++;
  else cart.push({ ...product, qty: 1 });
  updateCartUI();
  showToast(`"${product.name}" añadido al carrito`);
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  updateCartUI();
}

function changeQty(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(productId);
  else updateCartUI();
}

function updateCartUI() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  document.getElementById('cartCount').textContent = count;

  const cartItems = document.getElementById('cartItems');
  const cartEmpty = document.getElementById('cartEmpty');
  const cartFooter = document.getElementById('cartFooter');

  if (!cart.length) {
    cartItems.innerHTML = '';
    cartEmpty.style.display = 'flex';
    cartFooter.style.display = 'none';
    return;
  }
  cartEmpty.style.display = 'none';
  cartFooter.style.display = 'block';

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.salePrice || item.price)}</div>
        <div class="cart-item-actions">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span style="font-size:0.82rem;color:var(--white)">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
          <button class="cart-item-remove" onclick="removeFromCart(${item.id})"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');

  const total = cart.reduce((s, i) => s + (i.salePrice || i.price) * i.qty, 0);
  document.getElementById('cartTotal').textContent = formatPrice(total);
}

// ============================================================
// WISHLIST
// ============================================================
function toggleWishlist(productId) {
  const idx = wishlist.indexOf(productId);
  const product = products.find(p => p.id === productId);
  if (idx === -1) {
    wishlist.push(productId);
    showToast(`"${product.name}" añadido a favoritos`);
  } else {
    wishlist.splice(idx, 1);
  }
  document.getElementById('wishlistCount').textContent = wishlist.length;
  const btn = document.querySelector(`.btn-wishlist[data-id="${productId}"]`);
  if (btn) btn.classList.toggle('active', wishlist.includes(productId));
  const icon = btn ? btn.querySelector('i') : null;
  if (icon) icon.className = wishlist.includes(productId) ? 'bi bi-heart-fill' : 'bi bi-heart';
}

document.getElementById('wishlistBtn').addEventListener('click', () => {
  showToast(wishlist.length ? `Tienes ${wishlist.length} producto(s) en favoritos` : 'No tienes favoritos aún');
});

// ============================================================
// PRODUCTS RENDER
// ============================================================
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  let filtered = products.filter(p => currentFilter === 'all' || p.category === currentFilter);

  const sort = document.getElementById('sortSelect').value;
  if (sort === 'price-asc') filtered.sort((a, b) => (a.salePrice || a.price) - (b.salePrice || b.price));
  if (sort === 'price-desc') filtered.sort((a, b) => (b.salePrice || b.price) - (a.salePrice || a.price));
  if (sort === 'newest') filtered.sort((a, b) => b.id - a.id);

  const visible = filtered.slice(0, visibleCount);
  grid.innerHTML = visible.map(p => createProductCard(p)).join('');

  const loadMore = document.getElementById('loadMoreBtn');
  loadMore.style.display = filtered.length > visibleCount ? 'inline-flex' : 'none';
}

function createProductCard(p) {
  const inWishlist = wishlist.includes(p.id);
  const sizePills = p.sizes.slice(0, 4).map(s => `<span class="size-pill">${s}</span>`).join('');
  const tagHTML = p.tag ? `<span class="product-tag tag-${p.tag.toLowerCase()}">${p.tag}</span>` : '';
  const priceHTML = p.salePrice
    ? `<span class="price-current">${formatPrice(p.salePrice)}</span><span class="price-original">${formatPrice(p.price)}</span>`
    : `<span class="price-current">${formatPrice(p.price)}</span>`;

  return `
    <div class="product-card" data-aos="fade-up">
      <div class="product-card-img">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
        ${tagHTML}
        <div class="product-actions">
          <button class="btn-add-cart" onclick="addToCart(${p.id})">
            <i class="bi bi-bag-plus me-1"></i>Agregar
          </button>
          <button class="btn-wishlist ${inWishlist ? 'active' : ''}" data-id="${p.id}" onclick="toggleWishlist(${p.id})">
            <i class="bi bi-heart${inWishlist ? '-fill' : ''}"></i>
          </button>
        </div>
      </div>
      <div class="product-info">
        <div class="product-category">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-price">${priceHTML}</div>
        <div class="product-sizes">${sizePills}</div>
      </div>
    </div>
  `;
}

// Filter Buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    currentFilter = this.dataset.filter;
    visibleCount = 8;
    renderProducts();
  });
});

document.getElementById('sortSelect').addEventListener('change', renderProducts);

document.getElementById('loadMoreBtn').addEventListener('click', () => {
  visibleCount += 4;
  renderProducts();
});

// ============================================================
// UTILITY
// ============================================================
function formatPrice(n) {
  return `S/ ${Number(n).toFixed(2)}`;
}

function showToast(msg) {
  document.getElementById('toastMsg').textContent = msg;
  const toastEl = document.getElementById('notifToast');
  const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 });
  toast.show();
}

// ============================================================
// ADMIN PANEL
// ============================================================
function openAdmin() {
  const modal = new bootstrap.Modal(document.getElementById('adminModal'));
  modal.show();
  setTimeout(() => {
    initAdminCharts();
    updateTotalProductsStat();
  }, 300);
}

function switchAdminTab(tabName) {
  document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.tab === tabName);
  });
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.classList.toggle('active', tab.id === `tab-${tabName}`);
  });
  if (tabName === 'products') renderAdminProducts();
  if (tabName === 'inventory') renderInventory();
  if (tabName === 'reports') initReportCharts();
}

document.querySelectorAll('.admin-nav-item').forEach(item => {
  item.addEventListener('click', () => switchAdminTab(item.dataset.tab));
});

// Admin product form
document.querySelectorAll('.size-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    this.classList.toggle('active');
    const size = this.dataset.size;
    if (activeSizes.includes(size)) activeSizes = activeSizes.filter(s => s !== size);
    else activeSizes.push(size);
  });
});

document.querySelectorAll('.tag-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    selectedTag = this.dataset.tag;
  });
});

// Live preview
document.getElementById('prodName').addEventListener('input', e => {
  document.getElementById('previewName').textContent = e.target.value || 'Nombre del producto';
});
document.getElementById('prodPrice').addEventListener('input', e => {
  document.getElementById('previewPrice').textContent = e.target.value ? formatPrice(e.target.value) : 'S/ 0.00';
});
document.getElementById('prodImage').addEventListener('input', e => {
  const url = e.target.value.trim();
  const preview = document.getElementById('productPreview');
  if (url) {
    preview.innerHTML = `
      <img src="${url}" alt="Preview" onerror="this.parentElement.innerHTML='<div class=\\'preview-img-placeholder\\'><i class=\\'bi bi-image\\'></i><span>URL inválida</span></div>'" />
      <div class="preview-info">
        <p id="previewName" class="preview-name">${document.getElementById('prodName').value || 'Nombre del producto'}</p>
        <p id="previewPrice" class="preview-price">${document.getElementById('prodPrice').value ? formatPrice(document.getElementById('prodPrice').value) : 'S/ 0.00'}</p>
      </div>
    `;
  }
});

function saveProduct() {
  const name = document.getElementById('prodName').value.trim();
  const price = parseFloat(document.getElementById('prodPrice').value);
  const salePrice = parseFloat(document.getElementById('prodSalePrice').value) || null;
  const category = document.getElementById('prodCategory').value;
  const stock = parseInt(document.getElementById('prodStock').value) || 0;
  const image = document.getElementById('prodImage').value.trim() || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80';

  if (!name || !price) { showToast('Por favor completa nombre y precio'); return; }

  if (editingProductId) {
    const idx = products.findIndex(p => p.id === editingProductId);
    if (idx !== -1) {
      products[idx] = { ...products[idx], name, price, salePrice, category, stock, image, tag: selectedTag, sizes: activeSizes.length ? activeSizes : ['M','L'] };
    }
    editingProductId = null;
    document.getElementById('addProductTitle').textContent = 'Agregar Nuevo Producto';
    showToast('Producto actualizado con éxito');
  } else {
    const newProduct = {
      id: Date.now(),
      name, price, salePrice, category, stock, image,
      tag: selectedTag,
      sizes: activeSizes.length ? activeSizes : ['M','L'],
      gender: ['mujer','casual','ejecutivo'].includes(category) ? 'mujer' : 'hombre',
      sales: 0
    };
    products.push(newProduct);
    showToast('Producto agregado con éxito');
  }

  resetProductForm();
  renderProducts();
  renderAdminProducts();
  renderInventory();
  renderTopProducts();
  updateTotalProductsStat();
  switchAdminTab('products');
}

function editProduct(id) {
  const p = products.find(prod => prod.id === id);
  if (!p) return;
  editingProductId = id;
  document.getElementById('prodName').value = p.name;
  document.getElementById('prodPrice').value = p.price;
  document.getElementById('prodSalePrice').value = p.salePrice || '';
  document.getElementById('prodCategory').value = p.category;
  document.getElementById('prodStock').value = p.stock;
  document.getElementById('prodImage').value = p.image;
  activeSizes = [...p.sizes];
  selectedTag = p.tag;

  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.classList.toggle('active', activeSizes.includes(btn.dataset.size));
  });
  document.querySelectorAll('.tag-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tag === selectedTag);
  });
  document.getElementById('addProductTitle').textContent = 'Editar Producto';
  document.getElementById('previewName').textContent = p.name;
  document.getElementById('previewPrice').textContent = formatPrice(p.salePrice || p.price);

  switchAdminTab('add-product');
}

function deleteProduct(id) {
  if (!confirm('¿Eliminar este producto?')) return;
  products = products.filter(p => p.id !== id);
  renderProducts();
  renderAdminProducts();
  renderInventory();
  renderTopProducts();
  updateTotalProductsStat();
  showToast('Producto eliminado');
}

function resetProductForm() {
  document.getElementById('prodName').value = '';
  document.getElementById('prodPrice').value = '';
  document.getElementById('prodSalePrice').value = '';
  document.getElementById('prodStock').value = '';
  document.getElementById('prodImage').value = '';
  document.getElementById('prodCategory').value = 'hombre';
  document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.tag-btn[data-tag=""]').classList.add('active');
  activeSizes = [];
  selectedTag = '';
  editingProductId = null;
  document.getElementById('addProductTitle').textContent = 'Agregar Nuevo Producto';
  document.getElementById('productPreview').innerHTML = `
    <div class="preview-img-placeholder"><i class="bi bi-image"></i><span>Sin imagen</span></div>
    <div class="preview-info">
      <p id="previewName" class="preview-name">Nombre del producto</p>
      <p id="previewPrice" class="preview-price">S/ 0.00</p>
    </div>
  `;
}

function renderAdminProducts() {
  const container = document.getElementById('adminProductsTable');
  if (!container) return;
  container.innerHTML = products.map(p => `
    <div class="admin-product-row">
      <img src="${p.image}" alt="${p.name}" class="admin-prod-img" />
      <div class="admin-prod-info">
        <div class="admin-prod-name">${p.name}</div>
        <div class="admin-prod-cat">${p.category} ${p.tag ? `· ${p.tag}` : ''}</div>
      </div>
      <span class="admin-prod-price">${formatPrice(p.salePrice || p.price)}</span>
      <span class="admin-prod-stock">Stock: ${p.stock}</span>
      <div class="admin-prod-actions">
        <button class="admin-btn-edit" onclick="editProduct(${p.id})" title="Editar"><i class="bi bi-pencil"></i></button>
        <button class="admin-btn-delete" onclick="deleteProduct(${p.id})" title="Eliminar"><i class="bi bi-trash"></i></button>
      </div>
    </div>
  `).join('');
}

function renderInventory() {
  const container = document.getElementById('inventoryTable');
  if (!container) return;
  container.innerHTML = products.map(p => {
    const pct = Math.min((p.stock / 50) * 100, 100);
    const cls = pct > 50 ? 'stock-good' : pct > 20 ? 'stock-medium' : 'stock-low';
    return `
      <div class="inventory-item">
        <span class="inventory-name">${p.name}</span>
        <div class="inventory-stock-bar">
          <div class="stock-label">${p.category}</div>
          <div class="stock-bar"><div class="stock-fill ${cls}" style="width:${pct}%"></div></div>
        </div>
        <span class="inventory-count">${p.stock}</span>
      </div>
    `;
  }).join('');
}

function renderTopProducts() {
  const container = document.getElementById('topProductsList');
  if (!container) return;
  const top = [...products].sort((a, b) => b.sales - a.sales).slice(0, 5);
  container.innerHTML = top.map((p, i) => `
    <div class="top-prod-item">
      <span class="top-prod-rank">${i + 1}</span>
      <img src="${p.image}" alt="${p.name}" class="top-prod-img" />
      <span class="top-prod-name">${p.name}</span>
      <span class="top-prod-sales">${p.sales} vendidos</span>
      <span class="top-prod-revenue">${formatPrice((p.salePrice || p.price) * p.sales)}</span>
    </div>
  `).join('');
}

function updateTotalProductsStat() {
  const el = document.getElementById('totalProductsStat');
  if (el) el.textContent = products.length;
}

// ============================================================
// CHARTS
// ============================================================
let chartsInit = false;
let adminChartsInit = false;

function initCharts() {} // placeholder if needed on main

function initAdminCharts() {
  if (adminChartsInit) return;
  adminChartsInit = true;

  const goldColor = 'rgba(201,168,76,1)';
  const goldFade = 'rgba(201,168,76,0.15)';
  const gridColor = 'rgba(255,255,255,0.05)';

  const chartDefaults = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: '#888', font: { size: 10 } } },
      y: { grid: { color: gridColor }, ticks: { color: '#888', font: { size: 10 } } }
    }
  };

  // Sales Chart
  const salesCtx = document.getElementById('salesChart');
  if (salesCtx) {
    new Chart(salesCtx, {
      type: 'line',
      data: {
        labels: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
        datasets: [{
          label: 'Ventas (S/)',
          data: [32000,28000,35000,40000,38000,42000,45000,39000,48350,0,0,0],
          borderColor: goldColor,
          backgroundColor: goldFade,
          borderWidth: 2,
          pointBackgroundColor: goldColor,
          pointRadius: 4,
          tension: 0.4,
          fill: true
        }]
      },
      options: { ...chartDefaults, plugins: { legend: { display: false } } }
    });
  }

  // Category Donut
  const catCtx = document.getElementById('categoryChart');
  if (catCtx) {
    new Chart(catCtx, {
      type: 'doughnut',
      data: {
        labels: ['Ejecutivo','Mujer','Hombre','Casual','Urbano'],
        datasets: [{
          data: [35, 28, 18, 12, 7],
          backgroundColor: ['#C9A84C','#a08038','#7a6030','#524028','#2e2418'],
          borderColor: '#1A1A1A',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { color: '#888', font: { size: 10 }, boxWidth: 12 }
          }
        },
        cutout: '65%'
      }
    });
  }
}

function initReportCharts() {
  if (document.getElementById('weeklyChart')._chartjs) return;

  const goldColor = 'rgba(201,168,76,1)';
  const gridColor = 'rgba(255,255,255,0.05)';
  const chartOpts = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: '#888', font: { size: 10 } } },
      y: { grid: { color: gridColor }, ticks: { color: '#888', font: { size: 10 } } }
    }
  };

  const weekCtx = document.getElementById('weeklyChart');
  if (weekCtx && !weekCtx._initialized) {
    weekCtx._initialized = true;
    new Chart(weekCtx, {
      type: 'bar',
      data: {
        labels: ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],
        datasets: [{
          data: [3800,5200,4100,6800,7200,9100,5400],
          backgroundColor: 'rgba(201,168,76,0.7)',
          borderColor: goldColor,
          borderWidth: 1,
          borderRadius: 3
        }]
      },
      options: chartOpts
    });
  }

  const genderCtx = document.getElementById('genderChart');
  if (genderCtx && !genderCtx._initialized) {
    genderCtx._initialized = true;
    new Chart(genderCtx, {
      type: 'pie',
      data: {
        labels: ['Mujer','Hombre'],
        datasets: [{
          data: [58, 42],
          backgroundColor: ['#C9A84C','#555555'],
          borderColor: '#1A1A1A',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: true, position: 'bottom', labels: { color: '#888', font: { size: 11 }, boxWidth: 12 } }
        }
      }
    });
  }
}

// ============================================================
// SWIPER
// ============================================================
function initSwiper() {
  new Swiper('.testimonials-swiper', {
    slidesPerView: 1,
    spaceBetween: 30,
    pagination: { el: '.swiper-pagination', clickable: true },
    autoplay: { delay: 5000, disableOnInteraction: false },
    breakpoints: {
      768: { slidesPerView: 2 },
      1200: { slidesPerView: 3 }
    }
  });
}

// ============================================================
// CONTACT FORM
// ============================================================
document.getElementById('contactForm').addEventListener('submit', function(e) {
  e.preventDefault();
  showToast('¡Mensaje enviado! Te responderemos pronto.');
  this.reset();
});

// ============================================================
// SMOOTH SCROLL NAV LINKS
// ============================================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });

      // Close mobile nav
      const navCollapse = document.getElementById('navbarNav');
      if (navCollapse.classList.contains('show')) {
        bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
      }
    }
  });
});

// ============================================================
// ACTIVE NAV LINK ON SCROLL
// ============================================================
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
  const scrollPos = window.scrollY + 100;
  sections.forEach(section => {
    if (scrollPos >= section.offsetTop && scrollPos < section.offsetTop + section.offsetHeight) {
      document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
      const activeLink = document.querySelector(`.nav-link[href="#${section.id}"]`);
      if (activeLink) activeLink.classList.add('active');
    }
  });
});
