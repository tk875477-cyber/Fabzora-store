const db=window.fabzoraSupabase;
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const loginPanel=document.getElementById("admin-login"),adminContent=document.getElementById("admin-content");
const loginForm=document.getElementById("admin-login-form"),loginMessage=document.getElementById("login-message");
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
let products=[];let currentImages=[];let currentColorImages={};let orderRows=[];let orderFilter='all';
function showMessage(el,msg){el.textContent=msg;}
function resetForm(){form.reset();form.elements.id.value="";form.hidden=true;currentImages=[];currentColorImages={};document.getElementById("photo-preview").innerHTML="";document.getElementById("color-image-fields").innerHTML="";showMessage(document.getElementById("form-message"),"");}
function rowToProduct(p){return{id:p.id,name:p.name,category:p.cat||"Men",price:p.price,sale_price:p.old_price||"",description:p.descr||"",sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],stock_quantity:Number(p.stock_quantity||0),is_active:p.is_active===true,image:p.img||"",images:Array.isArray(p.images)&&p.images.length?p.images:(p.img?[p.img]:[]),colorImages:p.color_images&&typeof p.color_images==="object"?p.color_images:{}};}
let adminCheckInProgress=false;let activeAdminUid=null;
async function checkAdmin(session){
 if(!session){activeAdminUid=null;loginPanel.hidden=false;adminContent.hidden=true;return;}
 const uid=session.user.id;
 if(adminCheckInProgress||activeAdminUid===uid)return;
 adminCheckInProgress=true;
 try{
  const profileRequest=db.from("profiles").select("id,role").eq("id",uid).maybeSingle();
  const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error("Admin profile check timed out. Please refresh and try again.")),12000));
  const {data,error}=await Promise.race([profileRequest,timeout]);
  if(error)throw error;
  if(!data){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"No profile row found for this account.");return;}
  if(data.role!=="admin"){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"This account does not have admin access.");return;}
  activeAdminUid=uid;loginPanel.hidden=true;adminContent.hidden=false;
 }catch(error){
  loginPanel.hidden=false;adminContent.hidden=true;
  showMessage(loginMessage,"Admin verification failed: "+(error?.message||String(error)));
  return;
 }finally{adminCheckInProgress=false;}
 // Load the two essential dashboard datasets first. Optional modules must never
 // hold the whole admin panel in a loading state.
 const core=await Promise.allSettled([loadOrders(),loadProducts()]);
 if(core.some(x=>x.status==="rejected"))console.error("Fabzora core data load issue:",core);
 try{loadReports();}catch(e){console.error("Reports load failed:",e);}
 const background=[loadCategories,loadWebsiteSettings,loadCustomers,loadBanners,loadCoupons,loadDomainHosting,loadVisitorAnalytics,loadAbandonedCartAnalytics];
 background.forEach(loader=>{try{Promise.resolve(loader()).catch(error=>console.error("Admin module load failed:",loader.name,error));}catch(error){console.error("Admin module load failed:",loader.name,error);}});
}

