const API_URL = "http://localhost:5000/api";
const CART_KEY = "tailors_cart";
const TOKEN_KEY = "tailors_token";

const views = Array.from(document.querySelectorAll(".view"));
const cartBadge = document.getElementById("cart-count");
const userButton = document.getElementById("user-button");
const userDropdown = document.getElementById("user-dropdown");
const loginLink = document.getElementById("login-link");
const logoutButton = document.getElementById("logout-button");
const mobileMenu = document.getElementById("mobile-menu");
const mobileNav = document.getElementById("mobile-nav");

// ── Toast ───────────────────────────────────────────────────────
const toast = (message, type = "success") => {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = `toast${type === "error" ? " error" : ""}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2800);
};

// ── State ───────────────────────────────────────────────────────
const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem(CART_KEY) || "[]"),
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  measurements: [],
  orders: []
};

// ── API helper ──────────────────────────────────────────────────
const api = async (path, options = {}) => {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

// ── Cart helpers ────────────────────────────────────────────────
const saveCart = () => {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  cartBadge.textContent = state.cart.reduce((s, i) => s + i.quantity, 0);
};

const addToCart = (productId, quantity) => {
  const product = state.products.find(p => p._id === productId);
  if (!product) return;
  const existing = state.cart.find(i => i.product._id === productId);
  if (existing) existing.quantity += quantity;
  else state.cart.push({ product, quantity });
  saveCart();
  toast("Added to cart");
};

// ── Auth UI ─────────────────────────────────────────────────────
const updateAuthUI = () => {
  const authOnly = document.querySelectorAll(".auth-only");
  const adminOnly = document.querySelectorAll(".admin-only");
  if (state.token) {
    authOnly.forEach(el => (el.style.display = "inline-flex"));
    loginLink.style.display = "none";
    userButton.style.display = "inline-flex";
  } else {
    authOnly.forEach(el => (el.style.display = "none"));
    adminOnly.forEach(el => (el.style.display = "none"));
    loginLink.style.display = "inline-flex";
    userButton.style.display = "none";
    userDropdown.style.display = "none";
  }
  if (state.user?.role === "admin") {
    adminOnly.forEach(el => (el.style.display = "inline-flex"));
  }
};

const fetchCurrentUser = async () => {
  if (!state.token) return;
  try {
    state.user = await api("/auth/me");
    updateAuthUI();
  } catch {
    state.token = null;
    localStorage.removeItem(TOKEN_KEY);
    updateAuthUI();
  }
};

const fetchProducts = async () => {
  try { state.products = await api("/products"); }
  catch (e) { console.error(e); }
};

// ── Router ──────────────────────────────────────────────────────
const showView = name => {
  views.forEach(v => v.classList.toggle("hidden", v.dataset.view !== name));
};

const parseHash = () => {
  const hash = location.hash.replace("#", "") || "/";
  const [path, qs] = hash.split("?");
  return { path, params: new URLSearchParams(qs || "") };
};

// ── Home render ─────────────────────────────────────────────────
const bindHeroNav = () => {
  const heroImages = [
    "https://images.unsplash.com/photo-1445205170230-053b83016050?q=80&w=871&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "https://images.unsplash.com/photo-1542060748-10c28b62716f?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
  ];
  let idx = 0;
  const img = document.querySelector(".hero-img");
  const go = (dir) => {
    idx = (idx + dir + heroImages.length) % heroImages.length;
    if (img) { img.style.opacity = "0"; setTimeout(() => { img.src = heroImages[idx]; img.style.opacity = "1"; }, 300); }
  };
  document.getElementById("hero-prev")?.addEventListener("click", () => go(-1));
  document.getElementById("hero-next")?.addEventListener("click", () => go(1));
  if (img) img.style.transition = "opacity .3s";
};

// ── Shop render ─────────────────────────────────────────────────
const renderShop = (params) => {
  const grid = document.getElementById("product-grid");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search-input");
  const priceInput = document.getElementById("price-filter");
  const priceValue = document.getElementById("price-value");
  const categoryFilters = document.querySelectorAll(".cat-filter");

  if (params.get("category")) {
    categoryFilters.forEach(i => (i.checked = i.value === params.get("category")));
  }

  const render = () => {
    const selected = Array.from(categoryFilters).filter(i => i.checked).map(i => i.value);
    const price = Number(priceInput.value);
    priceValue.textContent = `Up to ₹${price.toLocaleString("en-IN")}`;
    const q = searchInput.value.toLowerCase();
    const filtered = state.products.filter(p =>
      (!selected.length || selected.includes(p.category)) &&
      p.price <= price &&
      p.name.toLowerCase().includes(q)
    );

    grid.innerHTML = filtered.map(p => `
      <div class="product-card">
        <div class="product-card-img">
          <img src="${p.images?.[0] || ""}" alt="${p.name}" loading="lazy" />
          <span class="product-badge">${p.category}</span>
        </div>
        <div class="product-card-body">
          <h3>${p.name}</h3>
          <div class="product-price">₹${p.price.toLocaleString("en-IN")}</div>
          <div class="product-card-actions">
            <button class="btn-primary" data-add="${p._id}">Add to Cart</button>
            <a class="btn-outline" href="#/product/${p._id}">View</a>
          </div>
        </div>
      </div>`).join("");

    emptyState.classList.toggle("hidden", filtered.length > 0);
    grid.querySelectorAll("[data-add]").forEach(btn =>
      btn.addEventListener("click", () => addToCart(btn.dataset.add, 1))
    );
  };

  searchInput.addEventListener("input", render);
  priceInput.addEventListener("input", render);
  categoryFilters.forEach(i => i.addEventListener("change", render));
  render();
};

// ── Product Detail ──────────────────────────────────────────────
const renderProductDetail = async (id) => {
  const container = document.getElementById("product-detail");
  const product = state.products.find(p => p._id === id);
  if (!product) { container.innerHTML = `<p class="muted-note">Product not found.</p>`; return; }

  if (state.token) {
    try { state.measurements = await api("/measurements/me"); }
    catch { state.measurements = []; }
  }
  const m = state.measurements[0];

  container.innerHTML = `
    <div class="product-detail-grid">
      <div class="product-detail-img">
        <img src="${product.images?.[0] || ""}" alt="${product.name}" />
      </div>
      <div class="product-detail-body">
        <div class="product-detail-category">${product.category} ${product.fabricType ? "· " + product.fabricType : ""}</div>
        <h1 class="product-detail-name">${product.name}</h1>
        <div class="product-detail-price">₹${product.price.toLocaleString("en-IN")}</div>
        <p class="product-detail-desc">${product.description || ""}</p>

        <div class="product-detail-section">
          <h3>Measurements</h3>
          ${m
            ? `<div class="measurement-card">
                <p>Using your saved measurements</p>
                <small>Chest ${m.chest} cm &nbsp;·&nbsp; Waist ${m.waist} cm &nbsp;·&nbsp; Hips ${m.hips} cm</small>
               </div>`
            : `<form id="measurement-form" class="form">
                <div class="form-row">
                  <div class="field"><label class="field-label">Chest (cm)</label><input name="chest" type="number" min="1" class="field-input" required /></div>
                  <div class="field"><label class="field-label">Waist (cm)</label><input name="waist" type="number" min="1" class="field-input" required /></div>
                </div>
                <div class="form-row">
                  <div class="field"><label class="field-label">Hips (cm)</label><input name="hips" type="number" min="1" class="field-input" required /></div>
                  <div class="field"><label class="field-label">Shoulders (cm)</label><input name="shoulders" type="number" min="1" class="field-input" required /></div>
                </div>
                <div class="form-row">
                  <div class="field"><label class="field-label">Sleeve Length (cm)</label><input name="sleeveLength" type="number" min="1" class="field-input" required /></div>
                  <div class="field"><label class="field-label">Inseam (cm)</label><input name="inseam" type="number" min="1" class="field-input" required /></div>
                </div>
                <div class="field"><label class="field-label">Neck (cm)</label><input name="neck" type="number" min="1" class="field-input" required /></div>
                <div class="field"><label class="field-label">Notes</label><textarea name="notes" class="field-input field-textarea"></textarea></div>
                <button class="btn-accent" type="submit">Save Measurements</button>
              </form>`
          }
        </div>

        <div class="product-detail-section">
          <div class="qty-row">
            <label class="field-label">Quantity</label>
            <input id="qty-input" type="number" min="1" value="1" class="qty-input" />
          </div>
        </div>

        <div class="action-row">
          <button id="add-cart" class="btn-primary">Add to Cart</button>
          <button id="buy-now" class="btn-accent">Buy Now</button>
        </div>
      </div>
    </div>`;

  document.getElementById("measurement-form")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (!state.token) { toast("Please login first", "error"); location.hash = "#/login"; return; }
    const payload = Object.fromEntries(new FormData(e.target));
    Object.keys(payload).forEach(k => { if (k !== "notes") payload[k] = Number(payload[k]); });
    try { await api("/measurements", { method: "POST", body: JSON.stringify(payload) }); toast("Measurements saved"); renderProductDetail(id); }
    catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("add-cart").addEventListener("click", () => {
    if (!state.measurements.length) { toast("Please save measurements first", "error"); return; }
    addToCart(id, Number(document.getElementById("qty-input").value) || 1);
  });

  document.getElementById("buy-now").addEventListener("click", () => {
    if (!state.measurements.length) { toast("Please save measurements first", "error"); return; }
    addToCart(id, Number(document.getElementById("qty-input").value) || 1);
    location.hash = "#/checkout";
  });
};

// ── Cart ────────────────────────────────────────────────────────
const renderCart = () => {
  const container = document.getElementById("cart-view");
  if (!state.cart.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:80px 0;">
        <p style="color:var(--muted);font-size:16px;margin-bottom:20px;">Your cart is empty.</p>
        <a href="#/shop" class="btn-primary">Continue Shopping</a>
      </div>`;
    return;
  }
  const sub = state.cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const del = sub > 2000 ? 0 : 150;
  const tot = sub + del;

  container.innerHTML = `
    <div class="cart-panel">
      <div class="cart-panel-header">Cart (${state.cart.length} items)</div>
      ${state.cart.map(item => `
        <div class="cart-item">
          <img class="cart-item-img" src="${item.product.images?.[0] || ""}" alt="${item.product.name}" />
          <div class="cart-item-info">
            <h4>${item.product.name}</h4>
            <p>${item.product.category}</p>
            <div class="qty-controls">
              <button class="qty-btn" data-dec="${item.product._id}">−</button>
              <span class="qty-val">${item.quantity}</span>
              <button class="qty-btn" data-inc="${item.product._id}">+</button>
              <button class="btn-ghost" data-rem="${item.product._id}">Remove</button>
            </div>
          </div>
          <div class="cart-item-price">₹${(item.product.price * item.quantity).toLocaleString("en-IN")}</div>
        </div>`).join("")}
    </div>
    <div class="summary-panel">
      <h3>Order Summary</h3>
      <div class="summary-rows">
        <div class="summary-row"><span>Subtotal</span><span>₹${sub.toLocaleString("en-IN")}</span></div>
        <div class="summary-row"><span>Delivery</span><span>${del === 0 ? "Free 🎉" : "₹" + del}</span></div>
        <div class="summary-row summary-total"><span>Total</span><span>₹${tot.toLocaleString("en-IN")}</span></div>
      </div>
      <a class="btn-primary" href="#/checkout">Proceed to Checkout →</a>
    </div>`;

  container.querySelectorAll("[data-inc]").forEach(b => b.addEventListener("click", () => {
    state.cart.find(i => i.product._id === b.dataset.inc).quantity++;
    saveCart(); renderCart();
  }));
  container.querySelectorAll("[data-dec]").forEach(b => b.addEventListener("click", () => {
    const item = state.cart.find(i => i.product._id === b.dataset.dec);
    item.quantity = Math.max(1, item.quantity - 1);
    saveCart(); renderCart();
  }));
  container.querySelectorAll("[data-rem]").forEach(b => b.addEventListener("click", () => {
    state.cart = state.cart.filter(i => i.product._id !== b.dataset.rem);
    saveCart(); renderCart();
  }));
};

