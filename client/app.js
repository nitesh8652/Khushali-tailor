const API_URL = "http://localhost:5000/api";
const CART_KEY = "tailors_cart";
const TOKEN_KEY = "tailors_token";

const views = Array.from(document.querySelectorAll(".view"));
const cartCount = document.getElementById("cart-count");
const userButton = document.getElementById("user-button");
const userDropdown = document.getElementById("user-dropdown");
const loginLink = document.getElementById("login-link");
const logoutButton = document.getElementById("logout-button");
const mobileMenu = document.getElementById("mobile-menu");
const mobileNav = document.getElementById("mobile-nav");

const toast = (message, type = "success") => {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.position = "fixed";
    container.style.top = "20px";
    container.style.right = "20px";
    container.style.display = "grid";
    container.style.gap = "8px";
    container.style.zIndex = "100";
    document.body.appendChild(container);
  }
  const item = document.createElement("div");
  item.textContent = message;
  item.style.padding = "10px 14px";
  item.style.borderRadius = "6px";
  item.style.background = type === "error" ? "#D94F4F" : "#1A1A1A";
  item.style.color = "#FAFAF8";
  item.style.fontSize = "14px";
  container.appendChild(item);
  setTimeout(() => item.remove(), 2500);
};

const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem(CART_KEY) || "[]"),
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  measurements: [],
  orders: []
};

const api = async (path, options = {}) => {
  const headers = options.headers || {};
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
};

const saveCart = () => {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  cartCount.textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0);
};

const updateAuthUI = () => {
  const authOnly = document.querySelectorAll(".auth-only");
  const adminOnly = document.querySelectorAll(".admin-only");
  if (state.token) {
    authOnly.forEach((el) => (el.style.display = "inline-flex"));
    loginLink.style.display = "none";
    userButton.style.display = "inline-flex";
  } else {
    authOnly.forEach((el) => (el.style.display = "none"));
    adminOnly.forEach((el) => (el.style.display = "none"));
    loginLink.style.display = "inline-flex";
    userButton.style.display = "none";
    userDropdown.style.display = "none";
  }
  if (state.user?.role === "admin") {
    adminOnly.forEach((el) => (el.style.display = "inline-flex"));
  }
};

const fetchCurrentUser = async () => {
  if (!state.token) return;
  try {
    state.user = await api("/auth/me");
    updateAuthUI();
  } catch (error) {
    state.token = null;
    localStorage.removeItem(TOKEN_KEY);
    updateAuthUI();
  }
};

const fetchProducts = async () => {
  try {
    state.products = await api("/products");
  } catch (error) {
    console.error(error);
  }
};

const showView = (name) => {
  views.forEach((view) => {
    view.classList.toggle("hidden", view.dataset.view !== name);
  });
};

const parseHash = () => {
  const hash = location.hash.replace("#", "") || "/";
  const [path, queryString] = hash.split("?");
  const params = new URLSearchParams(queryString || "");
  return { path, params };
};

const renderShop = (params) => {
  const grid = document.getElementById("product-grid");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search-input");
  const priceInput = document.getElementById("price-filter");
  const priceValue = document.getElementById("price-value");
  const categoryFilters = document.querySelectorAll(".cat-filter");

  if (params.get("category")) {
    categoryFilters.forEach((input) => {
      input.checked = input.value === params.get("category");
    });
  }

  const applyFilters = () => {
    const selectedCategories = Array.from(categoryFilters)
      .filter((input) => input.checked)
      .map((input) => input.value);
    const price = Number(priceInput.value);
    priceValue.textContent = `Up to ₹${price}`;
    const query = searchInput.value.toLowerCase();

    const filtered = state.products.filter((product) => {
      const matchCategory =
        selectedCategories.length === 0 || selectedCategories.includes(product.category);
      const matchPrice = product.price <= price;
      const matchSearch = product.name.toLowerCase().includes(query);
      return matchCategory && matchPrice && matchSearch;
    });

    grid.innerHTML = filtered
      .map(
        (product) => `
        <div class="card product-card">
          <img src="${product.images?.[0] || ""}" alt="${product.name}" />
          <div class="meta">
            <div>
              <h3>${product.name}</h3>
              <span class="badge">${product.category}</span>
            </div>
            <strong>₹${product.price}</strong>
          </div>
          <button class="btn-primary" data-add="${product._id}">Add to Cart</button>
          <a class="btn-secondary" href="#/product/${product._id}">View</a>
        </div>`
      )
      .join("");

    emptyState.classList.toggle("hidden", filtered.length > 0);
    grid.querySelectorAll("[data-add]").forEach((button) => {
      button.addEventListener("click", () => {
        addToCart(button.dataset.add, 1);
      });
    });
  };

  searchInput.addEventListener("input", applyFilters);
  priceInput.addEventListener("input", applyFilters);
  categoryFilters.forEach((input) => input.addEventListener("change", applyFilters));
  applyFilters();
};