function analyticsEsc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function analyticsTime(v){return v?new Date(v).toLocaleTimeString("bn-BD",{hour:"2-digit",minute:"2-digit"}):"";}
async function loadVisitorAnalytics(){
 const liveBox=document.getElementById("live-visitors-list"),activityBox=document.getElementById("visitor-activity-list");if(!liveBox||!activityBox||!db)return;
 const now=new Date(),today=new Date(now);today.setHours(0,0,0,0);
 const [lr,er]=await Promise.all([db.from("store_live_visitors").select("visitor_id,page_path,page_title,source,device,country,last_seen_at,expires_at").gt("expires_at",now.toISOString()).order("last_seen_at",{ascending:false}).limit(100),db.from("store_visitor_events").select("visitor_id,event_type,page_path,product_name,source,device,country,created_at").gte("created_at",today.toISOString()).order("created_at",{ascending:false}).limit(200)]);
 if(lr.error||er.error){liveBox.innerHTML='<p class="muted">Analytics load হয়নি: '+analyticsEsc((lr.error||er.error).message)+'</p>';return;}
 const live=lr.data||[],events=er.data||[],unique=new Set(events.map(x=>x.visitor_id));
 const set=(id,n)=>{const el=document.getElementById(id);if(el)el.textContent=Number(n||0).toLocaleString("bn-BD");};
 set("live-visitors-count",live.length);set("today-visitors-count",unique.size);set("today-pageviews-count",events.filter(x=>x.event_type==="page_view").length);set("today-cart-count",events.filter(x=>x.event_type==="add_to_cart").length);set("today-checkout-count",events.filter(x=>x.event_type==="checkout_start").length);
 liveBox.innerHTML=live.length?live.map(v=>'<article class="analytics-row"><strong>'+analyticsEsc(v.page_title||v.page_path||"Page")+'</strong><small>'+analyticsEsc(v.source||"direct")+' · '+analyticsEsc(v.device||"unknown")+(v.country?' · '+analyticsEsc(v.country):'')+'</small><small>সর্বশেষ: '+analyticsTime(v.last_seen_at)+'</small></article>').join(""):'<p class="muted">এই মুহূর্তে কোনো ভিজিটর নেই।</p>';
 const labels={page_view:"পেজ দেখেছে",product_view:"প্রোডাক্ট দেখেছে",add_to_cart:"কার্টে যোগ করেছে",checkout_start:"চেকআউট শুরু",purchase:"অর্ডার সম্পন্ন"};
 activityBox.innerHTML=events.length?events.slice(0,25).map(v=>'<article class="analytics-row"><strong>'+analyticsEsc(labels[v.event_type]||v.event_type)+(v.product_name?' · '+analyticsEsc(v.product_name):'')+'</strong><small>'+analyticsEsc(v.page_path||"")+' · '+analyticsEsc(v.source||"direct")+' · '+analyticsEsc(v.device||"unknown")+'</small><small>'+analyticsTime(v.created_at)+'</small></article>').join(""):'<p class="muted">আজকের কোনো কার্যক্রম নেই।</p>';
 const updated=document.getElementById("analytics-updated");if(updated)updated.textContent="সর্বশেষ আপডেট: "+now.toLocaleTimeString("bn-BD");
}
document.getElementById("refresh-analytics")?.addEventListener("click",loadVisitorAnalytics);
async function loadProducts(){
 const count=document.getElementById("product-count"),stock=document.getElementById("stock-count");
 const task=db.from("products").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,is_active,stock_quantity").order("created_at",{ascending:false});
 const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error("Products request timed out after 15 seconds. Supabase network/RLS পরীক্ষা করুন।")),15000));
 try{
  const{data,error}=await Promise.race([task,timeout]);if(error)throw error;
  products=(data||[]).map(rowToProduct);
  if(count)count.textContent=products.length;
  if(stock)stock.textContent=products.reduce((n,p)=>n+p.stock_quantity,0).toLocaleString("en-BD");
  renderInventory();
  if(list)list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.category)+' · '+money(p.price)+(p.sale_price?' · Old price '+money(p.sale_price):'')+' · Stock '+p.stock_quantity+'</small></div><div class="row-actions"><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';
  if(typeof refreshFabzoraDashboard==="function")refreshFabzoraDashboard();
 }catch(error){
  console.error("Fabzora loadProducts failed:",error);
  if(list)list.innerHTML='<p class="empty">প্রোডাক্ট লোড হয়নি: '+escapeHtml(error?.message||String(error))+'</p>';
  if(count)count.textContent="—";if(stock)stock.textContent="—";
  throw error;
 }
}
async function loadOrders(){
 const box=document.getElementById("orders-list"),recent=document.getElementById("dash-recent-orders"),activity=document.getElementById("dash-activity-feed");
 try{
  const request=db.from("orders").select("*").order("created_at",{ascending:false});
  const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error("Supabase orders request timed out after 15 seconds. Check orders table access / network.")),15000));
  const {data,error}=await Promise.race([request,timeout]);
  if(error)throw error;
  orderRows=Array.isArray(data)?data:[];
  const count=document.getElementById("order-count");if(count)count.textContent=orderRows.length.toLocaleString("en-BD");
  const revenue=document.getElementById("revenue-total");if(revenue)revenue.textContent=money(orderRows.filter(o=>!['cancelled','canceled'].includes(String(o.status).toLowerCase())).reduce((n,o)=>n+Number(o.total_amount||o.total||0),0));
  try{renderOrders();}catch(uiError){console.error("Order list render failed:",uiError);}try{refreshFabzoraDashboard();}catch(dashboardError){console.error("Dashboard chart refresh failed:",dashboardError);}
 }catch(error){
  const message=escapeHtml(error?.message||String(error));
  if(box)box.innerHTML='<p class="empty">অর্ডার লোড হয়নি: '+message+'</p>';
  if(recent)recent.innerHTML='<p class="empty">অর্ডার লোড হয়নি: '+message+'</p>';
  if(activity)activity.innerHTML='<p class="empty">অ্যাক্টিভিটি লোড হয়নি: '+message+'</p>';
  const count=document.getElementById("order-count");if(count)count.textContent="—";
  const revenue=document.getElementById("revenue-total");if(revenue)revenue.textContent="—";
  ["dash-revenue","dash-active-orders","dash-pending-orders"].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent="—";});
  console.error("Fabzora loadOrders failed:",error);
 }
}
function statusLabel(s){const v=String(s||'pending').toLowerCase();return ({pending:'নতুন',confirmed:'কনফার্মড',packing:'প্যাকিং',shipped:'ডেলিভারিতে',delivered:'ডেলিভারড',cancelled:'বাতিল',canceled:'বাতিল'})[v]||s;}
function renderOrders(){
 document.querySelectorAll('[data-order-filter]').forEach(x=>x.classList.toggle('active',x.dataset.orderFilter===orderFilter));
 const box=document.getElementById("orders-list");
 const q=(document.getElementById("orders-search")?.value||"").trim().toLowerCase();
 const rows=orderRows.filter(o=>(orderFilter==='all'||String(o.status||'').toLowerCase()===orderFilter)&&(!q||[o.order_no,o.id,o.customer_name,o.name,o.phone,o.customer_phone,o.address].some(v=>String(v||"").toLowerCase().includes(q))));
 box.innerHTML=rows.length?rows.map(o=>'<article class="order-row"><button class="order-open" data-open-order="'+o.id+'"><strong>#'+escapeHtml(o.order_no)+' · '+escapeHtml(o.customer_name||'Customer')+'</strong><span>'+statusLabel(o.status)+'</span><small>'+money(o.total_amount||o.total)+' · '+(Array.isArray(o.items)?o.items.length:0)+' পণ্য · '+new Date(o.created_at).toLocaleDateString('bn-BD')+'</small></button></article>').join(''):'<p class="empty">এই স্ট্যাটাসে কোনো অর্ডার নেই।</p>';
}
function orderFieldLabel(key){
 const labels={customer_name:"কাস্টমারের নাম",phone:"মোবাইল নম্বর",address:"ঠিকানা",district:"জেলা",upazila:"উপজেলা",thana:"থানা",area:"এলাকা",division:"বিভাগ",delivery_area:"ডেলিভারি এলাকা",payment_method:"পেমেন্ট পদ্ধতি",subtotal:"পণ্যের মূল্য",delivery_charge:"ডেলিভারি চার্জ",shipping_charge:"ডেলিভারি চার্জ",total:"সর্বমোট",total_amount:"সর্বমোট",note:"অর্ডার নোট",customer_note:"কাস্টমারের মন্তব্য",email:"ইমেইল",postal_code:"পোস্ট কোড",landmark:"নিকটস্থ পরিচিত স্থান"};
 return labels[key]||key.replace(/_/g," ").replace(/\\b\\w/g,s=>s.toUpperCase());
}
function renderOrderDetail(id){
 const o=orderRows.find(x=>String(x.id)===String(id));if(!o)return;const box=document.getElementById('order-detail');
 const items=Array.isArray(o.items)?o.items:[];
 const phone=String(o.phone||o.customer_phone||"").trim();
 const name=String(o.customer_name||o.name||"কাস্টমার");
 const orderNo=String(o.order_no||o.id);
 const smsText=name+" সাহেব/ম্যাডাম, আপনার Fabzora অর্ডার #"+orderNo+" কনফার্ম করা হয়েছে। অর্ডারের মোট মূল্য "+money(o.total_amount||o.total)+". ধন্যবাদ — Fabzora";
 const hiddenKeys=new Set(["id","order_no","status","created_at","updated_at","items","customer_name","name","phone","customer_phone","address","district","total","total_amount","payment_method"]);
 const extra=Object.entries(o).filter(([k,v])=>!hiddenKeys.has(k)&&v!==null&&v!==""&&typeof v!=="object").map(([k,v])=>'<p><span>'+escapeHtml(orderFieldLabel(k))+'</span><b>'+escapeHtml(String(v))+'</b></p>').join("");
 const itemHtml=items.map(x=>{
  const qty=Number(x.quantity||x.qty||1),price=Number(x.price||x.unit_price||0);
  const variants=[x.color&&("কালার: "+x.color),x.size&&("সাইজ: "+x.size)].filter(Boolean).join(" · ");
  return '<div class="order-product-line"><strong>'+escapeHtml(x.product_name||x.name||x.title||"Product")+'</strong><span>'+qty+' × '+money(price)+' = <b>'+money(price*qty)+'</b></span>'+(variants?'<small>'+escapeHtml(variants)+'</small>':"")+'</div>';
 }).join("");
 const address=[o.address,o.area,o.upazila,o.thana,o.district].filter(Boolean).join(", ");
 box.hidden=false;box.innerHTML='<div class="detail-head"><h3>#'+escapeHtml(orderNo)+' বিস্তারিত</h3><button type="button" data-close-order>বন্ধ</button></div>'+
 '<section class="order-customer"><strong>'+escapeHtml(name)+'</strong><p>'+escapeHtml(phone)+'</p><p>'+escapeHtml(address||"ঠিকানা দেওয়া নেই")+'</p><p>অর্ডারের সময়: '+escapeHtml(o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"—")+'</p></section>'+
 '<section class="order-items"><h4>অর্ডার করা পণ্য</h4>'+(itemHtml||'<p>পণ্যের তথ্য পাওয়া যায়নি।</p>')+'</section>'+
 '<section class="order-total"><p>পেমেন্ট: <b>'+escapeHtml(o.payment_method||"COD")+'</b></p><p>সর্বমোট <b>'+money(o.total_amount||o.total)+'</b></p></section>'+
 (extra?'<section class="order-extra"><h4>অর্ডারের অন্যান্য তথ্য</h4>'+extra+'</section>':"")+
 '<label>অর্ডার স্ট্যাটাস<select id="detail-status" data-detail-status="'+o.id+'"><option value="pending">নতুন</option><option value="confirmed">কনফার্মড</option><option value="packing">প্যাকিং</option><option value="shipped">ডেলিভারিতে</option><option value="delivered">ডেলিভারড</option><option value="cancelled">বাতিল</option></select></label>'+
 '<div class="detail-actions"><a href="tel:'+escapeHtml(phone)+'">কল করুন</a><a href="sms:'+escapeHtml(phone)+'?body='+encodeURIComponent(smsText)+'">SMS পাঠান</a><button type="button" data-copy-confirmation="'+o.id+'">কনফার্ম SMS কপি</button></div>'+
 '<div class="confirmation-message"><strong>কনফার্মেশন SMS</strong><p>'+escapeHtml(smsText)+'</p><button type="button" data-copy-confirmation="'+o.id+'">লেখাটি কপি করুন</button></div>'+
 '<div class="detail-actions"><button type="button" class="confirm-order-btn" data-confirm-order="'+o.id+'">অর্ডার কনফার্ম</button><button type="button" data-cancel-order="'+o.id+'">অর্ডার বাতিল</button></div>';
 const statusSelect=box.querySelector('#detail-status');if(statusSelect)statusSelect.value=String(o.status||'pending').toLowerCase();
 box.scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelector('.order-filters')?.addEventListener('click',async e=>{const refresh=e.target.closest('#refresh-orders');if(refresh){refresh.disabled=true;refresh.textContent='রিফ্রেশ হচ্ছে…';await loadOrders();refresh.disabled=false;refresh.textContent='↻ রিফ্রেশ';return;}const b=e.target.closest('[data-order-filter]');if(!b)return;orderFilter=b.dataset.orderFilter;document.querySelectorAll('[data-order-filter]').forEach(x=>x.classList.toggle('active',x===b));renderOrders();});
document.getElementById('orders-list')?.addEventListener('click',e=>{const b=e.target.closest('[data-open-order]');if(b)renderOrderDetail(Number(b.dataset.openOrder));});
document.getElementById('order-detail')?.addEventListener('click',async e=>{
 if(e.target.closest('[data-close-order]')){e.currentTarget.hidden=true;return;}
 const confirmBtn=e.target.closest('[data-confirm-order]');
 if(confirmBtn){if(confirm('এই অর্ডার কনফার্ম করবেন?'))await updateOrderStatus(Number(confirmBtn.dataset.confirmOrder),'confirmed');return;}
 const cancelBtn=e.target.closest('[data-cancel-order]');
 if(cancelBtn&&confirm('এই অর্ডার বাতিল করবেন?')){await updateOrderStatus(Number(cancelBtn.dataset.cancelOrder),'cancelled');return;}
 const copyBtn=e.target.closest('[data-copy-confirmation]');
 if(copyBtn){const o=orderRows.find(x=>String(x.id)===String(copyBtn.dataset.copyConfirmation));if(!o)return;const msg=String(o.customer_name||o.name||"কাস্টমার")+" সাহেব/ম্যাডাম, আপনার Fabzora অর্ডার #"+String(o.order_no||o.id)+" কনফার্ম করা হয়েছে। অর্ডারের মোট মূল্য "+money(o.total_amount||o.total)+". ধন্যবাদ — Fabzora";try{await navigator.clipboard.writeText(msg);copyBtn.textContent="কপি হয়েছে ✓";}catch(err){const ta=document.createElement("textarea");ta.value=msg;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();copyBtn.textContent="কপি হয়েছে ✓";}return;}
});
document.getElementById('order-detail')?.addEventListener('change',async e=>{const s=e.target.closest('[data-detail-status]');if(s)await updateOrderStatus(Number(s.dataset.detailStatus),s.value);});
async function updateOrderStatus(id,status){const{error}=await db.from('orders').update({status}).eq('id',id);if(error){alert('স্ট্যাটাস পরিবর্তন হয়নি: '+error.message);return;}await loadOrders();renderOrderDetail(id);}

loginForm.addEventListener("submit",async e=>{e.preventDefault();const button=loginForm.querySelector("button[type=submit]");button.disabled=true;showMessage(loginMessage,"Signing in…");try{const fd=new FormData(loginForm);const request=db.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error("লগইন সার্ভার থেকে ১৫ সেকেন্ডে উত্তর আসেনি। নেটওয়ার্ক/ Supabase Auth যাচাই করুন।")),15000));const{data,error}=await Promise.race([request,timeout]);if(error)throw error;await checkAdmin(data.session);}catch(error){showMessage(loginMessage,"লগইন সমস্যা: "+(error?.message||"আবার চেষ্টা করুন।"));}finally{button.disabled=false;}});
document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();activeAdminUid=null;loginPanel.hidden=false;adminContent.hidden=true;});
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";currentColorImages={};renderColorImageFields();});
document.getElementById("cancel-edit").addEventListener("click",resetForm);
function renderColorImageFields(){const box=document.getElementById("color-image-fields");if(!box)return;const colors=String(form.elements.colors.value||"").split(",").map(x=>x.trim()).filter(Boolean);box.innerHTML="";if(!colors.length){const hint=document.createElement("p");hint.className="upload-hint";hint.textContent="উপরে Available colours ঘরে কালারের নাম লিখুন।";box.appendChild(hint);return;}colors.forEach(color=>{const row=document.createElement("div");row.className="color-image-row";const title=document.createElement("strong");title.textContent=color;const input=document.createElement("input");input.type="file";input.accept="image/*";input.dataset.colorImage=color;input.hidden=true;const choose=document.createElement("button");choose.type="button";choose.className="secondary";choose.textContent=currentColorImages[color]?"ছবি পরিবর্তন করুন":"ছবি আপলোড করুন";const preview=document.createElement("img");preview.alt=color+" image preview";preview.hidden=!currentColorImages[color];if(currentColorImages[color])preview.src=currentColorImages[color];choose.addEventListener("click",()=>input.click());input.addEventListener("change",()=>{const file=input.files&&input.files[0];if(file){preview.src=URL.createObjectURL(file);preview.hidden=false;choose.textContent="ছবি পরিবর্তন করুন";}});row.append(title,choose,input,preview);box.appendChild(row);});}
form.elements.colors.addEventListener("input",renderColorImageFields);
form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;const d=Object.fromEntries(new FormData(form));const selected=Array.from(form.elements.photos.files||[]);if(selected.length>5){button.disabled=false;showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");return;}let gallery=currentImages.slice();if(selected.length){gallery=[];for(let i=0;i<selected.length;i++){const photo=selected[i];if(!photo.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"All selected files must be images.");return;}const safeName=photo.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-"+i+"-"+safeName;const{error:uploadError}=await db.storage.from("product-images").upload(filePath,photo,{upsert:false,contentType:photo.type});if(uploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Photo upload failed: "+uploadError.message);return;}gallery.push(db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl);}}const pasted=String(d.image||"").trim();if(!gallery.length&&pasted)gallery=[pasted];if(pasted&&selected.length===0&&gallery.length===0)gallery=[pasted];if(!gallery.length){button.disabled=false;showMessage(document.getElementById("form-message"),"Choose up to 5 photos or enter a main image URL.");return;}const selectedColors=String(d.colors||"").split(",").map(x=>x.trim()).filter(Boolean);const colorImages={};for(const color of selectedColors){const input=form.querySelector('[data-color-image="'+CSS.escape(color)+'"]');const file=input&&input.files&&input.files[0];if(file){if(!file.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"কালারের ছবি অবশ্যই image file হতে হবে।");return;}const safeColor=color.toLowerCase().replace(/[^a-z0-9_-]/g,"-");const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-color-"+safeColor+"-"+safeName;const{error:colorUploadError}=await db.storage.from("product-images").upload(filePath,file,{upsert:false,contentType:file.type});if(colorUploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Color image upload failed: "+colorUploadError.message);return;}colorImages[color]=db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl;}else if(currentColorImages[color]){colorImages[color]=currentColorImages[color];}}const payload={name:d.name.trim(),cat:d.category.trim(),price:Number(d.price),old_price:Number(d.sale_price||0)||null,descr:d.description.trim()||null,img:gallery[0],images:gallery,sizes:String(d.sizes||"").split(",").map(x=>x.trim()).filter(Boolean),colors:selectedColors,color_images:colorImages,stock_quantity:Math.max(0,Number(d.stock_quantity||0)),active:d.is_active==="true",is_active:d.is_active==="true",sold_out:[]};let result;if(d.id)result=await db.from("products").update(payload).eq("id",Number(d.id));else result=await db.from("products").insert(payload);button.disabled=false;if(result.error){showMessage(document.getElementById("form-message"),"Save failed: "+result.error.message);return;}showMessage(document.getElementById("form-message"),"Product saved with "+gallery.length+" photo(s).");await loadProducts();resetForm();});
document.getElementById("choose-photos").addEventListener("click",()=>{form.elements.photos.click();});
form.elements.photos.addEventListener("change",()=>{const files=Array.from(form.elements.photos.files||[]),preview=document.getElementById("photo-preview");preview.innerHTML="";document.getElementById("photo-count").textContent=files.length?files.length+" photo(s) selected":"No photos selected";if(files.length>5){showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");form.elements.photos.value="";return;}showMessage(document.getElementById("form-message"),"");files.forEach(file=>{const img=document.createElement("img");img.alt="Selected product photo";img.src=URL.createObjectURL(file);preview.appendChild(img);});});
list.addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(!p)return;for(const[k,v]of Object.entries({id:p.id,name:p.name,category:p.category,price:p.price,is_active:String(p.is_active),sale_price:p.sale_price,description:p.description,sizes:p.sizes.join(", "),colors:p.colors.join(", "),stock_quantity:p.stock_quantity,image:p.image}))if(form.elements[k])form.elements[k].value=v??"";currentImages=p.images.slice();currentColorImages={...p.colorImages};renderColorImageFields();form.elements.photos.value="";document.getElementById("photo-preview").innerHTML=currentImages.map(src=>'<img src="'+src+'" alt="Current product photo">').join("");form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product?")){const{error}=await db.from("products").delete().eq("id",Number(del.dataset.delete));if(error){alert("Delete failed: "+error.message);return;}await loadProducts();}});

(async()=>{if(!db){showMessage(loginMessage,"Database client failed to load. Refresh this page.");return;}try{const{data,error}=await db.auth.getSession();if(error)throw error;await checkAdmin(data.session);}catch(error){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Session check failed: "+(error?.message||String(error)));}db.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){activeAdminUid=null;loginPanel.hidden=false;adminContent.hidden=true;return;}if(event==="SIGNED_IN"||event==="INITIAL_SESSION"||event==="TOKEN_REFRESHED")checkAdmin(session);});window.setInterval(()=>{if(!adminContent.hidden)loadVisitorAnalytics();},15000);})();
// Pathao Developer API credentials: stored server-side only.
const pathaoForm=document.getElementById("pathao-api-form");
async function pathaoApiRequest(payload={}){
 const {data,error}=await db.functions.invoke("pathao-integration",{body:payload});
 if(error) throw new Error(error.message||"Pathao service unavailable");
 if(data?.error) throw new Error(data.error);
 return data;
}
async function loadPathaoApiStatus(){
 const msg=document.getElementById("pathao-api-message");if(!msg)return;
 msg.textContent="Pathao API configuration যাচাই হচ্ছে…";
 try{const d=await pathaoApiRequest({action:"status"});msg.textContent=d.configured?"Pathao API credentials নিরাপদে সংরক্ষিত আছে। Connection test পরবর্তী ধাপ।":"Pathao API credentials এখনো সংরক্ষণ করা হয়নি।";}
 catch(e){msg.textContent="Status পাওয়া যায়নি: "+e.message;}
}
pathaoForm?.addEventListener("submit",async e=>{
 e.preventDefault();const btn=document.getElementById("pathao-save-btn"),msg=document.getElementById("pathao-api-message");
 const payload={action:"save",client_id:document.getElementById("pathao-client-id").value.trim(),client_secret:document.getElementById("pathao-client-secret").value,username:document.getElementById("pathao-username").value.trim(),password:document.getElementById("pathao-password").value,store_id:document.getElementById("pathao-store-id").value.trim()};
 btn.disabled=true;msg.textContent="নিরাপদে সংরক্ষণ হচ্ছে…";
 try{const d=await pathaoApiRequest(payload);msg.textContent=d.message||"Pathao credentials নিরাপদে সংরক্ষিত হয়েছে।";document.getElementById("pathao-client-secret").value="";document.getElementById("pathao-password").value="";}
 catch(err){msg.textContent="সংরক্ষণ হয়নি: "+err.message;}
 btn.disabled=false;
});
document.getElementById("pathao-check-btn")?.addEventListener("click",loadPathaoApiStatus);

// Sidebar navigation: every admin module opens on its own page.
function showAdminPage(page){
 document.querySelectorAll(".admin-page").forEach(el=>el.classList.toggle("active",el.dataset.view===page));
 document.querySelectorAll(".menu-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
}
document.querySelector(".sidebar")?.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)showAdminPage(b.dataset.page);});
document.querySelector('[data-view="dashboard"]')?.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){showAdminPage(b.dataset.page);if(b.dataset.page==="products")document.getElementById("add-toggle")?.click();}});
document.querySelector("[data-admin-home]")?.addEventListener("click",e=>{e.preventDefault();showAdminPage("dashboard");window.scrollTo({top:0,behavior:"smooth"});});
document.querySelector(".quick-links")?.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)showAdminPage(b.dataset.go);});

async function loadCategories(){
 const box=document.getElementById("categories-list");if(!box)return;
 const {data,error}=await db.from("categories").select("id,name,slug,is_active").order("name");
 const saved=error?[]:(data||[]);
 const names=[...new Set([...saved.map(x=>x.name),...products.map(x=>x.category)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const dl=document.getElementById("category-options");if(dl)dl.innerHTML=names.map(n=>'<option value="'+escapeHtml(n)+'"></option>').join("");
 box.innerHTML=names.length?names.map(n=>'<div class="manage-row"><strong>'+escapeHtml(n)+'</strong><span class="muted">'+(products.filter(p=>p.category===n).length)+' product(s)</span></div>').join(""):'<p class="empty">No categories yet. Add your first category above.</p>';
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.getElementById("category-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const input=document.getElementById("new-category-name"),name=input.value.trim();if(!name)return;
 const slug=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||("category-"+Date.now());
 const {error}=await db.from("categories").insert({name,slug,is_active:true});
 if(error){document.getElementById("category-message").textContent="Category save failed: "+error.message;return;}
 input.value="";document.getElementById("category-message").textContent="Category added. You can now select it when adding a product.";await loadCategories();
});
function renderInventory(){
 const box=document.getElementById("inventory-list");if(!box)return;
 box.innerHTML=products.length?products.map(p=>'<div class="manage-row inventory-row"><div><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.category)+' · '+money(p.price)+'</small></div><label>Stock<input type="number" min="0" step="1" value="'+p.stock_quantity+'" data-stock="'+p.id+'"></label><button class="secondary" data-save-stock="'+p.id+'">Save</button></div>').join(""):'<p class="empty">No products found.</p>';
}
document.getElementById("inventory-list")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-save-stock]");if(!b)return;const id=Number(b.dataset.saveStock),input=document.querySelector('[data-stock="'+id+'"]'),qty=Math.max(0,Math.floor(Number(input.value||0)));b.disabled=true;
 const {error}=await db.from("products").update({stock_quantity:qty}).eq("id",id);b.disabled=false;
 if(error){alert("Stock update failed: "+error.message);return;}const p=products.find(x=>x.id===id);if(p)p.stock_quantity=qty;
 document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+p.stock_quantity,0).toLocaleString("en-BD");input.value=qty;b.textContent="Saved";setTimeout(()=>b.textContent="Save",1200);
});



// Website settings: stored in the existing settings row (id=1); all unknown keys are preserved.
let currentStoreSettings={};
async function loadWebsiteSettings(){
 const message=document.getElementById("settings-message");
 const {data,error}=await db.from("settings").select("id,data").eq("id",1).maybeSingle();
 if(error){message.textContent="Settings load failed: "+error.message;return;}
 currentStoreSettings=data?.data||{};
 const d=currentStoreSettings;
 const defaults={storeName:"Fabzora",deliveryInside:70,deliveryOutside:Number(d.delivery||120),orderNote:"আপনাকে কল করে অর্ডার কনফার্ম করা হবে"};
 const form=document.getElementById("settings-form");
 for(const [key,el] of Object.entries(Object.fromEntries(Array.from(form.elements).filter(x=>x.name).map(x=>[x.name,x])))){
  const value=d[key]??defaults[key]??"";
  el.value=value;
 }
}
document.getElementById("settings-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('[type="submit"]'),message=document.getElementById("settings-message");
 button.disabled=true;message.textContent="Saving settings…";
 const fd=new FormData(form);const {data:latest,error:readError}=await db.from("settings").select("data").eq("id",1).maybeSingle();if(readError){button.disabled=false;message.textContent="Settings load failed: "+readError.message;return;}const next={...(latest?.data||currentStoreSettings)};
 for(const [key,value] of fd.entries())next[key]=String(value).trim();
 next.deliveryInside=Math.max(0,Number(fd.get("deliveryInside")||0));
 next.deliveryOutside=Math.max(0,Number(fd.get("deliveryOutside")||0));
 // Keep the legacy delivery field aligned with outside-Dhaka delivery for existing storefront readers.
 next.delivery=next.deliveryOutside;
 const {error}=await db.from("settings").upsert({id:1,data:next},{onConflict:"id"});
 button.disabled=false;
 if(error){message.textContent="Settings save failed: "+error.message;return;}
 currentStoreSettings=next;message.textContent="Website settings saved successfully.";
});