// ── Checkout ─────────────────────────────────────────────────────
const loadRazorpay = () => new Promise(resolve => {
  if (document.getElementById("rzp-script")) return resolve(true);
  const s = document.createElement("script");
  s.id = "rzp-script";
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = () => resolve(true);
  s.onerror = () => resolve(false);
  document.body.appendChild(s);
});

const renderCheckout = async () => {
  const container = document.getElementById("checkout-view");
  if (!state.cart.length) { container.innerHTML = `<p class="muted-note">Cart is empty.</p>`; return; }
  if (!state.token) { location.hash = "#/login"; return; }

  try { state.measurements = await api("/measurements/me"); }
  catch { state.measurements = []; }

  const m = state.measurements[0];
  const sub = state.cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const del = sub > 2000 ? 0 : 150;
  const tot = sub + del;

  container.innerHTML = `
    <div class="checkout-layout">
      <div>
        <!-- Address -->
        <div class="checkout-section">
          <h3>Delivery Address</h3>
          <div class="field">
            <label class="field-label">Full Address</label>
            <textarea id="delivery-address" class="field-input field-textarea" rows="3" placeholder="House no., Street, City, PIN">${state.user?.address || ""}</textarea>
          </div>
        </div>

        <!-- Measurements -->
        <div class="checkout-section">
          <h3>Measurement Details</h3>
          ${m
            ? `<div class="measurement-card">
                <p>Saved measurements will be used</p>
                <small>Chest ${m.chest} cm &nbsp;·&nbsp; Waist ${m.waist} cm &nbsp;·&nbsp; Hips ${m.hips} cm</small>
               </div>`
            : `<p class="error-text">⚠ No measurements saved. <a href="#/profile">Add in profile</a> first.</p>`
          }
        </div>

        <!-- Payment method -->
        <div class="checkout-section">
          <h3>Payment Method</h3>
          <div class="pay-method-grid">
            <label class="pay-method-option selected" id="pm-online-label">
              <input type="radio" name="pay-method" value="online" id="pm-online" checked />
              <span class="pay-method-icon">💳</span>
              <div>
                <div class="pay-method-label">Pay Online</div>
                <div class="pay-method-sub">UPI, Card, Netbanking</div>
              </div>
            </label>
            <label class="pay-method-option" id="pm-cod-label">
              <input type="radio" name="pay-method" value="cod" id="pm-cod" />
              <span class="pay-method-icon">💵</span>
              <div>
                <div class="pay-method-label">Cash on Delivery</div>
                <div class="pay-method-sub">Pay when delivered</div>
              </div>
            </label>
          </div>
        </div>
      </div>

      <!-- Summary -->
      <div class="summary-panel">
        <h3>Order Summary</h3>
        <div class="summary-rows">
          ${state.cart.map(i => `
            <div class="summary-row">
              <span>${i.product.name} × ${i.quantity}</span>
              <span>₹${(i.product.price * i.quantity).toLocaleString("en-IN")}</span>
            </div>`).join("")}
          <div class="summary-row"><span>Delivery</span><span>${del === 0 ? "Free" : "₹" + del}</span></div>
          <div class="summary-row summary-total"><span>Total</span><span>₹${tot.toLocaleString("en-IN")}</span></div>
        </div>
        <button id="pay-now" class="btn-accent">Place Order →</button>
        ${!m ? `<p class="error-text" style="font-size:12px;text-align:center;">Save measurements first</p>` : ""}
      </div>
    </div>`;

  // Payment method toggle styling
  document.querySelectorAll("input[name='pay-method']").forEach(radio => {
    radio.addEventListener("change", () => {
      document.querySelectorAll(".pay-method-option").forEach(l => l.classList.remove("selected"));
      radio.closest(".pay-method-option").classList.add("selected");
    });
  });

  // Place order
  document.getElementById("pay-now").addEventListener("click", async () => {
    if (!m) { toast("Please save your measurements first", "error"); return; }
    const address = document.getElementById("delivery-address").value.trim();
    if (!address) { toast("Delivery address is required", "error"); return; }
    const payMethod = document.querySelector("input[name='pay-method']:checked").value;

    const orderPayload = {
      items: state.cart.map(i => ({ productId: i.product._id, quantity: i.quantity, price: i.product.price })),
      measurementId: m._id,
      totalAmount: tot,
      deliveryAddress: address,
      paymentMethod: payMethod
    };

    if (payMethod === "cod") {
      // Cash on delivery flow
      try {
        const order = await api("/orders", { method: "POST", body: JSON.stringify(orderPayload) });
        toast("Order placed! Pay on delivery.");
        state.cart = [];
        saveCart();
        location.hash = `#/orders/${order._id}`;
      } catch (err) { toast(err.message, "error"); }
    } else {
      // Online payment via Razorpay
      const loaded = await loadRazorpay();
      if (!loaded) { toast("Unable to load payment gateway", "error"); return; }
      try {
        const order = await api("/orders", { method: "POST", body: JSON.stringify(orderPayload) });
        const rp = await api("/payments/create-order", {
          method: "POST",
          body: JSON.stringify({ orderId: order._id, amount: tot * 100 })
        });
        const rzp = new window.Razorpay({
          key: rp.key,
          amount: rp.amount,
          currency: "INR",
          name: "The Tailor's Touch",
          description: "Custom tailoring order",
          order_id: rp.razorpayOrderId,
          handler: async response => {
            await api("/payments/verify", { method: "POST", body: JSON.stringify(response) });
            toast("Payment successful 🎉");
            state.cart = [];
            saveCart();
            location.hash = `#/orders/${order._id}`;
          },
          prefill: { name: state.user?.name, email: state.user?.email, contact: state.user?.phone }
        });
        rzp.open();
      } catch (err) { toast(err.message, "error"); }
    }
  });
};

