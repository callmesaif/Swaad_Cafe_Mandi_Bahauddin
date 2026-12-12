"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);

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
const dateKey = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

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

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active || !data.session) return;
      setToken(data.session.access_token);
      try {
        await load(data.session.access_token);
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
    setOrders([]);
    setSearch("");
    setStatusFilter("all");
    setDateFilter("all");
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
      if (!query) return true;
      return [
        order.customer_name,
        order.phone,
        order.id,
        order.id.slice(0, 8),
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [orders, search, statusFilter, dateFilter]);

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
          <p className="admin-hint">Figures are based on the latest 100 orders loaded from the system.</p>
        </div>
        <div className="admin-actions">
          <button className="filter" onClick={() => token && load(token)} disabled={busy}>{busy ? "Loading…" : "↻ Refresh"}</button>
          <button className="filter" onClick={logout}>Sign out</button>
        </div>
      </header>

      {error && <p className="admin-error admin-notice">{error}</p>}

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
          <label className="admin-select"><span>Date range</span><select value={dateFilter} onChange={(event) => setDateFilter(event.target.value)}><option value="all">All dates</option><option value="today">Today</option><option value="7days">Last 7 days</option><option value="30days">Last 30 days</option></select></label>
          <button className="filter admin-clear" onClick={() => { setSearch(""); setStatusFilter("all"); setDateFilter("all"); }}>Clear filters</button>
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
            </article>
          ))}
          {filteredOrders.length === 0 && <div className="admin-empty"><strong>No matching orders</strong><span>Try changing the search or filters.</span></div>}
        </section>
      </section>
    </main>
  );
}
