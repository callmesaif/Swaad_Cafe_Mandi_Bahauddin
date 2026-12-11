import {NextRequest,NextResponse} from "next/server";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
async function isAdmin(request:NextRequest){
 const token=request.headers.get("authorization")?.replace(/^Bearer /i,""); if(!token||!url||!key)return false;
 const userResponse=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store"}); if(!userResponse.ok)return false;
 const user=await userResponse.json();
 const roleResponse=await fetch(url+"/rest/v1/admin_users?user_id=eq."+encodeURIComponent(user.id)+"&select=user_id&limit=1",{headers:{apikey:key,Authorization:"Bearer "+key},cache:"no-store"});
 const roles=await roleResponse.json(); return roleResponse.ok&&Array.isArray(roles)&&roles.length===1;
}
export async function GET(request:NextRequest){
 if(!await isAdmin(request))return NextResponse.json({error:"Admin access required."},{status:401});
 const r=await fetch(url+"/rest/v1/orders?select=*,order_items(*)&order=created_at.desc&limit=100",{headers:{apikey:key!,Authorization:"Bearer "+key},cache:"no-store"});
 return NextResponse.json(await r.json(),{status:r.status});
}
export async function PATCH(request:NextRequest){
 if(!await isAdmin(request))return NextResponse.json({error:"Admin access required."},{status:401});
 const body=await request.json(); const allowed=["pending","accepted","preparing","ready","completed","cancelled"];
 if(!allowed.includes(body.status)||typeof body.id!=="string")return NextResponse.json({error:"Invalid order update."},{status:400});
 const r=await fetch(url+"/rest/v1/orders?id=eq."+encodeURIComponent(body.id),{method:"PATCH",headers:{apikey:key!,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify({status:body.status,updated_at:new Date().toISOString()})});
 return NextResponse.json(await r.json(),{status:r.status});
}