// ── Profile ─────────────────────────────────────────────────────
const renderProfile = async () => {
  const container = document.getElementById("profile-view");
  if (!state.token) { location.hash = "#/login"; return; }
  try { state.orders = await api("/orders/me"); }
  catch { state.orders = []; }

  container.innerHTML = `
    <div class="profile-card">
      <h3>Profile Details</h3>
      <form id="profile-form" class="form">
        <div class="form-row">
          <div class="field"><label class="field-label">Full Name</label><input name="name" class="field-input" value="${state.user?.name || ""}" /></div>
          <div class="field"><label class="field-label">Email</label><input name="email" class="field-input" value="${state.user?.email || ""}" /></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="field-label">Phone</label><input name="phone" class="field-input" value="${state.user?.phone || ""}" /></div>
        </div>
        <div class="field"><label class="field-label">Address</label><textarea name="address" class="field-input field-textarea">${state.user?.address || ""}</textarea></div>
        <button class="btn-primary" type="submit" style="width:fit-content;">Save Changes</button>
      </form>
    </div>

    <div class="profile-card">
      <h3>My Measurements</h3>
      <form id="measurement-form" class="form">
        <div class="form-row">
          <div class="field"><label class="field-label">Chest (cm)</label><input name="chest" type="number" min="1" class="field-input" /></div>
          <div class="field"><label class="field-label">Waist (cm)</label><input name="waist" type="number" min="1" class="field-input" /></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="field-label">Hips (cm)</label><input name="hips" type="number" min="1" class="field-input" /></div>
          <div class="field"><label class="field-label">Shoulders (cm)</label><input name="shoulders" type="number" min="1" class="field-input" /></div>
        </div>
        <div class="form-row">
          <div class="field"><label class="field-label">Sleeve Length (cm)</label><input name="sleeveLength" type="number" min="1" class="field-input" /></div>
          <div class="field"><label class="field-label">Inseam (cm)</label><input name="inseam" type="number" min="1" class="field-input" /></div>
        </div>
        <div class="field"><label class="field-label">Neck (cm)</label><input name="neck" type="number" min="1" class="field-input" /></div>
        <div class="field"><label class="field-label">Notes</label><textarea name="notes" class="field-input field-textarea"></textarea></div>
        <button class="btn-accent" type="submit" style="width:fit-content;">Save Measurements</button>
      </form>
    </div>

    <div class="profile-card profile-card-full">
      <h3>Recent Orders</h3>
      ${state.orders.length
        ? `<table class="order-table">
            <thead><tr><th>Order ID</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              ${state.orders.slice(0, 8).map(o => `
                <tr>
                  <td><a href="#/orders/${o._id}" style="color:var(--accent);font-weight:500;">#${o._id.slice(-6)}</a></td>
                  <td>₹${o.totalAmount.toLocaleString("en-IN")}</td>
                  <td><span class="status-pill status-${o.paymentStatus}">${o.paymentStatus}</span></td>
                  <td><span class="status-pill status-${o.status.replace(/ /g, "\\ ")}">${o.status}</span></td>
                </tr>`).join("")}
            </tbody>
           </table>`
        : `<p class="muted-note">No orders placed yet.</p>`
      }
    </div>`;

  document.getElementById("profile-form").addEventListener("submit", e => {
    e.preventDefault();
    state.user = { ...state.user, ...Object.fromEntries(new FormData(e.target)) };
    toast("Profile updated");
  });

  document.getElementById("measurement-form").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target));
    Object.keys(payload).forEach(k => { if (k !== "notes") payload[k] = Number(payload[k]); });
    try { await api("/measurements", { method: "POST", body: JSON.stringify(payload) }); toast("Measurements saved"); }
    catch (err) { toast(err.message, "error"); }
  });
};

