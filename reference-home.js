/* Dynamic category tiles powered only by active products already loaded for Fabzora. */
(() => {
  const grid=document.getElementById("product-grid");
  const categoryGrid=document.getElementById("category-card-grid");
  if(!grid||!categoryGrid)return;
  let lastSignature="";
  let allCategoryEntries=null;
  const paint=()=>{
    const cards=[...grid.querySelectorAll(".product-card")];
    if(allCategoryEntries===null&&cards.length){
      const byCategory=new Map();
      cards.forEach(card=>{
        const name=card.querySelector(".product-category")?.textContent?.trim();
        const img=card.querySelector(".product-image img")?.getAttribute("src");
        if(name&&!byCategory.has(name))byCategory.set(name,img||"https://placehold.co/600x800?text=Fabzora");
      });
      allCategoryEntries=[...byCategory.entries()];
    }
    const entries=allCategoryEntries||[];
    const signature=entries.map(([name,img])=>name+"|"+img).join(";");
    if(signature===lastSignature)return;
    lastSignature=signature;
    if(!entries.length){categoryGrid.innerHTML='<p class="category-loading">New categories will appear here when products are available.</p>';return;}
    categoryGrid.replaceChildren();
    entries.slice(0,8).forEach(([name,img])=>{
      const button=document.createElement("button");
      button.type="button";button.className="category-card";
      const image=document.createElement("img");image.src=img;image.alt=name;image.loading="lazy";
      const title=document.createElement("strong");title.textContent=name;
      const arrow=document.createElement("span");arrow.textContent="→";arrow.setAttribute("aria-hidden","true");
      button.append(image,title,arrow);
      button.addEventListener("click",()=>{
        const filter=[...document.querySelectorAll("#filters [data-filter]")].find(x=>x.dataset.filter===name);
        if(filter)filter.click();
        document.getElementById("shop")?.scrollIntoView({behavior:"smooth"});
      });
      categoryGrid.append(button);
    });
  };
  const observer=new MutationObserver(paint);
  observer.observe(grid,{childList:true,subtree:true});
  paint();
})();
