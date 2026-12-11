import { NextRequest, NextResponse } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(request: NextRequest) {
  if (!url || !key) {
    return NextResponse.json({ error: "Order service is not configured." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const fulfillment = body.fulfillment === "delivery" ? "delivery" : "pickup";
    const address = String(body.address || "").trim();
    const notes = String(body.notes || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (name.length < 2 || name.length > 100 || phone.length < 7 || phone.length > 30 || items.length < 1 || items.length > 40) {
      return NextResponse.json({ error: "Please check your name, phone and cart." }, { status: 400 });
    }
    if (fulfillment === "delivery" && address.length < 8) {
      return NextResponse.json({ error: "Please enter your complete delivery address." }, { status: 400 });
    }

    const normalized = items.map((item: { id: unknown; quantity: unknown }) => ({
      menu_item_id: Number(item.id),
      quantity: Number(item.quantity),
    }));

    if (normalized.some((item) =>
      !Number.isSafeInteger(item.menu_item_id) || item.menu_item_id < 1 ||
      !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 30
    )) {
      return NextResponse.json({ error: "Invalid cart items." }, { status: 400 });
    }

    const response = await fetch(url + "/rest/v1/rpc/create_customer_order", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_customer_name: name,
        p_phone: phone,
        p_fulfillment_type: fulfillment,
        p_delivery_address: address,
        p_notes: notes,
        p_items: normalized,
      }),
      cache: "no-store",
    });

    const raw = await response.text();
    let data: { message?: string } | string = raw;
    try { data = raw ? JSON.parse(raw) : {}; } catch { /* Keep the raw response out of customer-facing errors. */ }

    if (!response.ok) {
      const message = typeof data === "object" && data && "message" in data
        ? data.message
        : "Could not place your order. Please contact the cafe.";
      return NextResponse.json({ error: message || "Could not place your order." }, { status: 400 });
    }

    return NextResponse.json({ orderId: data, message: "Your order has been received." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request. Please try again." }, { status: 400 });
  }
}
