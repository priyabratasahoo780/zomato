import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, getDefaultGatewayUrl, STORAGE_KEYS } from "./api/client";

const RESTAURANT_BANNERS = [
  "/restaurant-banner-1.jpg",
  "/restaurant-banner-2.jpg"
];

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export default function App() {
  const [gatewayUrl, setGatewayUrl] = useState(getDefaultGatewayUrl);
  const [gatewayInput, setGatewayInput] = useState(getDefaultGatewayUrl);
  const [healthStatus, setHealthStatus] = useState("checking"); // checking | ok | err
  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.token) || "");
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem(STORAGE_KEYS.email) || "");

  const [activeTab, setActiveTab] = useState("restaurants");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  // Auth screen state
  const [authMode, setAuthMode] = useState("login"); // login | register
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Modals
  const [addRestModalOpen, setAddRestModalOpen] = useState(false);
  const [restForm, setRestForm] = useState({ name: "", address: "" });

  const [addFoodModalOpen, setAddFoodModalOpen] = useState(false);
  const [foodForm, setFoodForm] = useState({ name: "", price: "" });

  // Data
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [foods, setFoods] = useState([]);
  const [foodsLoading, setFoodsLoading] = useState(false);

  const [cart, setCart] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackOrderIdInput, setTrackOrderIdInput] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3400);
  }, []);

  const checkHealth = useCallback(async (url) => {
    setHealthStatus("checking");
    try {
      const data = await apiFetch(url, "/health");
      const ok = data.status === "OK";
      setHealthStatus(ok ? "ok" : "err");
      return ok;
    } catch {
      setHealthStatus("err");
      return false;
    }
  }, []);

  const loadRestaurants = useCallback(async () => {
    if (!token) return;
    setRestaurantsLoading(true);
    try {
      const data = await apiFetch(gatewayUrl, "/api/restaurants");
      const list = data.restaurants || [];
      setRestaurants(list);
      setSelectedRestaurant((prev) => {
        if (!prev && list.length > 0) return list[0];
        if (prev) return list.find((r) => r._id === prev._id) || list[0] || null;
        return null;
      });
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setRestaurantsLoading(false);
    }
  }, [gatewayUrl, token, showToast]);

  const loadFoods = useCallback(
    async (restaurantId) => {
      if (!restaurantId || !token) {
        setFoods([]);
        return;
      }
      setFoodsLoading(true);
      try {
        const data = await apiFetch(gatewayUrl, `/api/restaurants/${restaurantId}/foods`);
        setFoods(data.foods || []);
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setFoodsLoading(false);
      }
    },
    [gatewayUrl, token, showToast]
  );

  const loadOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    try {
      const data = await apiFetch(gatewayUrl, "/api/orders", { token });
      const list = data.orders || [];
      setOrders(list);
      setTrackedOrder((prev) => {
        if (!prev && list.length > 0) return list[0];
        if (prev) return list.find((o) => o.id === prev.id) || list[0] || null;
        return null;
      });
    } catch (err) {
      if (err.message.toLowerCase().includes("token")) {
        localStorage.removeItem(STORAGE_KEYS.token);
        localStorage.removeItem(STORAGE_KEYS.email);
        setToken("");
        setUserEmail("");
      }
      showToast(err.message, "error");
    } finally {
      setOrdersLoading(false);
    }
  }, [gatewayUrl, token, showToast]);

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch(gatewayUrl, "/api/notifications");
      setNotifications(data.notifications || []);
    } catch {
      // Ignore if notification service is unavailable
    }
  }, [gatewayUrl, token]);

  useEffect(() => {
    checkHealth(gatewayUrl);
  }, [gatewayUrl, checkHealth]);

  useEffect(() => {
    if (token) {
      loadRestaurants();
      loadOrders();
      loadNotifications();
    }
  }, [token, loadRestaurants, loadOrders, loadNotifications]);

  useEffect(() => {
    if (token && selectedRestaurant?._id) {
      loadFoods(selectedRestaurant._id);
    }
  }, [token, selectedRestaurant?._id, loadFoods]);

  useEffect(() => {
    if (!token) return;
    if (activeTab === "orders") loadOrders();
    if (activeTab === "notifications") loadNotifications();
  }, [token, activeTab, loadOrders, loadNotifications]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.address.toLowerCase().includes(q)
    );
  }, [restaurants, searchQuery]);

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const getCartQty = (foodId) =>
    cart.find((item) => item.foodId === foodId)?.quantity || 0;

  const isNonVegDish = (name = "") =>
    /\b(chicken|mutton|fish|egg|prawn|prawns|meat|keema|lamb|crab|beef|pork)\b/i.test(
      name
    );

  const handleSaveGateway = async (e) => {
    e.preventDefault();
    const cleaned = gatewayInput.trim().replace(/\/+$/, "");
    if (!cleaned) return;
    localStorage.setItem(STORAGE_KEYS.gatewayUrl, cleaned);
    setGatewayUrl(cleaned);
    const ok = await checkHealth(cleaned);
    setGatewayModalOpen(false);
    showToast(
      ok ? `Connected to ${cleaned}` : "Could not reach API Gateway /health",
      ok ? "success" : "error"
    );
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      if (authMode === "register") {
        await apiFetch(gatewayUrl, "/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: authForm.name.trim(),
            email: authForm.email.trim(),
            password: authForm.password
          })
        });
        showToast("Account created successfully. Please log in.");
        setAuthMode("login");
        setAuthForm((prev) => ({ ...prev, name: "", password: "" }));
        return;
      }

      const data = await apiFetch(gatewayUrl, "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: authForm.email.trim(),
          password: authForm.password
        })
      });

      localStorage.setItem(STORAGE_KEYS.token, data.token);
      localStorage.setItem(STORAGE_KEYS.email, authForm.email.trim());
      setToken(data.token);
      setUserEmail(authForm.email.trim());
      setAuthForm({ name: "", email: "", password: "" });
      setActiveTab("restaurants");
      showToast("Logged in successfully.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.email);
    setToken("");
    setUserEmail("");
    setCart([]);
    setOrders([]);
    setNotifications([]);
    setSelectedRestaurant(null);
    setFoods([]);
    showToast("Logged out");
  };

  const handleCreateRestaurant = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch(gatewayUrl, "/api/restaurants", {
        method: "POST",
        body: JSON.stringify({
          name: restForm.name.trim(),
          address: restForm.address.trim()
        })
      });
      setRestForm({ name: "", address: "" });
      setAddRestModalOpen(false);
      showToast("Restaurant added");
      await loadRestaurants();
      if (res.restaurant) setSelectedRestaurant(res.restaurant);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleCreateFood = async (e) => {
    e.preventDefault();
    if (!selectedRestaurant) return;
    try {
      await apiFetch(gatewayUrl, `/api/restaurants/${selectedRestaurant._id}/foods`, {
        method: "POST",
        body: JSON.stringify({
          name: foodForm.name.trim(),
          price: Number(foodForm.price)
        })
      });
      setFoodForm({ name: "", price: "" });
      setAddFoodModalOpen(false);
      showToast("Dish added to menu");
      loadFoods(selectedRestaurant._id);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const addToCart = (food) => {
    setCart((prev) => {
      let next = prev;
      if (prev.length > 0 && prev[0].restaurantId !== food.restaurantId) {
        next = [];
        showToast("Replaced cart with items from this restaurant");
      }
      const existing = next.find((item) => item.foodId === food._id);
      if (existing) {
        return next.map((item) =>
          item.foodId === food._id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...next,
        {
          foodId: food._id,
          restaurantId: food.restaurantId,
          name: food.name,
          price: Number(food.price),
          quantity: 1
        }
      ];
    });
  };

  const updateCartQty = (foodId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.foodId === foodId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast("Your cart is empty", "error");
      return;
    }

    setPlacingOrder(true);
    try {
      await apiFetch(gatewayUrl, "/api/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          restaurantId: cart[0].restaurantId,
          items: cart.map(({ name, quantity, price }) => ({ name, quantity, price })),
          totalAmount: cartTotal,
          deliveryAddress: deliveryAddress.trim()
        })
      });
      setCart([]);
      setDeliveryAddress("");
      showToast("Order placed successfully");
      setActiveTab("orders");
      loadOrders();
      setTimeout(loadNotifications, 400);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await apiFetch(gatewayUrl, `/api/orders/${orderId}/cancel`, {
        method: "PATCH",
        token
      });
      showToast(`Order #${orderId} cancelled`);
      loadOrders();
      setTimeout(loadNotifications, 400);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleTrackOrderById = async (orderId) => {
    const id = String(orderId || trackOrderIdInput).trim();
    if (!id) return;
    setTrackLoading(true);
    try {
      const data = await apiFetch(gatewayUrl, `/api/orders/${id}`, { token });
      if (data.order) {
        setTrackedOrder(data.order);
        setActiveTab("orders");
        showToast(`Tracking Order #${data.order.id}`);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setTrackLoading(false);
    }
  };

  const getTrackingStepIndex = (order) => {
    if (!order || order.status === "CANCELLED") return -1;
    const elapsedSec = (Date.now() - new Date(order.created_at).getTime()) / 1000;
    if (elapsedSec < 20) return 0; // Order Placed
    if (elapsedSec < 60) return 1; // Preparing
    if (elapsedSec < 120) return 2; // Out for Delivery
    return 3; // Arriving / Delivered
  };

  const GatewayModal = gatewayModalOpen && (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal-backdrop" onClick={() => setGatewayModalOpen(false)} />
      <div className="modal-card">
        <div className="card-header">
          <h3>Backend API Gateway</h3>
          <button
            className="btn btn-ghost btn-xs"
            onClick={() => setGatewayModalOpen(false)}
          >
            Close
          </button>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>
          Use <code>http://localhost:4000</code> for local testing or paste your
          deployed Render API Gateway URL.
        </p>
        <form className="stack-sm" onSubmit={handleSaveGateway}>
          <input
            type="url"
            value={gatewayInput}
            onChange={(e) => setGatewayInput(e.target.value)}
            placeholder="https://zomato-api-gateway.onrender.com"
            required
          />
          <div className="quick-urls">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setGatewayInput("http://localhost:4000")}
            >
              Use Local (4000)
            </button>
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            Save and Connect
          </button>
        </form>
      </div>
    </div>
  );

  // AUTH-FIRST SCREEN (Just like real Zomato app before Dashboard)
  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-left">
          <div className="auth-brand">
            <span className="brand-logo-lg">z</span>
            <span className="auth-brand-name">zomato</span>
          </div>

          <div className="auth-hero-copy">
            <h1>Discover the best food &amp; drinks around you.</h1>
            <p>
              Create your account or log in to browse top restaurants, customize
              your meal cart, place instant orders, and track real-time updates.
            </p>
          </div>

          <div className="auth-highlights">
            <div className="highlight-item">
              <strong>Curated Menus</strong>
              <span>Browse restaurants and fresh dishes with transparent pricing.</span>
            </div>
            <div className="highlight-item">
              <strong>Instant Checkout</strong>
              <span>Deliver straight to your hostel, office, or home address.</span>
            </div>
            <div className="highlight-item">
              <strong>Live Order Updates</strong>
              <span>Real-time order confirmation and cancellation alerts.</span>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-top-bar">
            <button
              className="conn-pill"
              onClick={() => {
                setGatewayInput(gatewayUrl);
                setGatewayModalOpen(true);
              }}
            >
              <span
                className={`dot ${
                  healthStatus === "ok"
                    ? "dot-ok"
                    : healthStatus === "err"
                    ? "dot-err"
                    : "dot-idle"
                }`}
              />
              <span>
                {healthStatus === "ok"
                  ? "Server Connected"
                  : healthStatus === "err"
                  ? "Server Offline"
                  : "Checking Server..."}
              </span>
            </button>
          </div>

          <div className="auth-card">
            <h2>{authMode === "login" ? "Log in" : "Sign up"}</h2>
            <p className="muted" style={{ marginBottom: 18 }}>
              {authMode === "login"
                ? "Enter your email and password to access your Zomato dashboard."
                : "Create a new Zomato account to start ordering."}
            </p>

            <div className="auth-switch">
              <button
                type="button"
                className={`tab-mini ${authMode === "login" ? "active" : ""}`}
                onClick={() => setAuthMode("login")}
              >
                Log in
              </button>
              <button
                type="button"
                className={`tab-mini ${authMode === "register" ? "active" : ""}`}
                onClick={() => setAuthMode("register")}
              >
                Create account
              </button>
            </div>

            <form className="stack-sm" onSubmit={handleAuthSubmit}>
              {authMode === "register" && (
                <div className="field-group">
                  <label className="field-label">Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={authForm.name}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, name: e.target.value })
                    }
                    required
                  />
                </div>
              )}

              <div className="field-group">
                <label className="field-label">Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, email: e.target.value })
                  }
                  required
                />
              </div>

              <div className="field-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={authSubmitting}
                style={{ marginTop: 6 }}
              >
                {authSubmitting
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Log in to Dashboard"
                  : "Create Account"}
              </button>
            </form>

            <p className="auth-footer-note">
              {authMode === "login" ? (
                <>
                  New to Zomato?{" "}
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setAuthMode("register")}
                  >
                    Create account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setAuthMode("login")}
                  >
                    Log in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        {toast && (
          <div className={`toast ${toast.type}`} role="status">
            {toast.message}
          </div>
        )}
        {GatewayModal}
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD
  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="container nav-inner">
          <div className="brand" onClick={() => setActiveTab("restaurants")}>
            <span className="brand-logo">z</span>
            <div>
              <h1>zomato</h1>
              <p className="brand-sub">Food Delivery</p>
            </div>
          </div>

          <div className="search-box">
            <span className="search-icon">
              <SearchIcon />
            </span>
            <input
              type="text"
              placeholder="Search for restaurants or locations..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== "restaurants") setActiveTab("restaurants");
              }}
            />
          </div>

          <div className="nav-actions">
            <button
              className="conn-pill"
              onClick={() => {
                setGatewayInput(gatewayUrl);
                setGatewayModalOpen(true);
              }}
              title="Configure Backend API Gateway URL"
            >
              <span
                className={`dot ${
                  healthStatus === "ok"
                    ? "dot-ok"
                    : healthStatus === "err"
                    ? "dot-err"
                    : "dot-idle"
                }`}
              />
              <span>
                {healthStatus === "ok"
                  ? "Connected"
                  : healthStatus === "err"
                  ? "Offline"
                  : "Checking..."}
              </span>
            </button>

            <div className="user-chip">
              <span className="avatar">
                {(userEmail[0] || "U").toUpperCase()}
              </span>
              <span className="user-email">{userEmail}</span>
              <button className="btn-link" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="hero-tag">Order Online</span>
            <h2>Craving something delicious? Order in seconds.</h2>
            <p>
              Discover restaurants, build your meal cart, track orders in real time,
              and receive instant order alerts.
            </p>
          </div>
          <div className="hero-actions">
            <button
              className="btn btn-white"
              onClick={() => setAddRestModalOpen(true)}
            >
              + Add Restaurant
            </button>
            <button
              className="btn btn-outline-white"
              onClick={() => setActiveTab("orders")}
            >
              Track Orders
            </button>
          </div>
        </div>
      </section>

      <main className="container main-layout">
        <nav className="tabs" role="tablist">
          <button
            className={`tab ${activeTab === "restaurants" ? "active" : ""}`}
            onClick={() => setActiveTab("restaurants")}
          >
            Explore &amp; Order
            {cartItemCount > 0 && <span className="badge">{cartItemCount}</span>}
          </button>
          <button
            className={`tab ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            My Orders
          </button>
          <button
            className={`tab ${activeTab === "notifications" ? "active" : ""}`}
            onClick={() => setActiveTab("notifications")}
          >
            Notifications <span className="badge">{notifications.length}</span>
          </button>
        </nav>

        {toast && (
          <div className={`toast ${toast.type}`} role="status">
            {toast.message}
          </div>
        )}

        {activeTab === "restaurants" && (
          <div className="workspace-grid">
            <div className="stack">
              <div className="section-head">
                <div>
                  <h3>Popular Restaurants ({filteredRestaurants.length})</h3>
                  <p className="muted">Select a restaurant to explore its menu</p>
                </div>
                <div className="row-actions">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={loadRestaurants}
                  >
                    Refresh
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddRestModalOpen(true)}
                  >
                    + Restaurant
                  </button>
                </div>
              </div>

              {restaurantsLoading ? (
                <div className="rest-grid">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="skeleton-card" />
                  ))}
                </div>
              ) : filteredRestaurants.length === 0 ? (
                <div className="empty-card">
                  <p className="empty-title">No restaurants found</p>
                  <p className="muted">
                    {healthStatus === "err"
                      ? "Backend gateway is offline. Click 'Offline' in the top bar to connect."
                      : "Add your first restaurant to start ordering."}
                  </p>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setAddRestModalOpen(true)}
                  >
                    + Add Restaurant
                  </button>
                </div>
              ) : (
                <div className="rest-grid">
                  {filteredRestaurants.map((r, idx) => {
                    const isSelected = selectedRestaurant?._id === r._id;
                    return (
                      <div
                        key={r._id}
                        className={`rest-card ${isSelected ? "selected" : ""}`}
                        onClick={() => setSelectedRestaurant(r)}
                      >
                        <div
                          className="rest-banner"
                          style={{
                            backgroundImage: `linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0.55) 100%), url(${
                              RESTAURANT_BANNERS[idx % RESTAURANT_BANNERS.length]
                            })`
                          }}
                        >
                          <div className="rest-banner-top">
                            {isSelected && (
                              <span className="selected-pill">Selected</span>
                            )}
                          </div>
                          <div className="rest-banner-bottom">
                            <span className="rating-pill">
                              4.5 <StarIcon />
                            </span>
                          </div>
                        </div>
                        <div className="rest-body">
                          <h4>{r.name}</h4>
                          <p className="muted icon-line address-line">
                            <PinIcon />
                            <span>{r.address}</span>
                          </p>
                          <div className="rest-meta">
                            <span>25–30 mins</span>
                            <span>•</span>
                            <span className="free-tag">Free Delivery</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="card menu-card">
                <div className="card-header">
                  <div>
                    <h3>
                      {selectedRestaurant
                        ? `${selectedRestaurant.name} — Menu`
                        : "Restaurant Menu"}
                    </h3>
                    <p className="muted icon-line">
                      {selectedRestaurant ? (
                        <>
                          <PinIcon />
                          <span>{selectedRestaurant.address}</span>
                        </>
                      ) : (
                        "Pick a restaurant above to view dishes"
                      )}
                    </p>
                  </div>
                  {selectedRestaurant && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setAddFoodModalOpen(true)}
                    >
                      + Add Dish
                    </button>
                  )}
                </div>

                {!selectedRestaurant ? (
                  <p className="muted">No restaurant selected.</p>
                ) : foodsLoading ? (
                  <p className="muted">Loading menu...</p>
                ) : foods.length === 0 ? (
                  <div className="empty-inline">
                    <p className="muted">No dishes added to this menu yet.</p>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setAddFoodModalOpen(true)}
                    >
                      + Add First Dish
                    </button>
                  </div>
                ) : (
                  <div className="food-list">
                    {foods.map((food) => {
                      const qty = getCartQty(food._id);
                      const nonVeg = isNonVegDish(food.name);
                      return (
                        <div key={food._id} className="food-item">
                          <div className="food-info">
                            <span
                              className={nonVeg ? "nonveg-dot" : "veg-dot"}
                              title={nonVeg ? "Non-Veg" : "Veg"}
                            />
                            <div>
                              <strong className="food-title">{food.name}</strong>
                              <div className="price-tag">₹{food.price}</div>
                            </div>
                          </div>

                          {qty === 0 ? (
                            <button
                              className="btn btn-outline-brand btn-sm"
                              onClick={() => addToCart(food)}
                            >
                              ADD +
                            </button>
                          ) : (
                            <div className="stepper">
                              <button onClick={() => updateCartQty(food._id, -1)}>
                                −
                              </button>
                              <span>{qty}</span>
                              <button onClick={() => updateCartQty(food._id, 1)}>
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <aside className="cart-panel card">
              <div className="card-header">
                <h3>Your Cart ({cartItemCount})</h3>
                {cart.length > 0 && (
                  <button
                    className="btn btn-ghost btn-xs"
                    onClick={() => setCart([])}
                  >
                    Clear
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="empty-cart">
                  <div className="empty-icon">
                    <BagIcon />
                  </div>
                  <p>Your cart is empty</p>
                  <span className="muted">
                    Add dishes from a restaurant menu to get started.
                  </span>
                </div>
              ) : (
                <>
                  <div className="cart-list">
                    {cart.map((item) => (
                      <div key={item.foodId} className="cart-item">
                        <div>
                          <strong>{item.name}</strong>
                          <div className="muted">
                            ₹{item.price} × {item.quantity} = ₹
                            {item.price * item.quantity}
                          </div>
                        </div>
                        <div className="stepper">
                          <button onClick={() => updateCartQty(item.foodId, -1)}>
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateCartQty(item.foodId, 1)}>
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bill-summary">
                    <div className="bill-row">
                      <span>Item Total</span>
                      <span>₹{cartTotal}</span>
                    </div>
                    <div className="bill-row">
                      <span>Delivery Fee</span>
                      <span className="free-tag">FREE</span>
                    </div>
                    <div className="bill-row total">
                      <strong>To Pay</strong>
                      <strong>₹{cartTotal}</strong>
                    </div>
                  </div>

                  <form className="checkout-form" onSubmit={handlePlaceOrder}>
                    <label className="field-label">Delivery Address</label>
                    <input
                      type="text"
                      placeholder="e.g. Hostel Room 204, Kalol"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-block"
                      disabled={placingOrder}
                    >
                      {placingOrder ? "Placing Order..." : `Place Order • ₹${cartTotal}`}
                    </button>
                  </form>
                </>
              )}
            </aside>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="stack">
            <section className="card">
              <div className="card-header">
                <div>
                  <h3>Live Order Tracker</h3>
                  <p className="muted">
                    Track real-time status by Order ID or select an order below
                  </p>
                </div>
                <form
                  className="track-lookup-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleTrackOrderById();
                  }}
                >
                  <input
                    type="number"
                    min="1"
                    placeholder="Order ID (e.g. 1)"
                    value={trackOrderIdInput}
                    onChange={(e) => setTrackOrderIdInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={trackLoading}
                  >
                    {trackLoading ? "Checking..." : "Track"}
                  </button>
                </form>
              </div>

              {!trackedOrder ? (
                <p className="muted">
                  Place an order or enter an Order ID above to view live tracking.
                </p>
              ) : (
                <div className="tracker-box">
                  <div className="order-top">
                    <div>
                      <strong>Tracking Order #{trackedOrder.id}</strong>
                      <div className="muted icon-line">
                        <PinIcon />
                        <span>{trackedOrder.delivery_address}</span>
                      </div>
                    </div>
                    <div className="row-actions">
                      <span
                        className={`status-pill ${
                          trackedOrder.status === "PLACED"
                            ? "status-ok"
                            : "status-err"
                        }`}
                      >
                        {trackedOrder.status}
                      </span>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => handleTrackOrderById(trackedOrder.id)}
                      >
                        Refresh Status
                      </button>
                    </div>
                  </div>

                  {trackedOrder.status === "CANCELLED" ? (
                    <div className="tracker-cancelled">
                      This order was cancelled. No further delivery updates.
                    </div>
                  ) : (
                    <div className="tracker-steps">
                      {[
                        "Order Placed",
                        "Preparing Food",
                        "Out for Delivery",
                        "Delivered"
                      ].map((label, idx) => {
                        const currentStep = getTrackingStepIndex(trackedOrder);
                        const done = idx <= currentStep;
                        return (
                          <div
                            key={label}
                            className={`tracker-step ${done ? "done" : ""}`}
                          >
                            <div className="step-dot">{idx + 1}</div>
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="order-bottom">
                    <div className="order-items">
                      {(trackedOrder.items || []).map((i, idx) => (
                        <span key={idx} className="item-chip">
                          {i.name} × {i.quantity}
                        </span>
                      ))}
                    </div>
                    <strong>Total: ₹{trackedOrder.total_amount}</strong>
                  </div>
                </div>
              )}
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h3>My Orders</h3>
                  <p className="muted">Track or cancel your active food orders</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={loadOrders}>
                  Refresh
                </button>
              </div>

              {ordersLoading ? (
                <p className="muted">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="empty-card">
                  <p className="empty-title">No orders placed yet</p>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab("restaurants")}
                  >
                    Browse Restaurants
                  </button>
                </div>
              ) : (
                <div className="orders-grid">
                  {orders.map((order) => (
                    <div key={order.id} className="order-card">
                      <div className="order-top">
                        <div>
                          <strong>Order #{order.id}</strong>
                          <div className="muted">
                            {new Date(order.created_at).toLocaleString()}
                          </div>
                        </div>
                        <span
                          className={`status-pill ${
                            order.status === "PLACED" ? "status-ok" : "status-err"
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="order-items">
                        {(order.items || []).map((i, idx) => (
                          <span key={idx} className="item-chip">
                            {i.name} × {i.quantity}
                          </span>
                        ))}
                      </div>

                      <div className="order-bottom">
                        <div>
                          <div className="muted icon-line">
                            <PinIcon />
                            <span>{order.delivery_address}</span>
                          </div>
                          <strong>Total: ₹{order.total_amount}</strong>
                        </div>
                        <div className="row-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleTrackOrderById(order.id)}
                          >
                            Track
                          </button>
                          {order.status === "PLACED" && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancelOrder(order.id)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === "notifications" && (
          <section className="card">
            <div className="card-header">
              <div>
                <h3>Live Order Notifications</h3>
                <p className="muted">
                  Real-time events delivered via RabbitMQ Notification Service
                </p>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={loadNotifications}
              >
                Refresh
              </button>
            </div>

            {notifications.length === 0 ? (
              <div className="empty-card">
                <p className="empty-title">No notifications yet</p>
                <p className="muted">
                  Place or cancel an order to see live confirmation alerts here.
                </p>
              </div>
            ) : (
              <div className="stack">
                {notifications.map((n, idx) => {
                  const isCancelled = n.type === "order.cancelled";
                  return (
                    <div
                      key={`${n.orderId}-${idx}`}
                      className={`notif-card ${
                        isCancelled ? "notif-cancel" : "notif-ok"
                      }`}
                    >
                      <div className="order-top">
                        <strong>
                          {isCancelled ? "Order Cancelled" : "Order Confirmed"}
                        </strong>
                        <span className="muted">
                          {new Date(n.receivedAt).toLocaleString()}
                        </span>
                      </div>
                      <p>{n.message}</p>
                      <div className="muted">
                        Order #{n.orderId || "-"}{" "}
                        {n.totalAmount ? `• Amount: ₹${n.totalAmount}` : ""}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {addRestModalOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div
            className="modal-backdrop"
            onClick={() => setAddRestModalOpen(false)}
          />
          <div className="modal-card">
            <div className="card-header">
              <h3>Add New Restaurant</h3>
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => setAddRestModalOpen(false)}
              >
                Close
              </button>
            </div>
            <form className="stack-sm" onSubmit={handleCreateRestaurant}>
              <input
                type="text"
                placeholder="Restaurant Name (e.g. Water Bucks)"
                value={restForm.name}
                onChange={(e) =>
                  setRestForm({ ...restForm, name: e.target.value })
                }
                required
              />
              <input
                type="text"
                placeholder="Address (e.g. Kalol, Gujarat)"
                value={restForm.address}
                onChange={(e) =>
                  setRestForm({ ...restForm, address: e.target.value })
                }
                required
              />
              <button type="submit" className="btn btn-primary btn-block">
                Save Restaurant
              </button>
            </form>
          </div>
        </div>
      )}

      {addFoodModalOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div
            className="modal-backdrop"
            onClick={() => setAddFoodModalOpen(false)}
          />
          <div className="modal-card">
            <div className="card-header">
              <h3>Add Dish to {selectedRestaurant?.name}</h3>
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => setAddFoodModalOpen(false)}
              >
                Close
              </button>
            </div>
            <form className="stack-sm" onSubmit={handleCreateFood}>
              <input
                type="text"
                placeholder="Dish Name (e.g. Paneer Butter Masala)"
                value={foodForm.name}
                onChange={(e) =>
                  setFoodForm({ ...foodForm, name: e.target.value })
                }
                required
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Price in ₹ (e.g. 250)"
                value={foodForm.price}
                onChange={(e) =>
                  setFoodForm({ ...foodForm, price: e.target.value })
                }
                required
              />
              <button type="submit" className="btn btn-primary btn-block">
                Add Dish
              </button>
            </form>
          </div>
        </div>
      )}

      {GatewayModal}
    </div>
  );
}