// Customers: grouped from existing orders, with no new personal-data table.
let customerRows=[];
async function loadCustomers(){
 const {data,error}=await db.from('orders').select('*').order('created_at',{ascending:false});
 const box=document.getElementById('customers-list');if(!box)return;if(error){box.textContent='Customer data unavailable: '+error.message;return;}
 const grouped=new Map();(data||[]).forEach(o=>{const key=o.phone||o.customer_name||'unknown';if(!grouped.has(key))grouped.set(key,{...o,count:0,spent:0,orders:[]});const c=grouped.get(key);c.count++;c.spent+=Number(o.total_amount||o.total||0);c.orders.push(o);});
 customerRows=[...grouped.values()];renderCustomers();
}
function renderCustomers(){
 const q=String(document.getElementById('customer-search')?.value||'').toLowerCase();
 const box=document.getElementById('customers-list');const rows=customerRows.filter(c=>String(c.customer_name||'').toLowerCase().includes(q)||String(c.phone||'').includes(q));
 box.innerHTML=rows.map(c=>'<article class="manage-row customer-row"><div><strong>'+escapeHtml(c.customer_name||'Customer')+'</strong><small>'+escapeHtml(c.phone||'')+' · '+escapeHtml([c.address,c.district].filter(Boolean).join(', '))+'</small><small>'+c.count+' order(s) · Total '+money(c.spent)+'</small></div></article>').join('')||'<p class="empty">কোনো কাস্টমার পাওয়া যায়নি।</p>';
}
document.getElementById('customer-search')?.addEventListener('input',renderCustomers);

// Banner management uses the existing banners table.
async function loadBanners(){
 const box=document.getElementById('banners-list');if(!box)return;const{data,error}=await db.from('banners').select('id,title,image_url,link_url,is_active').order('created_at',{ascending:false});
 if(error){box.textContent='Banner loading failed: '+error.message;return;}
 box.innerHTML=(data||[]).map(b=>'<div class="manage-row"><div><strong>'+escapeHtml(b.title||'Banner')+'</strong><small>'+(b.is_active?'Active':'Hidden')+'</small><img class="banner-thumb" src="'+escapeHtml(b.image_url||'')+'" alt=""></div><div><button data-banner-edit="'+b.id+'">Edit</button> <button data-banner-delete="'+b.id+'">Delete</button></div></div>').join('')||'<p class="empty">No banners yet.</p>';
}
document.getElementById('banner-file-preview')?.closest('form')?.elements.banner_file?.addEventListener('change',e=>{const file=e.target.files?.[0],preview=document.getElementById('banner-file-preview'),msg=document.getElementById('banner-message');if(!file){preview.hidden=true;return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)){e.target.value='';msg.textContent='শুধু JPG, PNG বা WebP ছবি দিন।';return;}if(file.size>5*1024*1024){e.target.value='';preview.hidden=true;msg.textContent='ছবির সাইজ 5 MB-এর বেশি।';return;}preview.src=URL.createObjectURL(file);preview.hidden=false;});
document.getElementById('banner-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),msg=document.getElementById('banner-message'),file=f.elements.banner_file.files?.[0];let imageUrl=d.image_url||'';const btn=f.querySelector('[type="submit"]');btn.disabled=true;msg.textContent='Saving banner…';if(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){msg.textContent='JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ 5 MB)।';btn.disabled=false;return;}const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path='banners/'+Date.now()+'-'+crypto.randomUUID()+'.'+ext;const{error:uploadError}=await db.storage.from('fabzora-banners').upload(path,file,{contentType:file.type,upsert:false});if(uploadError){msg.textContent='Image upload failed: '+uploadError.message;btn.disabled=false;return;}imageUrl=db.storage.from('fabzora-banners').getPublicUrl(path).data.publicUrl;}if(!imageUrl){msg.textContent='একটি Banner ছবি Upload করুন অথবা Image URL দিন।';btn.disabled=false;return;}const payload={title:d.title||'',image_url:imageUrl,link_url:d.link_url||null,is_active:f.elements.is_active.checked};const result=d.id?await db.from('banners').update(payload).eq('id',Number(d.id)):await db.from('banners').insert(payload);msg.textContent=result.error?'Save failed: '+result.error.message:'Banner saved successfully.';btn.disabled=false;if(!result.error){f.reset();f.elements.id.value='';f.elements.is_active.checked=true;document.getElementById('banner-file-preview').hidden=true;await loadBanners();}});
document.getElementById('banner-cancel')?.addEventListener('click',()=>{const f=document.getElementById('banner-form');f.reset();f.elements.id.value='';});
document.getElementById('banners-list')?.addEventListener('click',async e=>{const edit=e.target.closest('[data-banner-edit]'),del=e.target.closest('[data-banner-delete]');if(edit){const{data}=await db.from('banners').select('*').eq('id',Number(edit.dataset.bannerEdit)).single();if(data){const f=document.getElementById('banner-form');for(const k of ['id','title','image_url','link_url'])f.elements[k].value=data[k]||'';f.elements.is_active.checked=!!data.is_active;}}if(del&&confirm('এই ব্যানার মুছে ফেলবেন?')){const{error}=await db.from('banners').delete().eq('id',Number(del.dataset.bannerDelete));if(error)alert(error.message);else await loadBanners();}});

