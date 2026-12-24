/* Public storefront settings */
window.fabzoraSettingsPromise=(async()=>{
 const db=window.fabzoraSupabase;if(!db)return {};
 // Start homepage banner loading alongside the settings request to avoid a serial network waterfall.
 const isHomePage=location.pathname === "/" || /\/index\.html$/i.test(location.pathname);
 const homepageBannersPromise=isHomePage
  ? db.from("banners").select("id,title,image_url,link_url").eq("is_active",true).order("created_at",{ascending:false})
  : Promise.resolve({data:null,error:null});
 const {data,error}=await db.from("settings").select("data").eq("id",1).maybeSingle();
 if(error){console.warn("Store settings unavailable",error);return {};}
 const s=data?.data||{};window.fabzoraSettings=s;
 // Homepage banners must never render on product, checkout, account, or other pages.
 if (isHomePage) {
  // Use the request started above; banners and settings are fetched in parallel.
  try {
   const {data:banners,error:bannerError}=await homepageBannersPromise;
   if(bannerError) throw bannerError;
   if(Array.isArray(banners)&&banners.length){
    const host=document.getElementById("fabzora-home-banners")||document.createElement("section");
    host.id="fabzora-home-banners";
    host.setAttribute("aria-label","Homepage banners");
    // Show only the newest active homepage banner; keep category links directly below it.
    banners.slice(0,1).forEach(b=>{
     if(!b.image_url)return;
     let imageUrl="";try{const u=new URL(b.image_url);if(["https:","http:"].includes(u.protocol))imageUrl=u.href;}catch{}
     if(!imageUrl)return;
     const img=document.createElement("img");img.src=imageUrl;img.alt=b.title||"Fabzora banner";img.width=1200;img.height=460;img.loading="eager";img.fetchPriority="high";img.decoding="sync";
     let item=img;
     if(b.link_url){try{const u=new URL(b.link_url,location.href);if(["https:","http:"].includes(u.protocol)){const a=document.createElement("a");a.href=u.href;a.style.cssText="display:block;width:100%;height:100%";a.append(img);item=a;}}catch{}}
     host.append(item);
    });
    if(host.children.length){
     host.hidden=false;host.style.display="grid";host.style.visibility="visible";
     if(!host.isConnected){const cover=document.getElementById("fabzora-cover");if(cover)cover.before(host);else document.querySelector("main")?.before(host);}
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
 /* Delivery & Payment Partners footer strip */
 const partnerFooterStyle=document.createElement("style");
 partnerFooterStyle.textContent=`
 .fz-partners{width:100%;padding:26px 18px 22px;margin:0 auto;border-top:1px solid #ececec;text-align:center;background:#fff}
 .fz-partners h3{margin:0 0 18px;font:700 13px/1.4 Arial,sans-serif;letter-spacing:1.1px;text-transform:uppercase;color:#252525}
 .fz-partners-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:center;max-width:760px;margin:0 auto}
 .fz-partner{min-width:0;min-height:48px;display:flex;align-items:center;justify-content:center;padding:8px 5px;background:#fff}
 .fz-partner span{display:inline-block;font-family:Arial,Helvetica,sans-serif;font-weight:800;letter-spacing:-.6px;line-height:1.1;white-space:nowrap}
 .fz-partner-pathao span{font-size:19px;color:#e83e35}
 .fz-partner-steadfast span{font-size:15px;color:#e43b36;letter-spacing:-.8px}
 .fz-partner-carrybee span{font-size:16px;color:#f2a900}
 .fz-partner-bkash span{font-size:21px;color:#d12053;font-style:italic}
 @media(max-width:480px){.fz-partners{padding:22px 12px 18px}.fz-partners-grid{gap:4px}.fz-partner{min-height:42px;padding:6px 2px}.fz-partner-pathao span{font-size:16px}.fz-partner-steadfast span{font-size:12px}.fz-partner-carrybee span{font-size:13px}.fz-partner-bkash span{font-size:18px}}
 `;
 document.head.append(partnerFooterStyle);
 document.querySelectorAll(".checkout-footer, footer").forEach(f=>{
  if(f.querySelector(".fz-partners"))return;
  const partners=document.createElement("section");partners.className="fz-partners";partners.setAttribute("aria-label","Delivery and payment partners");
  const heading=document.createElement("h3");heading.textContent="Delivery & Payment Partners";partners.append(heading);
  const grid=document.createElement("div");grid.className="fz-partners-grid";
  [["pathao","Pathao"],["steadfast","steadfast"],["carrybee","Carrybee"],["bkash","bKash"]].forEach(([key,name])=>{
   const item=document.createElement("div");item.className="fz-partner fz-partner-"+key;
   const wordmark=document.createElement("span");wordmark.textContent=name;item.append(wordmark);grid.append(item);
  });
  partners.append(grid);const copyright=f.querySelector(".fz-footer-bottom, .footer-bottom, [class*=\"footer-bottom\"]");if(copyright)f.insertBefore(partners,copyright);else f.append(partners);
 });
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