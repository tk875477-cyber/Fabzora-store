(()=>{
const key="fabzora-wishlist";
let saved=[];try{saved=JSON.parse(localStorage.getItem(key)||"[]").map(String)}catch{}
const getProducts=()=>Array.isArray(window.fabzoraProducts)?window.fabzoraProducts:[];
const save=()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{}};
const section=document.createElement("section");section.id="wishlist-section";section.hidden=true;section.className="recently-viewed-section";section.innerHTML='<div class="section-heading"><div><h2>My Wishlist</h2></div></div><div class="product-grid" id="wishlist-grid"></div>';
const recent=document.getElementById("recently-viewed-section");if(recent)recent.before(section);else document.querySelector(".collection")?.append(section);
const grid=document.getElementById("product-grid");if(!grid)return;
const render=()=>{grid.querySelectorAll(".product-card").forEach(card=>{const img=card.querySelector("[data-detail]");if(!img)return;const id=String(img.dataset.detail);if(card.querySelector("[data-wishlist]"))return;const b=document.createElement("button");b.type="button";b.dataset.wishlist=id;b.className="wishlist-heart";b.textContent=saved.includes(id)?"♥":"♡";b.setAttribute("aria-label","Wishlist");img.parentElement.append(b)});
const products=[...document.querySelectorAll("#product-grid .product-card")];const items=saved.map(id=>products.find(c=>String(c.querySelector("[data-detail]")?.dataset.detail)===id)).filter(Boolean);const box=section.querySelector("#wishlist-grid");box.innerHTML="";items.forEach(card=>{const copy=card.cloneNode(true);const b=copy.querySelector("[data-wishlist]");if(b){b.textContent="♥";b.setAttribute("aria-label","Remove from wishlist")}box.append(copy)});section.hidden=!items.length;
};
grid.addEventListener("click",e=>{const b=e.target.closest("[data-wishlist]");if(!b)return;e.preventDefault();e.stopPropagation();const id=String(b.dataset.wishlist);saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];save();render()});
section.addEventListener("click",e=>{const b=e.target.closest("[data-wishlist]");if(!b)return;e.preventDefault();const id=String(b.dataset.wishlist);saved=saved.filter(x=>x!==id);save();render()});
new MutationObserver(render).observe(grid,{childList:true,subtree:true});render();
const style=document.createElement("style");style.textContent=".product-image{position:relative}.wishlist-heart{position:absolute;right:9px;top:9px;width:36px;height:36px;border:0;border-radius:50%;background:#fff;color:#b42336;font-size:23px;box-shadow:0 1px 6px #0002;cursor:pointer}.wishlist-heart:hover{transform:scale(1.06)}";document.head.append(style);
})();