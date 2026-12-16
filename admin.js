const db=window.fabzoraSupabase;
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const loginPanel=document.getElementById("admin-login"),adminContent=document.getElementById("admin-content");
const loginForm=document.getElementById("admin-login-form"),loginMessage=document.getElementById("login-message");
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
let products=[];let currentImages=[];
function showMessage(el,msg){el.textContent=msg;}
function resetForm(){form.reset();form.elements.id.value="";form.hidden=true;currentImages=[];document.getElementById("photo-preview").innerHTML="";showMessage(document.getElementById("form-message"),"");}
function rowToProduct(p){return{id:p.id,name:p.name,category:p.cat||"Men",price:p.price,sale_price:p.old_price||"",description:p.descr||"",sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],stock_quantity:Number(p.stock_quantity||0),is_active:p.is_active===true,image:p.img||"",images:Array.isArray(p.images)&&p.images.length?p.images:(p.img?[p.img]:[])};}
async function checkAdmin(session){if(!session){loginPanel.hidden=false;adminContent.hidden=true;return;}const{data,error}=await db.from("profiles").select("id,role").eq("id",session.user.id).maybeSingle();if(error){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile check failed: "+error.message);return;}if(!data){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"No profile row found for logged-in UID: "+session.user.id);return;}if(data.role!=="admin"){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile found, but role is: "+String(data.role)+". Expected admin.");return;}loginPanel.hidden=true;adminContent.hidden=false;await loadProducts();await loadOrders();await loadCategories();await loadWebsiteSettings();}
async function loadProducts(){const{data,error}=await db.from("products").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,is_active,stock_quantity").order("created_at",{ascending:false});if(error){showMessage(document.getElementById("form-message"),"Could not load products: "+error.message);return;}products=(data||[]).map(rowToProduct);document.getElementById("product-count").textContent=products.length;document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+p.stock_quantity,0).toLocaleString("en-BD");renderInventory();list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+p.name+'</strong><small>'+p.category+' · '+money(p.price)+(p.sale_price?' · Old price '+money(p.sale_price):'')+' · Stock '+p.stock_quantity+'</small></div><div class="row-actions"><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';}
async function loadOrders(){const{data,error}=await db.from("orders").select("id,order_no,status,customer_name,phone,address,total,created_at").order("created_at",{ascending:false});const box=document.getElementById("orders-list");if(error){box.innerHTML='<p class="empty">Could not load orders. Check database permissions.</p>';return;}document.getElementById("order-count").textContent=(data||[]).length;document.getElementById("revenue-total").textContent=money((data||[]).filter(o=>o.status!=="cancelled").reduce((n,o)=>n+Number(o.total||0),0));box.innerHTML=data&&data.length?data.map(o=>'<article class="order-row"><strong>'+o.order_no+' · '+money(o.total)+'</strong><p>'+o.customer_name+' · '+o.phone+'</p><p>'+o.address+'</p><small>Status: '+o.status+'</small><select data-status="'+o.id+'"><option value="pending" '+(o.status==="pending"?"selected":"")+'>Pending</option><option value="confirmed" '+(o.status==="confirmed"?"selected":"")+'>Confirmed</option><option value="shipped" '+(o.status==="shipped"?"selected":"")+'>Shipped</option><option value="delivered" '+(o.status==="delivered"?"selected":"")+'>Delivered</option><option value="cancelled" '+(o.status==="cancelled"?"selected":"")+'>Cancelled</option></select></article>').join(""):'<p class="empty">No customer orders yet.</p>';}
loginForm.addEventListener("submit",async e=>{e.preventDefault();const button=loginForm.querySelector("button[type=submit]");button.disabled=true;showMessage(loginMessage,"Signing in…");const fd=new FormData(loginForm);const{data,error}=await db.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});button.disabled=false;if(error){showMessage(loginMessage,"Login failed. Check your email and password.");return;}await checkAdmin(data.session);});
document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();loginPanel.hidden=false;adminContent.hidden=true;});
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";});
document.getElementById("cancel-edit").addEventListener("click",resetForm);
form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;const d=Object.fromEntries(new FormData(form));const selected=Array.from(form.elements.photos.files||[]);if(selected.length>5){button.disabled=false;showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");return;}let gallery=currentImages.slice();if(selected.length){gallery=[];for(let i=0;i<selected.length;i++){const photo=selected[i];if(!photo.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"All selected files must be images.");return;}const safeName=photo.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-"+i+"-"+safeName;const{error:uploadError}=await db.storage.from("product-images").upload(filePath,photo,{upsert:false,contentType:photo.type});if(uploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Photo upload failed: "+uploadError.message);return;}gallery.push(db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl);}}const pasted=String(d.image||"").trim();if(!gallery.length&&pasted)gallery=[pasted];if(pasted&&selected.length===0&&gallery.length===0)gallery=[pasted];if(!gallery.length){button.disabled=false;showMessage(document.getElementById("form-message"),"Choose up to 5 photos or enter a main image URL.");return;}const payload={name:d.name.trim(),cat:d.category.trim(),price:Number(d.price),old_price:Number(d.sale_price||0)||null,descr:d.description.trim()||null,img:gallery[0],images:gallery,sizes:String(d.sizes||"").split(",").map(x=>x.trim()).filter(Boolean),colors:String(d.colors||"").split(",").map(x=>x.trim()).filter(Boolean),stock_quantity:Math.max(0,Number(d.stock_quantity||0)),active:d.is_active==="true",is_active:d.is_active==="true",sold_out:[]};let result;if(d.id)result=await db.from("products").update(payload).eq("id",Number(d.id));else result=await db.from("products").insert(payload);button.disabled=false;if(result.error){showMessage(document.getElementById("form-message"),"Save failed: "+result.error.message);return;}showMessage(document.getElementById("form-message"),"Product saved with "+gallery.length+" photo(s).");await loadProducts();resetForm();});
document.getElementById("choose-photos").addEventListener("click",()=>{form.elements.photos.click();});
form.elements.photos.addEventListener("change",()=>{const files=Array.from(form.elements.photos.files||[]),preview=document.getElementById("photo-preview");preview.innerHTML="";document.getElementById("photo-count").textContent=files.length?files.length+" photo(s) selected":"No photos selected";if(files.length>5){showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");form.elements.photos.value="";return;}showMessage(document.getElementById("form-message"),"");files.forEach(file=>{const img=document.createElement("img");img.alt="Selected product photo";img.src=URL.createObjectURL(file);preview.appendChild(img);});});
list.addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(!p)return;for(const[k,v]of Object.entries({id:p.id,name:p.name,category:p.category,price:p.price,is_active:String(p.is_active),sale_price:p.sale_price,description:p.description,sizes:p.sizes.join(", "),colors:p.colors.join(", "),stock_quantity:p.stock_quantity,image:p.image}))if(form.elements[k])form.elements[k].value=v??"";currentImages=p.images.slice();form.elements.photos.value="";document.getElementById("photo-preview").innerHTML=currentImages.map(src=>'<img src="'+src+'" alt="Current product photo">').join("");form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product?")){const{error}=await db.from("products").delete().eq("id",Number(del.dataset.delete));if(error){alert("Delete failed: "+error.message);return;}await loadProducts();}});
document.getElementById("orders-list").addEventListener("change",async e=>{const s=e.target.closest("[data-status]");if(!s)return;const{error}=await db.from("orders").update({status:s.value}).eq("id",Number(s.dataset.status));if(error){alert("Status update failed: "+error.message);await loadOrders();}});
(async()=>{if(!db){showMessage(loginMessage,"Database client failed to load. Refresh this page.");return;}const{data}=await db.auth.getSession();await checkAdmin(data.session);db.auth.onAuthStateChange((_event,session)=>{checkAdmin(session);});})();

// Sidebar navigation: every admin module opens on its own page.
function showAdminPage(page){
 document.querySelectorAll(".admin-page").forEach(el=>el.classList.toggle("active",el.dataset.view===page));
 document.querySelectorAll(".menu-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
}
document.querySelector(".sidebar")?.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)showAdminPage(b.dataset.page);});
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
 const fd=new FormData(form),next={...currentStoreSettings};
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
