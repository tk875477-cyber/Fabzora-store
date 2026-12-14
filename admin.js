const db=window.fabzoraSupabase;
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const loginPanel=document.getElementById("admin-login"),adminContent=document.getElementById("admin-content");
const loginForm=document.getElementById("admin-login-form"),loginMessage=document.getElementById("login-message");
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
let products=[];let currentImages=[];
function showMessage(el,msg){el.textContent=msg;}
function resetForm(){form.reset();form.elements.id.value="";form.hidden=true;currentImages=[];document.getElementById("photo-preview").innerHTML="";showMessage(document.getElementById("form-message"),"");}
function rowToProduct(p){return{id:p.id,name:p.name,category:p.cat||"Men",price:p.price,sale_price:p.old_price||"",description:p.descr||"",sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],stock_quantity:Number(p.stock_quantity||0),image:p.img||"",images:Array.isArray(p.images)&&p.images.length?p.images:(p.img?[p.img]:[])};}
async function checkAdmin(session){if(!session){loginPanel.hidden=false;adminContent.hidden=true;return;}const{data,error}=await db.from("profiles").select("id,role").eq("id",session.user.id).maybeSingle();if(error){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile check failed: "+error.message);return;}if(!data){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"No profile row found for logged-in UID: "+session.user.id);return;}if(data.role!=="admin"){loginPanel.hidden=false;adminContent.hidden=true;showMessage(loginMessage,"Profile found, but role is: "+String(data.role)+". Expected admin.");return;}loginPanel.hidden=true;adminContent.hidden=false;await loadProducts();await loadOrders();}
async function loadProducts(){const{data,error}=await db.from("products").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,is_active,stock_quantity").order("created_at",{ascending:false});if(error){showMessage(document.getElementById("form-message"),"Could not load products: "+error.message);return;}products=(data||[]).map(rowToProduct);document.getElementById("product-count").textContent=products.length;document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+p.stock_quantity,0).toLocaleString("en-BD");list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+p.name+'</strong><small>'+p.category+' · '+money(p.price)+(p.sale_price?' · Old price '+money(p.sale_price):'')+' · Stock '+p.stock_quantity+'</small></div><div class="row-actions"><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';}
async function loadOrders(){const{data,error}=await db.from("orders").select("id,order_no,status,customer_name,phone,address,total,created_at").order("created_at",{ascending:false});const box=document.getElementById("orders-list");if(error){box.innerHTML='<p class="empty">Could not load orders. Check database permissions.</p>';return;}document.getElementById("order-count").textContent=(data||[]).length;document.getElementById("revenue-total").textContent=money((data||[]).filter(o=>o.status!=="cancelled").reduce((n,o)=>n+Number(o.total||0),0));box.innerHTML=data&&data.length?data.map(o=>'<article class="order-row"><strong>'+o.order_no+' · '+money(o.total)+'</strong><p>'+o.customer_name+' · '+o.phone+'</p><p>'+o.address+'</p><small>Status: '+o.status+'</small><select data-status="'+o.id+'"><option value="pending" '+(o.status==="pending"?"selected":"")+'>Pending</option><option value="confirmed" '+(o.status==="confirmed"?"selected":"")+'>Confirmed</option><option value="shipped" '+(o.status==="shipped"?"selected":"")+'>Shipped</option><option value="delivered" '+(o.status==="delivered"?"selected":"")+'>Delivered</option><option value="cancelled" '+(o.status==="cancelled"?"selected":"")+'>Cancelled</option></select></article>').join(""):'<p class="empty">No customer orders yet.</p>';}
loginForm.addEventListener("submit",async e=>{e.preventDefault();const button=loginForm.querySelector("button[type=submit]");button.disabled=true;showMessage(loginMessage,"Signing in…");const fd=new FormData(loginForm);const{data,error}=await db.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});button.disabled=false;if(error){showMessage(loginMessage,"Login failed. Check your email and password.");return;}await checkAdmin(data.session);});
document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();loginPanel.hidden=false;adminContent.hidden=true;});
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";});
document.getElementById("cancel-edit").addEventListener("click",resetForm);
form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;const d=Object.fromEntries(new FormData(form));const selected=Array.from(form.elements.photos.files||[]);if(selected.length>5){button.disabled=false;showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");return;}let gallery=currentImages.slice();if(selected.length){gallery=[];for(let i=0;i<selected.length;i++){const photo=selected[i];if(!photo.type.startsWith("image/")){button.disabled=false;showMessage(document.getElementById("form-message"),"All selected files must be images.");return;}const safeName=photo.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");const filePath=Date.now()+"-"+i+"-"+safeName;const{error:uploadError}=await db.storage.from("product-images").upload(filePath,photo,{upsert:false,contentType:photo.type});if(uploadError){button.disabled=false;showMessage(document.getElementById("form-message"),"Photo upload failed: "+uploadError.message);return;}gallery.push(db.storage.from("product-images").getPublicUrl(filePath).data.publicUrl);}}const pasted=String(d.image||"").trim();if(!gallery.length&&pasted)gallery=[pasted];if(pasted&&selected.length===0&&gallery.length===0)gallery=[pasted];if(!gallery.length){button.disabled=false;showMessage(document.getElementById("form-message"),"Choose up to 5 photos or enter a main image URL.");return;}const payload={name:d.name.trim(),cat:d.category,price:Number(d.price),old_price:Number(d.sale_price||0)||null,descr:d.description.trim()||null,img:gallery[0],images:gallery,sizes:String(d.sizes||"").split(",").map(x=>x.trim()).filter(Boolean),colors:String(d.colors||"").split(",").map(x=>x.trim()).filter(Boolean),stock_quantity:Math.max(0,Number(d.stock_quantity||0)),is_active:true,active:true,sold_out:[]};let result;if(d.id)result=await db.from("products").update(payload).eq("id",Number(d.id));else result=await db.from("products").insert(payload);button.disabled=false;if(result.error){showMessage(document.getElementById("form-message"),"Save failed: "+result.error.message);return;}showMessage(document.getElementById("form-message"),"Product saved with "+gallery.length+" photo(s).");await loadProducts();resetForm();});
document.getElementById("choose-photos").addEventListener("click",()=>{form.elements.photos.click();});
form.elements.photos.addEventListener("change",()=>{const files=Array.from(form.elements.photos.files||[]),preview=document.getElementById("photo-preview");preview.innerHTML="";document.getElementById("photo-count").textContent=files.length?files.length+" photo(s) selected":"No photos selected";if(files.length>5){showMessage(document.getElementById("form-message"),"Select no more than 5 photos.");form.elements.photos.value="";return;}showMessage(document.getElementById("form-message"),"");files.forEach(file=>{const img=document.createElement("img");img.alt="Selected product photo";img.src=URL.createObjectURL(file);preview.appendChild(img);});});
list.addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(!p)return;for(const[k,v]of Object.entries({id:p.id,name:p.name,category:p.category,price:p.price,sale_price:p.sale_price,description:p.description,sizes:p.sizes.join(", "),colors:p.colors.join(", "),stock_quantity:p.stock_quantity,image:p.image}))if(form.elements[k])form.elements[k].value=v??"";currentImages=p.images.slice();form.elements.photos.value="";document.getElementById("photo-preview").innerHTML=currentImages.map(src=>'<img src="'+src+'" alt="Current product photo">').join("");form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product?")){const{error}=await db.from("products").delete().eq("id",Number(del.dataset.delete));if(error){alert("Delete failed: "+error.message);return;}await loadProducts();}});
document.getElementById("orders-list").addEventListener("change",async e=>{const s=e.target.closest("[data-status]");if(!s)return;const{error}=await db.from("orders").update({status:s.value}).eq("id",Number(s.dataset.status));if(error){alert("Status update failed: "+error.message);await loadOrders();}});

