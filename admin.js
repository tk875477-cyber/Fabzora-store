const db=window.fabzoraSupabase;
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const loginPanel=document.getElementById("admin-login"),adminContent=document.getElementById("admin-content");
const loginForm=document.getElementById("admin-login-form"),loginMessage=document.getElementById("login-message");
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
let products=[];let currentImages=[];let currentColorImages={};let currentSizeGuideImage="";let activeOrderFilter="all";
let categoryGuideRows=[];let currentCategoryGuideImage="";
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

function resetForm(){form.reset();form.elements.id.value="";form.hidden=true;currentImages=[];currentColorImages={};currentSizeGuideImage="";document.getElementById("photo-preview").innerHTML="";document.getElementById("size-guide-preview").innerHTML="";document.getElementById("size-guide-file").value="";document.getElementById("remove-size-guide").hidden=true;form.elements.size_guide_type.value="";document.getElementById("size-guide-status").textContent="ছবি না দিলে Website-এ Size Guide অপশন দেখাবে না।";document.getElementById("color-image-fields").innerHTML="";showMessage(document.getElementById("form-message"),"");}
function rowToProduct(p){return{id:p.id,name:p.name,category:p.cat||"Men",price:p.price,sale_price:p.old_price||"",description:p.descr||"",sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],color_images:p.color_images&&typeof p.color_images==="object"?p.color_images:{},stock_quantity:Number(p.stock_quantity||0),image:p.img||"",images:Array.isArray(p.images)&&p.images.length?p.images:(p.img?[p.img]:[]),size_guide_image:p.size_guide_image||"",size_guide_type:p.size_guide_type||""};}

async function loadCategoryGuides(){
 const select=document.getElementById("category-guide-select");if(!select)return;
 const message=document.getElementById("category-guide-message");
 const{data,error}=await db.from("categories").select("id,name,slug,size_guide_image,size_guide_type").order("name",{ascending:true});
 if(error){message.textContent="Category load হয়নি: "+error.message;return;}
 categoryGuideRows=data||[];
 select.innerHTML='<option value="">ক্যাটাগরি নির্বাচন করুন</option>'+categoryGuideRows.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join("");
 renderSelectedCategoryGuide();
}
function renderSelectedCategoryGuide(){
 const id=document.getElementById("category-guide-select")?.value;
 const category=categoryGuideRows.find(c=>String(c.id)===String(id));
 const type=document.getElementById("category-guide-type"),preview=document.getElementById("category-guide-preview"),remove=document.getElementById("category-guide-remove"),file=document.getElementById("category-guide-file"),msg=document.getElementById("category-guide-message");
 currentCategoryGuideImage=category?.size_guide_image||"";
 if(type)type.value=category?.size_guide_type||"";
 if(file)file.value="";
 if(preview)preview.innerHTML=currentCategoryGuideImage?'<img src="'+esc(currentCategoryGuideImage)+'" alt="Category Size Guide">':"";
 if(remove)remove.hidden=!currentCategoryGuideImage;
 if(msg)msg.textContent=category?(currentCategoryGuideImage?"বর্তমান Category Size Guide যুক্ত আছে।":"এই ক্যাটাগরিতে এখনো Size Guide নেই।"):"প্রথমে ক্যাটাগরি নির্বাচন করুন।";
}
document.getElementById("category-guide-select")?.addEventListener("change",renderSelectedCategoryGuide);
document.getElementById("category-guide-file")?.addEventListener("change",e=>{
 const file=e.target.files?.[0],preview=document.getElementById("category-guide-preview"),msg=document.getElementById("category-guide-message");
 if(!file){preview.innerHTML=currentCategoryGuideImage?'<img src="'+esc(currentCategoryGuideImage)+'" alt="Category Size Guide">':"";return;}
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){e.target.value="";msg.textContent="JPG, PNG বা WebP ছবি দিন; সর্বোচ্চ 5 MB।";return;}
 preview.innerHTML="";const img=document.createElement("img");img.src=URL.createObjectURL(file);img.alt="New Category Size Guide";preview.appendChild(img);msg.textContent=file.name+" · "+(file.size/1024/1024).toFixed(2)+" MB";
});
document.getElementById("category-guide-save")?.addEventListener("click",async()=>{
 const id=document.getElementById("category-guide-select").value,category=categoryGuideRows.find(c=>String(c.id)===String(id)),file=document.getElementById("category-guide-file").files?.[0],type=document.getElementById("category-guide-type").value,button=document.getElementById("category-guide-save"),msg=document.getElementById("category-guide-message");
 if(!category){msg.textContent="আগে ক্যাটাগরি নির্বাচন করুন।";return;}
 if(!file&&!currentCategoryGuideImage){msg.textContent="আগে Size Guide ছবি নির্বাচন করুন।";return;}
 if(!type){msg.textContent="Chart Type নির্বাচন করুন।";return;}
 button.disabled=true;msg.textContent="ছবি আপলোড হচ্ছে…";
 let image=currentCategoryGuideImage;
 if(file){
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg",path="category-size-guides/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
  const{error:uploadError}=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});
  if(uploadError){button.disabled=false;msg.textContent="Upload ব্যর্থ: "+uploadError.message;return;}
  image=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
 }
 const{error}=await db.from("categories").update({size_guide_image:image,size_guide_type:type}).eq("id",category.id);
 button.disabled=false;
 if(error){msg.textContent="Save হয়নি: "+error.message;return;}
 category.size_guide_image=image;category.size_guide_type=type;currentCategoryGuideImage=image;document.getElementById("category-guide-file").value="";
 renderSelectedCategoryGuide();msg.textContent="সফল! "+category.name+" Category Size Guide সংরক্ষিত হয়েছে।";
});
document.getElementById("category-guide-remove")?.addEventListener("click",async()=>{
 const id=document.getElementById("category-guide-select").value,category=categoryGuideRows.find(c=>String(c.id)===String(id)),button=document.getElementById("category-guide-remove"),msg=document.getElementById("category-guide-message");
 if(!category||!currentCategoryGuideImage)return;
 if(!confirm(category.name+" Category Size Guide সরাবেন?"))return;
 button.disabled=true;const{error}=await db.from("categories").update({size_guide_image:null,size_guide_type:null}).eq("id",category.id);button.disabled=false;
 if(error){msg.textContent="Remove হয়নি: "+error.message;return;}
 category.size_guide_image=null;category.size_guide_type=null;currentCategoryGuideImage="";renderSelectedCategoryGuide();msg.textContent="Category Size Guide সরানো হয়েছে।";
});

