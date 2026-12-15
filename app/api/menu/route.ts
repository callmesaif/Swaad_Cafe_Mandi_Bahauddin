import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Menu service is not configured." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const response = await fetch(url + "/rest/v1/menu_items?select=id,name,category,price,is_available&is_available=eq.true&order=id.asc", {
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey },
      cache: "no-store",
    });
    const raw = await response.text();
    let data: unknown;
    try { data = raw ? JSON.parse(raw) : []; }
    catch { return NextResponse.json({ error: "Menu database returned an invalid response." }, { status: 502, headers: { "Cache-Control": "no-store" } }); }
    return NextResponse.json(data, { status: response.status, headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Unable to connect to the menu database." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}