// Coupons are kept in the existing settings JSON to avoid a schema migration.
let couponRows=[];
async function loadCoupons(){const{data,error}=await db.from('settings').select('data').eq('id',1).maybeSingle();if(error)return;couponRows=Array.isArray(data?.data?.coupons)?data.data.coupons:[];renderCoupons();}
function renderCoupons(){const box=document.getElementById('coupons-list');if(!box)return;box.innerHTML=couponRows.map((c,i)=>'<div class="manage-row"><div><strong>'+escapeHtml(c.code)+'</strong><small>'+(c.type==='percent'?c.value+'%':money(c.value))+' discount · '+(c.active?'Active':'Inactive')+(c.expires?' · Expires '+escapeHtml(c.expires):'')+'</small></div><button data-coupon-delete="'+i+'">Delete</button></div>').join('')||'<p class="empty">কোনো কুপন তৈরি হয়নি।</p>';}
async function saveCouponRows(){const {data,error:readError}=await db.from('settings').select('data').eq('id',1).single();if(readError)throw readError;const next={...(data.data||{}),coupons:couponRows};const{error}=await db.from('settings').update({data:next}).eq('id',1);if(error)throw error;currentStoreSettings=next;}
document.getElementById('coupon-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));const row={code:d.code.trim().toUpperCase(),type:d.type,value:Number(d.value),expires:d.expires||null,minimum:Number(d.minimum||0),active:f.elements.active.checked};couponRows=couponRows.filter(x=>x.code!==row.code);couponRows.push(row);try{await saveCouponRows();document.getElementById('coupon-message').textContent='Coupon saved.';f.reset();f.elements.active.checked=true;renderCoupons();}catch(err){document.getElementById('coupon-message').textContent='Save failed: '+err.message;}});
document.getElementById('coupons-list')?.addEventListener('click',async e=>{const b=e.target.closest('[data-coupon-delete]');if(!b)return;couponRows.splice(Number(b.dataset.couponDelete),1);try{await saveCouponRows();renderCoupons();}catch(err){alert(err.message);}});

// Sales reports are calculated from existing order and order-item JSON snapshots.
function loadReports(){const select=document.getElementById('report-range');if(!select)return;const render=()=>{const now=new Date(),range=select.value,cutoff=new Date(now);if(range==='day')cutoff.setHours(0,0,0,0);if(range==='week')cutoff.setDate(now.getDate()-7);if(range==='month')cutoff.setDate(now.getDate()-30);const rows=orderRows.filter(o=>range==='all'||new Date(o.created_at)>=cutoff).filter(o=>!['cancelled','canceled'].includes(String(o.status).toLowerCase()));const sales=rows.reduce((n,o)=>n+Number(o.total_amount||o.total||0),0);document.getElementById('report-orders').textContent=rows.length;document.getElementById('report-sales').textContent=money(sales);document.getElementById('report-average').textContent=money(rows.length?sales/rows.length:0);document.getElementById('report-delivered').textContent=rows.filter(o=>String(o.status).toLowerCase()==='delivered').length;const popular={};rows.forEach(o=>(Array.isArray(o.items)?o.items:[]).forEach(i=>{const name=i.product_name||i.name||'Product';popular[name]=(popular[name]||0)+Number(i.quantity||i.qty||1);}));document.getElementById('popular-products').innerHTML=Object.entries(popular).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n,q])=>'<div class="manage-row"><strong>'+escapeHtml(n)+'</strong><span>'+q+' sold</span></div>').join('')||'<p class="empty">No product sales data.</p>';};select.addEventListener('change',render);render();}

 
// Domain & Hosting management (server-side Cloudflare credentials only).
async function loadDomainHosting(){
 const box=document.getElementById("domain-list");if(!box||!db)return;
 box.innerHTML='<p class="muted">লোড হচ্ছে...</p>';
 const {data,error}=await db.functions.invoke("domain-hosting",{method:"GET"});
 if(error){
  let detail=error.message||"Unknown error";
  try{if(error.context&&typeof error.context.json==="function"){const body=await error.context.json();detail=body.details||body.error||detail;}}catch(_){}
  box.innerHTML='<p class="empty">ডোমেইন তালিকা লোড হয়নি: '+escapeHtml(String(detail))+'</p>';return;
 }
 const domains=data?.domains||[];
 box.innerHTML=domains.length?domains.map(d=>'<div class="manage-row"><div><strong>'+escapeHtml(d.name||"")+'</strong><small>'+escapeHtml(d.status||"Status pending")+'</small></div></div>').join(""):'<p class="empty">এখনো কোনো custom domain যুক্ত নেই।</p>';
}
document.getElementById("domain-refresh")?.addEventListener("click",loadDomainHosting);
document.getElementById("domain-add-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const input=document.getElementById("new-domain-name"),msg=document.getElementById("domain-message"),button=e.submitter;
 const domain=input.value.trim();if(!domain)return;
 if(button)button.disabled=true;msg.textContent="Cloudflare-এ যোগ করা হচ্ছে...";
 const {data,error}=await db.functions.invoke("domain-hosting",{body:{domain}});
 if(button)button.disabled=false;
 if(error){msg.textContent="যোগ করা যায়নি: "+error.message;return;}
 msg.textContent=data?.message||"Domain request submitted.";input.value="";await loadDomainHosting();
});



/* Abandoned checkout customers: one row per saved phone number. */
function abandonedEsc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function abandonedPhoneKey(v){
 let d=String(v||"").replace(/\D/g,"");
 if(d.startsWith("880")&&d.length===13)d="0"+d.slice(3);
 return d;
}
async function loadAbandonedCartAnalytics(){
 const box=document.getElementById("abandoned-cart-list");if(!box||!db)return;
 box.innerHTML='<p class="empty">ডেটা লোড হচ্ছে…</p>';
 const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
 const [lr,or]=await Promise.all([
  db.from("store_checkout_leads").select("id,customer_name,phone,created_at").gte("created_at",since).order("created_at",{ascending:false}).limit(1000),
  db.from("orders").select("phone,customer_phone,created_at").gte("created_at",since).limit(5000)
 ]);
 if(lr.error){box.innerHTML='<p class="muted">Checkout lead ডেটা লোড হয়নি: '+abandonedEsc(lr.error.message)+'</p>';return;}
 const orderedPhones=new Set();
 (or.data||[]).forEach(o=>{const key=abandonedPhoneKey(o.phone||o.customer_phone);if(key)orderedPhones.add(key);});
 const leads=(lr.data||[]).filter(x=>!orderedPhones.has(abandonedPhoneKey(x.phone)));
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=Number(value||0).toLocaleString("bn-BD");};
 set("abandoned-cart-count",leads.length);set("abandoned-checkout-count",leads.length);set("abandoned-product-count",leads.length);
 box.innerHTML=leads.length?leads.map((x,i)=>'<article class="manage-row abandoned-cart-row"><div><strong>'+(i+1)+'. '+abandonedEsc(x.customer_name||"নাম নেই")+'</strong><small>মোবাইল: <a href="tel:'+abandonedEsc(x.phone)+'">'+abandonedEsc(x.phone)+'</a></small><small>'+new Date(x.created_at).toLocaleString("bn-BD")+'</small></div><span class="abandoned-status">অর্ডার হয়নি</span></article>').join(""):'<p class="empty">গত ৩০ দিনে কোনো অসম্পন্ন Checkout Lead নেই।</p>';
 const updated=document.getElementById("abandoned-cart-updated");if(updated)updated.textContent="সর্বশেষ আপডেট: "+new Date().toLocaleTimeString("bn-BD");
}
document.getElementById("refresh-abandoned-carts")?.addEventListener("click",loadAbandonedCartAnalytics);


