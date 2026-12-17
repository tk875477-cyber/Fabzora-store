/* FabZora Meta Pixel + Conversions API. Loads public Pixel ID from same-origin server config. */
(() => {
  "use strict";
  const queue = [];
  let ready = false, config = null;
  const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : "fz-" + Date.now() + "-" + Math.random().toString(36).slice(2));
  function dispatch(item) {
    if (!config || !config.pixelId) return;
    if (window.fbq) window.fbq("track", item.name, item.params, {eventID:item.id});
    if (config.capiEnabled) {
      fetch("/api/meta-capi", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({event_name:item.name,event_id:item.id,event_source_url:location.href,user_data:item.userData||{},custom_data:item.params||{}}),keepalive:item.name==="Purchase"}).catch(() => {});
    }
  }
  function track(name, params = {}, userData = {}) {
    if (!["PageView","ViewContent","AddToCart","InitiateCheckout","Purchase","Search"].includes(name)) return null;
    const item={name,params,userData,id:makeId()};
    if(!ready)queue.push(item);else dispatch(item);
    return item.id;
  }
  window.FabzoraMeta=Object.freeze({track});
  track("PageView");
  fetch("/api/meta-config",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{
    if(!data||!data.pixelId)return;
    config=data;
    (function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=true;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=true;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);})(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init",config.pixelId);
    ready=true;
    while(queue.length)dispatch(queue.shift());
  }).catch(()=>{});
  const observeProduct=()=>{
    const root=document.getElementById("product-page-content");if(!root)return;
    const send=()=>{
      const title=root.querySelector(".product-page-info h1"),price=root.querySelector(".product-page-price");
      if(!title||root.dataset.metaViewed==="1")return;
      root.dataset.metaViewed="1";
      const value=Number(String(price?.textContent||"").replace(/[^0-9.]/g,""))||0;
      track("ViewContent",{content_name:title.textContent.trim(),content_ids:[new URLSearchParams(location.search).get("id")||""],content_type:"product",value,currency:"BDT"});
    };
    new MutationObserver(send).observe(root,{childList:true,subtree:true});send();
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observeProduct);else observeProduct();
  document.addEventListener("click",event=>{
    if(!event.target.closest("#page-add-to-cart, #page-shop-now"))return;
    const title=document.querySelector(".product-page-info h1")?.textContent?.trim()||"",id=new URLSearchParams(location.search).get("id")||"";
    const price=Number(String(document.querySelector(".product-page-price")?.textContent||"").replace(/[^0-9.]/g,""))||0;
    track("AddToCart",{content_name:title,content_ids:[id],content_type:"product",value:price,currency:"BDT"});
  },true);
  if(location.pathname.endsWith("checkout.html"))try{
    const cart=JSON.parse(localStorage.getItem("fabzora-cart")||"[]");
    if(cart.length)track("InitiateCheckout",{content_type:"product",num_items:cart.reduce((n,p)=>n+Number(p.qty||0),0),value:cart.reduce((n,p)=>n+Number(p.price||0)*Number(p.qty||0),0),currency:"BDT"});
  }catch{}
})();