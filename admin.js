const db=window.fabzoraSupabase;
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const loginPanel=document.getElementById("admin-login"),adminContent=document.getElementById("admin-content");
const loginForm=document.getElementById("admin-login-form"),loginMessage=document.getElementById("login-message");
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
let products=[];let currentImages=[];let currentColorImages={};let activeOrderFilter="pending";
function showMessage(el,msg){el.textContent=msg;}
async function loadDomainHosting(){
 const message=document.getElementById("domain-hosting-message"),box=document.getElementById("cloudflare-domain-list");
 if(!message||!box)return;
 message.textContent="Domain ও Cloudflare status লোড হচ্ছে…";box.innerHTML='<p class="empty">Loading…</p>';
 const{data,error}=await db.functions.invoke("domain-hosting",{method:"GET"});
 if(error){message.textContent="Domain তথ্য লোড হয়নি: "+error.message;box.innerHTML='<p class="empty">Secure domain service চেক করুন।</p>';return;}
 if(data?.error){message.textContent=data.error;box.innerHTML='<p class="empty">Domain list পাওয়া যায়নি।</p>';return;}
 const domains=Array.isArray(data?.domains)?data.domains:[];
 const records=Array.isArray(data?.registry)?data.registry:[];
 const recordByDomain=Object.fromEntries(records.map(x=>[x.domain,x]));
 message.textContent=domains.length+"টি domain Cloudflare Pages-এ পাওয়া গেছে।";
 box.innerHTML=domains.length?domains.map(d=>{
  const rec=recordByDomain[d.name]||{},provider=rec.registrar_provider||"আগে যোগ করা / অজানা";
  const ns=Array.isArray(rec.cloudflare_nameservers)?rec.cloudflare_nameservers:[];
  const dnsStatus=rec.dns_status==="active"?"DNS Active":rec.dns_status==="pending_nameserver"?"Nameserver Pending":rec.dns_status||"Not configured";
  return '<div class="domain-row"><div><strong>'+esc(d.name||"Unknown domain")+'</strong><small>Registrar: '+esc(provider)+' · Hosting: Cloudflare Pages</small><small>Cloudflare: '+esc(d.status||"Pending")+' · '+esc(dnsStatus)+'</small>'+(ns.length?'<small>Nameserver: '+ns.map(esc).join(", ")+'</small>':'')+'</div><span>'+esc(d.status||"Pending")+'</span></div>';
 }).join(""):'<p class="empty">এখনো কোনো custom domain পাওয়া যায়নি।</p>';
}
document.getElementById("refresh-domains-btn")?.addEventListener("click",loadDomainHosting);
document.getElementById("add-domain-btn")?.addEventListener("click",async()=>{
 const input=document.getElementById("new-domain-name"),button=document.getElementById("add-domain-btn"),message=document.getElementById("domain-hosting-message");
 const domain=String(input?.value||"").trim().toLowerCase();
 const registrarProvider=document.getElementById("domain-registrar")?.value||"Other";
 if(!domain){message.textContent="আগে একটি domain লিখুন।";return;}
 button.disabled=true;message.textContent="Cloudflare Zone, DNS ও Pages Hosting সেটআপ হচ্ছে…";
 const{data,error}=await db.functions.invoke("domain-hosting",{body:{domain,registrarProvider}});
 button.disabled=false;
 if(error){message.textContent="Domain যোগ করা যায়নি: "+error.message;return;}
 if(data?.error){message.textContent=data.error;return;}
 message.textContent=data?.message||"Domain request পাঠানো হয়েছে।";
 input.value="";await loadDomainHosting();
});