// BDCourier integration: API key is stored server-side, never in browser storage.
function courierEscape(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function courierNumber(v){const n=Number(v);return Number.isFinite(n)?n.toLocaleString("bn-BD"):"—";}
function courierRenderResult(payload){
 const box=document.getElementById("bdcourier-results");if(!box)return;
 // Supabase Edge Function may return the API body directly or inside a data/result envelope.
 let response=payload?.result??payload;
 if(response?.data?.data&&response?.data?.status)response=response.data;
 const courierData=response?.data&&typeof response.data==="object"?response.data:{};
 const summary=courierData.summary||response?.summary||{};
 const pick=(obj,keys)=>{for(const k of keys)if(obj?.[k]!==undefined&&obj?.[k]!==null)return obj[k];return null;};
 const total=pick(summary,["total_parcel","totalParcel","total"]);
 const delivered=pick(summary,["success_parcel","delivered","received","success"]);
 const cancelled=pick(summary,["cancelled_parcel","cancelled","canceled"]);
 const ratio=pick(summary,["success_ratio","successRatio"])??pick(response,["success_ratio"]);
 const risk=response?.risk_verdict??response?.risk_level??courierData?.risk_verdict??null;
 const riskLabel=typeof risk==="object"?(risk.label||risk.level||"Review"):risk;
 const cards=[["মোট পার্সেল",total],["Delivered / Received",delivered],["Cancelled",cancelled],["Success Rate",ratio===null?"—":(String(ratio).includes("%")?ratio:ratio+"%")]];
 let out='<div class="bdcourier-summary">'+cards.map(([label,value])=>'<article><span>'+label+'</span><strong>'+courierEscape(value===null?"—":typeof value==="number"?courierNumber(value):value)+'</strong></article>').join("")+'</div>';
 if(riskLabel){out+='<p class="bdcourier-risk"><b>Risk Level:</b> '+courierEscape(String(riskLabel).toUpperCase())+'</p>';if(typeof risk==="object"&&risk.action)out+='<p class="courier-history-note">'+courierEscape(risk.action)+'</p>';if(typeof risk==="object"&&Array.isArray(risk.reasons)&&risk.reasons.length)out+='<p class="courier-history-note">'+risk.reasons.map(courierEscape).join(" · ")+'</p>';}
 const rows=Object.entries(courierData).filter(([key,value])=>key!=="summary"&&value&&typeof value==="object"&&!Array.isArray(value));
 if(rows.length){
  out+='<h3>কুরিয়ারভিত্তিক রিপোর্ট</h3><div class="bdcourier-table-wrap"><table class="bdcourier-table"><thead><tr><th>Courier</th><th>Total</th><th>Delivered</th><th>Cancelled</th><th>Success</th></tr></thead><tbody>';
  out+=rows.map(([key,x])=>'<tr><td>'+courierEscape(x.name||key)+'</td><td>'+courierEscape(courierNumber(x.total_parcel??x.total))+'</td><td>'+courierEscape(courierNumber(x.success_parcel??x.delivered))+'</td><td>'+courierEscape(courierNumber(x.cancelled_parcel??x.cancelled))+'</td><td>'+courierEscape(x.success_ratio===undefined?"—":x.success_ratio+"%")+'</td></tr>').join("");
  out+='</tbody></table></div>';
 }else if(total===null&&delivered===null&&cancelled===null){out+='<pre class="bdcourier-raw">'+courierEscape(JSON.stringify(response,null,2))+'</pre>';}
 box.innerHTML=out;
}
document.getElementById("save-bdcourier-key")?.addEventListener("click",async()=>{
 const input=document.getElementById("bdcourier-api-key"),status=document.getElementById("bdcourier-key-status"),button=document.getElementById("save-bdcourier-key");
 const key=input?.value.trim();if(!key){status.textContent="আগে API Key পেস্ট করুন।";input?.focus();return;}
 button.disabled=true;status.textContent="নিরাপদে সংরক্ষণ হচ্ছে...";
 const {data,error}=await db.functions.invoke("courier-check",{body:{action:"save_key",api_key:key}});
 button.disabled=false;
 if(error){status.textContent="Save হয়নি: "+error.message;return;}
 input.value="";status.textContent=data?.message||"API Key সংরক্ষণ হয়েছে।";
});
document.getElementById("search-courier-history")?.addEventListener("click",async()=>{
 const input=document.getElementById("courier-history-phone"),message=document.getElementById("courier-history-message"),button=document.getElementById("search-courier-history"),box=document.getElementById("bdcourier-results");
 const phone=(input?.value||"").trim();if(!phone){message.textContent="আগে ফোন নম্বর লিখুন।";input?.focus();return;}
 button.disabled=true;message.textContent="কুরিয়ার হিস্ট্রি খোঁজা হচ্ছে...";box.innerHTML="";
 const {data,error}=await db.functions.invoke("courier-check",{body:{action:"search",phone}});
 button.disabled=false;
 if(error){let detail=error.message||"Search failed";try{if(error.context?.json){const b=await error.context.json();detail=b.error||detail;}}catch(_){}message.textContent="সার্চ হয়নি: "+detail;return;}
 message.textContent="সার্চ সম্পন্ন হয়েছে।";courierRenderResult(data);
});


// Order tools: customer history, printable invoice and stock alerts.
(function(){
 const esc=escapeHtml;
 const phoneKey=v=>{let p=String(v||'').replace(/\D/g,'');return p.startsWith('880')&&p.length===13?'0'+p.slice(3):p;};
 const total=o=>Number(o.total_amount??o.total??0);
 const cancelled=o=>['cancelled','canceled'].includes(String(o.status||'').toLowerCase());
 const delivered=o=>String(o.status||'').toLowerCase()==='delivered';
 const history=document.getElementById('customers-list');
 if(history){
  history.addEventListener('click',e=>{
   const b=e.target.closest('[data-customer-history]');if(!b)return;
   const c=customerRows[Number(b.dataset.customerHistory)];if(!c)return;
   let panel=document.getElementById('customer-history-detail');
   if(!panel){panel=document.createElement('section');panel.id='customer-history-detail';history.after(panel);}
   const rows=orderRows.filter(o=>phoneKey(o.phone||o.customer_phone)===phoneKey(c.phone));
   panel.innerHTML='<h3>অর্ডার ইতিহাস: '+esc(c.customer_name||c.phone)+'</h3>'+rows.map(o=>'<p>#'+esc(o.order_no||o.id)+' · '+esc(statusLabel(o.status))+' · '+money(total(o))+'</p>').join('');
  });
  const original=renderCustomers;
  renderCustomers=function(){original();history.querySelectorAll('.customer-row').forEach((row,i)=>{
   const name=row.querySelector('strong')?.textContent,phone=row.querySelector('small')?.textContent||'';
   const idx=customerRows.findIndex(c=>(c.customer_name||'Customer')===name&&phone.includes(c.phone||''));
   if(idx>=0){const b=document.createElement('button');b.type='button';b.dataset.customerHistory=idx;b.textContent='অর্ডার ইতিহাস';row.append(b);}
  });};
 }
 const detail=document.getElementById('order-detail');
 detail?.addEventListener('click',e=>{
  const b=e.target.closest('[data-print-invoice]');if(!b)return;
  const o=orderRows.find(x=>String(x.id)===b.dataset.printInvoice);if(!o)return;
  const win=window.open('','_blank');if(!win){alert('প্রিন্টের জন্য পপআপ অনুমতি দিন।');return;}
  const items=Array.isArray(o.items)?o.items:[];
  win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Fabzora Invoice</title><style>body{font:16px sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #aaa;padding:8px;text-align:left}@media print{button{display:none}}</style></head><body><h1>FABZORA</h1><h2>Invoice #'+esc(o.order_no||o.id)+'</h2><p>'+esc(o.customer_name||'')+' · '+esc(o.phone||o.customer_phone||'')+'</p><p>'+esc([o.address,o.area,o.upazila,o.district].filter(Boolean).join(', '))+'</p><table><tr><th>Product</th><th>Qty</th><th>Price</th></tr>'+items.map(i=>'<tr><td>'+esc(i.product_name||i.name||'Product')+' '+esc(i.size||'')+' '+esc(i.color||'')+'</td><td>'+esc(i.quantity||i.qty||1)+'</td><td>'+money(i.price||i.unit_price)+'</td></tr>').join('')+'</table><h2>Total: '+money(total(o))+'</h2><button onclick="window.print()">Print</button></body></html>');win.document.close();win.focus();win.print();
 });
 const originalDetail=renderOrderDetail;
 renderOrderDetail=function(id){originalDetail(id);if(detail&&!detail.hidden){const b=document.createElement('button');b.type='button';b.className='secondary';b.dataset.printInvoice=String(id);b.textContent='ইনভয়েস প্রিন্ট';detail.append(b);}};
 const inv=document.getElementById('inventory-list');
 if(inv){const alertBox=document.createElement('p');alertBox.id='low-stock-alert';inv.before(alertBox);
 const refresh=()=>{const low=products.filter(p=>p.stock_quantity<=5);alertBox.textContent=low.length?'কম স্টক (৫ বা কম): '+low.map(p=>p.name+' ('+p.stock_quantity+')').join(', '):'কম স্টক নেই।';};
 const old=renderInventory;renderInventory=function(){old();refresh();};refresh();}
 const report=document.querySelector('[data-view="reports"]');
 if(report){const panel=document.createElement('section');panel.className='panel';panel.innerHTML='<h2>বিক্রয় ও COD হিসাব</h2><div id="cod-report"></div><p class="muted">লাভের জন্য পণ্যের ক্রয়মূল্য ও অন্যান্য খরচ প্রয়োজন। এখানে বিক্রয় ও ডেলিভারি স্ট্যাটাস দেখানো হয়।</p>';report.append(panel);
 const update=()=>{const range=document.getElementById('report-range').value,cut=new Date();if(range==='day')cut.setHours(0,0,0,0);if(range==='week')cut.setDate(cut.getDate()-7);if(range==='month')cut.setDate(cut.getDate()-30);
 const rows=orderRows.filter(o=>range==='all'||new Date(o.created_at)>=cut);
 const sum=arr=>arr.reduce((n,o)=>n+total(o),0);
 document.getElementById('cod-report').innerHTML='<p>ডেলিভারি সম্পন্ন: '+money(sum(rows.filter(delivered)))+'</p><p>ডেলিভারিতে: '+money(sum(rows.filter(o=>String(o.status).toLowerCase()==='shipped')))+'</p><p>বাতিল: '+rows.filter(cancelled).length+'টি</p><p class="muted">ডেলিভারি সম্পন্ন মানেই কুরিয়ার থেকে টাকা পাওয়া নয়।</p>';};
 document.getElementById('report-range').addEventListener('change',update);
 const old=loadReports;loadReports=function(){old();update();};update();
 }

/* Live dashboard enhancements; all metrics use the existing Supabase-backed data. */
let fabzoraDashboardRange="today",fabzoraSalesChart=null,fabzoraStatusChart=null;
const fabzoraStatusNames={pending:"Pending",confirmed:"Confirmed",packing:"Packing",shipped:"Shipped",delivered:"Delivered",cancelled:"Cancelled",canceled:"Cancelled"};
function fabzoraOrderTotal(o){return Number(o.total_amount||o.total||0);}
function fabzoraDateRangeRows(){const now=new Date();let start=null;if(fabzoraDashboardRange==="today"){start=new Date(now);start.setHours(0,0,0,0);}if(fabzoraDashboardRange==="7d"){start=new Date(now);start.setDate(start.getDate()-6);start.setHours(0,0,0,0);}if(fabzoraDashboardRange==="30d"){start=new Date(now);start.setDate(start.getDate()-29);start.setHours(0,0,0,0);}return orderRows.filter(o=>!start||new Date(o.created_at)>=start);}
function fabzoraDashboardChartData(rows){const days=fabzoraDashboardRange==="today"?1:fabzoraDashboardRange==="7d"?7:fabzoraDashboardRange==="30d"?30:14,buckets=new Map();for(let i=days-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);d.setHours(0,0,0,0);buckets.set(d.toISOString().slice(0,10),{label:days===1?"আজ":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short"}),revenue:0,orders:0});}rows.forEach(o=>{const b=buckets.get(new Date(o.created_at).toISOString().slice(0,10));if(b){b.orders++;if(!["cancelled","canceled"].includes(String(o.status).toLowerCase()))b.revenue+=fabzoraOrderTotal(o);}});return [...buckets.values()];}
function refreshFabzoraDashboard(){
 try {
  const rows=fabzoraDateRangeRows(),valid=rows.filter(o=>!["cancelled","canceled"].includes(String(o.status||"").toLowerCase())),revenue=valid.reduce((n,o)=>n+fabzoraOrderTotal(o),0),active=orderRows.filter(o=>["pending","confirmed","packing","shipped"].includes(String(o.status||"").toLowerCase())).length,pending=orderRows.filter(o=>String(o.status||"").toLowerCase()==="pending"&&String(o.payment_method||"cod").toLowerCase()==="cod").length,low=products.filter(p=>Number(p.stock_quantity||0)<=5);
  const put=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  put("dash-revenue",money(revenue));put("dash-active-orders",active.toLocaleString("bn-BD"));put("dash-pending-orders",pending.toLocaleString("bn-BD"));put("dash-low-stock",low.length.toLocaleString("bn-BD"));put("dash-revenue-note",rows.length.toLocaleString("bn-BD")+"টি অর্ডার · বাতিল বাদে");put("dash-chart-subtitle",fabzoraDashboardRange==="today"?"আজকের বিক্রয়":fabzoraDashboardRange==="7d"?"গত ৭ দিনের বিক্রয়":fabzoraDashboardRange==="30d"?"গত ৩০ দিনের বিক্রয়":"সাম্প্রতিক বিক্রয়");
  const recent=document.getElementById("dash-recent-orders"),matched=orderRows.slice(0,7);
  if(recent)recent.innerHTML=matched.length?matched.map(o=>'<div class="dashboard-order-row"><div><strong>#'+escapeHtml(o.order_no||o.id)+' · '+escapeHtml(o.customer_name||"Customer")+'</strong><small>'+escapeHtml(o.phone||o.customer_phone||"")+' · '+(o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"")+'</small></div><span>'+escapeHtml(statusLabel(o.status))+'</span><b>'+money(fabzoraOrderTotal(o))+'</b></div>').join(""):'<p class="empty">কোনো অর্ডার পাওয়া যায়নি।</p>';
  const activity=document.getElementById("dash-activity-feed");
  if(activity)activity.innerHTML=orderRows.slice(0,6).map(o=>'<div class="dashboard-activity-row"><span class="dashboard-activity-dot"></span><div><strong>অর্ডার #'+escapeHtml(o.order_no||o.id)+' · '+escapeHtml(statusLabel(o.status))+'</strong><small>'+escapeHtml(o.customer_name||"Customer")+' · '+(o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"")+'</small></div></div>').join("")||'<p class="empty">এখনো কোনো অর্ডার নেই।</p>';
  const chartRows=fabzoraDashboardChartData(rows),salesCanvas=document.getElementById("fabzora-sales-chart");
  if(window.Chart&&salesCanvas){try{const dark=document.body.classList.contains("fabzora-dark"),grid=dark?"rgba(255,255,255,.09)":"rgba(15,23,42,.08)",ticks=dark?"#cbd5e1":"#64748b";if(fabzoraSalesChart)fabzoraSalesChart.destroy();fabzoraSalesChart=new Chart(salesCanvas,{type:"line",data:{labels:chartRows.map(x=>x.label),datasets:[{label:"Revenue",data:chartRows.map(x=>x.revenue),borderColor:"#4f46e5",backgroundColor:"rgba(79,70,229,.12)",fill:true,tension:.35,yAxisID:"y"},{label:"Orders",data:chartRows.map(x=>x.orders),borderColor:"#0d9488",backgroundColor:"rgba(13,148,136,.08)",tension:.3,yAxisID:"y1"}]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},plugins:{legend:{labels:{color:ticks}}},scales:{x:{ticks:{color:ticks},grid:{display:false}},y:{beginAtZero:true,ticks:{color:ticks},grid:{color:grid}},y1:{beginAtZero:true,position:"right",ticks:{color:ticks,precision:0},grid:{drawOnChartArea:false}}}}});}catch(chartError){console.error("Fabzora sales chart failed:",chartError);}}
  const statuses=["delivered","shipped","packing","confirmed","pending","cancelled"],colors=["#10b981","#6366f1","#0d9488","#8b5cf6","#f59e0b","#f43f5e"],counts=statuses.map(k=>orderRows.filter(o=>String(o.status||"").toLowerCase()===k||(k==="cancelled"&&String(o.status||"").toLowerCase()==="canceled")).length),labels=statuses.map(k=>fabzoraStatusNames[k]),canvas=document.getElementById("fabzora-status-chart");
  if(window.Chart&&canvas){try{if(fabzoraStatusChart)fabzoraStatusChart.destroy();fabzoraStatusChart=new Chart(canvas,{type:"doughnut",data:{labels,datasets:[{data:counts,backgroundColor:colors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{display:false}}}});}catch(chartError){console.error("Fabzora status chart failed:",chartError);}}
  const legend=document.getElementById("dash-status-legend");if(legend)legend.innerHTML=labels.map((name,i)=>'<span><i style="background:'+colors[i]+'"></i>'+name+' <b>'+counts[i]+'</b></span>').join("");
 } catch(error) {
  console.error("Fabzora dashboard render failed:",error);
  ["dash-recent-orders","dash-activity-feed"].forEach(id=>{const el=document.getElementById(id);if(el&&el.querySelector(".empty")?.textContent.includes("লোড হচ্ছে"))el.innerHTML='<p class="empty">ড্যাশবোর্ড দেখাতে সমস্যা হয়েছে। রিফ্রেশ করুন।</p>';});
 }
}
document.querySelectorAll("[data-dashboard-range]").forEach(btn=>btn.addEventListener("click",()=>{fabzoraDashboardRange=btn.dataset.dashboardRange;document.querySelectorAll("[data-dashboard-range]").forEach(x=>x.classList.toggle("active",x===btn));refreshFabzoraDashboard();}));
document.getElementById("dashboard-search")?.addEventListener("input",refreshFabzoraDashboard);
document.getElementById("dashboard-pending-alert")?.addEventListener("click",()=>{showAdminPage("orders");document.querySelector('[data-order-filter="pending"]')?.click();});
document.getElementById("admin-theme-toggle")?.addEventListener("click",()=>{document.body.classList.toggle("fabzora-dark");try{localStorage.setItem("fabzora-admin-theme",document.body.classList.contains("fabzora-dark")?"dark":"light");}catch(e){}refreshFabzoraDashboard();});
try{if(localStorage.getItem("fabzora-admin-theme")==="dark")document.body.classList.add("fabzora-dark");}catch(e){}

// Pathao Developer API credentials: stored server-side only.
const pathaoForm=document.getElementById("pathao-api-form");
async function pathaoApiRequest(payload={}){
 const {data,error}=await db.functions.invoke("pathao-integration",{body:payload});
 if(error) throw new Error(error.message||"Pathao service unavailable");
 if(data?.error) throw new Error(data.error);
 return data;
}
async function loadPathaoApiStatus(){
 const msg=document.getElementById("pathao-api-message");if(!msg)return;
 msg.textContent="Pathao API configuration যাচাই হচ্ছে…";
 try{const d=await pathaoApiRequest({action:"status"});msg.textContent=d.configured?"Pathao API credentials নিরাপদে সংরক্ষিত আছে। Connection test পরবর্তী ধাপ।":"Pathao API credentials এখনো সংরক্ষণ করা হয়নি।";}
 catch(e){msg.textContent="Status পাওয়া যায়নি: "+e.message;}
}
pathaoForm?.addEventListener("submit",async e=>{
 e.preventDefault();const btn=document.getElementById("pathao-save-btn"),msg=document.getElementById("pathao-api-message");
 const payload={action:"save",client_id:document.getElementById("pathao-client-id").value.trim(),client_secret:document.getElementById("pathao-client-secret").value,username:document.getElementById("pathao-username").value.trim(),password:document.getElementById("pathao-password").value,store_id:document.getElementById("pathao-store-id").value.trim()};
 btn.disabled=true;msg.textContent="নিরাপদে সংরক্ষণ হচ্ছে…";
 try{const d=await pathaoApiRequest(payload);msg.textContent=d.message||"Pathao credentials নিরাপদে সংরক্ষিত হয়েছে।";document.getElementById("pathao-client-secret").value="";document.getElementById("pathao-password").value="";}
 catch(err){msg.textContent="সংরক্ষণ হয়নি: "+err.message;}
 btn.disabled=false;
});
document.getElementById("pathao-check-btn")?.addEventListener("click",loadPathaoApiStatus);

// Sidebar navigation: every admin module opens on its own page.
function showAdminPage(page){
 document.querySelectorAll(".admin-page").forEach(el=>el.classList.toggle("active",el.dataset.view===page));
 document.querySelectorAll(".menu-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
}
document.querySelector(".sidebar")?.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)showAdminPage(b.dataset.page);});
document.querySelector('[data-view="dashboard"]')?.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){showAdminPage(b.dataset.page);if(b.dataset.page==="products")document.getElementById("add-toggle")?.click();}});
document.querySelector("[data-admin-home]")?.addEventListener("click",e=>{e.preventDefault();showAdminPage("dashboard");window.scrollTo({top:0,behavior:"smooth"});});
document.querySelector(".quick-links")?.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)showAdminPage(b.dataset.go);});

