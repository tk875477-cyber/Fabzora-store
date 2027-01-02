/* Public storefront settings */
window.fabzoraSettingsPromise=(async()=>{
 const db=window.fabzoraSupabase;if(!db)return {};
 // Start homepage banner loading alongside the settings request to avoid a serial network waterfall.
 const isHomePage=location.pathname === "/" || /\/index\.html$/i.test(location.pathname);
 const homepageBannersPromise=isHomePage
  ? db.from("banners").select("id,title,image_url,link_url").eq("is_active",true).order("created_at",{ascending:false}).limit(3)
  : Promise.resolve({data:null,error:null});
 const {data,error}=await db.from("settings").select("data").eq("id",1).maybeSingle();
 if(error){console.warn("Store settings unavailable",error);return {};}
 const s=data?.data||{};window.fabzoraSettings=s;
 // Homepage banners must never render on product, checkout, account, or other pages.
 if (isHomePage) {
  try {
   const {data:banners,error:bannerError}=await homepageBannersPromise;
   if(bannerError) throw bannerError;
   const host=document.getElementById("fabzora-home-banners");
   if(host){
    host.replaceChildren();
    const slides=(Array.isArray(banners)?banners:[]).filter(b=>{try{return !!b.image_url&&["https:","http:"].includes(new URL(b.image_url).protocol);}catch{return false;}});
    if(slides.length){
     host.style.cssText="position:relative;display:block;overflow:hidden;width:100%;aspect-ratio:1200/460;line-height:0;background:#f4f4f4";
     const track=document.createElement("div");track.style.cssText="display:flex;width:100%;height:100%;transition:transform .55s ease";
     slides.forEach((b,i)=>{
      const frame=document.createElement("div");frame.style.cssText="flex:0 0 100%;width:100%;height:100%;position:relative";
      const img=document.createElement("img");img.src=b.image_url;img.alt=b.title||("FabZora banner "+(i+1));img.width=1200;img.height=460;img.loading=i===0?"eager":"lazy";img.decoding="async";img.style.cssText="display:block;width:100%;height:100%;object-fit:cover";
      let item=img;
      if(b.link_url){try{const u=new URL(b.link_url,location.href);if(["https:","http:"].includes(u.protocol)){const a=document.createElement("a");a.href=u.href;a.style.cssText="display:block;width:100%;height:100%";a.append(img);item=a;}}catch{}}
      frame.append(item);track.append(frame);
     });
     host.append(track);
     if(slides.length>1){
      let current=0;const go=n=>{current=(n+slides.length)%slides.length;track.style.transform="translateX(-"+(current*100)+"%)";dots.querySelectorAll("button").forEach((d,i)=>{d.style.opacity=i===current?"1":".45";d.setAttribute("aria-current",i===current?"true":"false");});};
      const arrow=(symbol,side,step)=>{const btn=document.createElement("button");btn.type="button";btn.textContent=symbol;btn.setAttribute("aria-label",step>0?"পরের Banner":"আগের Banner");btn.style.cssText="position:absolute;top:50%;"+side+":12px;transform:translateY(-50%);z-index:2;width:34px;height:34px;border:0;border-radius:50%;background:rgba(0,0,0,.48);color:white;font-size:24px;line-height:1;cursor:pointer";btn.addEventListener("click",()=>{go(current+step);restart();});host.append(btn);};
      arrow("‹","left",-1);arrow("›","right",1);
      const dots=document.createElement("div");dots.style.cssText="position:absolute;bottom:12px;left:0;right:0;display:flex;justify-content:center;gap:8px;z-index:2;line-height:1";
      slides.forEach((_,i)=>{const d=document.createElement("button");d.type="button";d.setAttribute("aria-label","Banner "+(i+1));d.style.cssText="width:8px;height:8px;padding:0;border:0;border-radius:50%;background:#fff;opacity:"+ (i===0?"1":".45")+";cursor:pointer";d.addEventListener("click",()=>{go(i);restart();});dots.append(d);});
      host.append(dots);
      let timer=setInterval(()=>go(current+1),5000);function restart(){clearInterval(timer);timer=setInterval(()=>go(current+1),5000);}
     }
     host.hidden=false;host.style.visibility="visible";
    }else{host.style.display="none";}
   }
  } catch(e){const host=document.getElementById("fabzora-home-banners");if(host)host.style.display="none";console.warn("Homepage banners unavailable",e);}
 }
 const safeUrl=v=>{try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)?u.href:"";}catch{return "";}};
 const text=(el,v)=>{if(el&&typeof v==="string"&&v.trim())el.textContent=v;};
 document.querySelectorAll(".reference-topbar").forEach(bar=>{const spans=bar.querySelectorAll("span");text(spans[0],s.announcement);});
 document.querySelectorAll(".brand-lockup span").forEach(el=>text(el,"FabZora"));
 const logo=safeUrl(s.logoUrl);if(logo)document.querySelectorAll(".brand-lockup").forEach(el=>{const svg=el.querySelector("svg");if(svg){const img=document.createElement("img");img.src=logo;img.alt="FabZora";img.style.cssText="max-width:120px;max-height:48px;object-fit:contain";svg.replaceWith(img);}});
 const fb=safeUrl(s.facebook);if(fb)document.querySelectorAll(".facebook-follow a").forEach(a=>a.href=fb);
 const phone=String(s.phone||"").replace(/[^+0-9]/g,"");
 const wa=String(s.whatsapp||"").replace(/\D/g,"").replace(/^00/,"").replace(/^0/,"880");
 if(wa)document.querySelectorAll(".fabzora-whatsapp, #checkout-whatsapp-order").forEach(a=>a.href="https://wa.me/"+wa);
 /* Partner logos are rendered in the page footer HTML; do not inject duplicates. */
 document.querySelectorAll(".checkout-footer, footer").forEach(f=>{
  if(!s.footerText&&!s.showroom&&!s.about&&!s.email&&!phone)return;
  const section=document.createElement("div");section.className="store-contact-info";
  [s.footerText,s.about,s.showroom].forEach(v=>{if(v){const p=document.createElement("p");p.textContent=v;section.append(p);}});
  if(phone){const a=document.createElement("a");a.href="tel:"+phone;a.textContent=phone;section.append(a,document.createTextNode(" "));}
  if(s.email){const a=document.createElement("a");a.href="mailto:"+encodeURIComponent(s.email);a.textContent=s.email;section.append(a);}
  f.append(section);
 });
 if(s.heroTitle||s.heroSub){const cover=document.getElementById("fabzora-cover");if(cover){const box=document.createElement("section");box.style.cssText="max-width:1240px;margin:16px auto;padding:0 22px";if(s.heroTitle){const h=document.createElement("h1");h.textContent=s.heroTitle;box.append(h);}if(s.heroSub){const p=document.createElement("p");p.textContent=s.heroSub;box.append(p);}cover.before(box);}}
 if(s.orderNote){const el=document.querySelector(".checkout-order-note");if(el)text(el,s.orderNote);else{const form=document.getElementById("checkout-form");if(form){const p=document.createElement("p");p.className="checkout-order-note";p.style.color="#b42318";p.textContent=s.orderNote;form.append(p);}}}
 if(s.policy){const el=document.querySelector(".checkout-layout");if(el){const p=document.createElement("p");p.textContent=s.policy;el.append(p);}}
 return s;
})();