function resetForm(){form.reset();form.elements.id.value="";form.hidden=true;currentImages=[];currentColorImages={};document.getElementById("photo-preview").innerHTML="";document.getElementById("color-image-fields").innerHTML="";showMessage(document.getElementById("form-message"),"");}
function rowToProduct(p){return{id:p.id,name:p.name,category:p.cat||"Men",price:p.price,sale_price:p.old_price||"",description:p.descr||"",sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],color_images:p.color_images&&typeof p.color_images==="object"?p.color_images:{},stock_quantity:Number(p.stock_quantity||0),image:p.img||"",images:Array.isArray(p.images)&&p.images.length?p.images:(p.img?[p.img]:[])};}
async function checkAdmin(session){if(!session){loginPanel.hidden=false;adminContent.hidden=true;return;}const{data,error}=await db.from("profiles").select("id,role").eq("id",session.user.id).maybeSingle();if(error){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile check failed: "+error.message);return;}if(!data){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"No profile row found for logged-in UID: "+session.user.id);return;}if(data.role!=="admin"){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile found, but role is: "+String(data.role)+". Expected admin.");return;}loginPanel.hidden=true;adminContent.hidden=false;await loadProducts();await loadOrders();await loadDomainHosting();await loadVisitorAnalytics();}

function analyticsTime(value){return value?new Date(value).toLocaleTimeString("bn-BD",{hour:"2-digit",minute:"2-digit"}):"";}
async function loadVisitorAnalytics(){
 const liveBox=document.getElementById("live-visitors-list"),activityBox=document.getElementById("visitor-activity-list");
 if(!liveBox||!activityBox)return;
 const now=new Date(),today=new Date(now);today.setHours(0,0,0,0);
 const since=today.toISOString();
 const [liveRes,eventRes]=await Promise.all([
  db.from("store_live_visitors").select("visitor_id,page_path,page_title,source,device,country,last_seen_at,expires_at").gt("expires_at",now.toISOString()).order("last_seen_at",{ascending:false}).limit(100),
  db.from("store_visitor_events").select("visitor_id,event_type,page_path,product_name,source,device,country,created_at").gte("created_at",since).order("created_at",{ascending:false}).limit(200)
 ]);
 if(liveRes.error||eventRes.error){liveBox.innerHTML='<p class="empty">Analytics load হয়নি: '+esc((liveRes.error||eventRes.error).message)+'</p>';return;}
 const live=liveRes.data||[],events=eventRes.data||[];
 const uniqueToday=new Set(events.map(x=>x.visitor_id));
 document.getElementById("live-visitors-count").textContent=live.length.toLocaleString("bn-BD");
 document.getElementById("today-visitors-count").textContent=uniqueToday.size.toLocaleString("bn-BD");
 document.getElementById("today-pageviews-count").textContent=events.filter(x=>x.event_type==="page_view").length.toLocaleString("bn-BD");
 document.getElementById("today-cart-count").textContent=events.filter(x=>x.event_type==="add_to_cart").length.toLocaleString("bn-BD");
 document.getElementById("today-checkout-count").textContent=events.filter(x=>x.event_type==="checkout_start").length.toLocaleString("bn-BD");
 liveBox.innerHTML=live.length?live.map(v=>'<article class="analytics-row"><strong>'+esc(v.page_title||v.page_path||"Page")+'</strong><small>'+esc(v.source||"direct")+' · '+esc(v.device||"unknown")+(v.country?' · '+esc(v.country):'')+'</small><small>সর্বশেষ: '+analyticsTime(v.last_seen_at)+'</small></article>').join(""):'<p class="empty">এই মুহূর্তে কোনো ভিজিটর নেই।</p>';
 const labels={page_view:"পেজ দেখেছে",product_view:"প্রোডাক্ট দেখেছে",add_to_cart:"কার্টে যোগ করেছে",checkout_start:"চেকআউট শুরু",purchase:"অর্ডার সম্পন্ন"};
 activityBox.innerHTML=events.slice(0,25).length?events.slice(0,25).map(v=>'<article class="analytics-row"><strong>'+esc(labels[v.event_type]||v.event_type)+(v.product_name?' · '+esc(v.product_name):'')+'</strong><small>'+esc(v.page_path||"")+' · '+esc(v.source||"direct")+' · '+esc(v.device||"unknown")+'</small><small>'+analyticsTime(v.created_at)+'</small></article>').join(""):'<p class="empty">আজকের কোনো কার্যক্রম নেই।</p>';
 document.getElementById("analytics-updated").textContent="সর্বশেষ আপডেট: "+now.toLocaleTimeString("bn-BD");
}
document.getElementById("refresh-analytics")?.addEventListener("click",loadVisitorAnalytics);