// ── Order Tracking ───────────────────────────────────────────────
const renderOrderTracking = async (id) => {
  const container = document.getElementById("order-view");
  if (!state.token) { location.hash = "#/login"; return; }
  try {
    const order = await api(`/orders/${id}`);
    container.innerHTML = `
      <div class="order-track-card">
        <div class="order-track-header">
          <div>
            <div class="order-track-id">Order #${order._id.slice(-6)}</div>
            <div style="color:var(--muted);font-size:13px;margin-top:4px;">
              ${new Date(order.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"long", year:"numeric" })}
            </div>
          </div>
          <span class="status-pill status-${order.status.replace(/ /g, "\\ ")}">${order.status}</span>
        </div>

        <div class="order-items-list">
          <div style="font-size:13px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px;">Items</div>
          ${order.items.map(i => `
            <div class="order-item-row">
              <span>${i.productId?.name || "Item"} × ${i.quantity}</span>
              <span>₹${(i.price * i.quantity).toLocaleString("en-IN")}</span>
            </div>`).join("")}
        </div>

        <div class="order-totals">
          <div class="summary-row"><span>Payment</span><span><span class="status-pill status-${order.paymentStatus}">${order.paymentStatus}</span></span></div>
          <div class="summary-row summary-total"><span>Total</span><span>₹${order.totalAmount.toLocaleString("en-IN")}</span></div>
        </div>

        <div style="color:var(--muted);font-size:13px;"><strong>Delivery to:</strong> ${order.deliveryAddress || "—"}</div>
      </div>`;
  } catch {
    container.innerHTML = `<p class="muted-note">Unable to fetch order.</p>`;
  }
};

