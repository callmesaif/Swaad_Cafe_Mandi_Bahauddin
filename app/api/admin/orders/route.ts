import { NextRequest, NextResponse } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function isAdmin(request: NextRequest): Promise<boolean> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !url || !serviceKey || !publishableKey) return false;

  // Validate the user's access token with Supabase Auth using the publishable API key.
  const userResponse = await fetch(url + "/auth/v1/user", {
    headers: {
      apikey: publishableKey,
      Authorization: "Bearer " + token,
    },
    cache: "no-store",
  });
  if (!userResponse.ok) return false;

  const user = await userResponse.json();
  if (!user?.id) return false;

  // Use the server-only secret key only for the admin allow-list lookup.
  const roleResponse = await fetch(
    url + "/rest/v1/admin_users?user_id=eq." + encodeURIComponent(user.id) + "&select=user_id&limit=1",
    {
      headers: {
        apikey: serviceKey,
        Authorization: "Bearer " + serviceKey,
      },
      cache: "no-store",
    }
  );
  if (!roleResponse.ok) return false;
  const roles = await roleResponse.json();
  return Array.isArray(roles) && roles.length === 1;
}

export async function GET(request: NextRequest) {
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  }
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Admin access required. Please sign in with an authorized account." }, { status: 401 });
  }

  const response = await fetch(
    url + "/rest/v1/orders?select=*,order_items(*)&order=created_at.desc&limit=100",
    {
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey },
      cache: "no-store",
    }
  );
  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}

export async function PATCH(request: NextRequest) {
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  }
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: "Admin access required. Please sign in with an authorized account." }, { status: 401 });
  }

  const body = await request.json();
  const allowed = ["pending", "accepted", "preparing", "ready", "completed", "cancelled"];
  if (!allowed.includes(body.status) || typeof body.id !== "string") {
    return NextResponse.json({ error: "Invalid order update." }, { status: 400 });
  }

  const response = await fetch(
    url + "/rest/v1/orders?id=eq." + encodeURIComponent(body.id),
    {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        Authorization: "Bearer " + serviceKey,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ status: body.status, updated_at: new Date().toISOString() }),
      cache: "no-store",
    }
  );
  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}
