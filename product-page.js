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
@media(max-width:760px){.fabzora-product .product-page-color-list span{min-width:44px;height:42px}}
`;
document.head.appendChild(optionStyle);

let product=null,qty=1;
function render(){
 const p=product,photos=p.images.length?p.images:[p.image],discount=p.oldPrice>p.price?Math.round((p.oldPrice-p.price)/p.oldPrice*100):0;
 if(typeof window.fbq==="function")window.fbq("track","ViewContent",{content_ids:[String(p.id)],content_type:"product",content_name:p.name,value:Number(p.price||0),currency:"BDT"});
 root.innerHTML=`
 <nav class="product-breadcrumb"><a href="./">Home</a><span>/</span><a href="./index.html#shop">Shop</a><span>/</span><span>${esc(p.name)}</span></nav>
 <div class="product-page-layout">
  <section class="product-page-gallery"><div class="product-page-image-frame"><img id="product-page-main" class="product-page-main" src="${esc(photos[0]||fallback)}" alt="${esc(p.name)}"></div>
  ${photos.length>1?`<div class="product-page-thumbs">${photos.map((src,i)=>`<button type="button" data-photo="${i}" class="${i===0?"selected":""}" aria-label="View image ${i+1}"><img src="${esc(src)}" alt=""></button>`).join("")}</div>`:""}</section>
  <section class="product-page-info">
   <p class="product-page-stock"><span class="stock-dot"></span> In stock</p>
   <h1>${esc(p.name)}</h1>
   <div class="product-page-price-row"><strong class="product-page-price">${money(p.price)}</strong>${p.oldPrice>p.price?`<del>${money(p.oldPrice)}</del><span class="product-page-discount">${discount}% OFF</span>`:""}</div>
   ${p.colors.length?`<fieldset class="product-page-color-options"><legend>Color <span id="selected-color-label">— Select color</span></legend><div class="product-page-color-list">${p.colors.map(v=>`<label><input type="radio" name="page-color" value="${esc(v)}"><span>${esc(v)}</span></label>`).join("")}</div></fieldset>`:""}
   ${p.sizes.length?`<label class="product-page-size-select">Size<select id="page-size"><option value="">Choose a size</option>${p.sizes.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select></label>`:""}
   <div class="product-page-quantity product-page-quantity-actions"><span>Quantity</span><div class="product-page-quantity-control"><button type="button" id="qty-minus" aria-label="Decrease quantity">−</button><output id="page-qty">1</output><button type="button" id="qty-plus" aria-label="Increase quantity">+</button></div><button type="button" class="product-add-cart" id="page-add-to-cart">ADD TO CART</button></div>
   <div class="product-page-actions"><button type="button" class="product-shop-now" id="page-shop-now">SHOP NOW</button></div>
   <p id="page-cart-message" class="product-page-message" role="status"></p>
   <div class="product-page-benefits"><div><b>✓</b><span>Cash on Delivery<small>Pay when your order arrives</small></span></div><div><b>↗</b><span>Delivery Available<small>Across Bangladesh</small></span></div></div>
  </section>
 </div>
 <section class="product-detail-description"><h2>Product Details</h2><p>${esc(p.description||"For more information about this product, please contact Fabzora.")}</p></section>
 <section class="product-related-section" id="related-products" hidden><div class="product-related-heading"><h2>You may also like</h2><a href="./index.html#shop">View all</a></div><div class="product-related-grid" id="related-grid"></div></section>`;
 root.addEventListener("click",e=>{
  const mainImage=e.target.closest("#product-page-main");
  if(mainImage){
   let viewer=document.getElementById("product-image-zoom");
   if(!viewer){
    viewer=document.createElement("dialog");
    viewer.id="product-image-zoom";
    viewer.className="product-image-zoom";
    viewer.innerHTML='<button type="button" class="product-image-zoom-close" aria-label="Close image">×</button><img alt="">';
    document.body.appendChild(viewer);
    viewer.addEventListener("click",event=>{if(event.target===viewer||event.target.closest(".product-image-zoom-close"))viewer.close();});
   }
   const zoomImage=viewer.querySelector("img");
   zoomImage.src=mainImage.src;
   zoomImage.alt=mainImage.alt;
   viewer.showModal();
   return;
  }
  const thumb=e.target.closest("[data-photo]");
  if(thumb){document.getElementById("product-page-main").src=photos[Number(thumb.dataset.photo)];root.querySelectorAll("[data-photo]").forEach(x=>x.classList.toggle("selected",x===thumb));}
  if(e.target.closest("#qty-minus")){qty=Math.max(1,qty-1);document.getElementById("page-qty").textContent=qty;}
  if(e.target.closest("#qty-plus")){qty=Math.min(99,qty+1);document.getElementById("page-qty").textContent=qty;}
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
  if(typeof window.fbq==="function")window.fbq("track","AddToCart",{content_ids:[String(p.id)],content_type:"product",content_name:p.name,value:Number(p.price||0)*qty,currency:"BDT"});
  let cart=[];try{cart=JSON.parse(localStorage.getItem("fabzora-cart")||"[]");}catch{}
  const key=p.id+"|"+size+"|"+color,found=cart.find(x=>x.key===key);
  const variantImage=getColorImage(color)||p.image;
  if(found)found.qty+=qty;else cart.push({...p,image:variantImage,images:[variantImage,...p.images.filter(src=>src!==variantImage)],key,size,color,qty});
  localStorage.setItem("fabzora-cart",JSON.stringify(cart));
  if(goCheckout){location.href="./checkout.html";return;}
  msg.textContent="Added to cart successfully.";
  const b=document.getElementById("page-add-to-cart");b.textContent="ADDED TO CART ✓";setTimeout(()=>{if(b.isConnected)b.textContent="ADD TO CART";},1800);
 }
 document.getElementById("page-add-to-cart").addEventListener("click",()=>add(false));
 document.getElementById("page-shop-now").addEventListener("click",()=>add(true));
 loadRelated();
}
function fromRow(d){const sale=Number(d.sale_price||0),base=Number(d.price||0),image=d.img||d.image_url||fallback;return{id:d.id,name:d.name,price:sale>0?sale:base,oldPrice:sale>0?base:Number(d.old_price||0),description:d.descr||d.description||"",image,images:Array.isArray(d.images)&&d.images.length?d.images:[image],sizes:Array.isArray(d.sizes)?d.sizes:[],colors:Array.isArray(d.colors)?d.colors:[],colorImages:d.color_images&&typeof d.color_images==="object"?d.color_images:{}};}
async function loadRelated(){try{const{data}=await db.from("products").select("*").eq("active",true).neq("id",id).order("created_at",{ascending:false}).limit(4);if(!data?.length)return;const section=document.getElementById("related-products"),grid=document.getElementById("related-grid");grid.innerHTML=data.map(d=>{const p=fromRow(d);return `<a class="product-related-card" href="./product.html?id=${encodeURIComponent(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></a>`;}).join("");section.hidden=false;}catch(e){console.warn(e);}}
async function load(){if(!id||!db){root.innerHTML="<p class='product-load-error'>Product could not be found.</p>";return;}const{data,error}=await db.from("products").select("*").eq("id",id).eq("active",true).maybeSingle();if(error||!data){root.innerHTML="<p class='product-load-error'>This product is unavailable.</p>";return;}product=fromRow(data);render();}
load();
})();
/* Product photo tap-to-zoom viewer */
.product-page-main{cursor:zoom-in!important}
.product-image-zoom{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:48px 12px 16px!important;border:0!important;background:rgba(0,0,0,.96)!important;overflow:auto!important;box-sizing:border-box!important}
.product-image-zoom::backdrop{background:rgba(0,0,0,.96)!important}
.product-image-zoom img{display:block!important;width:auto!important;height:auto!important;max-width:100%!important;max-height:calc(100dvh - 72px)!important;object-fit:contain!important;margin:0 auto!important;cursor:zoom-in!important}
.product-image-zoom-close{position:fixed!important;top:12px!important;right:14px!important;width:42px!important;height:42px!important;border:0!important;border-radius:50%!important;background:#fff!important;color:#111!important;font-size:30px!important;line-height:1!important;z-index:2!important;cursor:pointer!important}