// ── Admin ────────────────────────────────────────────────────────
const renderAdminDashboard = async () => {
  const container = document.getElementById("admin-dashboard");
  if (state.user?.role !== "admin") { container.innerHTML = `<p class="error-text">Admin access required.</p>`; return; }
  try {
    const s = await api("/admin/dashboard");
    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Total Orders</div><div class="stat-value">${s.totalOrders}</div></div>
        <div class="stat-card"><div class="stat-label">Revenue</div><div class="stat-value">₹${s.revenue?.toLocaleString("en-IN")}</div></div>
        <div class="stat-card"><div class="stat-label">Customers</div><div class="stat-value">${s.customers}</div></div>
        <div class="stat-card"><div class="stat-label">Pending</div><div class="stat-value">${s.pendingOrders}</div></div>
      </div>`;
  } catch { container.innerHTML = `<p class="error-text">Unable to load dashboard.</p>`; }
};

const renderAdminOrders = async () => {
  const container = document.getElementById("admin-orders");
  if (state.user?.role !== "admin") { container.innerHTML = `<p class="error-text">Admin access required.</p>`; return; }
  try {
    const orders = await api("/admin/orders");
    container.innerHTML = `
      <div class="profile-card">
        <table class="order-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
          <tbody>
            ${orders.map(o => `
              <tr>
                <td><a href="#/orders/${o._id}" style="color:var(--accent);font-weight:500;">#${o._id.slice(-6)}</a></td>
                <td>${o.userId?.name || "—"}</td>
                <td>₹${o.totalAmount?.toLocaleString("en-IN")}</td>
                <td><span class="status-pill status-${o.paymentStatus}">${o.paymentStatus}</span></td>
                <td><span class="status-pill status-${o.status.replace(/ /g, "\\ ")}">${o.status}</span></td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } catch { container.innerHTML = `<p class="error-text">Unable to load orders.</p>`; }
};

const renderAdminProducts = async () => {
  const container = document.getElementById("admin-products");
  if (state.user?.role !== "admin") { container.innerHTML = `<p class="error-text">Admin access required.</p>`; return; }
  container.innerHTML = `<div class="profile-card"><p class="muted-note">Manage products via the API or seed script.</p></div>`;
};

// ── Router ──────────────────────────────────────────────────────
const route = async () => {
  const { path, params } = parseHash();
  if (path === "/") { showView("home"); bindHeroNav(); }
  else if (path.startsWith("/shop")) { showView("shop"); renderShop(params); }
  else if (path.startsWith("/product/")) { showView("product"); await renderProductDetail(path.split("/")[2]); }
  else if (path === "/cart") { showView("cart"); renderCart(); }
  else if (path === "/checkout") { showView("checkout"); await renderCheckout(); }
  else if (path.startsWith("/orders/")) { showView("order"); await renderOrderTracking(path.split("/")[2]); }
  else if (path === "/login") { showView("login"); }
  else if (path === "/register") { showView("register"); }
  else if (path === "/profile") { showView("profile"); await renderProfile(); }
  else if (path === "/admin/dashboard") { showView("admin-dashboard"); await renderAdminDashboard(); }
  else if (path === "/admin/products") { showView("admin-products"); await renderAdminProducts(); }
  else if (path === "/admin/orders") { showView("admin-orders"); await renderAdminOrders(); }
  else showView("not-found");
};

// ── Auth forms ───────────────────────────────────────────────────
document.getElementById("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const err = document.getElementById("login-error");
  err.textContent = "";
  try {
    const data = await api("/auth/login", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    state.token = data.token; state.user = data.user;
    localStorage.setItem(TOKEN_KEY, data.token);
    updateAuthUI();
    toast("Welcome back 👋");
    location.hash = "#/";
  } catch (error) { err.textContent = error.message; toast(error.message, "error"); }
});

document.getElementById("register-form").addEventListener("submit", async e => {
  e.preventDefault();
  const err = document.getElementById("register-error");
  err.textContent = "";
  try {
    const data = await api("/auth/register", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    state.token = data.token; state.user = data.user;
    localStorage.setItem(TOKEN_KEY, data.token);
    updateAuthUI();
    toast("Account created ✓");
    location.hash = "#/";
  } catch (error) { err.textContent = error.message; toast(error.message, "error"); }
});

logoutButton.addEventListener("click", () => {
  state.token = null; state.user = null;
  localStorage.removeItem(TOKEN_KEY);
  updateAuthUI();
  toast("Logged out");
  location.hash = "#/";
});

userButton.addEventListener("click", () => {
  userDropdown.style.display = userDropdown.style.display === "block" ? "none" : "block";
});
document.addEventListener("click", e => {
  if (!e.target.closest(".user-menu")) userDropdown.style.display = "none";
});

mobileMenu.addEventListener("click", () => {
  mobileNav.style.display = mobileNav.style.display === "flex" ? "none" : "flex";
});

// Navbar scroll effect
window.addEventListener("scroll", () => {
  document.getElementById("navbar").classList.toggle("scrolled", window.scrollY > 10);
});

window.addEventListener("hashchange", route);

const init = async () => {
  saveCart();
  updateAuthUI();
  await fetchProducts();
  await fetchCurrentUser();
  route();
};

init();