async function loadCategories(){
 const box=document.getElementById("categories-list");if(!box)return;
 const {data,error}=await db.from("categories").select("id,name,slug,is_active").order("name");
 const saved=error?[]:(data||[]);
 const names=[...new Set([...saved.map(x=>x.name),...products.map(x=>x.category)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const dl=document.getElementById("category-options");if(dl)dl.innerHTML=names.map(n=>'<option value="'+escapeHtml(n)+'"></option>').join("");
 box.innerHTML=names.length?names.map(n=>'<div class="manage-row"><strong>'+escapeHtml(n)+'</strong><span class="muted">'+(products.filter(p=>p.category===n).length)+' product(s)</span></div>').join(""):'<p class="empty">No categories yet. Add your first category above.</p>';
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.getElementById("category-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const input=document.getElementById("new-category-name"),name=input.value.trim();if(!name)return;
 const slug=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||("category-"+Date.now());
 const {error}=await db.from("categories").insert({name,slug,is_active:true});
 if(error){document.getElementById("category-message").textContent="Category save failed: "+error.message;return;}
 input.value="";document.getElementById("category-message").textContent="Category added. You can now select it when adding a product.";await loadCategories();
});
function renderInventory(){
 const box=document.getElementById("inventory-list");if(!box)return;
 box.innerHTML=products.length?products.map(p=>'<div class="manage-row inventory-row"><div><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(p.category)+' · '+money(p.price)+'</small></div><label>Stock<input type="number" min="0" step="1" value="'+p.stock_quantity+'" data-stock="'+p.id+'"></label><button class="secondary" data-save-stock="'+p.id+'">Save</button></div>').join(""):'<p class="empty">No products found.</p>';
}
document.getElementById("inventory-list")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-save-stock]");if(!b)return;const id=Number(b.dataset.saveStock),input=document.querySelector('[data-stock="'+id+'"]'),qty=Math.max(0,Math.floor(Number(input.value||0)));b.disabled=true;
 const {error}=await db.from("products").update({stock_quantity:qty}).eq("id",id);b.disabled=false;
 if(error){alert("Stock update failed: "+error.message);return;}const p=products.find(x=>x.id===id);if(p)p.stock_quantity=qty;
 document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+p.stock_quantity,0).toLocaleString("en-BD");input.value=qty;b.textContent="Saved";setTimeout(()=>b.textContent="Save",1200);
});



// Website settings: stored in the existing settings row (id=1); all unknown keys are preserved.
let currentStoreSettings={};
async function loadWebsiteSettings(){
 const message=document.getElementById("settings-message");
 const {data,error}=await db.from("settings").select("id,data").eq("id",1).maybeSingle();
 if(error){message.textContent="Settings load failed: "+error.message;return;}
 currentStoreSettings=data?.data||{};
 const d=currentStoreSettings;
 const defaults={storeName:"Fabzora",deliveryInside:70,deliveryOutside:Number(d.delivery||120),orderNote:"আপনাকে কল করে অর্ডার কনফার্ম করা হবে"};
 const form=document.getElementById("settings-form");
 for(const [key,el] of Object.entries(Object.fromEntries(Array.from(form.elements).filter(x=>x.name).map(x=>[x.name,x])))){
  const value=d[key]??defaults[key]??"";
  el.value=value;
 }
}
document.getElementById("settings-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector('[type="submit"]'),message=document.getElementById("settings-message");
 button.disabled=true;message.textContent="Saving settings…";
 const fd=new FormData(form);const {data:latest,error:readError}=await db.from("settings").select("data").eq("id",1).maybeSingle();if(readError){button.disabled=false;message.textContent="Settings load failed: "+readError.message;return;}const next={...(latest?.data||currentStoreSettings)};
 for(const [key,value] of fd.entries())next[key]=String(value).trim();
 next.deliveryInside=Math.max(0,Number(fd.get("deliveryInside")||0));
 next.deliveryOutside=Math.max(0,Number(fd.get("deliveryOutside")||0));
 // Keep the legacy delivery field aligned with outside-Dhaka delivery for existing storefront readers.
 next.delivery=next.deliveryOutside;
 const {error}=await db.from("settings").upsert({id:1,data:next},{onConflict:"id"});
 button.disabled=false;
 if(error){message.textContent="Settings save failed: "+error.message;return;}
 currentStoreSettings=next;message.textContent="Website settings saved successfully.";
});


// Customers: grouped from existing orders, with no new personal-data table.
let customerRows=[];
async function loadCustomers(){
 const {data,error}=await db.from('orders').select('*').order('created_at',{ascending:false});
 const box=document.getElementById('customers-list');if(!box)return;if(error){box.textContent='Customer data unavailable: '+error.message;return;}
 const grouped=new Map();(data||[]).forEach(o=>{const key=o.phone||o.customer_name||'unknown';if(!grouped.has(key))grouped.set(key,{...o,count:0,spent:0,orders:[]});const c=grouped.get(key);c.count++;c.spent+=Number(o.total_amount||o.total||0);c.orders.push(o);});
 customerRows=[...grouped.values()];renderCustomers();
}
function renderCustomers(){
 const q=String(document.getElementById('customer-search')?.value||'').toLowerCase();
 const box=document.getElementById('customers-list');const rows=customerRows.filter(c=>String(c.customer_name||'').toLowerCase().includes(q)||String(c.phone||'').includes(q));
 box.innerHTML=rows.map(c=>'<article class="manage-row customer-row"><div><strong>'+escapeHtml(c.customer_name||'Customer')+'</strong><small>'+escapeHtml(c.phone||'')+' · '+escapeHtml([c.address,c.district].filter(Boolean).join(', '))+'</small><small>'+c.count+' order(s) · Total '+money(c.spent)+'</small></div></article>').join('')||'<p class="empty">কোনো কাস্টমার পাওয়া যায়নি।</p>';
}
document.getElementById('customer-search')?.addEventListener('input',renderCustomers);

// Banner management uses the existing banners table.
async function loadBanners(){
 const box=document.getElementById('banners-list');if(!box)return;const{data,error}=await db.from('banners').select('id,title,image_url,link_url,is_active').order('created_at',{ascending:false});
 if(error){box.textContent='Banner loading failed: '+error.message;return;}
 box.innerHTML=(data||[]).map(b=>'<div class="manage-row"><div><strong>'+escapeHtml(b.title||'Banner')+'</strong><small>'+(b.is_active?'Active':'Hidden')+'</small><img class="banner-thumb" src="'+escapeHtml(b.image_url||'')+'" alt=""></div><div><button data-banner-edit="'+b.id+'">Edit</button> <button data-banner-delete="'+b.id+'">Delete</button></div></div>').join('')||'<p class="empty">No banners yet.</p>';
}
document.getElementById('banner-file-preview')?.closest('form')?.elements.banner_file?.addEventListener('change',e=>{const file=e.target.files?.[0],preview=document.getElementById('banner-file-preview'),msg=document.getElementById('banner-message');if(!file){preview.hidden=true;return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)){e.target.value='';msg.textContent='শুধু JPG, PNG বা WebP ছবি দিন।';return;}if(file.size>5*1024*1024){e.target.value='';preview.hidden=true;msg.textContent='ছবির সাইজ 5 MB-এর বেশি।';return;}preview.src=URL.createObjectURL(file);preview.hidden=false;});
document.getElementById('banner-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),msg=document.getElementById('banner-message'),file=f.elements.banner_file.files?.[0];let imageUrl=d.image_url||'';const btn=f.querySelector('[type="submit"]');btn.disabled=true;msg.textContent='Saving banner…';if(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){msg.textContent='JPG, PNG বা WebP ছবি দিন (সর্বোচ্চ 5 MB)।';btn.disabled=false;return;}const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path='banners/'+Date.now()+'-'+crypto.randomUUID()+'.'+ext;const{error:uploadError}=await db.storage.from('fabzora-banners').upload(path,file,{contentType:file.type,upsert:false});if(uploadError){msg.textContent='Image upload failed: '+uploadError.message;btn.disabled=false;return;}imageUrl=db.storage.from('fabzora-banners').getPublicUrl(path).data.publicUrl;}if(!imageUrl){msg.textContent='একটি Banner ছবি Upload করুন অথবা Image URL দিন।';btn.disabled=false;return;}const payload={title:d.title||'',image_url:imageUrl,link_url:d.link_url||null,is_active:f.elements.is_active.checked};const result=d.id?await db.from('banners').update(payload).eq('id',Number(d.id)):await db.from('banners').insert(payload);msg.textContent=result.error?'Save failed: '+result.error.message:'Banner saved successfully.';btn.disabled=false;if(!result.error){f.reset();f.elements.id.value='';f.elements.is_active.checked=true;document.getElementById('banner-file-preview').hidden=true;await loadBanners();}});
document.getElementById('banner-cancel')?.addEventListener('click',()=>{const f=document.getElementById('banner-form');f.reset();f.elements.id.value='';});
document.getElementById('banners-list')?.addEventListener('click',async e=>{const edit=e.target.closest('[data-banner-edit]'),del=e.target.closest('[data-banner-delete]');if(edit){const{data}=await db.from('banners').select('*').eq('id',Number(edit.dataset.bannerEdit)).single();if(data){const f=document.getElementById('banner-form');for(const k of ['id','title','image_url','link_url'])f.elements[k].value=data[k]||'';f.elements.is_active.checked=!!data.is_active;}}if(del&&confirm('এই ব্যানার মুছে ফেলবেন?')){const{error}=await db.from('banners').delete().eq('id',Number(del.dataset.bannerDelete));if(error)alert(error.message);else await loadBanners();}});

// Coupons are kept in the existing settings JSON to avoid a schema migration.
let couponRows=[];
async function loadCoupons(){const{data,error}=await db.from('settings').select('data').eq('id',1).maybeSingle();if(error)return;couponRows=Array.isArray(data?.data?.coupons)?data.data.coupons:[];renderCoupons();}
function renderCoupons(){const box=document.getElementById('coupons-list');if(!box)return;box.innerHTML=couponRows.map((c,i)=>'<div class="manage-row"><div><strong>'+escapeHtml(c.code)+'</strong><small>'+(c.type==='percent'?c.value+'%':money(c.value))+' discount · '+(c.active?'Active':'Inactive')+(c.expires?' · Expires '+escapeHtml(c.expires):'')+'</small></div><button data-coupon-delete="'+i+'">Delete</button></div>').join('')||'<p class="empty">কোনো কুপন তৈরি হয়নি।</p>';}
async function saveCouponRows(){const {data,error:readError}=await db.from('settings').select('data').eq('id',1).single();if(readError)throw readError;const next={...(data.data||{}),coupons:couponRows};const{error}=await db.from('settings').update({data:next}).eq('id',1);if(error)throw error;currentStoreSettings=next;}
document.getElementById('coupon-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));const row={code:d.code.trim().toUpperCase(),type:d.type,value:Number(d.value),expires:d.expires||null,minimum:Number(d.minimum||0),active:f.elements.active.checked};couponRows=couponRows.filter(x=>x.code!==row.code);couponRows.push(row);try{await saveCouponRows();document.getElementById('coupon-message').textContent='Coupon saved.';f.reset();f.elements.active.checked=true;renderCoupons();}catch(err){document.getElementById('coupon-message').textContent='Save failed: '+err.message;}});
document.getElementById('coupons-list')?.addEventListener('click',async e=>{const b=e.target.closest('[data-coupon-delete]');if(!b)return;couponRows.splice(Number(b.dataset.couponDelete),1);try{await saveCouponRows();renderCoupons();}catch(err){alert(err.message);}});

// Sales reports are calculated from existing order and order-item JSON snapshots.
function loadReports(){const select=document.getElementById('report-range');if(!select)return;const render=()=>{const now=new Date(),range=select.value,cutoff=new Date(now);if(range==='day')cutoff.setHours(0,0,0,0);if(range==='week')cutoff.setDate(now.getDate()-7);if(range==='month')cutoff.setDate(now.getDate()-30);const rows=orderRows.filter(o=>range==='all'||new Date(o.created_at)>=cutoff).filter(o=>!['cancelled','canceled'].includes(String(o.status).toLowerCase()));const sales=rows.reduce((n,o)=>n+Number(o.total_amount||o.total||0),0);document.getElementById('report-orders').textContent=rows.length;document.getElementById('report-sales').textContent=money(sales);document.getElementById('report-average').textContent=money(rows.length?sales/rows.length:0);document.getElementById('report-delivered').textContent=rows.filter(o=>String(o.status).toLowerCase()==='delivered').length;const popular={};rows.forEach(o=>(Array.isArray(o.items)?o.items:[]).forEach(i=>{const name=i.product_name||i.name||'Product';popular[name]=(popular[name]||0)+Number(i.quantity||i.qty||1);}));document.getElementById('popular-products').innerHTML=Object.entries(popular).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n,q])=>'<div class="manage-row"><strong>'+escapeHtml(n)+'</strong><span>'+q+' sold</span></div>').join('')||'<p class="empty">No product sales data.</p>';};select.addEventListener('change',render);render();}

 
// Domain & Hosting management (server-side Cloudflare credentials only).
async function loadDomainHosting(){
 const box=document.getElementById("domain-list");if(!box||!db)return;
 box.innerHTML='<p class="muted">লোড হচ্ছে...</p>';
 const {data,error}=await db.functions.invoke("domain-hosting",{method:"GET"});
 if(error){
  let detail=error.message||"Unknown error";
  try{if(error.context&&typeof error.context.json==="function"){const body=await error.context.json();detail=body.details||body.error||detail;}}catch(_){}
  box.innerHTML='<p class="empty">ডোমেইন তালিকা লোড হয়নি: '+escapeHtml(String(detail))+'</p>';return;
 }
 const domains=data?.domains||[];
 box.innerHTML=domains.length?domains.map(d=>'<div class="manage-row"><div><strong>'+escapeHtml(d.name||"")+'</strong><small>'+escapeHtml(d.status||"Status pending")+'</small></div></div>').join(""):'<p class="empty">এখনো কোনো custom domain যুক্ত নেই।</p>';
}
document.getElementById("domain-refresh")?.addEventListener("click",loadDomainHosting);
document.getElementById("domain-add-form")?.addEventListener("submit",async e=>{
 e.preventDefault();const input=document.getElementById("new-domain-name"),msg=document.getElementById("domain-message"),button=e.submitter;
 const domain=input.value.trim();if(!domain)return;
 if(button)button.disabled=true;msg.textContent="Cloudflare-এ যোগ করা হচ্ছে...";
 const {data,error}=await db.functions.invoke("domain-hosting",{body:{domain}});
 if(button)button.disabled=false;
 if(error){msg.textContent="যোগ করা যায়নি: "+error.message;return;}
 msg.textContent=data?.message||"Domain request submitted.";input.value="";await loadDomainHosting();
});