async function loadHomepageBanner(){
 const img=document.getElementById("banner-current-image"),empty=document.getElementById("banner-current-empty"),msg=document.getElementById("banner-message"),del=document.getElementById("banner-delete-btn");
 if(!img)return;
 const{data,error}=await db.from("storefront_settings").select("value").eq("key","cover_image_url").maybeSingle();
 if(error){msg.textContent="Banner তথ্য লোড হয়নি: "+error.message;return;}
 if(data?.value){img.src=data.value;img.hidden=false;empty.hidden=true;del.hidden=false;}
 else{img.removeAttribute("src");img.hidden=true;empty.hidden=false;del.hidden=true;}
}
document.getElementById("banner-file")?.addEventListener("change",e=>{
 const file=e.target.files?.[0],preview=document.getElementById("banner-preview-image"),msg=document.getElementById("banner-message");
 if(!file){preview.hidden=true;return;}
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)){e.target.value="";msg.textContent="শুধু JPG, PNG বা WebP ছবি নির্বাচন করুন।";return;}
 if(file.size>5*1024*1024){e.target.value="";preview.hidden=true;msg.textContent="ছবির সাইজ 5 MB-এর বেশি। ছোট ছবি নির্বাচন করুন।";return;}
 preview.src=URL.createObjectURL(file);preview.hidden=false;msg.textContent=file.name+" · "+(file.size/1024/1024).toFixed(2)+" MB";
});
document.getElementById("banner-upload-btn")?.addEventListener("click",async()=>{
 const input=document.getElementById("banner-file"),file=input.files?.[0],button=document.getElementById("banner-upload-btn"),msg=document.getElementById("banner-message");
 if(!file){msg.textContent="আগে Gallery থেকে একটি Banner ছবি নির্বাচন করুন।";return;}
 button.disabled=true;msg.textContent="ছবি Upload হচ্ছে…";
 const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
 const path="homepage/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;
 const{error:uploadError}=await db.storage.from("fabzora-banners").upload(path,file,{upsert:false,contentType:file.type});
 if(uploadError){button.disabled=false;msg.textContent="Upload ব্যর্থ: "+uploadError.message;return;}
 const url=db.storage.from("fabzora-banners").getPublicUrl(path).data.publicUrl;
 const dimensions=await new Promise(resolve=>{const image=new Image();image.onload=()=>resolve({width:image.naturalWidth,height:image.naturalHeight});image.onerror=()=>resolve({width:null,height:null});image.src=URL.createObjectURL(file);});
 const{error:settingError}=await db.from("storefront_settings").upsert({key:"cover_image_url",value:url},{onConflict:"key"});
 if(settingError){await db.storage.from("fabzora-banners").remove([path]);button.disabled=false;msg.textContent="Banner setting save হয়নি: "+settingError.message;return;}
 const{data:old}=await db.from("banner_settings").select("id,image_path").order("id",{ascending:false}).limit(1).maybeSingle();
 const bannerRow={image_url:url,image_path:path,original_width:dimensions.width,original_height:dimensions.height,updated_at:new Date().toISOString()};
 const saved=old?.id?await db.from("banner_settings").update(bannerRow).eq("id",old.id):await db.from("banner_settings").insert(bannerRow);
 if(saved.error){button.disabled=false;msg.textContent="Banner URL সেভ হয়েছে, কিন্তু image details সংরক্ষণ হয়নি: "+saved.error.message;await loadHomepageBanner();return;}
 const {error:publishError}=await db.from("banners").insert({title:"Admin Homepage Banner",image_url:url,link_url:null,is_active:true});
 if(publishError){button.disabled=false;msg.textContent="Website Banner publish হয়নি: "+publishError.message;return;}
 if(old?.image_path&&old.image_path!==path)await db.storage.from("fabzora-banners").remove([old.image_path]);
 button.disabled=false;input.value="";document.getElementById("banner-preview-image").hidden=true;
 msg.textContent="সফল! Homepage Banner আপলোড হয়েছে। Website refresh করলেই দেখা যাবে।";
 await loadHomepageBanner();
});
document.getElementById("banner-delete-btn")?.addEventListener("click",async()=>{
 const button=document.getElementById("banner-delete-btn"),msg=document.getElementById("banner-message");
 if(!confirm("Homepage banner সরিয়ে ফেলবেন?"))return;
 button.disabled=true;
 const{data:old}=await db.from("banner_settings").select("id,image_path").order("id",{ascending:false}).limit(1).maybeSingle();
 const{error}=await db.from("storefront_settings").delete().eq("key","cover_image_url");
 if(error){button.disabled=false;msg.textContent="Banner remove হয়নি: "+error.message;return;}
 if(old?.id)await db.from("banner_settings").delete().eq("id",old.id);
 const {error:bannerError}=await db.from("banners").delete().eq("id",1).eq("title","Admin Homepage Banner");
 if(bannerError){button.disabled=false;msg.textContent="Website Banner remove হয়নি: "+bannerError.message;return;}
 if(old?.image_path)await db.storage.from("fabzora-banners").remove([old.image_path]);
 button.disabled=false;msg.textContent="Homepage Banner সরানো হয়েছে।";await loadHomepageBanner();
});

async function checkAdmin(session){if(!session){loginPanel.hidden=false;adminContent.hidden=true;return;}const{data,error}=await db.from("profiles").select("id,role").eq("id",session.user.id).maybeSingle();if(error){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile check failed: "+error.message);return;}if(!data){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"No profile row found for logged-in UID: "+session.user.id);return;}if(data.role!=="admin"){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile found, but role is: "+String(data.role)+". Expected admin.");return;}loginPanel.hidden=true;adminContent.hidden=false;await loadProducts();await loadCategoryGuides();await loadOrders();setupOrderRealtime();await loadDomainHosting();await loadVisitorAnalytics();await loadHomepageBanner();}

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