async function loadProducts(){const{data,error}=await db.from("products").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,is_active,stock_quantity").order("created_at",{ascending:false});if(error){showMessage(document.getElementById("form-message"),"Could not load products: "+error.message);return;}products=(data||[]).map(rowToProduct);document.getElementById("product-count").textContent=products.length;document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+Number(p.stock_quantity??0),0).toLocaleString("en-BD");list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+p.name+'</strong><small>'+p.category+' · '+money(p.price)+(p.sale_price?' · Old price '+money(p.sale_price):'')+' · Stock '+Number(p.stock_quantity??0)+(Number(p.stock_quantity??0)<=0?' · OUT OF STOCK':'')+'</small></div><div class="row-actions"><button data-stock-in="'+p.id+'">Stock In</button><button data-stock-out="'+p.id+'">Stock Out</button><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';}
function esc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
async function loadOrders(){
 const box=document.getElementById("orders-list");
 box.innerHTML='<p class="empty">Loading orders…</p>';
 const{data,error}=await db.from("orders").select("id,order_no,status,customer_name,phone,address,district,items,total,total_amount,created_at,coupon_code,discount_amount,payment_method").order("created_at",{ascending:false});
 if(error){box.innerHTML='<p class="empty">অর্ডার লোড করা যায়নি: '+esc(error.message)+'</p>';return;}
 const orders=data||[];
 const filterHost=document.getElementById("order-filters")||document.createElement("div");
 filterHost.id="order-filters";filterHost.className="order-filters";
 if(!filterHost.isConnected)box.parentNode.insertBefore(filterHost,box);
 const filterDefs=[["pending","নতুন"],["confirmed","কনফার্ম"],["shipped","শিপড"],["delivered","ডেলিভারড"],["cancelled","ক্যান্সেল"],["all","সব অর্ডার"]];
 const counts=Object.fromEntries(filterDefs.map(([key])=>[key,key==="all"?orders.length:orders.filter(o=>String(o.status||"pending").toLowerCase()===key).length]));
 filterHost.innerHTML=filterDefs.map(([key,label])=>'<button type="button" class="order-filter '+(activeOrderFilter===key?"active":"")+'" data-order-filter="'+key+'">'+label+' <span>'+counts[key]+'</span></button>').join("")+'<button type="button" class="order-filter order-refresh" data-refresh-orders>↻ রিফ্রেশ</button>';
 document.getElementById("order-count").textContent=orders.length;
 document.getElementById("revenue-total").textContent=money(orders.filter(o=>!["cancelled","Cancelled"].includes(String(o.status))).reduce((n,o)=>n+Number(o.total??o.total_amount??0),0));
 const ids=[...new Set(orders.flatMap(o=>(Array.isArray(o.items)?o.items:[]).map(i=>Number(i.product_id)).filter(Boolean)))];
 let imageById={};
 if(ids.length){const{data:ps}=await db.from("products").select("id,img").in("id",ids);(ps||[]).forEach(p=>imageById[p.id]=p.img);}
 const statusName=s=>({pending:"অপেক্ষমাণ",Pending:"অপেক্ষমাণ",confirmed:"কনফার্ম",shipped:"শিপড",delivered:"ডেলিভারড",cancelled:"ক্যান্সেল"}[s]||s||"অজানা");
 const visibleOrders=activeOrderFilter==="all"?orders:orders.filter(o=>String(o.status||"pending").toLowerCase()===activeOrderFilter);
 box.innerHTML=visibleOrders.length?visibleOrders.map(o=>{
  const items=Array.isArray(o.items)?o.items:[];
  const deliveryMatch=String(o.address||"").match(/ডেলিভারি চার্জ:\s*৳?\s*(\d+)/);
  const delivery=deliveryMatch?Number(deliveryMatch[1]):0;
  const discount=Number(o.discount_amount||0);
  const total=Number(o.total??o.total_amount??0);
  const subtotal=Math.max(0,total-delivery+discount);
  const created=o.created_at?new Date(o.created_at).toLocaleString("bn-BD",{dateStyle:"medium",timeStyle:"short"}):"";
  const status=String(o.status||"pending").toLowerCase();
  const itemHtml=items.map(i=>{
   const qty=Number(i.quantity||1),price=Number(i.price||0);
   const name=i.product_name||i.name||"প্রোডাক্ট";
   const detail=[i.color?"কালার: "+i.color:"",i.size?"সাইজ: "+i.size:""].filter(Boolean).join(" · ");
   const img=imageById[i.product_id]||"";
   return '<div class="order-product">'+(img?'<img src="'+esc(img)+'" alt="">':'<div class="order-no-image">F</div>')+'<div class="order-product-info"><strong>'+esc(name)+'</strong><small>'+esc(detail||"বিস্তারিত নেই")+' · '+qty+' পিস</small></div><b>'+money(price*qty)+'</b></div>';
  }).join("");
  const address=[o.district||"",o.address||""].filter(Boolean).join(" · ");
  const action=(s,label,cls)=>'<button type="button" class="order-action '+cls+'" data-order-status="'+o.id+'" data-next-status="'+s+'" '+((status===s||status==="cancelled"||status==="delivered")?"disabled":"")+'>'+label+'</button>';
  const rawPhone=String(o.phone||"");
  const digits=rawPhone.replace(/\\D/g,"");
  const waPhone=digits.startsWith("00")?digits.slice(2):digits.startsWith("0")?"88"+digits:digits;
  const phoneLink=rawPhone?'<a class="contact-action call" href="tel:'+esc(rawPhone)+'">☎ কল</a>':"";
  const smsBody=(o.customer_name||"গ্রাহক")+" সাহেব/ম্যাডাম, আপনার Fabzora অর্ডার #"+(o.order_no||o.id)+" কনফার্ম করা হয়েছে। অর্ডারের মোট মূল্য "+money(total)+". ধন্যবাদ — Fabzora";
  const messageLink=rawPhone?'<a class="contact-action message" href="sms:'+esc(rawPhone)+'?body='+encodeURIComponent(smsBody)+'">✉ SMS</a>':"";
  return '<article class="order-card"><div class="order-card-head"><div><strong class="order-number">'+esc(o.order_no||("Order #"+o.id))+'</strong><small>'+esc(created)+'</small></div><span class="order-status status-'+esc(status)+'">'+esc(statusName(status))+'</span></div><div class="order-customer"><div><small>কাস্টমার</small><strong>'+esc(o.customer_name||"নাম নেই")+'</strong><small>'+esc(rawPhone||"ফোন নেই")+'</small></div><div class="contact-actions">'+phoneLink+messageLink+'</div></div><p class="order-address"><b>ঠিকানা:</b> '+esc(address||"ঠিকানা দেওয়া হয়নি")+'</p><div class="order-items">'+(itemHtml||'<small>প্রোডাক্ট তথ্য পাওয়া যায়নি</small>')+'</div><div class="order-total-lines"><span>প্রোডাক্ট মূল্য</span><b>'+money(subtotal)+'</b><span>ডেলিভারি চার্জ</span><b>'+money(delivery)+'</b>'+(discount?'<span>ডিসকাউন্ট</span><b>−'+money(discount)+'</b>':'')+'<span class="grand-label">সর্বমোট · '+esc(o.payment_method||"COD")+'</span><strong class="grand-total">'+money(total)+'</strong></div><div class="order-actions">'+action("confirmed","✓ কনফার্ম","confirm")+action("shipped","শিপড","ship")+action("delivered","ডেলিভারড","deliver")+action("cancelled","✕ ক্যান্সেল","cancel")+'</div></article>';
 }).join(""):(orders.length?'<p class="empty">এই ক্যাটাগরিতে কোনো অর্ডার নেই।</p>':'<p class="empty">এখনো কোনো কাস্টমার অর্ডার নেই।</p>');
}

// Customer courier history: searches Fabzora's own order records by phone number.
async function searchCustomerCourierHistory(phone){
 const message=document.getElementById("courier-history-message");
 const results=document.getElementById("courier-history-results");
 const digits=String(phone||"").replace(/\\D/g,"");
 if(digits.length<10){message.textContent="সঠিক ফোন নম্বর লিখুন (কমপক্ষে ১০ ডিজিট)।";results.innerHTML="";return;}
 const suffix=digits.slice(-10);
 message.textContent="অর্ডার হিস্ট্রি খোঁজা হচ্ছে…";results.innerHTML="";
 const{data,error}=await db.from("orders").select("id,order_no,status,customer_name,phone,address,district,total,total_amount,created_at,courier,tracking_id,tracking_url").ilike("phone","%"+suffix+"%").order("created_at",{ascending:false}).limit(100);
 if(error){message.textContent="History load হয়নি: "+error.message;return;}
 const rows=data||[];
 if(!rows.length){message.textContent="এই নম্বরে FABZORA-র কোনো অর্ডার পাওয়া যায়নি।";results.innerHTML="";return;}
 const status=s=>({pending:"অপেক্ষমাণ",confirmed:"কনফার্ম",shipped:"শিপড",delivered:"ডেলিভারড",cancelled:"ক্যান্সেল",returned:"রিটার্ন"}[String(s||"").toLowerCase()]||s||"অজানা");
 const norm=s=>String(s||"").toLowerCase();
 const delivered=rows.filter(o=>norm(o.status)==="delivered").length;
 const returned=rows.filter(o=>["returned","return","cancelled","canceled"].includes(norm(o.status))).length;
 const providers=["Pathao","Steadfast","Carrybee"];
 const providerCount=Object.fromEntries(providers.map(p=>[p,rows.filter(o=>norm(o.courier)===norm(p)).length]));
 const success=Math.round(delivered/rows.length*100);
 message.textContent=rows.length+"টি FABZORA অর্ডার পাওয়া গেছে।";
 results.innerHTML='<div class="courier-history-stats"><article><small>Total Orders</small><strong>'+rows.length+'</strong></article><article><small>Delivered</small><strong>'+delivered+'</strong></article><article><small>Returned / Cancelled</small><strong>'+returned+'</strong></article><article><small>Delivery Success</small><strong>'+success+'%</strong></article></div>'+
 '<div class="courier-provider-counts">'+providers.map(p=>'<span>'+p+' <b>'+providerCount[p]+'</b></span>').join("")+'</div>'+
 '<div class="courier-history-list">'+rows.map(o=>{
 const provider=providers.find(p=>norm(p)===norm(o.courier))||o.courier||"কুরিয়ার নির্ধারিত নয়";
 const tracking=o.tracking_url?'<a href="'+esc(o.tracking_url)+'" target="_blank" rel="noopener noreferrer">Tracking ↗</a>':"";
 return '<article class="courier-history-order"><div><strong>'+esc(o.order_no||("Order #"+o.id))+'</strong><span class="order-status status-'+esc(norm(o.status))+'">'+esc(status(o.status))+'</span></div><small>'+esc(o.created_at?new Date(o.created_at).toLocaleString("bn-BD",{dateStyle:"medium",timeStyle:"short"}):"")+'</small><p>'+esc(provider)+' · '+esc(o.tracking_id||"Tracking ID নেই")+' '+tracking+'</p><b>'+money(o.total??o.total_amount??0)+'</b></article>';
 }).join("")+'</div><p class="courier-history-note">এই রিপোর্ট FABZORA-র নিজস্ব অর্ডার ডেটা থেকে তৈরি। অন্য মার্চেন্টের Pathao, Steadfast বা Carrybee পার্সেল এতে অন্তর্ভুক্ত নয়।</p>';
}
document.getElementById("courier-history-form")?.addEventListener("submit",e=>{e.preventDefault();searchCustomerCourierHistory(document.getElementById("courier-history-phone").value);});
\nloginForm.addEventListener("submit",async e=>{e.preventDefault();const button=loginForm.querySelector("button[type=submit]");button.disabled=true;showMessage(loginMessage,"Signing in…");const fd=new FormData(loginForm);const{data,error}=await db.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});button.disabled=false;if(error){showMessage(loginMessage,"Login failed. Check your email and password.");return;}await checkAdmin(data.session);});
document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();loginPanel.hidden=false;adminContent.hidden=true;});
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";currentColorImages={};renderColorImageFields();});
document.getElementById("cancel-edit").addEventListener("click",resetForm);
function renderColorImageFields(){const box=document.getElementById("color-image-fields");if(!box)return;const colors=String(form.elements.colors.value||"").split(",").map(x=>x.trim()).filter(Boolean);box.innerHTML="";if(!colors.length){const hint=document.createElement("p");hint.className="upload-hint";hint.textContent="উপরে Available colours ঘরে কালারের নাম লিখুন।";box.appendChild(hint);return;}colors.forEach(color=>{const row=document.createElement("div");row.className="color-image-row";const title=document.createElement("strong");title.className="color-image-title";title.textContent=color;const input=document.createElement("input");input.type="file";input.accept="image/*";input.dataset.colorImage=color;input.className="color-image-input";input.hidden=true;const choose=document.createElement("button");choose.type="button";choose.className="secondary color-image-choose";choose.textContent="ছবি আপলোড করুন";choose.addEventListener("click",()=>input.click());const preview=document.createElement("img");preview.alt=color+" image preview";preview.hidden=true;const existing=currentColorImages[color];if(existing){preview.src=existing;preview.hidden=false;choose.textContent="ছবি পরিবর্তন করুন";}input.addEventListener("change",()=>{const file=input.files?.[0];if(file){preview.src=URL.createObjectURL(file);preview.hidden=false;choose.textContent="ছবি পরিবর্তন করুন";}});row.append(title,choose,input,preview);box.appendChild(row);});}
form.elements.colors.addEventListener("input",renderColorImageFields);
form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;const d=Object.fromEntries(new FormData(form));const selected=Array.from(form.elements.photos.files||[]);if(selected.length>5){button.disabled=false;showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");return;}let gallery=currentImages.slice();if(selected.length){gallery=[];for(let i=0;i<selected.length;i++){const photo=selected[i];if(!photo.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"All selected files must be images.");return;}const safeName=photo.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-"+i+"-"+safeName;const{error:uploadError}=await db.storage.from("product-images").upload(filePath,photo,{upsert:false,contentType:photo.type});if(uploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Photo upload failed: "+uploadError.message);return;}gallery.push(db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl);}}const pasted=String(d.image||"").trim();if(!gallery.length&&pasted)gallery=[pasted];if(pasted&&selected.length===0&&gallery.length===0)gallery=[pasted];if(!gallery.length){button.disabled=false;showMessage(document.getElementById("form-message"),"Choose up to 5 photos or enter a main image URL.");return;}const colors=String(d.colors||"").split(",").map(x=>x.trim()).filter(Boolean);
const colorImages={...currentColorImages};
for(const color of colors){const input=form.querySelector('[data-color-image="'+CSS.escape(color)+'"]');const file=input?.files?.[0];if(file){if(!file.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"Colour image must be an image file.");return;}const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const path=Date.now()+"-color-"+Math.random().toString(36).slice(2)+"-"+safeName;const{error:upErr}=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(upErr){button.disabled=false;showMessage(document.getElementById("form-message"),"Colour image upload failed: "+upErr.message);return;}colorImages[color]=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;}}
const payload={name:d.name.trim(),cat:d.category,price:Number(d.price),old_price:Number(d.sale_price||0)||null,descr:d.description.trim()||null,img:gallery[0],images:gallery,sizes:String(d.sizes||"").split(",").map(x=>x.trim()).filter(Boolean),colors,color_images:Object.fromEntries(Object.entries(colorImages).filter(([k])=>colors.includes(k))),stock_quantity:Math.max(0,Number(d.stock_quantity??0)),is_active:true,sold_out:Number(d.stock_quantity??0)<=0?["*"]:[]};let result;if(d.id)result=await db.from("products").update(payload).eq("id",Number(d.id));else result=await db.from("products").insert(payload);button.disabled=false;if(result.error){showMessage(document.getElementById("form-message"),"Save failed: "+result.error.message);return;}showMessage(document.getElementById("form-message"),"Product saved with "+gallery.length+" photo(s).");await loadProducts();resetForm();});
document.getElementById("choose-photos").addEventListener("click",()=>{form.elements.photos.click();});
form.elements.photos.addEventListener("change",()=>{const files=Array.from(form.elements.photos.files||[]),preview=document.getElementById("photo-preview");preview.innerHTML="";document.getElementById("photo-count").textContent=files.length?files.length+" photo(s) selected":"No photos selected";if(files.length>5){showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");form.elements.photos.value="";return;}showMessage(document.getElementById("form-message"),"");files.forEach(file=>{const img=document.createElement("img");img.alt="Selected product photo";img.src=URL.createObjectURL(file);preview.appendChild(img);});});
list.addEventListener("click",async e=>{const stockIn=e.target.closest("[data-stock-in]"),stockOut=e.target.closest("[data-stock-out]");if(stockIn||stockOut){const id=Number((stockIn||stockOut).dataset.stockIn||(stockOut&&stockOut.dataset.stockOut));const p=products.find(x=>x.id===id);if(!p)return;const current=Number(p.stock_quantity??0);const label=stockIn?"Stock In — কতটি যোগ করবেন?":"Stock Out — কতটি বাদ দেবেন?";const raw=prompt(label,stockIn?"1":"1");if(raw===null)return;const amount=Number(raw);if(!Number.isSafeInteger(amount)||amount<1){alert("১ বা তার বেশি পূর্ণ সংখ্যা লিখুন।");return;}if(stockOut&&amount>current){alert("বর্তমান স্টকের চেয়ে বেশি বাদ দেওয়া যাবে না।");return;}const next=stockIn?current+amount:current-amount;const{error}=await db.from("products").update({stock_quantity:next,sold_out:next<=0?["*"]:[]}).eq("id",id);if(error){alert("Stock update failed: "+error.message);return;}await loadProducts();return;}const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(!p)return;for(const[k,v]of Object.entries({id:p.id,name:p.name,category:p.category,price:p.price,sale_price:p.sale_price,description:p.description,sizes:p.sizes.join(", "),colors:p.colors.join(", "),stock_quantity:p.stock_quantity,image:p.image}))if(form.elements[k])form.elements[k].value=v??"";currentImages=p.images.slice();currentColorImages={...p.color_images};form.elements.photos.value="";renderColorImageFields();document.getElementById("photo-preview").innerHTML=currentImages.map(src=>'<img src="'+src+'" alt="Current product photo">').join("");form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product?")){const{error}=await db.from("products").delete().eq("id",Number(del.dataset.delete));if(error){alert("Delete failed: "+error.message);return;}await loadProducts();}});
 document.getElementById("orders-list").parentNode.addEventListener("click",e=>{const refresh=e.target.closest("[data-refresh-orders]");if(refresh){refresh.disabled=true;refresh.textContent="রিফ্রেশ হচ্ছে…";loadOrders().finally(()=>{refresh.disabled=false;refresh.textContent="↻ রিফ্রেশ";});return;}const b=e.target.closest("[data-order-filter]");if(!b)return;activeOrderFilter=b.dataset.orderFilter;loadOrders();});
document.getElementById("orders-list").addEventListener("click",async e=>{const b=e.target.closest("[data-order-status]");if(!b||b.disabled)return;const id=Number(b.dataset.orderStatus),status=b.dataset.nextStatus;if(status==="cancelled"&&!confirm("এই অর্ডারটি ক্যান্সেল করবেন?"))return;b.disabled=true;const{error}=await db.from("orders").update({status}).eq("id",id);if(error){alert("স্ট্যাটাস পরিবর্তন হয়নি: "+error.message);await loadOrders();return;}activeOrderFilter=status;await loadOrders();});
(async()=>{if(!db){showMessage(loginMessage,"Database client failed to load. Refresh this page.");return;}const{data}=await db.auth.getSession();await checkAdmin(data.session);db.auth.onAuthStateChange((_event,session)=>{checkAdmin(session);});window.setInterval(()=>{if(!adminContent.hidden)loadVisitorAnalytics();},15000);})();