document.getElementById("mohasagor-scan")?.addEventListener("click",async()=>{
  const button=document.getElementById("mohasagor-scan"),status=document.getElementById("mohasagor-scan-status"),out=document.getElementById("mohasagor-scan-results");
  const session=(await db.auth.getSession()).data.session;
  if(!session){status.textContent="Please sign in as admin first.";return;}
  button.disabled=true;out.replaceChildren();status.textContent="Connecting to Mohasagor…";
  try{
    const all=[];let lastPage=1;
    for(let page=1;page<=lastPage;page++){
      status.textContent="Scanning supplier page "+page+" of "+lastPage+"…";
      const response=await fetch("/api/mohasagor/products?page="+page,{headers:{Authorization:"Bearer "+session.access_token}});
      const payload=await response.json();
      if(!response.ok)throw new Error(payload.error||"Supplier request failed.");
      lastPage=Math.min(Number(payload.last_page)||1,42);
      all.push(...(payload.products||[]));
    }
    const apparel=/(t[ -]?shirt|tee|polo|shirt|panjabi|punjabi|jeans?|trousers?|pants?|hoodie|sweatshirt|sweater|jacket|coat|shorts?|vest|waistcoat|কাপড়|শার্ট|টি[ -]?শার্ট|পাঞ্জাবি|প্যান্ট)/i;
    const excluded=/(watch|smartwatch|shoe|sandal|slipper|bag|wallet|belt|cap|hat|sunglass|eyewear|perfume|bracelet|chain|ring|sock|accessor|ঘড়ি|জুতা|ব্যাগ|বেল্ট|টুপি)/i;
    const candidates=all.filter(p=>apparel.test(String(p.name||"")+" "+String(p.category||""))&&!excluded.test(String(p.name||"")+" "+String(p.category||"")));
    const maleEvidence=/(men|mens|man's|male|gents|পুরুষদের|পুরুষের)/i;
    const explicit=candidates.filter(p=>maleEvidence.test(String(p.name||"")+" "+String(p.category||"")));
    const uncertain=candidates.filter(p=>!maleEvidence.test(String(p.name||"")+" "+String(p.category||"")));
    status.textContent="Scan complete: "+all.length+" supplier products checked.";
    const summary=document.createElement("p");summary.textContent="Clothing candidates: "+candidates.length+" · Explicit men's matches: "+explicit.length+" · Needs manual gender review: "+uncertain.length+". No products were imported or removed.";out.appendChild(summary);
    const list=document.createElement("div");
    list.className="mohasagor-candidate-list";
    const rows=candidates.slice(0,100);
    rows.forEach((p,index)=>{
      const male=maleEvidence.test(String(p.name||"")+" "+String(p.category||""));
      const row=document.createElement("div");row.className="mohasagor-candidate";
      const label=document.createElement("label");
      const check=document.createElement("input");check.type="checkbox";check.dataset.importIndex=String(index);check.checked=male;
      const title=document.createElement("strong");title.textContent=String(p.name||"Unnamed product");
      const meta=document.createElement("small");meta.textContent=(male?"Men's match":"Manual gender review")+" · "+String(p.category||"No category")+" · Supplier price: ৳"+String(p.sale_price||p.price||"—");
      label.append(check,title,meta);
      const priceLabel=document.createElement("label");priceLabel.textContent="FabZora selling price (৳)";
      const price=document.createElement("input");price.type="number";price.min="1";price.step="1";price.required=true;price.dataset.sellPrice=String(index);price.value=String(p.sale_price||p.price||"");
      priceLabel.appendChild(price);row.append(label,priceLabel);list.appendChild(row);
    });
    out.appendChild(list);
    if(candidates.length>100){const more=document.createElement("p");more.textContent="Showing first 100 candidates only.";out.appendChild(more);}
    const importButton=document.createElement("button");importButton.type="button";importButton.className="primary";importButton.textContent="Import selected products to FabZora";
    importButton.addEventListener("click",async()=>{
      const selected=Array.from(list.querySelectorAll('input[type="checkbox"]:checked'));
      if(!selected.length){status.textContent="Select at least one product. Products marked for gender review must be checked manually.";return;}
      importButton.disabled=true;let imported=0,skipped=0,failed=0;
      status.textContent="Preparing "+selected.length+" selected product(s)…";
      try{
        const existingResult=await db.from("products").select("id,name");
        if(existingResult.error)throw new Error("Could not check existing products: "+existingResult.error.message);
        const existingNames=new Set((existingResult.data||[]).map(x=>String(x.name||"").trim().toLowerCase()));
        for(const checkbox of selected){
          const index=Number(checkbox.dataset.importIndex),p=rows[index];
          const name=String(p.name||"").trim();
          const priceInput=list.querySelector('[data-sell-price="'+index+'"]');
          const sellingPrice=Number(priceInput?.value);
          const rawImages=p.images||p.gallery||p.photos||[];
          const firstImage=Array.isArray(rawImages)?rawImages[0]:rawImages;
          const imageValue=p.image||p.img||p.image_url||p.product_image||p.thumbnail||p.photo||firstImage||"";
          const image=String(typeof imageValue==="object"?(imageValue.url||imageValue.src||imageValue.original||""):imageValue).trim();
          if(!name||!Number.isFinite(sellingPrice)||sellingPrice<=0||!image){skipped++;continue;}
          if(existingNames.has(name.toLowerCase())){skipped++;continue;}
          const supplierPrice=Number(p.price||p.sale_price||0);
          const description=String(p.description||p.descr||p.details||"").trim();
          const payload={name,cat:"Men",price:sellingPrice,old_price:supplierPrice>sellingPrice?supplierPrice:null,descr:description||null,img:image,images:[image],sizes:Array.isArray(p.sizes)?p.sizes:[],colors:Array.isArray(p.colors)?p.colors:[],stock_quantity:Math.max(0,Number(p.stock_quantity||p.stock||0)),is_active:false,active:false,sold_out:[]};
          const result=await db.from("products").insert(payload);
          if(result.error){failed++;continue;}
          existingNames.add(name.toLowerCase());imported++;
        }
        status.textContent="Import finished: "+imported+" added as inactive drafts, "+skipped+" skipped (duplicate/missing image or invalid price), "+failed+" failed. Review products in Admin before activating them.";
        await loadProducts();
      }catch(error){status.textContent="Import stopped: "+error.message+" Imported so far: "+imported+".";}
      finally{importButton.disabled=false;}
    });
    out.appendChild(importButton);
  }catch(error){status.textContent="Scan failed: "+error.message;}
  finally{button.disabled=false;}
});

(async()=>{if(!db){showMessage(loginMessage,"Database client failed to load. Refresh this page.");return;}const{data}=await db.auth.getSession();await checkAdmin(data.session);db.auth.onAuthStateChange((_event,session)=>{checkAdmin(session);});})();