async function loadProducts(){const{data,error}=await db.from("products").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,is_active,stock_quantity,size_guide_image,size_guide_type").order("created_at",{ascending:false});if(error){showMessage(document.getElementById("form-message"),"Could not load products: "+error.message);return;}products=(data||[]).map(rowToProduct);document.getElementById("product-count").textContent=products.length;document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+Number(p.stock_quantity??0),0).toLocaleString("en-BD");list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+p.name+'</strong><small>'+p.category+' · '+money(p.price)+(p.sale_price?' · Old price '+money(p.sale_price):'')+' · Stock '+Number(p.stock_quantity??0)+(Number(p.stock_quantity??0)<=0?' · OUT OF STOCK':'')+'</small></div><div class="row-actions"><button data-stock-in="'+p.id+'">Stock In</button><button data-stock-out="'+p.id+'">Stock Out</button><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';}
function esc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
let fabOrders=[];
let selectedFabOrder=null;
let orderRealtimeChannel=null;
let orderRefreshTimer=null;

const orderFilterDefs=[["all","All"],["pending","Pending"],["confirmed","Confirmed"],["shipped","Shipped"],["delivered","Delivered"],["cancelled","Cancelled"]];
function orderStatusLabel(status){return({pending:"Pending COD",confirmed:"Confirmed",shipped:"Shipped",delivered:"Delivered",cancelled:"Cancelled"})[String(status||"pending").toLowerCase()]||String(status||"Unknown");}
function orderTime(value){
 if(!value)return "";
 const d=new Date(value);if(isNaN(d))return "";
 const mins=Math.max(0,Math.floor((Date.now()-d.getTime())/60000));
 if(mins<1)return "Just now";if(mins<60)return mins+" min ago";
 if(mins<1440)return Math.floor(mins/60)+" hr ago";
 return Math.floor(mins/1440)+" day ago";
}
function orderDelivery(o){
 const text=String(o.address||"")+" "+String(o.district||"");
 const m=text.match(/(?:delivery charge|ডেলিভারি চার্জ)\\s*[:：-]?\\s*৳?\\s*(\\d+)/i);
 return m?Number(m[1]):0;
}
function orderAddressDisplay(o){
 const raw=String(o.address||"");
 const labeled=raw.match(/ঠিকানা\s*[:：]\s*([^;]+)/i);
 const thana=raw.match(/উপজেলা\s*\/\s*থানা\s*[:：]\s*([^;]+)/i);
 const place=(labeled?.[1]||"").trim();
 const area=(thana?.[1]||"").trim();
 const parts=[place||area,o.district].filter(Boolean);
 return [...new Set(parts)].join(", ");
}
function orderArea(o){
 const t=[o.address,o.district].filter(Boolean).join(" ").toLowerCase();
 if(/inside dhaka|ঢাকার ভিতরে|ঢাকার ভেতরে/.test(t))return "Inside Dhaka";
 if(/outside dhaka|ঢাকার বাইরে/.test(t))return "Outside Dhaka";
 if(/dhaka|ঢাকা/.test(t))return "Dhaka";
 return "Outside Dhaka";
}
function orderItems(o){return Array.isArray(o.items)?o.items:[];}
function orderSearchMatch(o,q){return !q||[o.order_no,o.id,o.customer_name,o.phone,o.address,o.district].some(v=>String(v||"").toLowerCase().includes(q));}
function orderProductImage(item){
 const p=products.find(x=>String(x.id)===String(item.product_id));
 return p?.image||"";
}
function renderOrderFilters(){
 const host=document.getElementById("order-filters");if(!host)return;
 host.innerHTML=orderFilterDefs.map(([key,label])=>{
  const count=key==="all"?fabOrders.length:fabOrders.filter(o=>String(o.status||"pending").toLowerCase()===key).length;
  return '<button type="button" class="order-filter '+(activeOrderFilter===key?"active":"")+'" data-order-filter="'+key+'">'+label+' <span>'+count+'</span></button>';
 }).join("");
 const pending=fabOrders.filter(o=>String(o.status||"pending").toLowerCase()==="pending").length;
 const panel=document.getElementById("orders-panel");if(panel)panel.dataset.pendingCount=String(pending);
}

function fraudSummary(order){
 const r=order.fraud_check_result||{},data=r.data||r.result?.data||r.result||{},summary=data.totalSummary||data.total_summary||r.totalSummary||{};
 let total=Number(summary.total??summary.total_parcel??0),success=Number(summary.success??summary.success_parcel??0),cancel=Number(summary.cancel??summary.cancelled_parcel??0);
 if(!total)for(const v of Object.values(data)){if(!v||typeof v!=="object")continue;total+=Number(v.total_parcel??v.total??0);success+=Number(v.success_parcel??v.success??0);cancel+=Number(v.cancelled_parcel??v.cancel??v.cancelled??0);}
 const ratio=Number(r.success_ratio??data.success_ratio??summary.success_ratio??summary.successRate??(total?success/total*100:NaN));
 return{total,success,cancel,ratio:Number.isFinite(ratio)?ratio:null,risk:String(order.fraud_risk_level||r.risk_verdict?.level||data.risk_verdict?.level||r.risk_level||r.riskLevel||"").toLowerCase()};
}
function fraudCardHtml(order){
 const s=fraudSummary(order),status=String(order.fraud_check_status||"not_checked").toLowerCase();
 const labels={completed:"Checked",not_checked:"Not checked",pending:"Checking…",failed:"Check failed",not_configured:"API not configured",needs_phone:"Phone needed"};
 const risks={safe:"Safe",low:"Low risk",medium:"Medium risk",high:"High risk",danger:"Danger"};
 const n=v=>Number(v||0).toLocaleString("en-BD");
 return '<section class="fraud-order-card"><div class="fraud-order-top"><strong>🛡 Courier Fraud Check</strong><span class="fraud-status fraud-'+esc(status)+'">'+esc(labels[status]||status)+'</span></div>'+
 '<div class="fraud-order-phone">Phone: '+esc(order.phone||"—")+'</div>'+
 '<div class="fraud-order-stats"><div><small>Total parcels</small><b>'+(s.total?n(s.total):"—")+'</b></div><div><small>Delivered</small><b>'+(s.total?n(s.success):"—")+'</b></div><div><small>Cancelled / Returned</small><b>'+(s.total?n(s.cancel):"—")+'</b></div><div><small>Success rate</small><b>'+(s.ratio===null?"—":s.ratio.toFixed(1)+"%")+'</b></div></div>'+
 '<div class="fraud-order-bottom"><span class="fraud-risk risk-'+esc(s.risk||"unknown")+'">Risk: '+esc(risks[s.risk]||"—")+'</span><button type="button" class="action fraud-check-button" data-order-action="fraud-check" data-id="'+esc(order.id)+'" '+(!order.phone?'disabled':'')+'>'+(status==="pending"?"Checking…":"↻ Check number")+'</button></div>'+
 (order.fraud_check_error?'<small class="fraud-error">'+esc(order.fraud_check_error)+'</small>':order.fraud_checked_at?'<small class="fraud-checked-at">Checked: '+esc(new Date(order.fraud_checked_at).toLocaleString("bn-BD"))+'</small>':'')+'</section>';
}

function renderOrders(){
 const box=document.getElementById("orders-list");if(!box)return;
 const q=String(document.getElementById("order-search")?.value||"").trim().toLowerCase();
 renderOrderFilters();
 const visible=fabOrders.filter(o=>(activeOrderFilter==="all"||String(o.status||"pending").toLowerCase()===activeOrderFilter)&&orderSearchMatch(o,q));
 document.getElementById("order-count").textContent=String(fabOrders.length);
 document.getElementById("revenue-total").textContent=money(fabOrders.filter(o=>String(o.status||"").toLowerCase()!=="cancelled").reduce((n,o)=>n+Number(o.total??o.total_amount??0),0));
 if(!visible.length){box.innerHTML='<div class="orders-empty"><strong>No orders found</strong><p>'+(fabOrders.length?"এই ফিল্টারে কোনো অর্ডার নেই।":"এখনো কোনো কাস্টমার অর্ডার নেই।")+'</p></div>';return;}
 const statusOptions=orderFilterDefs.filter(x=>x[0]!=="all");
 const desktopRows=visible.map(o=>{
  const status=String(o.status||"pending").toLowerCase(),items=orderItems(o);
  const total=Number(o.total??o.total_amount??0),phone=String(o.phone||""),area=orderArea(o);
  const itemText=items.map(i=>(i.product_name||i.name||"Product")+" × "+Number(i.quantity||1)+([i.color,i.size].filter(Boolean).length?" ("+[i.color,i.size].filter(Boolean).join(", ")+")":"")).join(" · ");
  const options=statusOptions.map(x=>'<option value="'+x[0]+'" '+(status===x[0]?"selected":"")+'>'+x[1]+'</option>').join("");
  const action=status==="pending"?'<button type="button" class="order-action confirm" data-order-action="confirm" data-id="'+esc(o.id)+'">Confirm</button>':status==="confirmed"&&!o.tracking_id?'<button type="button" class="order-action ship" data-order-action="send-pathao" data-id="'+esc(o.id)+'">Send to Pathao</button>':'';
  return '<tr><td><strong>#'+esc(o.order_no||("FBZ-"+o.id))+'</strong><small>'+esc(orderTime(o.created_at))+'</small></td>'+
   '<td><strong>'+esc(o.customer_name||"Customer")+'</strong><a href="tel:'+esc(phone)+'">'+esc(phone||"—")+'</a></td>'+
   '<td>'+esc(area)+'<small>'+esc(orderAddressDisplay(o)||o.district||"—")+'</small></td>'+
   '<td class="orders-table-items">'+esc(itemText||"—")+'</td>'+
   '<td><strong>'+money(total)+'</strong><small>'+esc(String(o.payment_method||"COD").toUpperCase())+' · '+esc(o.payment_status||"Unpaid")+'</small></td>'+
   '<td><select class="orders-table-status status-'+esc(status)+'" data-order-status="'+esc(o.id)+'" aria-label="Update order status">'+options+'</select></td>'+
   '<td class="orders-table-actions">'+action+'<a class="orders-call" href="tel:'+esc(phone)+'">Call</a><button type="button" class="order-action details" data-order-action="details" data-id="'+esc(o.id)+'">Details</button></td></tr>';
 }).join("");
 const mobileCards=visible.map(o=>{
  const status=String(o.status||"pending").toLowerCase(),items=orderItems(o);
  const total=Number(o.total??o.total_amount??0),delivery=orderDelivery(o),discount=Number(o.discount_amount||0);
  const phone=String(o.phone||""),area=orderArea(o),displayAddress=orderAddressDisplay(o);
  const subtotal=items.reduce((sum,i)=>sum+Number(i.price||0)*Number(i.quantity||1),0);
  const dateText=o.created_at?new Date(o.created_at).toLocaleString("bn-BD",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
  const itemHtml=items.map(i=>{
   const qty=Number(i.quantity||1),price=Number(i.price||0),name=i.product_name||i.name||"Product";
   const variant=[i.color,i.size].filter(Boolean).join(" · "),image=orderProductImage(i);
   return '<div class="product-row">'+(image?'<img class="product-thumb" src="'+esc(image)+'" alt="'+esc(name)+'" loading="lazy">':'<div class="product-thumb product-thumb-empty">F</div>')+
    '<div><div class="product-name">'+esc(name)+'</div><div class="product-meta">'+(variant?esc(variant)+' · ':'')+'Qty: '+qty+'</div><div class="product-meta">'+money(price)+' × '+qty+'</div></div></div>';
  }).join("");
  const canConfirm=status==="pending",canShip=status==="confirmed",canSendPathao=status==="confirmed"&&!o.tracking_id;
  const payment=String(o.payment_method||"COD").toUpperCase();
  const customerEmail=o.email||o.customer_email||o.email_address||"";
  return '<article class="order-card" data-order-card="'+esc(o.id)+'">'+
   '<div class="order-head"><div><div class="order-id">#'+esc(o.order_no||("FBZ-"+o.id))+' <span class="order-source">· Website Order</span></div><div class="order-date">'+esc(dateText)+'</div></div><span class="status '+(status==="confirmed"||status==="shipped"||status==="delivered"?"confirmed":status==="cancelled"?"cancelled":"")+'">'+esc(orderStatusLabel(status).toUpperCase())+'</span></div>'+
   '<div class="order-grid">'+
    '<div><div class="info-label">CUSTOMER DETAILS</div><div class="info-value">'+esc(o.customer_name||"Customer name unavailable")+'</div><div class="info-value">☎ <a href="tel:'+esc(phone)+'">'+esc(phone||"Phone unavailable")+'</a></div>'+(customerEmail?'<div class="info-value">✉ '+esc(customerEmail)+'</div>':'')+'</div>'+
    '<div><div class="info-label">DELIVERY ADDRESS</div><div class="info-value">'+esc(displayAddress||[o.address,o.district].filter(Boolean).join(", ")||"Address unavailable")+'</div><div class="product-meta">'+esc(area)+' · '+esc(payment)+'</div></div>'+
    '<div><div class="info-label">ORDERED PRODUCTS</div>'+(itemHtml||'<div class="product-meta">কোনো পণ্যের তথ্য পাওয়া যায়নি</div>')+'</div>'+
    '<div><div class="info-label">PAYMENT SUMMARY</div><div class="money"><span>Subtotal</span><b>'+money(subtotal)+'</b></div><div class="money"><span>Delivery</span><b>'+money(delivery)+'</b></div><div class="money"><span>Coupon / Discount</span><b>−'+money(discount)+'</b></div><div class="money total"><span>Total COD</span><b>'+money(total)+'</b></div></div>'+
   '</div>'+
   '<section class="fraud-order-card"><div class="fraud-order-top"><strong>🛡 BDCourier Fraud Checker</strong><span class="fraud-status fraud-'+esc(String(o.fraud_check_status||"not_checked"))+'">'+esc(o.fraud_check_status||"Not checked")+'</span></div>'+
    '<div class="fraud-order-phone">Customer number: '+esc(phone||"—")+'</div>'+
    '<div class="fraud-search-row"><input class="fraud-phone-input" type="tel" inputmode="tel" value="'+esc(phone)+'" placeholder="01XXXXXXXXX" aria-label="Fraud check phone number" data-fraud-phone="'+esc(o.id)+'"><button type="button" class="action fraud-check-button" data-order-action="fraud-check" data-id="'+esc(o.id)+'">Search number</button></div>'+
    (o.fraud_check_result?'<div class="fraud-report-summary">'+esc(JSON.stringify(o.fraud_check_result).slice(0,450))+'</div>':'')+
    (o.fraud_check_error?'<small class="fraud-error">'+esc(o.fraud_check_error)+'</small>':'')+'</section>'+
   '<div class="order-actions">'+
    '<button type="button" class="action green" data-order-action="confirm" data-id="'+esc(o.id)+'" '+(!canConfirm?'disabled':'')+'>✓ Confirm</button>'+
    (canSendPathao?'<button type="button" class="action primary" data-order-action="send-pathao" data-id="'+esc(o.id)+'">↗ Send to Pathao</button>':'')+
    (canShip?'<button type="button" class="action" data-order-action="ship" data-id="'+esc(o.id)+'">Mark Shipped</button>':'')+
    '<a class="action" href="tel:'+esc(phone)+'">☎ Call</a>'+
    '<a class="action" href="sms:'+esc(phone)+'">✉ SMS</a>'+
    (status!=="cancelled"&&status!=="delivered"?'<button type="button" class="action red" data-order-action="cancel" data-id="'+esc(o.id)+'">✕ Cancel</button>':'')+
    (o.tracking_id?'<span class="order-tracking">Pathao ID: '+esc(o.tracking_id)+'</span>':'')+
    '<button type="button" class="action" data-order-action="copy" data-id="'+esc(o.id)+'">Copy Address</button>'+
    '<button type="button" class="action" data-order-action="print" data-id="'+esc(o.id)+'">Invoice</button>'+
   '</div></article>';
 }).join("");
 box.innerHTML='<div class="orders-mobile-cards orders-expanded-cards">'+mobileCards+'</div>';

}
async function loadOrders(){
 const box=document.getElementById("orders-list");if(!box)return;
 if(!fabOrders.length)box.innerHTML='<p class="empty">Loading orders…</p>';
 try{
  const{data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(500);
  if(error){box.innerHTML='<p class="empty">অর্ডার লোড করা যায়নি: '+esc(error.message)+'</p>';return;}
  fabOrders=data||[];renderOrders();
 }catch(e){box.innerHTML='<p class="empty">অর্ডার লোড হয়নি: '+esc(e.message||"Network error")+'</p>';}
}
function setupOrderRealtime(){
 if(orderRealtimeChannel)return;
 orderRealtimeChannel=db.channel("fabzora-admin-orders").on("postgres_changes",{event:"*",schema:"public",table:"orders"},()=>loadOrders()).subscribe();
 if(orderRefreshTimer)clearInterval(orderRefreshTimer);
 orderRefreshTimer=setInterval(()=>{if(!adminContent.hidden)loadOrders();},30000);
}
async function copyOrderAddress(order,button){
 const text=[order.customer_name,order.phone,order.address,order.district].filter(Boolean).join("\n");
 try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else throw new Error("clipboard unavailable");if(button){const old=button.textContent;button.textContent="Copied ✓";setTimeout(()=>button.textContent=old,1600);}}
 catch{const ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");if(button)button.textContent="Copied ✓";}finally{ta.remove();}}
}
function openOrderDetails(order){
 selectedFabOrder=order;
 const items=orderItems(order),total=Number(order.total??order.total_amount??0);
 document.getElementById("order-modal-title").textContent="Order #"+(order.order_no||order.id);
 document.getElementById("order-modal-body").innerHTML='<div class="modal-customer"><strong>'+esc(order.customer_name||"Customer")+'</strong><a href="tel:'+esc(order.phone||"")+'">'+esc(order.phone||"")+'</a><p>'+esc([order.address,order.district].filter(Boolean).join(", "))+'</p><small>'+esc(orderArea(order))+'</small></div><div class="modal-items">'+items.map(i=>'<div><span>'+esc(i.product_name||i.name||"Product")+' · '+Number(i.quantity||1)+' × '+money(i.price)+'</span><b>'+money(Number(i.price||0)*Number(i.quantity||1))+'</b></div>').join("")+'</div><p class="modal-grand-total">Total <strong>'+money(total)+'</strong></p>';
 document.getElementById("order-courier").value=order.courier||"";
 document.getElementById("tracking-id").value=order.tracking_id||"";
 document.getElementById("tracking-url").value=order.tracking_url||"";
 document.getElementById("order-new-status").value=String(order.status||"pending").toLowerCase();
 document.getElementById("order-modal-message").textContent="";
 document.getElementById("order-modal").hidden=false;
}
document.getElementById("order-search")?.addEventListener("input",renderOrders);
document.getElementById("order-filters")?.addEventListener("click",e=>{const b=e.target.closest("[data-order-filter]");if(!b)return;activeOrderFilter=b.dataset.orderFilter;renderOrders();});
document.getElementById("refresh-orders")?.addEventListener("click",async e=>{e.currentTarget.disabled=true;await loadOrders();e.currentTarget.disabled=false;});
document.getElementById("orders-list")?.addEventListener("change",async e=>{
 const select=e.target.closest("[data-order-status]");if(!select)return;
 const order=fabOrders.find(o=>String(o.id)===String(select.dataset.orderStatus));if(!order)return;
 const next=String(select.value||"").toLowerCase();
 if(!orderFilterDefs.some(x=>x[0]===next&&next!=="all"))return;
 select.disabled=true;
 const{error}=await db.from("orders").update({status:next}).eq("id",order.id);
 if(error){alert("স্ট্যাটাস আপডেট হয়নি: "+error.message);await loadOrders();return;}
 await loadOrders();
});
document.getElementById("orders-list")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-order-action]");if(!b)return;
 const order=fabOrders.find(o=>String(o.id)===String(b.dataset.id));if(!order)return;
 const action=b.dataset.orderAction;
 if(action==="fraud-check"){
  const card=b.closest("[data-order-card]");
  const phoneInput=card?.querySelector("[data-fraud-phone]");
  const phone=String(phoneInput?.value||"").trim();
  if(!phone){alert("যে নাম্বারটি চেক করতে চান সেটি লিখুন।");phoneInput?.focus();return;}
  b.disabled=true;b.textContent="Searching…";
  try{
   const {data,error}=await db.functions.invoke("automatic-fraud-check",{body:{order_id:order.id,phone}});
   if(error)throw error;
   if(data?.error)throw new Error(data.error);
   await loadOrders();
   if(data?.status==="failed")alert(data.error||"BDCourier check failed");
  }catch(err){alert("Fraud Check হয়নি: "+(err.message||"API error"));b.disabled=false;b.textContent="Search number";}
  return;
 }
 if(action==="send-pathao"){
  if(String(order.status||"").toLowerCase()!=="confirmed"||order.tracking_id){alert("শুধু Confirmed এবং আগে Pathao-তে না পাঠানো অর্ডার পাঠানো যাবে।");return;}
  const amount=Number(order.total??order.total_amount??0);
  if(!confirm("Pathao Live-এ আসল বুকিং তৈরি হবে।\nOrder: "+(order.order_no||order.id)+"\nCustomer: "+(order.customer_name||"") +"\nCOD/Payable: ৳"+amount.toLocaleString("en-BD")+"\nএখন Pathao-তে পাঠাবেন?"))return;
  b.disabled=true;b.textContent="Sending…";
  try{
   const result=await pathaoApiRequest({action:"v2_create_order",order_id:order.id});
   alert(result.is_incomplete?"Pathao booking তৈরি হয়েছে, তবে address-এর City/Zone অসম্পূর্ণ। Pathao ID: "+result.consignment_id:"Pathao booking সফল! Consignment ID: "+result.consignment_id);
   await loadOrders();
  }catch(err){alert("Pathao booking হয়নি: "+err.message);b.disabled=false;b.textContent="Send to Pathao";}
  return;
 }
 if(action==="copy"){await copyOrderAddress(order,b);return;}
 if(action==="details"){openOrderDetails(order);return;}
 if(action==="print"){
 const itemRows=orderItems(order).map(i=>'<tr><td>'+esc(i.product_name||i.name||"Product")+' '+esc([i.color,i.size].filter(Boolean).join(" / "))+'</td><td>'+Number(i.quantity||1)+'</td><td>'+money(i.price)+'</td><td>'+money(Number(i.price||0)*Number(i.quantity||1))+'</td></tr>').join("");
 const total=Number(order.total??order.total_amount??0);
 const win=window.open("","_blank","width=760,height=850");
 if(!win){alert("Invoice খুলতে popup permission দিন।");return;}
 win.document.write('<!doctype html><html><head><title>FabZora Invoice</title><style>body{font:15px Arial;padding:35px;color:#20252a}h1{margin:0;color:#174e5a}small{color:#777}.row{display:flex;justify-content:space-between;margin:18px 0}table{width:100%;border-collapse:collapse;margin-top:25px}td,th{text-align:left;padding:12px;border-bottom:1px solid #ddd}.total{text-align:right;font-size:22px;font-weight:bold;margin-top:24px}</style></head><body><h1>FabZora</h1><small>Order Invoice</small><div class="row"><b>#'+esc(order.order_no||order.id)+'</b><span>'+esc(orderTime(order.created_at))+'</span></div><p><b>'+esc(order.customer_name||"")+'</b><br>'+esc(order.phone||"")+'<br>'+esc([order.address,order.district].filter(Boolean).join(", "))+'</p><table><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>'+itemRows+'</tbody></table><div class="total">Total: '+money(total)+'</div><p>Payment: '+esc(order.payment_method||"COD")+'</p><script>window.onload=()=>window.print()<\\/script></body></html>');
 win.document.close();return;
 }
 const next=action==="confirm"?"confirmed":action==="ship"?"shipped":action==="cancel"?"cancelled":null;if(!next)return;
 if(!confirm(action==="cancel"?"এই অর্ডারটি Cancel করবেন?":"Order status "+next+" করবেন?"))return;
 b.disabled=true;
 const{error}=await db.from("orders").update({status:next}).eq("id",order.id);
 if(error){alert("স্ট্যাটাস পরিবর্তন হয়নি: "+error.message);b.disabled=false;return;}
 await loadOrders();
});
document.getElementById("close-order-modal")?.addEventListener("click",()=>{document.getElementById("order-modal").hidden=true;selectedFabOrder=null;});
document.getElementById("order-modal")?.addEventListener("click",e=>{if(e.target.matches("[data-close-order-modal]")){e.currentTarget.hidden=true;selectedFabOrder=null;}});
document.getElementById("save-order-update")?.addEventListener("click",async()=>{
 if(!selectedFabOrder)return;
 const button=document.getElementById("save-order-update"),message=document.getElementById("order-modal-message");
 const status=document.getElementById("order-new-status").value;
 const trackingId=document.getElementById("tracking-id").value.trim();
 const trackingUrl=document.getElementById("tracking-url").value.trim();
 const courier=document.getElementById("order-courier").value.trim();
 if(trackingUrl&&!/^https?:\/\//i.test(trackingUrl)){message.textContent="Tracking URL অবশ্যই http:// অথবা https:// দিয়ে শুরু হবে।";return;}
 button.disabled=true;message.textContent="Saving order...";
 const{error}=await db.from("orders").update({status,tracking_id:trackingId||null,tracking_url:trackingUrl||null,courier:courier||null}).eq("id",selectedFabOrder.id);
 button.disabled=false;
 if(error){message.textContent="Update failed: "+error.message;return;}
 message.textContent="Order updated successfully.";
 await loadOrders();
 setTimeout(()=>{document.getElementById("order-modal").hidden=true;selectedFabOrder=null;},650);
});
// Courier merchant-panel shortcuts (no API credentials required).
document.getElementById("copy-courier-phone")?.addEventListener("click",async()=>{
 const input=document.getElementById("courier-history-phone");
 const message=document.getElementById("courier-history-message");
 const digits=String(input?.value||"").replace(/\\D/g,"");
 if(digits.length<10){message.textContent="সঠিক ফোন নম্বর লিখুন (কমপক্ষে ১০ ডিজিট)।";return;}
 try{await navigator.clipboard.writeText(input.value.trim());message.textContent="ফোন নম্বর কপি হয়েছে। এখন নিচের কুরিয়ার প্যানেল খুলে নম্বরটি পেস্ট করুন।";}
 catch{input.focus();input.select();message.textContent="নম্বরটি সিলেক্ট করা হয়েছে—Copy চাপুন, তারপর কুরিয়ার প্যানেল খুলুন।";}
});
const recoveryForm=document.getElementById("admin-recovery-form");
const recoveryMessage=document.getElementById("recovery-message");
const recoveryEmail=document.getElementById("recovery-email");
document.getElementById("forgot-password-open")?.addEventListener("click",()=>{
 recoveryEmail.value=String(loginForm.elements.email.value||"").trim();
 recoveryForm.hidden=false;
 showMessage(recoveryMessage,"");
});
document.getElementById("recovery-back")?.addEventListener("click",()=>{
 recoveryForm.hidden=true;
 document.getElementById("recovery-new-password-box").hidden=true;
 showMessage(recoveryMessage,"");
});
document.getElementById("send-recovery-otp")?.addEventListener("click",async()=>{
 const email=String(recoveryEmail.value||"").trim();
 if(!email){showMessage(recoveryMessage,"Admin email লিখুন।");return;}
 const button=document.getElementById("send-recovery-otp");button.disabled=true;
 showMessage(recoveryMessage,"OTP পাঠানো হচ্ছে…");
 const{error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/admin.html"});
 button.disabled=false;
 showMessage(recoveryMessage,error?"OTP পাঠানো যায়নি। Supabase Email settings যাচাই করুন।":"ইমেইলটি যদি Admin অ্যাকাউন্টের হয়, তাহলে OTP পাঠানো হয়েছে। Inbox/Spam দেখুন।");
});
document.getElementById("verify-recovery-otp")?.addEventListener("click",async()=>{
 const email=String(recoveryEmail.value||"").trim(),token=String(document.getElementById("recovery-otp").value||"").trim();
 if(!email||!/^\\d{6}$/.test(token)){showMessage(recoveryMessage,"ইমেইল ও ৬ সংখ্যার OTP দিন।");return;}
 const button=document.getElementById("verify-recovery-otp");button.disabled=true;
 const{data,error}=await db.auth.verifyOtp({email,token,type:"recovery"});
 button.disabled=false;
 if(error){showMessage(recoveryMessage,"OTP সঠিক নয় বা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।");return;}
 const{data:profile,error:profileError}=await db.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
 if(profileError||profile?.role!=="admin"){await db.auth.signOut();showMessage(recoveryMessage,"এই অ্যাকাউন্টটি Admin নয়।");return;}
 document.getElementById("recovery-new-password-box").hidden=false;
 showMessage(recoveryMessage,"OTP যাচাই সফল। এখন নতুন পাসওয়ার্ড দিন।");
});
document.getElementById("save-recovery-password")?.addEventListener("click",async()=>{
 const password=String(document.getElementById("recovery-new-password").value||"");
 if(password.length<8){showMessage(recoveryMessage,"কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");return;}
 const button=document.getElementById("save-recovery-password");button.disabled=true;
 const{data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user){button.disabled=false;showMessage(recoveryMessage,"Recovery session পাওয়া যায়নি। আবার OTP নিন।");return;}
 const{data:profile,error:profileError}=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(profileError||profile?.role!=="admin"){button.disabled=false;await db.auth.signOut();showMessage(recoveryMessage,"Admin অনুমোদন যাচাই করা যায়নি।");return;}
 const{error}=await db.auth.updateUser({password});
 button.disabled=false;
 if(error){showMessage(recoveryMessage,"পাসওয়ার্ড পরিবর্তন হয়নি: "+error.message);return;}
 showMessage(recoveryMessage,"পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে Login করুন।");
 await db.auth.signOut();recoveryForm.hidden=true;document.getElementById("recovery-new-password-box").hidden=true;
});
loginForm.addEventListener("submit",async e=>{e.preventDefault();const button=loginForm.querySelector("button[type=submit]");button.disabled=true;showMessage(loginMessage,"Signing in…");const fd=new FormData(loginForm);const{data,error}=await db.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});button.disabled=false;if(error){showMessage(loginMessage,"Login failed. Check your email and password.");return;}await checkAdmin(data.session);});
document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();loginPanel.hidden=false;adminContent.hidden=true;});
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";currentImages=[];currentColorImages={};currentSizeGuideImage="";document.getElementById("size-guide-preview").innerHTML="";document.getElementById("size-guide-file").value="";document.getElementById("remove-size-guide").hidden=true;document.getElementById("size-guide-status").textContent="ছবি না দিলে Website-এ Size Guide অপশন দেখাবে না।";renderColorImageFields();});
document.getElementById("cancel-edit").addEventListener("click",resetForm);
function renderColorImageFields(){const box=document.getElementById("color-image-fields");if(!box)return;const colors=String(form.elements.colors.value||"").split(",").map(x=>x.trim()).filter(Boolean);box.innerHTML="";if(!colors.length){const hint=document.createElement("p");hint.className="upload-hint";hint.textContent="উপরে Available colours ঘরে কালারের নাম লিখুন।";box.appendChild(hint);return;}colors.forEach(color=>{const row=document.createElement("div");row.className="color-image-row";const title=document.createElement("strong");title.className="color-image-title";title.textContent=color;const input=document.createElement("input");input.type="file";input.accept="image/*";input.dataset.colorImage=color;input.className="color-image-input";input.hidden=true;const choose=document.createElement("button");choose.type="button";choose.className="secondary color-image-choose";choose.textContent="ছবি আপলোড করুন";choose.addEventListener("click",()=>input.click());const preview=document.createElement("img");preview.alt=color+" image preview";preview.hidden=true;const existing=currentColorImages[color];if(existing){preview.src=existing;preview.hidden=false;choose.textContent="ছবি পরিবর্তন করুন";}input.addEventListener("change",()=>{const file=input.files?.[0];if(file){preview.src=URL.createObjectURL(file);preview.hidden=false;choose.textContent="ছবি পরিবর্তন করুন";}});row.append(title,choose,input,preview);box.appendChild(row);});}
form.elements.colors.addEventListener("input",renderColorImageFields);
document.getElementById("size-guide-file")?.addEventListener("change",e=>{const file=e.target.files?.[0],preview=document.getElementById("size-guide-preview"),status=document.getElementById("size-guide-status");preview.innerHTML="";if(!file){status.textContent=currentSizeGuideImage?"বর্তমান Size Guide ছবি থাকবে।":"কোনো ছবি নির্বাচন করা হয়নি।";return;}if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){e.target.value="";status.textContent="শুধু JPG, PNG বা WebP ছবি; সর্বোচ্চ 5 MB।";return;}const img=document.createElement("img");img.alt="Size Guide preview";img.src=URL.createObjectURL(file);preview.appendChild(img);status.textContent=file.name+" · "+(file.size/1024/1024).toFixed(2)+" MB";});
document.getElementById("remove-size-guide")?.addEventListener("click",()=>{currentSizeGuideImage="";document.getElementById("size-guide-file").value="";document.getElementById("size-guide-preview").innerHTML="";document.getElementById("remove-size-guide").hidden=true;document.getElementById("size-guide-status").textContent="Size Guide সরানো হবে। Save product চাপুন।";});