/* Abandoned checkout customers: one row per saved phone number. */
function abandonedEsc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function abandonedPhoneKey(v){
 let d=String(v||"").replace(/\D/g,"");
 if(d.startsWith("880")&&d.length===13)d="0"+d.slice(3);
 return d;
}
async function loadAbandonedCartAnalytics(){
 const box=document.getElementById("abandoned-cart-list");if(!box||!db)return;
 box.innerHTML='<p class="empty">ডেটা লোড হচ্ছে…</p>';
 const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
 const [lr,or]=await Promise.all([
  db.from("store_checkout_leads").select("id,customer_name,phone,created_at").gte("created_at",since).order("created_at",{ascending:false}).limit(1000),
  db.from("orders").select("phone,customer_phone,created_at").gte("created_at",since).limit(5000)
 ]);
 if(lr.error){box.innerHTML='<p class="muted">Checkout lead ডেটা লোড হয়নি: '+abandonedEsc(lr.error.message)+'</p>';return;}
 const orderedPhones=new Set();
 (or.data||[]).forEach(o=>{const key=abandonedPhoneKey(o.phone||o.customer_phone);if(key)orderedPhones.add(key);});
 const leads=(lr.data||[]).filter(x=>!orderedPhones.has(abandonedPhoneKey(x.phone)));
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=Number(value||0).toLocaleString("bn-BD");};
 set("abandoned-cart-count",leads.length);set("abandoned-checkout-count",leads.length);set("abandoned-product-count",leads.length);
 box.innerHTML=leads.length?leads.map((x,i)=>'<article class="manage-row abandoned-cart-row"><div><strong>'+(i+1)+'. '+abandonedEsc(x.customer_name||"নাম নেই")+'</strong><small>মোবাইল: <a href="tel:'+abandonedEsc(x.phone)+'">'+abandonedEsc(x.phone)+'</a></small><small>'+new Date(x.created_at).toLocaleString("bn-BD")+'</small></div><span class="abandoned-status">অর্ডার হয়নি</span></article>').join(""):'<p class="empty">গত ৩০ দিনে কোনো অসম্পন্ন Checkout Lead নেই।</p>';
 const updated=document.getElementById("abandoned-cart-updated");if(updated)updated.textContent="সর্বশেষ আপডেট: "+new Date().toLocaleTimeString("bn-BD");
}
document.getElementById("refresh-abandoned-carts")?.addEventListener("click",loadAbandonedCartAnalytics);


