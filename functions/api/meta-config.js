// Public, read-only Meta configuration. The access token is never returned.
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequestGet({env}) {
  const pixelId=String(env.META_PIXEL_ID||"").trim();
  const enabled=env.META_CAPI_ENABLED==="true" && Boolean(pixelId) && Boolean(env.META_ACCESS_TOKEN);
  return json({pixelId:/^[0-9]{5,25}$/.test(pixelId)?pixelId:"",capiEnabled:enabled});
}