const addToCart = (productId, quantity) => {
  const product = state.products.find((item) => item._id === productId);
  if (!product) return;
  const existing = state.cart.find((item) => item.product._id === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    state.cart.push({ product, quantity });
  }
  saveCart();
  toast("Added to cart");
};

const renderProductDetail = async (id) => {
  const container = document.getElementById("product-detail");
  const product = state.products.find((item) => item._id === id);
  if (!product) {
    container.innerHTML = `<div class="card">Product not found.</div>`;
    return;
  }
  if (state.token) {
    try {
      state.measurements = await api("/measurements/me");
    } catch (error) {
      state.measurements = [];
    }
  }
  const measurement = state.measurements[0];
  container.innerHTML = `
    <img src="${product.images?.[0] || ""}" alt="${product.name}" />
    <div class="card">
      <h2>${product.name}</h2>
      <p class="muted">${product.category} • ${product.fabricType || "Custom"}</p>
      <p class="muted">${product.description || ""}</p>
      <h3>₹${product.price}</h3>
      <div class="section">
        <h3>Measurements</h3>
        ${
          measurement
            ? `<div class="card">
                <p class="muted">Using your latest saved measurements.</p>
                <small>Chest ${measurement.chest} cm, Waist ${measurement.waist} cm, Hips ${measurement.hips} cm</small>
              </div>`
            : `<form id="measurement-form" class="form">
                <label>Chest (cm)<input name="chest" type="number" min="1" required /></label>
                <label>Waist (cm)<input name="waist" type="number" min="1" required /></label>
                <label>Hips (cm)<input name="hips" type="number" min="1" required /></label>
                <label>Shoulders (cm)<input name="shoulders" type="number" min="1" required /></label>
                <label>Sleeve Length (cm)<input name="sleeveLength" type="number" min="1" required /></label>
                <label>Inseam (cm)<input name="inseam" type="number" min="1" required /></label>
                <label>Neck (cm)<input name="neck" type="number" min="1" required /></label>
                <label>Notes<textarea name="notes"></textarea></label>
                <button class="btn-accent" type="submit">Save Measurements</button>
              </form>`
        }
      </div>
      <label>Quantity<input id="qty-input" type="number" min="1" value="1" /></label>
      <div class="button-row">
        <button id="add-cart" class="btn-primary">Add to Cart</button>
        <button id="buy-now" class="btn-accent">Buy Now</button>
      </div>
    </div>
  `;

  const measurementForm = document.getElementById("measurement-form");
  if (measurementForm) {
    measurementForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.token) {
        toast("Please login to save measurements", "error");
        location.hash = "#/login";
        return;
      }
      const formData = new FormData(measurementForm);
      const payload = Object.fromEntries(formData.entries());
      Object.keys(payload).forEach((key) => {
        if (key !== "notes") payload[key] = Number(payload[key]);
      });
      try {
        await api("/measurements", { method: "POST", body: JSON.stringify(payload) });
        toast("Measurements saved");
        renderProductDetail(id);
      } catch (error) {
        toast(error.message, "error");
      }
    });
  }

  document.getElementById("add-cart").addEventListener("click", () => {
    if (!state.measurements.length) {
      toast("Please save your measurements first", "error");
      return;
    }
    const qty = Number(document.getElementById("qty-input").value) || 1;
    addToCart(id, qty);
  });

  document.getElementById("buy-now").addEventListener("click", () => {
    if (!state.measurements.length) {
      toast("Please save your measurements first", "error");
      return;
    }
    const qty = Number(document.getElementById("qty-input").value) || 1;
    addToCart(id, qty);
    location.hash = "#/checkout";
  });
};

