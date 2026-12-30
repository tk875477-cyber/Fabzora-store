(()=> {
const db=window.fabzoraSupabase,root=document.getElementById("product-page-content");
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const id=new URLSearchParams(location.search).get("id"),fallback="https://placehold.co/900x1100/f4f1ec/777?text=Fabzora";
const optionStyle=document.createElement("style");
optionStyle.textContent=`
.fabzora-product .product-page-color-options{display:block;border:0;border-top:1px solid #e8e6e1;padding:10px 0 0;margin:0 0 10px}
.fabzora-product .product-page-color-options legend{font-size:13px;font-weight:700;padding:0 0 10px}
.fabzora-product #selected-color-label{font-weight:400;color:#888;margin-left:5px}
.fabzora-product .product-page-color-list{display:flex;flex-wrap:nowrap;gap:9px;overflow-x:auto;overflow-y:hidden;padding:0 0 5px;max-width:100%;-webkit-overflow-scrolling:touch}
.fabzora-product .product-page-color-list label{flex:0 0 auto;cursor:pointer}
.fabzora-product .product-page-color-list input{position:absolute;opacity:0;pointer-events:none}
.fabzora-product .product-page-color-list span{display:grid;place-items:center;min-width:48px;height:44px;padding:0 13px;border:1px solid #dedbd5;background:#fff;color:#25231f;font-size:13px}
.fabzora-product .product-page-color-list input:checked+span{border:1px solid #25231f;background:#f4f1ec;font-weight:700}
.fabzora-product .product-page-size-select{display:block;font-size:13px;font-weight:700;margin:0 0 12px}
.fabzora-product .product-page-size-select select{display:block;width:100%;height:46px;margin-top:9px;padding:0 12px;border:1px solid #dedbd5;background:#fff;color:#333;font:inherit}
.fabzora-product .product-page-thumbs button{overflow:hidden;transition:border-color .2s,opacity .2s}
.product-page-thumbs button img{filter:none!important;opacity:1!important;transform:none!important;transition:opacity .2s}
.product-page-thumbs button.selected img{filter:blur(0);opacity:1;transform:scale(1)}
.product-page-thumbs button:focus-visible img{filter:blur(0);opacity:1}

@media(max-width:760px){.fabzora-product .product-page-color-list span{min-width:44px;height:42px}}
`;
document.head.appendChild(optionStyle);

let product=null,qty=1;
function render(){
 const p=product,photos=p.images.length?p.images:[p.image],outOfStock=!p.inStock,discount=p.oldPrice>p.price?Math.round((p.oldPrice-p.price)/p.oldPrice*100):0;
 if(typeof window.fbq==="function")window.fbq("track","ViewContent",{content_ids:[String(p.id)],content_type:"product",content_name:p.name,value:Number(p.price||0),currency:"BDT"});
 root.innerHTML=`
 <nav class="product-breadcrumb"><a href="./">Home</a><span>/</span><a href="./index.html#shop">Shop</a><span>/</span><span>${esc(p.name)}</span></nav>
 <div class="product-page-layout">
  <section class="product-page-gallery"><div class="product-page-image-frame"><img id="product-page-main" class="product-page-main" src="${esc(photos[0]||fallback)}" alt="${esc(p.name)}"><span class="product-zoom-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5M10.8 7.5v6.6M7.5 10.8h6.6"></path></svg>Click to zoom</span></div>
  ${photos.length>1?`<div class="product-page-thumbs">${photos.map((src,i)=>`<button type="button" data-photo="${i}" class="${i===0?"selected":""}" aria-label="View image ${i+1}"><img src="${esc(src)}" alt=""></button>`).join("")}</div>`:""}</section>
  <section class="product-page-info">
   <p class="product-page-stock"><span class="stock-dot"></span> ${outOfStock?"Out of Stock":"In stock "}</p>
   <h1>${esc(p.name)}</h1>
   <div class="product-page-price-row"><strong class="product-page-price">${money(p.price)}</strong>${p.oldPrice>p.price?`<del>${money(p.oldPrice)}</del><span class="product-page-discount">${discount}% OFF</span>`:""}</div>
   ${p.colors.length?`<fieldset class="product-page-color-options"><legend>Color <span id="selected-color-label">— Select color</span></legend><div class="product-page-color-list">${p.colors.map(v=>`<label><input type="radio" name="page-color" value="${esc(v)}"><span>${esc(v)}</span></label>`).join("")}</div></fieldset>`:""}
   ${p.sizes.length?`<label class="product-page-size-select">Size<select id="page-size"><option value="">Choose a size</option>${p.sizes.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select></label>`:""}
   ${p.sizeGuideImage?`<button type="button" id="page-size-guide" style="background:none;border:0;text-decoration:underline;cursor:pointer;padding:4px 0 12px;color:inherit;font:inherit">📏 সাইজ গাইড</button>`:""}
   <div class="product-page-quantity product-page-quantity-actions"><span>Quantity</span><div class="product-page-quantity-control"><button type="button" id="qty-minus" aria-label="Decrease quantity">−</button><output id="page-qty">1</output><button type="button" id="qty-plus" aria-label="Increase quantity">+</button></div><button type="button" class="product-add-cart" id="page-add-to-cart" ${outOfStock?"disabled":""}>${outOfStock?"OUT OF STOCK":"ADD TO CART"}</button></div>
   <div class="product-page-actions"><button type="button" class="product-shop-now" id="page-shop-now" ${outOfStock?"disabled":""}>${outOfStock?"OUT OF STOCK":"ORDER NOW"}</button></div>
   <a href="#" class="product-whatsapp-order" id="page-whatsapp-order" style="display:block;margin-top:10px;padding:13px 16px;text-align:center;border:1px solid #25D366;border-radius:8px;color:#128C45;background:#F3FFF6;text-decoration:none;font-size:14px;font-weight:700">WhatsApp-এ অর্ডার করুন</a>
   <p id="page-cart-message" class="product-page-message" role="status"></p>
   <div class="product-page-benefits"><div><b>✓</b><span>Cash on Delivery<small>Pay when your order arrives</small></span></div><div><b>↗</b><span>Delivery Available<small>Across Bangladesh</small></span></div></div>
  </section>
 </div>
 <section class="product-detail-description"><h2>Product Details</h2><p>${esc(p.description||"For more information about this product, please contact Fabzora.")}</p></section>
 <section class="product-related-section" id="related-products" hidden><div class="product-related-heading"><h2>You may also like</h2><a href="./index.html#shop">View all</a></div><div class="product-related-grid" id="related-grid"></div></section>
 <section class="product-related-section" id="recently-viewed-products" hidden><div class="product-related-heading"><h2>Recently Viewed Products</h2><a href="./index.html#shop">View all</a></div><div class="product-related-grid" id="recently-viewed-products-grid"></div></section>`;
 root.addEventListener("click",e=>{
  const mainImage=e.target.closest("#product-page-main");
  if(mainImage){
   let viewer=document.getElementById("product-image-zoom");
   if(!viewer){
    viewer=document.createElement("dialog");
    viewer.id="product-image-zoom";
    viewer.className="product-image-zoom";
    viewer.innerHTML='<button type="button" class="product-image-zoom-close" aria-label="Close image">×</button><button type="button" class="product-image-zoom-prev" aria-label="Previous image">‹</button><img alt=""><button type="button" class="product-image-zoom-next" aria-label="Next image">›</button><div class="product-image-zoom-tools"><button type="button" class="product-image-zoom-out" aria-label="Zoom out">−</button><button type="button" class="product-image-zoom-in" aria-label="Zoom in">+</button></div><span class="product-image-zoom-count" aria-live="polite"></span>';
    document.body.appendChild(viewer);
    let gallery=[],index=0,startX=0,scale=1,pointers=new Map(),pinchStart=0,pinchScale=1,lastTap=0;
    const image=viewer.querySelector("img"),count=viewer.querySelector(".product-image-zoom-count");
    const applyZoom=()=>{image.style.transform="scale("+scale+")";image.style.cursor=scale>1?"zoom-out":"zoom-in";};
    const setZoom=value=>{scale=Math.max(1,Math.min(4,value));applyZoom();};
    const show=(n)=>{
     if(!gallery.length)return;
     index=(n+gallery.length)%gallery.length;
     image.src=gallery[index];image.alt=mainImage.alt;scale=1;applyZoom();
     count.textContent=(index+1)+" / "+gallery.length;
     mainImage.src=gallery[index];
     root.querySelectorAll("[data-photo]").forEach(t=>t.classList.toggle("selected",t.querySelector("img")?.src===gallery[index]));
    };
    viewer.addEventListener("click",event=>{
     if(event.target===viewer||event.target.closest(".product-image-zoom-close"))viewer.close();
     else if(event.target.closest(".product-image-zoom-prev"))show(index-1);
     else if(event.target.closest(".product-image-zoom-next"))show(index+1);
     else if(event.target.closest(".product-image-zoom-in"))setZoom(scale+0.5);
     else if(event.target.closest(".product-image-zoom-out"))setZoom(scale-0.5);
    });
    viewer.addEventListener("touchstart",event=>{if(event.touches.length===2){pinchStart=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);pinchScale=scale;}else if(event.touches.length===1){startX=event.changedTouches[0].clientX;}},{passive:true});
    viewer.addEventListener("touchmove",event=>{if(event.touches.length===2&&pinchStart){const distance=Math.hypot(event.touches[0].clientX-event.touches[1].clientX,event.touches[0].clientY-event.touches[1].clientY);setZoom(pinchScale*distance/pinchStart);event.preventDefault();}},{passive:false});
    viewer.addEventListener("touchend",event=>{if(event.touches.length<2)pinchStart=0;if(scale===1&&event.changedTouches.length===1){const dx=event.changedTouches[0].clientX-startX;if(Math.abs(dx)>45)show(index+(dx<0?1:-1));}},{passive:true});
    image.addEventListener("dblclick",()=>setZoom(scale>1?1:2));
    image.addEventListener("click",()=>{const now=Date.now();if(now-lastTap<320)setZoom(scale>1?1:2);lastTap=now;});
    viewer.addEventListener("keydown",event=>{if(event.key==="ArrowRight")show(index+1);if(event.key==="ArrowLeft")show(index-1);});
    viewer._setGallery=(items,current)=>{gallery=items;show(current);};
   }
   const items=[mainImage.src,...Array.from(root.querySelectorAll(".product-page-thumbs button img")).map(img=>img.src)].filter((src,i,all)=>src&&all.indexOf(src)===i);
   const current=items.indexOf(mainImage.src);
   viewer._setGallery(items,Math.max(0,current));
   viewer.showModal();
   return;
  }
 const thumb=e.target.closest("[data-photo]");
  if(thumb){document.getElementById("product-page-main").src=photos[Number(thumb.dataset.photo)];root.querySelectorAll("[data-photo]").forEach(x=>x.classList.toggle("selected",x===thumb));}
  if(e.target.closest("#qty-minus")){qty=Math.max(1,qty-1);document.getElementById("page-qty").textContent=qty;}
  if(e.target.closest("#qty-plus")){qty=Math.min(Math.max(1,999),qty+1);document.getElementById("page-qty").textContent=qty;}
 });
 const getColorImage=color=>{
  const images=p.colorImages||{};
  const key=Object.keys(images).find(name=>String(name).trim().toLocaleLowerCase()===String(color||"").trim().toLocaleLowerCase());
  return key&&images[key]?String(images[key]):"";
 };
 function showColorImage(color){
  const selectedImage=getColorImage(color);
  const gallery=selectedImage?[selectedImage,...photos.filter(src=>src!==selectedImage)]:photos;
  const main=document.getElementById("product-page-main");
  if(main)main.src=gallery[0]||fallback;
  const thumbs=root.querySelector(".product-page-thumbs");
  if(thumbs){
   thumbs.innerHTML=gallery.length>1?gallery.map((src,i)=>`<button type="button" data-photo="${i}" class="${i===0?"selected":""}" aria-label="View image ${i+1}"><img src="${esc(src)}" alt=""></button>`).join(""):"";
   thumbs.hidden=gallery.length<2;
  }
 }
 root.querySelectorAll('input[name="page-color"]').forEach(input=>input.addEventListener("change",()=>{
  document.getElementById("selected-color-label").textContent="— "+input.value;
  showColorImage(input.value);
 }));
 function add(goCheckout){
  const size=document.getElementById("page-size")?.value||"",color=root.querySelector('input[name="page-color"]:checked')?.value||"",msg=document.getElementById("page-cart-message");
  if(p.sizes.length&&!size){msg.textContent="Please select a size.";return;}
  if(p.colors.length&&!color){msg.textContent="Please select a color.";return;}
  window.fabzoraTrack?.("add_to_cart",{product_id:String(p.id),product_name:p.name});
  if(typeof window.fbq==="function")window.fbq("track","AddToCart",{content_ids:[String(p.id)],content_type:"product",content_name:p.name,value:Number(p.price||0)*qty,currency:"BDT"});
  let cart=[];try{cart=JSON.parse(localStorage.getItem("fabzora-cart")||"[]");}catch{}
  const key=p.id+"|"+size+"|"+color,found=cart.find(x=>x.key===key);
  const variantImage=getColorImage(color)||p.image;
  if(found)found.qty+=qty;else cart.push({...p,image:variantImage,images:[variantImage,...p.images.filter(src=>src!==variantImage)],key,size,color,qty});
  localStorage.setItem("fabzora-cart",JSON.stringify(cart));
  window.dispatchEvent(new Event("fabzora-cart-updated"));
  if(goCheckout){location.href="./checkout.html";return;}
  msg.textContent="Added to cart successfully. Your cart has been updated.";
  document.getElementById("cart-open")?.click();
  const b=document.getElementById("page-add-to-cart");b.textContent="ADDED TO CART ✓";setTimeout(()=>{if(b.isConnected)b.textContent="ADD TO CART";},1800);
 }
 document.getElementById("page-add-to-cart").addEventListener("click",()=>add(false));
 document.getElementById("page-shop-now").addEventListener("click",()=>add(true));
 const guideButton=document.getElementById("page-size-guide");
 if(guideButton)guideButton.addEventListener("click",()=>{
  let dialog=document.getElementById("fabzora-size-guide");
  if(!dialog){
   dialog=document.createElement("dialog");dialog.id="fabzora-size-guide";
   dialog.style.cssText="width:min(94vw,680px);max-width:94vw;max-height:90vh;overflow:auto;border:1px solid #ddd;border-radius:14px;padding:12px;color:#222;background:#fff";
   dialog.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px"><h2 style="font-size:18px;margin:0">সাইজ গাইড</h2><button type="button" aria-label="বন্ধ করুন" style="padding:8px 13px;border:1px solid #aaa;border-radius:8px;background:#fff;color:#222;cursor:pointer">✕</button></div><img id="fabzora-size-guide-image" alt="FABZORA Size Guide" style="display:block;width:100%;height:auto;max-height:72vh;object-fit:contain;border-radius:8px">';
   document.body.appendChild(dialog);dialog.querySelector("button").addEventListener("click",()=>dialog.close());
   dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  }
  dialog.querySelector("img").src=p.sizeGuideImage;
  dialog.querySelector("img").alt=(p.sizeGuideType||"")+" Size Guide";
  dialog.showModal();
 });
 const waOrder=document.getElementById("page-whatsapp-order");
 waOrder.addEventListener("click",event=>{
  event.preventDefault();
  const size=document.getElementById("page-size")?.value||"";
  const color=root.querySelector('input[name="page-color"]:checked')?.value||"";
  const msg=document.getElementById("page-cart-message");
  if(p.sizes.length&&!size){msg.textContent="Please select a size.";return;}
  if(p.colors.length&&!color){msg.textContent="Please select a color.";return;}
  const quantity=Number(document.getElementById("page-qty")?.textContent||1);
  const message=["আসসালামু আলাইকুম, FABZORA থেকে এই পণ্যটি অর্ডার করতে চাই।","পণ্য: "+p.name,"দাম: "+money(p.price),"পরিমাণ: "+quantity,size?"সাইজ: "+size:"",color?"রং: "+color:""].filter(Boolean).join("\\n");
  window.open("https://wa.me/8801733804871?text="+encodeURIComponent(message),"_blank","noopener");
 });
 loadRelated();
 loadRecentlyViewed();
}
function fromRow(d){const sale=Number(d.sale_price||0),base=Number(d.price||0),image=d.img||d.image_url||fallback;return{id:d.id,name:d.name,price:sale>0?sale:base,oldPrice:sale>0?base:Number(d.old_price||0),description:d.descr||d.description||"",inStock:d.in_stock===true,image,images:Array.isArray(d.images)&&d.images.length?d.images:[image],sizes:Array.isArray(d.sizes)?d.sizes:[],colors:Array.isArray(d.colors)?d.colors:[],colorImages:d.color_images&&typeof d.color_images==="object"?d.color_images:{},sizeGuideImage:d.size_guide_image||"",sizeGuideType:d.size_guide_type||""};}
async function loadRecentlyViewed(){
 try{
  const section=document.getElementById("recently-viewed-products");
  const grid=document.getElementById("recently-viewed-products-grid");
  if(!section||!grid||!db)return;
  let ids=[];
  try{ids=JSON.parse(localStorage.getItem("fabzora-recently-viewed")||"[]");}catch{}
  ids=ids.filter(value=>String(value)!==String(id)).slice(0,8);
  if(!ids.length)return;
  const{data,error}=await db.from("products_public").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,in_stock,size_guide_image,size_guide_type").eq("is_active",true).in("id",ids);
  if(error)throw error;
  const byId=new Map((data||[]).map(row=>[String(row.id),fromRow(row)]));
  const recent=ids.map(value=>byId.get(String(value))).filter(Boolean);
  if(!recent.length)return;
  grid.innerHTML=recent.map(p=>`<a class="product-related-card" href="./product.html?id=${encodeURIComponent(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></a>`).join("");
  section.hidden=false;
 }catch(e){console.warn("Recently viewed products could not be loaded:",e);}
}
async function loadRelated(){try{const{data}=await db.from("products_public").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,in_stock,size_guide_image,size_guide_type").eq("active",true).neq("id",id).order("created_at",{ascending:false}).limit(4);if(!data?.length)return;const section=document.getElementById("related-products"),grid=document.getElementById("related-grid");grid.innerHTML=data.map(d=>{const p=fromRow(d);return `<a class="product-related-card" href="./product.html?id=${encodeURIComponent(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></a>`;}).join("");section.hidden=false;}catch(e){console.warn(e);}}
async function load(){if(!id||!db){root.innerHTML="<p class='product-load-error'>Product could not be found.</p>";return;}const{data,error}=await db.from("products_public").select("id,name,cat,price,old_price,descr,img,images,sizes,colors,color_images,in_stock,size_guide_image,size_guide_type").eq("id",id).eq("active",true).maybeSingle();if(error||!data){root.innerHTML="<p class='product-load-error'>This product is unavailable.</p>";return;}product=fromRow(data);if(!product.sizeGuideImage&&data.cat){const{data:categoryGuide}=await db.from("categories").select("size_guide_image,size_guide_type").eq("name",data.cat).eq("is_active",true).maybeSingle();if(categoryGuide?.size_guide_image){product.sizeGuideImage=categoryGuide.size_guide_image;product.sizeGuideType=categoryGuide.size_guide_type||data.cat;}}window.fabzoraTrack?.("product_view",{product_id:String(product.id),product_name:product.name});try{const key="fabzora-recently-viewed",items=JSON.parse(localStorage.getItem(key)||"[]").filter(x=>String(x)!==String(product.id));items.unshift(product.id);localStorage.setItem(key,JSON.stringify(items.slice(0,8)));}catch(e){console.warn("Recently viewed storage unavailable",e);}render();}
load();
})();
