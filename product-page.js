(()=> {
const db=window.fabzoraSupabase,root=document.getElementById("product-page-content");
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const id=new URLSearchParams(location.search).get("id"),fallback="https://placehold.co/900x1100/f4f1ec/777?text=Fabzora";
let product=null,qty=1;
function render(){
 const p=product,photos=p.images.length?p.images:[p.image],discount=p.oldPrice>p.price?Math.round((p.oldPrice-p.price)/p.oldPrice*100):0;
 root.innerHTML=`
 <nav class="product-breadcrumb"><a href="./">Home</a><span>/</span><a href="./index.html#shop">Shop</a><span>/</span><span>${esc(p.name)}</span></nav>
 <div class="product-page-layout">
  <section class="product-page-gallery"><div class="product-page-image-frame"><img id="product-page-main" class="product-page-main" src="${esc(photos[0]||fallback)}" alt="${esc(p.name)}"></div>
  ${photos.length>1?`<div class="product-page-thumbs">${photos.map((src,i)=>`<button type="button" data-photo="${i}" class="${i===0?"selected":""}" aria-label="View image ${i+1}"><img src="${esc(src)}" alt=""></button>`).join("")}</div>`:""}</section>
  <section class="product-page-info">
   <p class="product-page-stock"><span class="stock-dot"></span> In stock</p>
   <h1>${esc(p.name)}</h1>
   <div class="product-page-price-row"><strong class="product-page-price">${money(p.price)}</strong>${p.oldPrice>p.price?`<del>${money(p.oldPrice)}</del><span class="product-page-discount">${discount}% OFF</span>`:""}</div>
   ${p.sizes.length?`<fieldset class="product-page-options"><legend>Size <span id="selected-size-label">— Select size</span></legend><div class="product-page-size-list">${p.sizes.map(v=>`<label><input type="radio" name="page-size" value="${esc(v)}"><span>${esc(v)}</span></label>`).join("")}</div></fieldset>`:""}
   ${p.colors.length?`<label class="product-page-color">Color<select id="page-color"><option value="">Choose a color</option>${p.colors.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select></label>`:""}
   <div class="product-page-quantity product-page-quantity-actions"><span>Quantity</span><div class="product-page-quantity-control"><button type="button" id="qty-minus" aria-label="Decrease quantity">−</button><output id="page-qty">1</output><button type="button" id="qty-plus" aria-label="Increase quantity">+</button></div><button type="button" class="product-add-cart" id="page-add-to-cart">ADD TO CART</button></div>
   <div class="product-page-actions"><button type="button" class="product-shop-now" id="page-shop-now">SHOP NOW</button></div>
   <p id="page-cart-message" class="product-page-message" role="status"></p>
   <div class="product-page-benefits"><div><b>✓</b><span>Cash on Delivery<small>Pay when your order arrives</small></span></div><div><b>↗</b><span>Delivery Available<small>Across Bangladesh</small></span></div></div>
  </section>
 </div>
 <section class="product-detail-description"><h2>Product Details</h2><p>${esc(p.description||"For more information about this product, please contact Fabzora.")}</p></section>
 <section class="product-related-section" id="related-products" hidden><div class="product-related-heading"><h2>You may also like</h2><a href="./index.html#shop">View all</a></div><div class="product-related-grid" id="related-grid"></div></section>`;
 root.addEventListener("click",e=>{
  const thumb=e.target.closest("[data-photo]");
  if(thumb){document.getElementById("product-page-main").src=photos[Number(thumb.dataset.photo)];root.querySelectorAll("[data-photo]").forEach(x=>x.classList.toggle("selected",x===thumb));}
  if(e.target.closest("#qty-minus")){qty=Math.max(1,qty-1);document.getElementById("page-qty").textContent=qty;}
  if(e.target.closest("#qty-plus")){qty=Math.min(99,qty+1);document.getElementById("page-qty").textContent=qty;}
 });
 root.querySelectorAll('input[name="page-size"]').forEach(input=>input.addEventListener("change",()=>{document.getElementById("selected-size-label").textContent="— "+input.value;}));
 const colorSelect=document.getElementById("page-color");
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
 if(colorSelect)colorSelect.addEventListener("change",()=>showColorImage(colorSelect.value));
 function add(goCheckout){
  const size=root.querySelector('input[name="page-size"]:checked')?.value||"",color=document.getElementById("page-color")?.value||"",msg=document.getElementById("page-cart-message");
  if(p.sizes.length&&!size){msg.textContent="Please select a size.";return;}
  if(p.colors.length&&!color){msg.textContent="Please select a color.";return;}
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