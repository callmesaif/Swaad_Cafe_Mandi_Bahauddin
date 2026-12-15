import { NextRequest, NextResponse } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
type AuthCheck = { ok: true } | { ok: false; reason: string; upstreamStatus?: number };

async function checkAdmin(request: NextRequest): Promise<AuthCheck> {
  const authorization = request.headers.get("authorization");
  // Some hosting/proxy layers may not expose Authorization consistently to route handlers.
  // Accept the same short-lived Supabase session token via a dedicated custom header too.
  const customToken = request.headers.get("x-admin-access-token");
  const token = customToken || (authorization?.startsWith("Bearer ") ? authorization.slice(7) : authorization);
  if (!token) return { ok:false, reason:"missing_user_access_token" };
  if (!url || !serviceKey || !publishableKey) return { ok:false, reason:"missing_server_environment_variable" };
  let userResponse: Response;
  try { userResponse = await fetch(url+"/auth/v1/user",{headers:{apikey:publishableKey,Authorization:"Bearer "+token},cache:"no-store"}); }
  catch { return {ok:false,reason:"supabase_auth_unreachable"}; }
  if (!userResponse.ok) return {ok:false,reason:"supabase_auth_rejected_token",upstreamStatus:userResponse.status};
  const user = await userResponse.json();
  if (!user?.id) return {ok:false,reason:"supabase_auth_returned_no_user"};
  let roleResponse: Response;
  try { roleResponse=await fetch(url+"/rest/v1/admin_users?user_id=eq."+encodeURIComponent(user.id)+"&select=user_id&limit=1",{headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey},cache:"no-store"}); }
  catch { return {ok:false,reason:"admin_allowlist_unreachable"}; }
  if (!roleResponse.ok) return {ok:false,reason:"admin_allowlist_query_failed",upstreamStatus:roleResponse.status};
  const roles=await roleResponse.json();
  return Array.isArray(roles)&&roles.length===1?{ok:true}:{ok:false,reason:"authenticated_user_not_in_admin_allowlist"};
}
function denied(result:AuthCheck) {
  if (result.ok === true) {
    return NextResponse.json({ error: "Unexpected authorization state." }, { status: 500 });
  }
  return NextResponse.json(
    {
      error: "Admin access required.",
      diagnostic: result.reason,
      upstreamStatus: result.upstreamStatus,
    },
    { status: result.reason === "missing_server_environment_variable" ? 503 : 401 },
  );
}
async function authorize(request:NextRequest) {
  if(!url||!serviceKey||!publishableKey)return NextResponse.json({error:"Admin service is not configured."},{status:503});
  const auth=await checkAdmin(request);
  return auth.ok?null:denied(auth);
}
const categories=["breakfast","bbq","wraps","sides"];
function validName(value:unknown):value is string { return typeof value==="string"&&value.trim().length>=2&&value.trim().length<=90; }
function validPrice(value:unknown):value is number { return typeof value==="number"&&Number.isSafeInteger(value)&&value>=1&&value<=1000000; }

export async function GET(request:NextRequest) {
  const deniedResponse=await authorize(request); if(deniedResponse)return deniedResponse;
  const response=await fetch(url+"/rest/v1/menu_items?select=id,name,category,price,is_available&order=id.asc",{headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey},cache:"no-store"});
  const raw=await response.text(); let data:any; try{data=raw?JSON.parse(raw):[]}catch{data={error:"Menu database returned an invalid response."}}
  return NextResponse.json(data,{status:response.status});
}
export async function POST(request:NextRequest) {
  const deniedResponse=await authorize(request); if(deniedResponse)return deniedResponse;
  let body:any; try{body=await request.json()}catch{return NextResponse.json({error:"Invalid JSON body."},{status:400})}
  const name=typeof body.name==="string"?body.name.trim():"";
  const category=body.category; const price=Number(body.price);
  if(!validName(name)||!categories.includes(category)||!validPrice(price)||typeof body.is_available!=="boolean")
    return NextResponse.json({error:"Enter a valid name, category, whole-number price and availability."},{status:400});
  const response=await fetch(url+"/rest/v1/menu_items",{method:"POST",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify({name,category,price,is_available:body.is_available})});
  const raw=await response.text(); let data:any; try{data=raw?JSON.parse(raw):{}}catch{data={error:"Menu database returned an invalid response."}}
  return NextResponse.json(data,{status:response.status});
}
export async function PATCH(request:NextRequest) {
  const deniedResponse=await authorize(request); if(deniedResponse)return deniedResponse;
  let body:any; try{body=await request.json()}catch{return NextResponse.json({error:"Invalid JSON body."},{status:400})}
  const id=Number(body.id); if(!Number.isSafeInteger(id)||id<1)return NextResponse.json({error:"A valid menu item ID is required."},{status:400});
  const updates:any={};
  if(body.name!==undefined){if(!validName(body.name))return NextResponse.json({error:"Item name must be 2–90 characters."},{status:400});updates.name=body.name.trim()}
  if(body.category!==undefined){if(!categories.includes(body.category))return NextResponse.json({error:"Invalid category."},{status:400});updates.category=body.category}
  if(body.price!==undefined){const price=Number(body.price);if(!validPrice(price))return NextResponse.json({error:"Price must be a whole number from 1 to 1,000,000."},{status:400});updates.price=price}
  if(body.is_available!==undefined){if(typeof body.is_available!=="boolean")return NextResponse.json({error:"Availability must be true or false."},{status:400});updates.is_available=body.is_available}
  if(!Object.keys(updates).length)return NextResponse.json({error:"No menu changes provided."},{status:400});
  const response=await fetch(url+"/rest/v1/menu_items?id=eq."+id,{method:"PATCH",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify(updates)});
  const raw=await response.text();let data:any;try{data=raw?JSON.parse(raw):{}}catch{data={error:"Menu database returned an invalid response."}}
  return NextResponse.json(data,{status:response.status});
}
export async function DELETE(request:NextRequest) {
  const deniedResponse=await authorize(request);if(deniedResponse)return deniedResponse;
  const id=Number(request.nextUrl.searchParams.get("id"));
  if(!Number.isSafeInteger(id)||id<1)return NextResponse.json({error:"A valid menu item ID is required."},{status:400});
  const response=await fetch(url+"/rest/v1/menu_items?id=eq."+id,{method:"DELETE",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,Prefer:"return=representation"}});
  const raw=await response.text();let data:any;try{data=raw?JSON.parse(raw):{}}catch{data={error:"Menu database returned an invalid response."}}
  return NextResponse.json(data,{status:response.status});
}