const renderCart = () => {
  const container = document.getElementById("cart-view");
  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="card center">
        <p class="muted">Your cart is empty.</p>
        <a href="#/shop">Continue shopping</a>
      </div>
    `;
    return;
  }
  const subtotal = state.cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const delivery = subtotal > 2000 ? 0 : 150;
  const total = subtotal + delivery;

  container.innerHTML = `
    <div class="card cart-items">
      ${state.cart
        .map(
          (item) => `
          <div class="cart-item">
            <img src="${item.product.images?.[0] || ""}" alt="${item.product.name}" />
            <div>
              <h4>${item.product.name}</h4>
              <p class="muted">${item.product.category}</p>
              <div class="button-row">
                <button class="btn-secondary" data-decrease="${item.product._id}">-</button>
                <span>${item.quantity}</span>
                <button class="btn-secondary" data-increase="${item.product._id}">+</button>
                <button class="link-button" data-remove="${item.product._id}">Remove</button>
              </div>
            </div>
            <strong>₹${item.product.price}</strong>
          </div>
        `
        )
        .join("")}
    </div>
    <div class="card">
      <h3>Order Summary</h3>
      <div class="summary">
        <div class="summary-row"><span>Subtotal</span><span>₹${subtotal}</span></div>
        <div class="summary-row"><span>Delivery</span><span>${delivery === 0 ? "Free" : `₹${delivery}`}</span></div>
        <div class="summary-row"><strong>Total</strong><strong>₹${total}</strong></div>
      </div>
      <a class="btn-primary" href="#/checkout">Proceed to Checkout</a>
    </div>
  `;

  container.querySelectorAll("[data-increase]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.cart.find((c) => c.product._id === btn.dataset.increase);
      item.quantity += 1;
      saveCart();
      renderCart();
    });
  });
  container.querySelectorAll("[data-decrease]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.cart.find((c) => c.product._id === btn.dataset.decrease);
      item.quantity = Math.max(1, item.quantity - 1);
      saveCart();
      renderCart();
    });
  });
  container.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cart = state.cart.filter((c) => c.product._id !== btn.dataset.remove);
      saveCart();
      renderCart();
    });
  });
};

const loadRazorpay = () =>
  new Promise((resolve) => {
    if (document.getElementById("razorpay-script")) return resolve(true);
    const script = document.createElement("script");
    script.id = "razorpay-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const renderCheckout = async () => {
  const container = document.getElementById("checkout-view");
  if (!state.cart.length) {
    container.innerHTML = `<div class="card center">Your cart is empty.</div>`;
    return;
  }
  if (!state.token) {
    location.hash = "#/login";
    return;
  }
  try {
    state.measurements = await api("/measurements/me");
  } catch (error) {
    state.measurements = [];
  }
  const measurement = state.measurements[0];
  const subtotal = state.cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const delivery = subtotal > 2000 ? 0 : 150;
  const total = subtotal + delivery;
  container.innerHTML = `
    <div class="card">
      <h3>Delivery Address</h3>
      <textarea id="delivery-address" class="form" rows="4" placeholder="Enter delivery address">${
        state.user?.address || ""
      }</textarea>
    </div>
    <div class="card">
      <h3>Measurement Summary</h3>
      ${
        measurement
          ? `<p class="muted">Chest ${measurement.chest} cm, Waist ${measurement.waist} cm, Hips ${measurement.hips} cm</p>`
          : `<p class="muted">No measurements saved yet.</p>`
      }
    </div>
    <div class="card">
      <h3>Order Summary</h3>
      <div class="summary">
        <div class="summary-row"><span>Subtotal</span><span>₹${subtotal}</span></div>
        <div class="summary-row"><span>Delivery</span><span>${delivery === 0 ? "Free" : `₹${delivery}`}</span></div>
        <div class="summary-row"><strong>Total</strong><strong>₹${total}</strong></div>
      </div>
      <button id="pay-now" class="btn-accent">Pay Now</button>
    </div>
  `;

  document.getElementById("pay-now").addEventListener("click", async () => {
    if (!measurement) {
      toast("Please save measurements before checkout", "error");
      return;
    }
    const address = document.getElementById("delivery-address").value.trim();
    if (!address) {
      toast("Delivery address is required", "error");
      return;
    }
    const loaded = await loadRazorpay();
    if (!loaded) {
      toast("Unable to load Razorpay", "error");
      return;
    }
    try {
      const orderPayload = {
        items: state.cart.map((item) => ({
          productId: item.product._id,
          quantity: item.quantity,
          price: item.product.price
        })),
        measurementId: measurement._id,
        totalAmount: total,
        deliveryAddress: address
      };
      const order = await api("/orders", { method: "POST", body: JSON.stringify(orderPayload) });
      const rp = await api("/payments/create-order", {
        method: "POST",
        body: JSON.stringify({ orderId: order._id, amount: total * 100 })
      });
      const rzp = new window.Razorpay({
        key: rp.key,
        amount: rp.amount,
        currency: "INR",
        name: "The Tailor's Touch",
        description: "Custom tailoring order",
        order_id: rp.razorpayOrderId,
        handler: async (response) => {
          await api("/payments/verify", { method: "POST", body: JSON.stringify(response) });
          toast("Payment successful");
          state.cart = [];
          saveCart();
          location.hash = `#/orders/${order._id}`;
        },
        prefill: {
          name: state.user?.name,
          email: state.user?.email,
          contact: state.user?.phone
        }
      });
      rzp.open();
    } catch (error) {
      toast(error.message, "error");
    }
  });
};

