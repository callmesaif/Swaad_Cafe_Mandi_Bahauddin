"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);

type MenuItem = { id:number; name:string; category:"breakfast"|"bbq"|"wraps"|"sides"; price:number; is_available:boolean };
type Order = {
  id: string;
  customer_name: string;
  phone: string;
  fulfillment_type: string;
  delivery_address: string | null;
  notes: string | null;
  subtotal: number;
  status: string;
  created_at: string;
  order_items: { item_name: string; quantity: number; line_total: number }[];
};

const statuses = ["pending", "accepted", "preparing", "ready", "completed", "cancelled"];
const money = (n: number) => "Rs. " + n.toLocaleString("en-PK");
const dateKey = (value: string | Date) => {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuBusy, setMenuBusy] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [menuSuccess, setMenuSuccess] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [menuCategoryFilter, setMenuCategoryFilter] = useState("all");
  const [editingMenuId, setEditingMenuId] = useState<number | null>(null);
  const [menuForm, setMenuForm] = useState({ name:"", category:"breakfast" as MenuItem["category"], price:"", is_available:true });
  const [activeTab, setActiveTab] = useState<"orders"|"menu">("orders");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("daily");
  const [detailId, setDetailId] = useState<string | null>(null);

  async function load(access: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/orders", {
        headers: { Authorization: "Bearer " + access },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load orders");
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load orders");
      throw err;
    } finally {
      setBusy(false);
    }
  }

  async function loadMenu(access?: string) {
    setMenuBusy(true); setMenuError("");
    try {
      // Read the live Supabase session at request time instead of relying on
      // a possibly stale React state value during hydration or tab changes.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const liveToken = sessionData.session?.access_token || access || token;
      if (sessionError || !liveToken) {
        throw new Error("Your admin session is missing or expired. Please sign out and sign in again.");
      }
      const response = await fetch("/api/admin/menu", {
        method: "GET",
        headers: { Authorization: `Bearer ${liveToken}`, "X-Admin-Access-Token": liveToken, Accept: "application/json" },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = data?.diagnostic ? ` (${data.diagnostic})` : "";
        throw new Error((data?.error || "Unable to load menu") + detail);
      }
      setMenuItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Unable to load menu");
    } finally {
      setMenuBusy(false);
    }
  }

  async function saveMenuItem(event: React.FormEvent) {
    event.preventDefault(); if (!token) return;
    setMenuBusy(true); setMenuError(""); setMenuSuccess("");
    try {
      const response = await fetch("/api/admin/menu", {
        method: editingMenuId === null ? "POST" : "PATCH",
        headers: { Authorization: "Bearer " + token, "X-Admin-Access-Token": token, "Content-Type": "application/json" },
        body: JSON.stringify({ ...(editingMenuId === null ? {} : { id: editingMenuId }), name: menuForm.name.trim(), category: menuForm.category, price: Number(menuForm.price), is_available: menuForm.is_available }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save menu item");
      await loadMenu(token); setEditingMenuId(null);
      setMenuForm({ name:"", category:"breakfast", price:"", is_available:true });
      setMenuSuccess(editingMenuId === null ? "Menu item added successfully." : "Menu item updated successfully.");
    } catch (err) { setMenuError(err instanceof Error ? err.message : "Could not save menu item"); }
    finally { setMenuBusy(false); }
  }

  function editMenuItem(item: MenuItem) {
    setEditingMenuId(item.id); setMenuForm({ name:item.name, category:item.category, price:String(item.price), is_available:item.is_available });
    setMenuError(""); setMenuSuccess(""); window.scrollTo({ top:0, behavior:"smooth" });
  }

  async function toggleMenuAvailability(item: MenuItem) {
    if (!token) return; setMenuBusy(true); setMenuError(""); setMenuSuccess("");
    try {
      const response = await fetch("/api/admin/menu", { method:"PATCH", headers:{ Authorization:"Bearer "+token, "X-Admin-Access-Token":token, "Content-Type":"application/json" }, body:JSON.stringify({ id:item.id, is_available:!item.is_available }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not update availability");
      await loadMenu(token); setMenuSuccess(`${item.name} is now ${item.is_available ? "hidden" : "available"} on the website.`);
    } catch(err) { setMenuError(err instanceof Error ? err.message : "Availability update failed"); }
    finally { setMenuBusy(false); }
  }

  async function deleteMenuItem(item: MenuItem) {
    if (!token || !window.confirm(`Permanently delete ${item.name}? Existing order history will remain unchanged.`)) return;
    setMenuBusy(true); setMenuError(""); setMenuSuccess("");
    try {
      const response = await fetch("/api/admin/menu?id="+item.id, { method:"DELETE", headers:{ Authorization:"Bearer "+token, "X-Admin-Access-Token":token } });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not delete menu item");
      await loadMenu(token); setMenuSuccess(`${item.name} deleted.`);
      if (editingMenuId === item.id) { setEditingMenuId(null); setMenuForm({ name:"", category:"breakfast", price:"", is_available:true }); }
    } catch(err) { setMenuError(err instanceof Error ? err.message : "Delete failed"); }
    finally { setMenuBusy(false); }
  }

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active || !data.session) return;
      setToken(data.session.access_token);
      try {
        await load(data.session.access_token);
        await loadMenu(data.session.access_token);
      } catch {
        // Error is displayed by load().
      }
    });
    return () => { active = false; };
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError || !data.session) {
      setError(authError?.message || "Login failed");
      setBusy(false);
      return;
    }
    setToken(data.session.access_token);
    try {
      await load(data.session.access_token);
      await loadMenu(data.session.access_token);
    } catch {
      // Error is displayed by load().
    } finally {
      setBusy(false);
    }
  }

  async function update(id: string, status: string) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Update failed");
      await load(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order update failed");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setToken(null);
    setOrders([]); setMenuItems([]); setActiveTab("orders");
    setSearch("");
    setStatusFilter("all");
    setDateFilter("all");
    setFromDate("");
    setToDate("");
    setDetailId(null);
  }

  const today = dateKey(new Date().toISOString());
  const stats = useMemo(() => {
    const activeOrders = orders.filter((order) => order.status !== "cancelled");
    return {
      total: orders.length,
      pending: orders.filter((order) => order.status === "pending").length,
      today: orders.filter((order) => dateKey(order.created_at) === today).length,
      sales: activeOrders.reduce((sum, order) => sum + Number(order.subtotal || 0), 0),
    };
  }, [orders, today]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now);
    if (dateFilter === "today") cutoff.setHours(0, 0, 0, 0);
    if (dateFilter === "7days") cutoff.setDate(cutoff.getDate() - 7);
    if (dateFilter === "30days") cutoff.setDate(cutoff.getDate() - 30);
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (dateFilter !== "all" && new Date(order.created_at) < cutoff) return false;
      const orderDay = dateKey(order.created_at);
      if (fromDate && orderDay < fromDate) return false;
      if (toDate && orderDay > toDate) return false;
      if (!query) return true;
      return [
        order.customer_name,
        order.phone,
        order.id,
        order.id.slice(0, 8),
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [orders, search, statusFilter, dateFilter, fromDate, toDate]);

  const analytics = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    if (analyticsPeriod === "daily") start.setDate(start.getDate() - 6);
    if (analyticsPeriod === "weekly") start.setDate(start.getDate() - 27);
    if (analyticsPeriod === "monthly") start.setMonth(start.getMonth() - 5, 1);
    start.setHours(0, 0, 0, 0);
    if (analyticsPeriod === "weekly") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const buckets = new Map<string, { label: string; orders: number; revenue: number }>();
    for (let i = 0; i < (analyticsPeriod === "daily" ? 7 : analyticsPeriod === "weekly" ? 4 : 6); i++) {
      const point = new Date(start);
      if (analyticsPeriod === "daily") point.setDate(start.getDate() + i);
      if (analyticsPeriod === "weekly") point.setDate(start.getDate() + i * 7);
      if (analyticsPeriod === "monthly") point.setMonth(start.getMonth() + i, 1);
      const key = analyticsPeriod === "monthly"
        ? `${point.getFullYear()}-${String(point.getMonth()+1).padStart(2,"0")}`
        : analyticsPeriod === "weekly"
          ? dateKey(point)
          : dateKey(point);
      const label = analyticsPeriod === "monthly"
        ? point.toLocaleDateString("en-PK", { month: "short", year: "2-digit" })
        : analyticsPeriod === "weekly"
          ? point.toLocaleDateString("en-PK", { day: "numeric", month: "short" })
          : point.toLocaleDateString("en-PK", { weekday: "short", day: "numeric" });
      buckets.set(key, { label, orders: 0, revenue: 0 });
    }
    orders.forEach((order) => {
      if (order.status === "cancelled") return;
      const date = new Date(order.created_at);
      let key = dateKey(date);
      if (analyticsPeriod === "monthly") key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
      if (analyticsPeriod === "weekly") {
        const weekStart = new Date(date);
        weekStart.setHours(0,0,0,0);
        weekStart.setDate(weekStart.getDate() - ((weekStart.getDay()+6)%7));
        key = dateKey(weekStart);
      }
      const bucket = buckets.get(key);
      if (bucket) { bucket.orders += 1; bucket.revenue += Number(order.subtotal || 0); }
    });
    const values = [...buckets.values()];
    return {
      values,
      totalOrders: values.reduce((sum, item) => sum + item.orders, 0),
      revenue: values.reduce((sum, item) => sum + item.revenue, 0),
      peak: Math.max(1, ...values.map((item) => item.revenue)),
    };
  }, [orders, analyticsPeriod]);

  if (!token) {
    return (
      <main className="admin-shell">
        <form className="admin-login" onSubmit={login}>
          <a href="/" className="admin-back">← Swaad Cafe</a>
          <p className="eyebrow">STAFF ACCESS</p>
          <h1>Order <em>management</em></h1>
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <p className="admin-error">{error}</p>}
          <button className="gold-button" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <p className="admin-hint">Only accounts listed in Supabase admin_users can view orders.</p>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <header className="admin-top">
        <div>
          <a href="/" className="admin-back">← Swaad Cafe</a>
          <p className="eyebrow">STAFF DASHBOARD</p>
          <h1>Business <em>overview</em></h1>
          <p className="admin-hint">Figures and reports use the latest 1,000 orders loaded from the system.</p>
        </div>
        <div className="admin-actions">
          <button className="filter" onClick={() => token && load(token)} disabled={busy}>{busy ? "Loading…" : "↻ Refresh"}</button>
          <button className="filter" onClick={logout}>Sign out</button>
        </div>
      </header>

      {error && <p className="admin-error admin-notice">{error}</p>}

      <nav className="admin-tabs" aria-label="Admin sections">
        <button className={activeTab === "orders" ? "active" : ""} onClick={() => setActiveTab("orders")}>Orders & analytics</button>
        <button className={activeTab === "menu" ? "active" : ""} onClick={() => { setActiveTab("menu"); if (token) loadMenu(token); }}>Menu management <span>{menuItems.length}</span></button>
      </nav>

      {activeTab === "menu" ? <section className="admin-workspace menu-manager">
        <div className="admin-section-heading"><div><p className="eyebrow">LIVE WEBSITE CATALOGUE</p><h2>Menu <em>management</em></h2></div><span className="admin-count">{menuItems.length} items · {menuItems.filter(item=>item.is_available).length} live</span></div>
        <div className="menu-manager-grid">
          <form className="menu-editor" onSubmit={saveMenuItem}>
            <p className="eyebrow">{editingMenuId === null ? "ADD A NEW DISH" : "EDIT MENU ITEM"}</p>
            <h3>{editingMenuId === null ? "Create menu item" : "Update menu item"}</h3>
            <label>Item name<input required minLength={2} maxLength={90} value={menuForm.name} onChange={e=>setMenuForm({...menuForm,name:e.target.value})} placeholder="e.g. Chicken Cheese Roll"/></label>
            <label>Category<select value={menuForm.category} onChange={e=>setMenuForm({...menuForm,category:e.target.value as MenuItem["category"]})}><option value="breakfast">Breakfast</option><option value="bbq">BBQ</option><option value="wraps">Wraps & burgers</option><option value="sides">Sides & drinks</option></select></label>
            <label>Price (PKR)<input required type="number" min="1" max="1000000" step="1" value={menuForm.price} onChange={e=>setMenuForm({...menuForm,price:e.target.value})} placeholder="e.g. 450"/></label>
            <label className="menu-availability"><input type="checkbox" checked={menuForm.is_available} onChange={e=>setMenuForm({...menuForm,is_available:e.target.checked})}/> Show this item on the customer website</label>
            {menuError && <p className="admin-error">{menuError}</p>}{menuSuccess && <p className="menu-success">{menuSuccess}</p>}
            <button className="gold-button" disabled={menuBusy}>{menuBusy ? "Saving…" : editingMenuId === null ? "＋ Add menu item" : "Save changes"}</button>
            {editingMenuId !== null && <button type="button" className="filter" onClick={()=>{setEditingMenuId(null);setMenuForm({name:"",category:"breakfast",price:"",is_available:true});setMenuError("");setMenuSuccess("");}}>Cancel editing</button>}
            <p className="admin-hint">Changes are saved to Supabase and appear on the public menu automatically. Use availability to temporarily hide an item without deleting it.</p>
          </form>
          <div className="menu-inventory">
            <div className="menu-inventory-head"><h3>Menu inventory</h3><button className="filter" onClick={()=>token&&loadMenu(token)} disabled={menuBusy}>{menuBusy?"Loading…":"↻ Refresh"}</button></div>
            <div className="menu-inventory-filters"><input aria-label="Search menu items" value={menuSearch} onChange={e=>setMenuSearch(e.target.value)} placeholder="Search item…"/><select aria-label="Filter menu category" value={menuCategoryFilter} onChange={e=>setMenuCategoryFilter(e.target.value)}><option value="all">All categories</option><option value="breakfast">Breakfast</option><option value="bbq">BBQ</option><option value="wraps">Wraps & burgers</option><option value="sides">Sides & drinks</option></select></div>
            <div className="menu-inventory-list">{menuItems.filter(item=>(menuCategoryFilter==="all"||item.category===menuCategoryFilter)&&item.name.toLowerCase().includes(menuSearch.toLowerCase())).map(item=><article className="menu-inventory-item" key={item.id}><div className="menu-item-copy"><b>{item.name}</b><span>{item.category} · #{item.id}</span></div><strong>{money(Number(item.price))}</strong><span className={item.is_available?"menu-live":"menu-hidden"}>{item.is_available?"Live":"Hidden"}</span><div className="menu-item-actions"><button className="filter" onClick={()=>editMenuItem(item)}>Edit</button><button className="filter" onClick={()=>toggleMenuAvailability(item)} disabled={menuBusy}>{item.is_available?"Hide":"Publish"}</button><button className="filter danger" onClick={()=>deleteMenuItem(item)} disabled={menuBusy}>Delete</button></div></article>)}
              {!menuItems.length && <div className="admin-empty"><strong>No menu items found</strong><span>Add your first dish using the form.</span></div>}
            </div>
          </div>
        </div>
      </section> : <>
      <section className="admin-stats" aria-label="Order overview">
        <article className="admin-stat"><span>Total orders</span><strong>{stats.total}</strong><small>Latest 100 loaded</small></article>
        <article className="admin-stat"><span>Pending orders</span><strong>{stats.pending}</strong><small>Awaiting action</small></article>
        <article className="admin-stat"><span>Orders today</span><strong>{stats.today}</strong><small>Based on local date</small></article>
        <article className="admin-stat"><span>Order value</span><strong>{money(stats.sales)}</strong><small>Excludes cancelled orders</small></article>
      </section>

      <section className="admin-workspace">
        <div className="admin-section-heading">
          <div><p className="eyebrow">ORDER MANAGEMENT</p><h2>Incoming <em>orders</em></h2></div>
          <span className="admin-count">{filteredOrders.length} shown · {orders.length} loaded</span>
        </div>

        <div className="admin-toolbar">
          <label className="admin-search"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Customer, phone or order ID" /></label>
          <label className="admin-select"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
          <label className="admin-select"><span>Quick date range</span><select value={dateFilter} onChange={(event) => setDateFilter(event.target.value)}><option value="all">All dates</option><option value="today">Today</option><option value="7days">Last 7 days</option><option value="30days">Last 30 days</option></select></label>
          <label className="admin-date-field"><span>From</span><input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
          <label className="admin-date-field"><span>To</span><input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label>
          <button className="filter admin-clear" onClick={() => { setSearch(""); setStatusFilter("all"); setDateFilter("all"); setFromDate(""); setToDate(""); }}>Clear filters</button>
        </div>

        <section className="admin-orders">
          {filteredOrders.map((order) => (
            <article className="admin-order" key={order.id}>
              <div className="admin-order-head">
                <div>
                  <span className="order-ref">#{order.id.slice(0, 8).toUpperCase()}</span>
                  <h2>{order.customer_name}</h2>
                  <a href={"tel:" + order.phone}>{order.phone}</a>
                </div>
                <select aria-label={"Update status for order " + order.id.slice(0, 8)} value={order.status} onChange={(event) => update(order.id, event.target.value)} disabled={busy}>
                  {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </div>
              <p className="admin-meta">{order.fulfillment_type.toUpperCase()} · {new Date(order.created_at).toLocaleString()}</p>
              {order.delivery_address && <p className="admin-meta">Address: {order.delivery_address}</p>}
              <div className="admin-lines">{order.order_items?.map((item, index) => <div key={index}><span>{item.item_name} × {item.quantity}</span><b>{money(item.line_total)}</b></div>)}</div>
              {order.notes && <p className="admin-meta">Note: {order.notes}</p>}
              <div className="admin-total"><span>Total</span><b>{money(order.subtotal)}</b></div>
              <button className="admin-detail-toggle" onClick={() => setDetailId(detailId === order.id ? null : order.id)} aria-expanded={detailId === order.id}>
                {detailId === order.id ? "Hide full details −" : "View full details +"}
              </button>
              {detailId === order.id && <div className="admin-detail-panel">
                <div><span>Full order ID</span><b>{order.id}</b></div>
                <div><span>Placed on</span><b>{new Date(order.created_at).toLocaleString()}</b></div>
                <div><span>Fulfilment</span><b>{order.fulfillment_type === "delivery" ? "Home delivery" : "Pickup"}</b></div>
                <div><span>Customer phone</span><b>{order.phone}</b></div>
                {order.delivery_address && <div><span>Delivery address</span><b>{order.delivery_address}</b></div>}
                {order.notes && <div><span>Customer notes</span><b>{order.notes}</b></div>}
                <div><span>Line items</span><b>{order.order_items?.length || 0} item types</b></div>
              </div>}
            </article>
          ))}
          {filteredOrders.length === 0 && <div className="admin-empty"><strong>No matching orders</strong><span>Try changing the search or filters.</span></div>}
        </section>

        <section className="admin-analytics">
          <div className="admin-section-heading">
            <div><p className="eyebrow">PERFORMANCE</p><h2>Sales <em>analytics</em></h2></div>
            <label className="admin-select"><span>Report period</span><select value={analyticsPeriod} onChange={(event) => setAnalyticsPeriod(event.target.value)}><option value="daily">Daily · 7 days</option><option value="weekly">Weekly · 4 weeks</option><option value="monthly">Monthly · 6 months</option></select></label>
          </div>
          <div className="analytics-summary">
            <article><span>Orders in period</span><strong>{analytics.totalOrders}</strong></article>
            <article><span>Revenue in period</span><strong>{money(analytics.revenue)}</strong></article>
          </div>
          <div className="analytics-chart" role="img" aria-label={`Revenue chart for selected ${analyticsPeriod} period`}>
            {analytics.values.map((item) => <div className="analytics-bar-wrap" key={item.label}>
              <strong>{money(item.revenue)}</strong>
              <div className="analytics-bar-track"><i style={{ height: `${Math.max(item.revenue ? 8 : 0, item.revenue / analytics.peak * 100)}%` }} /></div>
              <span>{item.label}</span><small>{item.orders} orders</small>
            </div>)}
          </div>
          <p className="admin-hint">Cancelled orders are excluded. Reports reflect the latest 1,000 orders currently loaded.</p>
        </section>
      </section>
      </>}
    </main>
  );
}