form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;const d=Object.fromEntries(new FormData(form));const selected=Array.from(form.elements.photos.files||[]);if(selected.length>5){button.disabled=false;showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");return;}let gallery=currentImages.slice();if(selected.length){gallery=[];for(let i=0;i<selected.length;i++){const photo=selected[i];if(!photo.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"All selected files must be images.");return;}const safeName=photo.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-"+i+"-"+safeName;const{error:uploadError}=await db.storage.from("product-images").upload(filePath,photo,{upsert:false,contentType:photo.type});if(uploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Photo upload failed: "+uploadError.message);return;}gallery.push(db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl);}}const pasted=String(d.image||"").trim();if(!gallery.length&&pasted)gallery=[pasted];if(pasted&&selected.length===0&&gallery.length===0)gallery=[pasted];if(!gallery.length){button.disabled=false;showMessage(document.getElementById("form-message"),"Choose up to 5 photos or enter a main image URL.");return;}const colors=String(d.colors||"").split(",").map(x=>x.trim()).filter(Boolean);
const colorImages={...currentColorImages};
for(const color of colors){const input=form.querySelector('[data-color-image="'+CSS.escape(color)+'"]');const file=input?.files?.[0];if(file){if(!file.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"Colour image must be an image file.");return;}const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const path=Date.now()+"-color-"+Math.random().toString(36).slice(2)+"-"+safeName;const{error:upErr}=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(upErr){button.disabled=false;showMessage(document.getElementById("form-message"),"Colour image upload failed: "+upErr.message);return;}colorImages[color]=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;}}
let sizeGuideImage=currentSizeGuideImage;const guideFile=document.getElementById("size-guide-file").files?.[0];if(guideFile){if(!["image/jpeg","image/png","image/webp"].includes(guideFile.type)||guideFile.size>5*1024*1024){button.disabled=false;showMessage(document.getElementById("form-message"),"Size Guide ছবি JPG, PNG বা WebP হতে হবে এবং সর্বোচ্চ 5 MB।");return;}const ext=guideFile.type==="image/png"?"png":guideFile.type==="image/webp"?"webp":"jpg";const path="size-guides/"+Date.now()+"-"+crypto.randomUUID()+"."+ext;const{error:guideUploadError}=await db.storage.from("product-images").upload(path,guideFile,{upsert:false,contentType:guideFile.type});if(guideUploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Size Guide upload ব্যর্থ: "+guideUploadError.message);return;}sizeGuideImage=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;}const payload={name:d.name.trim(),cat:d.category,size_guide_image:sizeGuideImage||null,size_guide_type:sizeGuideImage?(d.size_guide_type||null):null,price:Number(d.price),old_price:Number(d.sale_price||0)||null,descr:d.description.trim()||null,img:gallery[0],images:gallery,sizes:String(d.sizes||"").split(",").map(x=>x.trim()).filter(Boolean),colors,color_images:Object.fromEntries(Object.entries(colorImages).filter(([k])=>colors.includes(k))),stock_quantity:Math.max(0,Number(d.stock_quantity??0)),is_active:true,sold_out:Number(d.stock_quantity??0)<=0?["*"]:[]};let result;if(d.id)result=await db.from("products").update(payload).eq("id",Number(d.id));else result=await db.from("products").insert(payload);button.disabled=false;if(result.error){showMessage(document.getElementById("form-message"),"Save failed: "+result.error.message);return;}showMessage(document.getElementById("form-message"),"Product saved with "+gallery.length+" photo(s).");await loadProducts();resetForm();});
document.getElementById("choose-photos").addEventListener("click",()=>{form.elements.photos.click();});
form.elements.photos.addEventListener("change",()=>{const files=Array.from(form.elements.photos.files||[]),preview=document.getElementById("photo-preview");preview.innerHTML="";document.getElementById("photo-count").textContent=files.length?files.length+" photo(s) selected":"No photos selected";if(files.length>5){showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");form.elements.photos.value="";return;}showMessage(document.getElementById("form-message"),"");files.forEach(file=>{const img=document.createElement("img");img.alt="Selected product photo";img.src=URL.createObjectURL(file);preview.appendChild(img);});});
list.addEventListener("click",async e=>{const stockIn=e.target.closest("[data-stock-in]"),stockOut=e.target.closest("[data-stock-out]");if(stockIn||stockOut){const id=Number((stockIn||stockOut).dataset.stockIn||(stockOut&&stockOut.dataset.stockOut));const p=products.find(x=>x.id===id);if(!p)return;const current=Number(p.stock_quantity??0);const label=stockIn?"Stock In — কতটি যোগ করবেন?":"Stock Out — কতটি বাদ দেবেন?";const raw=prompt(label,stockIn?"1":"1");if(raw===null)return;const amount=Number(raw);if(!Number.isSafeInteger(amount)||amount<1){alert("১ বা তার বেশি পূর্ণ সংখ্যা লিখুন।");return;}if(stockOut&&amount>current){alert("বর্তমান স্টকের চেয়ে বেশি বাদ দেওয়া যাবে না।");return;}const next=stockIn?current+amount:current-amount;const{error}=await db.from("products").update({stock_quantity:next,sold_out:next<=0?["*"]:[]}).eq("id",id);if(error){alert("Stock update failed: "+error.message);return;}await loadProducts();return;}const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(!p)return;for(const[k,v]of Object.entries({id:p.id,name:p.name,category:p.category,size_guide_type:p.size_guide_type,price:p.price,sale_price:p.sale_price,description:p.description,sizes:p.sizes.join(", "),colors:p.colors.join(", "),stock_quantity:p.stock_quantity,image:p.image}))if(form.elements[k])form.elements[k].value=v??"";currentImages=p.images.slice();currentColorImages={...p.color_images};currentSizeGuideImage=p.size_guide_image||"";form.elements.photos.value="";document.getElementById("size-guide-file").value="";document.getElementById("size-guide-preview").innerHTML=currentSizeGuideImage?'<img src="'+esc(currentSizeGuideImage)+'" alt="Current Size Guide image"> ':"";document.getElementById("remove-size-guide").hidden=!currentSizeGuideImage;document.getElementById("size-guide-status").textContent=currentSizeGuideImage?"বর্তমান Size Guide ছবি যুক্ত আছে। নতুন ছবি দিলে সেটি পরিবর্তন হবে।":"ছবি না দিলে Website-এ Size Guide অপশন দেখাবে না।";renderColorImageFields();document.getElementById("photo-preview").innerHTML=currentImages.map(src=>'<img src="'+src+'" alt="Current product photo">').join("");form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product?")){const{error}=await db.from("products").delete().eq("id",Number(del.dataset.delete));if(error){alert("Delete failed: "+error.message);return;}await loadProducts();}});

(async()=>{if(!db){showMessage(loginMessage,"Database client failed to load. Refresh this page.");return;}const{data}=await db.auth.getSession();await checkAdmin(data.session);db.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>checkAdmin(session),0);});window.setInterval(()=>{if(!adminContent.hidden)loadVisitorAnalytics();},60000);})();
// Pathao V2 Live integration. Tokens stay in Supabase Edge Function secrets.
const pathaoForm=document.getElementById("pathao-api-form");
async function pathaoApiRequest(payload={}){
 const {data,error}=await db.functions.invoke("pathao-integration",{body:payload});
 if(error) throw new Error(error.message||"Pathao service unavailable");
 if(data?.error) throw new Error(data.error);
 return data;
}
async function loadPathaoApiStatus(){
 const msg=document.getElementById("pathao-api-message");if(!msg)return;
 msg.textContent="Pathao V2 configuration যাচাই হচ্ছে…";
 try{
  const d=await pathaoApiRequest({action:"v2_status"});
  msg.textContent=d.configured?"Pathao V2 Live token ও Store ID সংরক্ষিত আছে।":"Pathao V2 Token, Refresh Token ও Store ID সংরক্ষণ করুন।";
 }catch(e){msg.textContent="Status পাওয়া যায়নি: "+e.message;}
}
pathaoForm?.addEventListener("submit",async e=>{
 e.preventDefault();
 const btn=document.getElementById("pathao-save-btn"),msg=document.getElementById("pathao-api-message");
 const payload={action:"v2_save",api_token:document.getElementById("pathao-api-token").value.trim(),refresh_token:document.getElementById("pathao-refresh-token").value.trim(),store_id:document.getElementById("pathao-store-id").value.trim(),item_weight:document.getElementById("pathao-item-weight").value.trim()};
 btn.disabled=true;msg.textContent="V2 credentials নিরাপদে সংরক্ষণ হচ্ছে…";
 try{
  const d=await pathaoApiRequest(payload);
  msg.textContent=d.message||"Pathao V2 credentials সংরক্ষিত হয়েছে।";
  document.getElementById("pathao-api-token").value="";
  document.getElementById("pathao-refresh-token").value="";
 }catch(err){msg.textContent="সংরক্ষণ হয়নি: "+err.message;}
 btn.disabled=false;
});
document.getElementById("pathao-check-btn")?.addEventListener("click",loadPathaoApiStatus);
document.getElementById("pathao-load-stores-btn")?.addEventListener("click",async()=>{
 const btn=document.getElementById("pathao-load-stores-btn"),msg=document.getElementById("pathao-api-message"),select=document.getElementById("pathao-store-select");
 btn.disabled=true;msg.textContent="Pathao Live থেকে Store List আনা হচ্ছে…";
 try{
  const d=await pathaoApiRequest({action:"v2_stores"});
  const stores=Array.isArray(d.stores)?d.stores:[];
  select.innerHTML='<option value="">Store নির্বাচন করুন</option>'+stores.map(s=>'<option value="'+esc(s.store_id)+'">'+esc(s.store_name||("Store "+s.store_id))+' · '+esc(s.store_address||"")+'</option>').join("");
  if(stores.length===1){select.value=String(stores[0].store_id);document.getElementById("pathao-store-id").value=String(stores[0].store_id);}
  msg.textContent=stores.length+"টি Pathao Store পাওয়া গেছে। একটি নির্বাচন করে Store ID Save করুন।";
 }catch(err){msg.textContent="Store List পাওয়া যায়নি: "+err.message;}
 btn.disabled=false;
});
document.getElementById("pathao-store-select")?.addEventListener("change",e=>{
 document.getElementById("pathao-store-id").value=e.target.value;
});