const renderProfile = async () => {
  const container = document.getElementById("profile-view");
  if (!state.token) {
    location.hash = "#/login";
    return;
  }
  try {
    state.orders = await api("/orders/me");
  } catch (error) {
    state.orders = [];
  }
  container.innerHTML = `
    <div class="card">
      <h3>Profile Details</h3>
      <form id="profile-form" class="form">
        <label>Full Name<input name="name" value="${state.user?.name || ""}" /></label>
        <label>Email<input name="email" value="${state.user?.email || ""}" /></label>
        <label>Phone<input name="phone" value="${state.user?.phone || ""}" /></label>
        <label>Address<textarea name="address">${state.user?.address || ""}</textarea></label>
        <button class="btn-primary" type="submit">Save Changes</button>
      </form>
    </div>
    <div class="card">
      <h3>My Measurements</h3>
      <form id="measurement-form" class="form">
        <label>Chest (cm)<input name="chest" type="number" min="1" required /></label>
        <label>Waist (cm)<input name="waist" type="number" min="1" required /></label>
        <label>Hips (cm)<input name="hips" type="number" min="1" required /></label>
        <label>Shoulders (cm)<input name="shoulders" type="number" min="1" required /></label>
        <label>Sleeve Length (cm)<input name="sleeveLength" type="number" min="1" required /></label>
        <label>Inseam (cm)<input name="inseam" type="number" min="1" required /></label>
        <label>Neck (cm)<input name="neck" type="number" min="1" required /></label>
        <label>Notes<textarea name="notes"></textarea></label>
        <button class="btn-accent" type="submit">Save Measurements</button>
      </form>
    </div>
    <div class="card">
      <h3>Recent Orders</h3>
      ${
        state.orders.length
          ? state.orders
              .slice(0, 5)
              .map(
                (order) => `
          <div class="summary-row">
            <span>Order #${order._id.slice(-6)}</span>
            <span class="status-pill status-${order.status}">${order.status}</span>
          </div>
        `
              )
              .join("")
          : `<p class="muted">No orders placed yet.</p>`
      }
    </div>
  `;

  document.getElementById("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    state.user = { ...state.user, ...Object.fromEntries(data.entries()) };
    toast("Profile updated");
  });

  document.getElementById("measurement-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const payload = Object.fromEntries(data.entries());
    Object.keys(payload).forEach((key) => {
      if (key !== "notes") payload[key] = Number(payload[key]);
    });
    try {
      await api("/measurements", { method: "POST", body: JSON.stringify(payload) });
      toast("Measurements saved");
    } catch (error) {
      toast(error.message, "error");
    }
  });
};

const renderOrderTracking = async (id) => {
  const container = document.getElementById("order-view");
  if (!state.token) {
    location.hash = "#/login";
    return;
  }
  try {
    const order = await api(`/orders/${id}`);
    container.innerHTML = `
      <h2>Order #${order._id.slice(-6)}</h2>
      <p class="status-pill status-${order.status}">${order.status}</p>
      <div class="section">
        ${order.items
          .map(
            (item) => `<div class="summary-row"><span>${item.productId?.name || "Item"} x ${
              item.quantity
            }</span><span>₹${item.price}</span></div>`
          )
          .join("")}
      </div>
      <div class="summary-row"><span>Payment Status</span><span>${order.paymentStatus}</span></div>
      <div class="summary-row"><strong>Total</strong><strong>₹${order.totalAmount}</strong></div>
    `;
  } catch (error) {
    container.innerHTML = `<p class="muted">Unable to fetch order.</p>`;
  }
};

