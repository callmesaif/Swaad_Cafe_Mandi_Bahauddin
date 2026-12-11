import { NextRequest, NextResponse } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

type AuthCheck =
  | { ok: true }
  | { ok: false; reason: string; upstreamStatus?: number };

async function checkAdmin(request: NextRequest): Promise<AuthCheck> {
  const authorization = request.headers.get("authorization");
  const token = authorization?.replace(/^Bearer\\s+/i, "");
  if (!token) return { ok: false, reason: "missing_user_access_token" };
  if (!url || !serviceKey || !publishableKey) {
    return { ok: false, reason: "missing_server_environment_variable" };
  }

  let userResponse: Response;
  try {
    userResponse = await fetch(url + "/auth/v1/user", {
      headers: { apikey: publishableKey, Authorization: "Bearer " + token },
      cache: "no-store",
    });
  } catch {
    return { ok: false, reason: "supabase_auth_unreachable" };
  }
  if (!userResponse.ok) {
    return { ok: false, reason: "supabase_auth_rejected_token", upstreamStatus: userResponse.status };
  }

  const user = await userResponse.json();
  if (!user?.id) return { ok: false, reason: "supabase_auth_returned_no_user" };

  let roleResponse: Response;
  try {
    roleResponse = await fetch(
      url + "/rest/v1/admin_users?user_id=eq." + encodeURIComponent(user.id) + "&select=user_id&limit=1",
      { headers: { apikey: serviceKey }, cache: "no-store" }
    );
  } catch {
    return { ok: false, reason: "admin_allowlist_unreachable" };
  }
  if (!roleResponse.ok) {
    return { ok: false, reason: "admin_allowlist_query_failed", upstreamStatus: roleResponse.status };
  }

  const roles = await roleResponse.json();
  return Array.isArray(roles) && roles.length === 1
    ? { ok: true }
    : { ok: false, reason: "authenticated_user_not_in_admin_allowlist" };
}

function denied(result: Extract<AuthCheck, { ok: false }>) {
  return NextResponse.json(
    { error: "Admin access required.", diagnostic: result.reason, upstreamStatus: result.upstreamStatus },
    { status: result.reason === "missing_server_environment_variable" ? 503 : 401 }
  );
}

export async function GET(request: NextRequest) {
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  }
  const auth = await checkAdmin(request);
  if (!auth.ok) return denied(auth);

  const response = await fetch(
    url + "/rest/v1/orders?select=*,order_items(*)&order=created_at.desc&limit=100",
    { headers: { apikey: serviceKey }, cache: "no-store" }
  );
  const data = await response.json();
  return NextResponse.json(data, { status: response.status });
}

export async function PATCH(request: NextRequest) {
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Admin service is not configured." }, { status: 503 });
  }
  const auth = await checkAdmin(request);
  if (!auth.ok) return denied(auth);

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