// BDCourier integration: API key is stored server-side, never in browser storage.
function courierEscape(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function courierNumber(v){const n=Number(v);return Number.isFinite(n)?n.toLocaleString("bn-BD"):"—";}
function courierRenderResult(payload){
 const box=document.getElementById("bdcourier-results");if(!box)return;
 // Supabase Edge Function may return the API body directly or inside a data/result envelope.
 let response=payload?.result??payload;
 if(response?.data?.data&&response?.data?.status)response=response.data;
 const courierData=response?.data&&typeof response.data==="object"?response.data:{};
 const summary=courierData.summary||response?.summary||{};
 const pick=(obj,keys)=>{for(const k of keys)if(obj?.[k]!==undefined&&obj?.[k]!==null)return obj[k];return null;};
 const total=pick(summary,["total_parcel","totalParcel","total"]);
 const delivered=pick(summary,["success_parcel","delivered","received","success"]);
 const cancelled=pick(summary,["cancelled_parcel","cancelled","canceled"]);
 const ratio=pick(summary,["success_ratio","successRatio"])??pick(response,["success_ratio"]);
 const risk=response?.risk_verdict??response?.risk_level??courierData?.risk_verdict??null;
 const riskLabel=typeof risk==="object"?(risk.label||risk.level||"Review"):risk;
 const cards=[["মোট পার্সেল",total],["Delivered / Received",delivered],["Cancelled",cancelled],["Success Rate",ratio===null?"—":(String(ratio).includes("%")?ratio:ratio+"%")]];
 let out='<div class="bdcourier-summary">'+cards.map(([label,value])=>'<article><span>'+label+'</span><strong>'+courierEscape(value===null?"—":typeof value==="number"?courierNumber(value):value)+'</strong></article>').join("")+'</div>';
 if(riskLabel){out+='<p class="bdcourier-risk"><b>Risk Level:</b> '+courierEscape(String(riskLabel).toUpperCase())+'</p>';if(typeof risk==="object"&&risk.action)out+='<p class="courier-history-note">'+courierEscape(risk.action)+'</p>';if(typeof risk==="object"&&Array.isArray(risk.reasons)&&risk.reasons.length)out+='<p class="courier-history-note">'+risk.reasons.map(courierEscape).join(" · ")+'</p>';}
 const rows=Object.entries(courierData).filter(([key,value])=>key!=="summary"&&value&&typeof value==="object"&&!Array.isArray(value));
 if(rows.length){
  out+='<h3>কুরিয়ারভিত্তিক রিপোর্ট</h3><div class="bdcourier-table-wrap"><table class="bdcourier-table"><thead><tr><th>Courier</th><th>Total</th><th>Delivered</th><th>Cancelled</th><th>Success</th></tr></thead><tbody>';
  out+=rows.map(([key,x])=>'<tr><td>'+courierEscape(x.name||key)+'</td><td>'+courierEscape(courierNumber(x.total_parcel??x.total))+'</td><td>'+courierEscape(courierNumber(x.success_parcel??x.delivered))+'</td><td>'+courierEscape(courierNumber(x.cancelled_parcel??x.cancelled))+'</td><td>'+courierEscape(x.success_ratio===undefined?"—":x.success_ratio+"%")+'</td></tr>').join("");
  out+='</tbody></table></div>';
 }else if(total===null&&delivered===null&&cancelled===null){out+='<pre class="bdcourier-raw">'+courierEscape(JSON.stringify(response,null,2))+'</pre>';}
 box.innerHTML=out;
}
document.getElementById("save-bdcourier-key")?.addEventListener("click",async()=>{
 const input=document.getElementById("bdcourier-api-key"),status=document.getElementById("bdcourier-key-status"),button=document.getElementById("save-bdcourier-key");
 const key=input?.value.trim();if(!key){status.textContent="আগে API Key পেস্ট করুন।";input?.focus();return;}
 button.disabled=true;status.textContent="নিরাপদে সংরক্ষণ হচ্ছে...";
 const {data,error}=await db.functions.invoke("courier-check",{body:{action:"save_key",api_key:key}});
 button.disabled=false;
 if(error){status.textContent="Save হয়নি: "+error.message;return;}
 input.value="";status.textContent=data?.message||"API Key সংরক্ষণ হয়েছে।";
});
document.getElementById("search-courier-history")?.addEventListener("click",async()=>{
 const input=document.getElementById("courier-history-phone"),message=document.getElementById("courier-history-message"),button=document.getElementById("search-courier-history"),box=document.getElementById("bdcourier-results");
 const phone=(input?.value||"").trim();if(!phone){message.textContent="আগে ফোন নম্বর লিখুন।";input?.focus();return;}
 button.disabled=true;message.textContent="কুরিয়ার হিস্ট্রি খোঁজা হচ্ছে...";box.innerHTML="";
 const {data,error}=await db.functions.invoke("courier-check",{body:{action:"search",phone}});
 button.disabled=false;
 if(error){let detail=error.message||"Search failed";try{if(error.context?.json){const b=await error.context.json();detail=b.error||detail;}}catch(_){}message.textContent="সার্চ হয়নি: "+detail;return;}
 message.textContent="সার্চ সম্পন্ন হয়েছে।";courierRenderResult(data);
});


// Order tools: customer history, printable invoice and stock alerts.
(function(){
 const esc=escapeHtml;
 const phoneKey=v=>{let p=String(v||'').replace(/\D/g,'');return p.startsWith('880')&&p.length===13?'0'+p.slice(3):p;};
 const total=o=>Number(o.total_amount??o.total??0);
 const cancelled=o=>['cancelled','canceled'].includes(String(o.status||'').toLowerCase());
 const delivered=o=>String(o.status||'').toLowerCase()==='delivered';
 const history=document.getElementById('customers-list');
 if(history){
  history.addEventListener('click',e=>{
   const b=e.target.closest('[data-customer-history]');if(!b)return;
   const c=customerRows[Number(b.dataset.customerHistory)];if(!c)return;
   let panel=document.getElementById('customer-history-detail');
   if(!panel){panel=document.createElement('section');panel.id='customer-history-detail';history.after(panel);}
   const rows=orderRows.filter(o=>phoneKey(o.phone||o.customer_phone)===phoneKey(c.phone));
   panel.innerHTML='<h3>অর্ডার ইতিহাস: '+esc(c.customer_name||c.phone)+'</h3>'+rows.map(o=>'<p>#'+esc(o.order_no||o.id)+' · '+esc(statusLabel(o.status))+' · '+money(total(o))+'</p>').join('');
  });
  const original=renderCustomers;
  renderCustomers=function(){original();history.querySelectorAll('.customer-row').forEach((row,i)=>{
   const name=row.querySelector('strong')?.textContent,phone=row.querySelector('small')?.textContent||'';
   const idx=customerRows.findIndex(c=>(c.customer_name||'Customer')===name&&phone.includes(c.phone||''));
   if(idx>=0){const b=document.createElement('button');b.type='button';b.dataset.customerHistory=idx;b.textContent='অর্ডার ইতিহাস';row.append(b);}
  });};
 }
 const detail=document.getElementById('order-detail');
 detail?.addEventListener('click',e=>{
  const b=e.target.closest('[data-print-invoice]');if(!b)return;
  const o=orderRows.find(x=>String(x.id)===b.dataset.printInvoice);if(!o)return;
  const win=window.open('','_blank');if(!win){alert('প্রিন্টের জন্য পপআপ অনুমতি দিন।');return;}
  const items=Array.isArray(o.items)?o.items:[];
  win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Fabzora Invoice</title><style>body{font:16px sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #aaa;padding:8px;text-align:left}@media print{button{display:none}}</style></head><body><h1>FABZORA</h1><h2>Invoice #'+esc(o.order_no||o.id)+'</h2><p>'+esc(o.customer_name||'')+' · '+esc(o.phone||o.customer_phone||'')+'</p><p>'+esc([o.address,o.area,o.upazila,o.district].filter(Boolean).join(', '))+'</p><table><tr><th>Product</th><th>Qty</th><th>Price</th></tr>'+items.map(i=>'<tr><td>'+esc(i.product_name||i.name||'Product')+' '+esc(i.size||'')+' '+esc(i.color||'')+'</td><td>'+esc(i.quantity||i.qty||1)+'</td><td>'+money(i.price||i.unit_price)+'</td></tr>').join('')+'</table><h2>Total: '+money(total(o))+'</h2><button onclick="window.print()">Print</button></body></html>');win.document.close();win.focus();win.print();
 });
 const originalDetail=renderOrderDetail;
 renderOrderDetail=function(id){originalDetail(id);if(detail&&!detail.hidden){const b=document.createElement('button');b.type='button';b.className='secondary';b.dataset.printInvoice=String(id);b.textContent='ইনভয়েস প্রিন্ট';detail.append(b);}};
 const inv=document.getElementById('inventory-list');
 if(inv){const alertBox=document.createElement('p');alertBox.id='low-stock-alert';inv.before(alertBox);
 const refresh=()=>{const low=products.filter(p=>p.stock_quantity<=5);alertBox.textContent=low.length?'কম স্টক (৫ বা কম): '+low.map(p=>p.name+' ('+p.stock_quantity+')').join(', '):'কম স্টক নেই।';};
 const old=renderInventory;renderInventory=function(){old();refresh();};refresh();}
 const report=document.querySelector('[data-view="reports"]');
 if(report){const panel=document.createElement('section');panel.className='panel';panel.innerHTML='<h2>বিক্রয় ও COD হিসাব</h2><div id="cod-report"></div><p class="muted">লাভের জন্য পণ্যের ক্রয়মূল্য ও অন্যান্য খরচ প্রয়োজন। এখানে বিক্রয় ও ডেলিভারি স্ট্যাটাস দেখানো হয়।</p>';report.append(panel);
 const update=()=>{const range=document.getElementById('report-range').value,cut=new Date();if(range==='day')cut.setHours(0,0,0,0);if(range==='week')cut.setDate(cut.getDate()-7);if(range==='month')cut.setDate(cut.getDate()-30);
 const rows=orderRows.filter(o=>range==='all'||new Date(o.created_at)>=cut);
 const sum=arr=>arr.reduce((n,o)=>n+total(o),0);
 document.getElementById('cod-report').innerHTML='<p>ডেলিভারি সম্পন্ন: '+money(sum(rows.filter(delivered)))+'</p><p>ডেলিভারিতে: '+money(sum(rows.filter(o=>String(o.status).toLowerCase()==='shipped')))+'</p><p>বাতিল: '+rows.filter(cancelled).length+'টি</p><p class="muted">ডেলিভারি সম্পন্ন মানেই কুরিয়ার থেকে টাকা পাওয়া নয়।</p>';};
 document.getElementById('report-range').addEventListener('change',update);
 const old=loadReports;loadReports=function(){old();update();};update();
 }

/* Live dashboard enhancements; all metrics use the existing Supabase-backed data. */
let fabzoraDashboardRange="today",fabzoraSalesChart=null,fabzoraStatusChart=null;
const fabzoraStatusNames={pending:"Pending",confirmed:"Confirmed",packing:"Packing",shipped:"Shipped",delivered:"Delivered",cancelled:"Cancelled",canceled:"Cancelled"};
function fabzoraOrderTotal(o){return Number(o.total_amount||o.total||0);}
function fabzoraDateRangeRows(){const now=new Date();let start=null;if(fabzoraDashboardRange==="today"){start=new Date(now);start.setHours(0,0,0,0);}if(fabzoraDashboardRange==="7d"){start=new Date(now);start.setDate(start.getDate()-6);start.setHours(0,0,0,0);}if(fabzoraDashboardRange==="30d"){start=new Date(now);start.setDate(start.getDate()-29);start.setHours(0,0,0,0);}return orderRows.filter(o=>!start||new Date(o.created_at)>=start);}
function fabzoraDashboardChartData(rows){const days=fabzoraDashboardRange==="today"?1:fabzoraDashboardRange==="7d"?7:fabzoraDashboardRange==="30d"?30:14,buckets=new Map();for(let i=days-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);d.setHours(0,0,0,0);buckets.set(d.toISOString().slice(0,10),{label:days===1?"আজ":d.toLocaleDateString("en-GB",{day:"2-digit",month:"short"}),revenue:0,orders:0});}rows.forEach(o=>{const b=buckets.get(new Date(o.created_at).toISOString().slice(0,10));if(b){b.orders++;if(!["cancelled","canceled"].includes(String(o.status).toLowerCase()))b.revenue+=fabzoraOrderTotal(o);}});return [...buckets.values()];}
function refreshFabzoraDashboard(){
 try {
  const rows=fabzoraDateRangeRows(),valid=rows.filter(o=>!["cancelled","canceled"].includes(String(o.status||"").toLowerCase())),revenue=valid.reduce((n,o)=>n+fabzoraOrderTotal(o),0),active=orderRows.filter(o=>["pending","confirmed","packing","shipped"].includes(String(o.status||"").toLowerCase())).length,pending=orderRows.filter(o=>String(o.status||"").toLowerCase()==="pending"&&String(o.payment_method||"cod").toLowerCase()==="cod").length,low=products.filter(p=>Number(p.stock_quantity||0)<=5);
  const put=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  put("dash-revenue",money(revenue));put("dash-active-orders",active.toLocaleString("bn-BD"));put("dash-pending-orders",pending.toLocaleString("bn-BD"));put("dash-low-stock",low.length.toLocaleString("bn-BD"));put("dash-revenue-note",rows.length.toLocaleString("bn-BD")+"টি অর্ডার · বাতিল বাদে");put("dash-chart-subtitle",fabzoraDashboardRange==="today"?"আজকের বিক্রয়":fabzoraDashboardRange==="7d"?"গত ৭ দিনের বিক্রয়":fabzoraDashboardRange==="30d"?"গত ৩০ দিনের বিক্রয়":"সাম্প্রতিক বিক্রয়");
  const recent=document.getElementById("dash-recent-orders"),matched=orderRows.slice(0,7);
  if(recent)recent.innerHTML=matched.length?matched.map(o=>'<div class="dashboard-order-row"><div><strong>#'+escapeHtml(o.order_no||o.id)+' · '+escapeHtml(o.customer_name||"Customer")+'</strong><small>'+escapeHtml(o.phone||o.customer_phone||"")+' · '+(o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"")+'</small></div><span>'+escapeHtml(statusLabel(o.status))+'</span><b>'+money(fabzoraOrderTotal(o))+'</b></div>').join(""):'<p class="empty">কোনো অর্ডার পাওয়া যায়নি।</p>';
  const activity=document.getElementById("dash-activity-feed");
  if(activity)activity.innerHTML=orderRows.slice(0,6).map(o=>'<div class="dashboard-activity-row"><span class="dashboard-activity-dot"></span><div><strong>অর্ডার #'+escapeHtml(o.order_no||o.id)+' · '+escapeHtml(statusLabel(o.status))+'</strong><small>'+escapeHtml(o.customer_name||"Customer")+' · '+(o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"")+'</small></div></div>').join("")||'<p class="empty">এখনো কোনো অর্ডার নেই।</p>';
  const chartRows=fabzoraDashboardChartData(rows),salesCanvas=document.getElementById("fabzora-sales-chart");
  if(window.Chart&&salesCanvas){try{const dark=document.body.classList.contains("fabzora-dark"),grid=dark?"rgba(255,255,255,.09)":"rgba(15,23,42,.08)",ticks=dark?"#cbd5e1":"#64748b";if(fabzoraSalesChart)fabzoraSalesChart.destroy();fabzoraSalesChart=new Chart(salesCanvas,{type:"line",data:{labels:chartRows.map(x=>x.label),datasets:[{label:"Revenue",data:chartRows.map(x=>x.revenue),borderColor:"#4f46e5",backgroundColor:"rgba(79,70,229,.12)",fill:true,tension:.35,yAxisID:"y"},{label:"Orders",data:chartRows.map(x=>x.orders),borderColor:"#0d9488",backgroundColor:"rgba(13,148,136,.08)",tension:.3,yAxisID:"y1"}]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},plugins:{legend:{labels:{color:ticks}}},scales:{x:{ticks:{color:ticks},grid:{display:false}},y:{beginAtZero:true,ticks:{color:ticks},grid:{color:grid}},y1:{beginAtZero:true,position:"right",ticks:{color:ticks,precision:0},grid:{drawOnChartArea:false}}}}});}catch(chartError){console.error("Fabzora sales chart failed:",chartError);}}
  const statuses=["delivered","shipped","packing","confirmed","pending","cancelled"],colors=["#10b981","#6366f1","#0d9488","#8b5cf6","#f59e0b","#f43f5e"],counts=statuses.map(k=>orderRows.filter(o=>String(o.status||"").toLowerCase()===k||(k==="cancelled"&&String(o.status||"").toLowerCase()==="canceled")).length),labels=statuses.map(k=>fabzoraStatusNames[k]),canvas=document.getElementById("fabzora-status-chart");
  if(window.Chart&&canvas){try{if(fabzoraStatusChart)fabzoraStatusChart.destroy();fabzoraStatusChart=new Chart(canvas,{type:"doughnut",data:{labels,datasets:[{data:counts,backgroundColor:colors,borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{display:false}}}});}catch(chartError){console.error("Fabzora status chart failed:",chartError);}}
  const legend=document.getElementById("dash-status-legend");if(legend)legend.innerHTML=labels.map((name,i)=>'<span><i style="background:'+colors[i]+'"></i>'+name+' <b>'+counts[i]+'</b></span>').join("");
 } catch(error) {
  console.error("Fabzora dashboard render failed:",error);
  ["dash-recent-orders","dash-activity-feed"].forEach(id=>{const el=document.getElementById(id);if(el&&el.querySelector(".empty")?.textContent.includes("লোড হচ্ছে"))el.innerHTML='<p class="empty">ড্যাশবোর্ড দেখাতে সমস্যা হয়েছে। রিফ্রেশ করুন।</p>';});
 }
}
document.querySelectorAll("[data-dashboard-range]").forEach(btn=>btn.addEventListener("click",()=>{fabzoraDashboardRange=btn.dataset.dashboardRange;document.querySelectorAll("[data-dashboard-range]").forEach(x=>x.classList.toggle("active",x===btn));refreshFabzoraDashboard();}));
document.getElementById("dashboard-search")?.addEventListener("input",refreshFabzoraDashboard);
document.getElementById("dashboard-pending-alert")?.addEventListener("click",()=>{showAdminPage("orders");document.querySelector('[data-order-filter="pending"]')?.click();});
document.getElementById("admin-theme-toggle")?.addEventListener("click",()=>{document.body.classList.toggle("fabzora-dark");try{localStorage.setItem("fabzora-admin-theme",document.body.classList.contains("fabzora-dark")?"dark":"light");}catch(e){}refreshFabzoraDashboard();});
try{if(localStorage.getItem("fabzora-admin-theme")==="dark")document.body.classList.add("fabzora-dark");}catch(e){}

})();


/* Persistent desktop sidebar + mobile slide-out menu. Keeps all existing page modules intact. */
(function(){
 const root=document.getElementById("admin-content");
 const dashboard=root?.querySelector(':scope > [data-view="dashboard"]');
 const oldLayout=dashboard?.querySelector(".admin-layout");
 const sidebar=oldLayout?.querySelector(".sidebar");
 const dashboardMain=oldLayout?.querySelector(".admin-main");
 if(!root||!dashboard||!oldLayout||!sidebar||!dashboardMain)return;
 oldLayout.replaceWith(dashboardMain);
 const pages=Array.from(root.querySelectorAll(':scope > .admin-page'));
 const shell=document.createElement("div");
 shell.className="admin-shell";
 const pageArea=document.createElement("div");
 pageArea.className="admin-pages";
 pages.forEach(page=>pageArea.appendChild(page));
 shell.append(sidebar,pageArea);
 root.appendChild(shell);
 const toggle=document.getElementById("mobile-menu-toggle");
 const backdrop=document.createElement("button");
 backdrop.type="button";
 backdrop.id="admin-mobile-menu-backdrop";
 backdrop.className="admin-mobile-menu-backdrop";
 backdrop.setAttribute("aria-label","Close menu");
 root.appendChild(backdrop);
 const close=()=>{
  document.body.classList.remove("admin-menu-open");
  toggle?.setAttribute("aria-expanded","false");
 };
 const open=()=>{
  document.body.classList.add("admin-menu-open");
  toggle?.setAttribute("aria-expanded","true");
 };
 toggle?.addEventListener("click",()=>document.body.classList.contains("admin-menu-open")?close():open());
 backdrop.addEventListener("click",close);
 sidebar.addEventListener("click",e=>{
  if(e.target.closest("[data-page]"))close();
 });
 document.querySelector("[data-admin-home]")?.addEventListener("click",close);
 window.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
})();

})();


/* Persistent desktop sidebar + mobile slide-out menu. Keeps all existing page modules intact. */
(function(){
 const root=document.getElementById("admin-content");
 const dashboard=root?.querySelector(':scope > [data-view="dashboard"]');
 const oldLayout=dashboard?.querySelector(".admin-layout");
 const sidebar=oldLayout?.querySelector(".sidebar");
 const dashboardMain=oldLayout?.querySelector(".admin-main");
 if(!root||!dashboard||!oldLayout||!sidebar||!dashboardMain)return;
 oldLayout.replaceWith(dashboardMain);
 const pages=Array.from(root.querySelectorAll(':scope > .admin-page'));
 const shell=document.createElement("div");
 shell.className="admin-shell";
 const pageArea=document.createElement("div");
 pageArea.className="admin-pages";
 pages.forEach(page=>pageArea.appendChild(page));
 shell.append(sidebar,pageArea);
 root.appendChild(shell);
 const toggle=document.getElementById("mobile-menu-toggle");
 const backdrop=document.createElement("button");
 backdrop.type="button";
 backdrop.id="admin-mobile-menu-backdrop";
 backdrop.className="admin-mobile-menu-backdrop";
 backdrop.setAttribute("aria-label","Close menu");
 root.appendChild(backdrop);
 const close=()=>{
  document.body.classList.remove("admin-menu-open");
  toggle?.setAttribute("aria-expanded","false");
 };
 const open=()=>{
  document.body.classList.add("admin-menu-open");
  toggle?.setAttribute("aria-expanded","true");
 };
 toggle?.addEventListener("click",()=>document.body.classList.contains("admin-menu-open")?close():open());
 backdrop.addEventListener("click",close);
 sidebar.addEventListener("click",e=>{
  if(e.target.closest("[data-page]"))close();
 });
 document.querySelector("[data-admin-home]")?.addEventListener("click",close);
 window.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
})();