const renderAdminDashboard = async () => {
  const container = document.getElementById("admin-dashboard");
  if (state.user?.role !== "admin") {
    container.innerHTML = `<div class="card">Admin access required.</div>`;
    return;
  }
  try {
    const stats = await api("/admin/dashboard");
    container.innerHTML = `
      <div class="card">
        <h2>Admin Dashboard</h2>
        <div class="summary">
          <div class="summary-row"><span>Total Orders</span><span>${stats.totalOrders}</span></div>
          <div class="summary-row"><span>Revenue</span><span>₹${stats.revenue}</span></div>
          <div class="summary-row"><span>Customers</span><span>${stats.customers}</span></div>
          <div class="summary-row"><span>Pending Orders</span><span>${stats.pendingOrders}</span></div>
        </div>
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="card">Unable to load dashboard.</div>`;
  }
};

const renderAdminProducts = async () => {
  const container = document.getElementById("admin-products");
  if (state.user?.role !== "admin") {
    container.innerHTML = `<div class="card">Admin access required.</div>`;
    return;
  }
  container.innerHTML = `
    <div class="card">
      <h2>Manage Products</h2>
      <p class="muted">Use the API to add/edit/delete products.</p>
    </div>
  `;
};

const renderAdminOrders = async () => {
  const container = document.getElementById("admin-orders");
  if (state.user?.role !== "admin") {
    container.innerHTML = `<div class="card">Admin access required.</div>`;
    return;
  }
  try {
    const orders = await api("/admin/orders");
    container.innerHTML = `
      <div class="card">
        <h2>Manage Orders</h2>
        ${orders
          .map(
            (order) => `
            <div class="summary-row">
              <span>#${order._id.slice(-6)} • ${order.userId?.name || "Customer"}</span>
              <span>${order.status}</span>
            </div>`
          )
          .join("")}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `<div class="card">Unable to load orders.</div>`;
  }
};

const route = async () => {
  const { path, params } = parseHash();
  if (path === "/") {
    showView("home");
  } else if (path.startsWith("/shop")) {
    showView("shop");
    renderShop(params);
  } else if (path.startsWith("/product/")) {
    showView("product");
    await renderProductDetail(path.split("/")[2]);
  } else if (path === "/cart") {
    showView("cart");
    renderCart();
  } else if (path === "/checkout") {
    showView("checkout");
    renderCheckout();
  } else if (path.startsWith("/orders/")) {
    showView("order");
    await renderOrderTracking(path.split("/")[2]);
  } else if (path === "/login") {
    showView("login");
  } else if (path === "/register") {
    showView("register");
  } else if (path === "/profile") {
    showView("profile");
    renderProfile();
  } else if (path === "/admin/dashboard") {
    showView("admin-dashboard");
    renderAdminDashboard();
  } else if (path === "/admin/products") {
    showView("admin-products");
    renderAdminProducts();
  } else if (path === "/admin/orders") {
    showView("admin-orders");
    renderAdminOrders();
  } else {
    showView("not-found");
  }
};

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("login-error");
  errorEl.textContent = "";
  const formData = new FormData(e.target);
  try {
    const data = await api("/auth/login", { method: "POST", body: JSON.stringify(Object.fromEntries(formData.entries())) });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem(TOKEN_KEY, data.token);
    updateAuthUI();
    toast("Welcome back");
    location.hash = "#/";
  } catch (error) {
    errorEl.textContent = error.message;
    toast(error.message, "error");
  }
});

document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("register-error");
  errorEl.textContent = "";
  const formData = new FormData(e.target);
  try {
    const data = await api("/auth/register", { method: "POST", body: JSON.stringify(Object.fromEntries(formData.entries())) });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem(TOKEN_KEY, data.token);
    updateAuthUI();
    toast("Account created");
    location.hash = "#/";
  } catch (error) {
    errorEl.textContent = error.message;
    toast(error.message, "error");
  }
});

logoutButton.addEventListener("click", () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem(TOKEN_KEY);
  updateAuthUI();
  toast("Logged out");
  location.hash = "#/";
});

userButton.addEventListener("click", () => {
  userDropdown.style.display = userDropdown.style.display === "block" ? "none" : "block";
});

mobileMenu.addEventListener("click", () => {
  mobileNav.style.display = mobileNav.style.display === "flex" ? "none" : "flex";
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
