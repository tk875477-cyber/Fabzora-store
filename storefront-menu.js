/* Fabzora: half-width category menu and Shop Now/category card layout */
(() => {
  const header=document.querySelector(".site-header");
  const grid=document.getElementById("product-grid");
  if(!header)return;
  const toggle=document.createElement("button");
  toggle.type="button";toggle.className="menu-toggle";toggle.setAttribute("aria-label","Open menu");toggle.setAttribute("aria-expanded","false");toggle.innerHTML="☰";
  header.insertBefore(toggle,header.firstChild);
  const searchButton=header.querySelector(".search-toggle");
  const searchInput=document.createElement("input");searchInput.type="search";searchInput.id="fabzora-name-search";searchInput.className="header-name-search";searchInput.placeholder="Search products";searchInput.setAttribute("aria-label","Search products by name");
  if(searchButton){header.insertBefore(searchButton,toggle.nextSibling);header.insertBefore(searchInput,searchButton.nextSibling);searchButton.setAttribute("aria-label","Show product search");searchButton.addEventListener("click",()=>{searchInput.classList.toggle("is-open");if(searchInput.classList.contains("is-open")){document.body.classList.add("fabzora-header-scroll-away");searchInput.focus();}else{searchInput.value="";searchInput.dispatchEvent(new Event("input"));if(!drawer.classList.contains("is-open"))document.body.classList.remove("fabzora-header-scroll-away");}});searchInput.addEventListener("keydown",e=>{if(e.key==="Enter"&&searchInput.value.trim())location.href="./index.html?search="+encodeURIComponent(searchInput.value.trim());});}
  const shade=document.createElement("div");shade.className="menu-shade";
  const drawer=document.createElement("aside");drawer.className="category-drawer";drawer.setAttribute("aria-label","Store menu");drawer.setAttribute("aria-hidden","true");
  drawer.innerHTML='<div class="category-drawer-head"><a class="brand" href="./">fabzora<span>.</span></a><button class="category-drawer-close" type="button" aria-label="Close menu">×</button></div><nav class="category-drawer-body"><p class="category-drawer-label">MENU</p><button class="category-drawer-link" data-menu-action="home">Home <span>›</span></button><button class="category-drawer-link" data-menu-action="products">Products <span>›</span></button><button class="category-drawer-link" data-menu-action="cart">Cart <span>›</span></button><p class="category-drawer-label">SHOP BY CATEGORY</p><div class="category-drawer-categories" id="drawer-categories"><p class="category-loading">Loading categories…</p></div><p class="category-drawer-label">INFORMATION</p><a class="category-drawer-link" href="tel:09611332822">Contact <span>›</span></a></nav>';
  document.body.append(shade,drawer);
  const close=()=>{shade.classList.remove("is-open");drawer.classList.remove("is-open");drawer.setAttribute("aria-hidden","true");toggle.setAttribute("aria-expanded","false");if(!header.querySelector(".header-name-search.is-open"))document.body.classList.remove("fabzora-header-scroll-away");};
  const open=()=>{document.body.classList.add("fabzora-header-scroll-away");shade.classList.add("is-open");drawer.classList.add("is-open");drawer.setAttribute("aria-hidden","false");toggle.setAttribute("aria-expanded","true");};
  toggle.addEventListener("click",open);shade.addEventListener("click",close);drawer.querySelector(".category-drawer-close").addEventListener("click",close);
  const categoryBox=drawer.querySelector("#drawer-categories");
  const paintCategories=()=>{
    const filters=[...document.querySelectorAll("#filters [data-filter]")].filter(b=>b.dataset.filter!=="All");
    categoryBox.replaceChildren();
    if(!filters.length){const p=document.createElement("p");p.className="category-loading";p.textContent="Categories will appear when products are available.";categoryBox.append(p);return;}
    filters.forEach(filter=>{const b=document.createElement("button");b.type="button";b.className="category-drawer-link";b.dataset.menuCategory=filter.dataset.filter;const name=document.createElement("span");name.textContent=filter.dataset.filter;const arrow=document.createElement("span");arrow.textContent="›";b.append(name,arrow);categoryBox.append(b);});
  };
  drawer.addEventListener("click",e=>{
    const action=e.target.closest("[data-menu-action]");
    if(action){const key=action.dataset.menuAction;close();if(key==="home")location.href="./";if(key==="products")document.getElementById("shop")?.scrollIntoView({behavior:"smooth"});if(key==="cart")document.getElementById("cart-open")?.click();return;}
    const category=e.target.closest("[data-menu-category]");
    if(category){const filter=[...document.querySelectorAll("#filters [data-filter]")].find(b=>b.dataset.filter===category.dataset.menuCategory);close();if(filter){filter.click();document.getElementById("shop")?.scrollIntoView({behavior:"smooth"});}}
  });
  const enhanceCards=()=>{
    grid.querySelectorAll(".product-card").forEach(card=>{
      const image=card.querySelector(".product-image");
      const category=card.querySelector(":scope > .product-category");
      const shop=card.querySelector(".quick-add.shop-now");
      if(image&&category&&category.parentElement!==image)image.append(category);
      if(shop&&shop.parentElement===image){const meta=card.querySelector(".product-meta");if(meta)meta.insertAdjacentElement("afterend",shop);}
    });
    paintCategories();
  };
  new MutationObserver(enhanceCards).observe(grid,{childList:true,subtree:true});
  new MutationObserver(paintCategories).observe(document.getElementById("filters"),{childList:true,subtree:true});
  enhanceCards();
  document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
})();