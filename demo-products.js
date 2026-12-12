(() => {
  const button = document.getElementById("seed-demo-products");
  if (!button) return;
  const db = window.fabzoraSupabase;
  const products = [
    {name:"Essential Cotton T-Shirt",cat:"Men",price:690,old_price:890,descr:"Soft cotton everyday fit.",img:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L","XL"],colors:["White","Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Premium Oxford Shirt",cat:"Men",price:1290,old_price:1590,descr:"Smart casual button-down shirt.",img:"https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL"],colors:["Blue","White"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Classic Pullover Hoodie",cat:"Men",price:1490,old_price:1890,descr:"Relaxed fit fleece hoodie.",img:"https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL"],colors:["Grey","Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Everyday Polo Shirt",cat:"Men",price:890,old_price:1090,descr:"Minimal polo for everyday wear.",img:"https://images.unsplash.com/photo-1625910513413-5fc8f7d3a1c3?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1625910513413-5fc8f7d3a1c3?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L","XL"],colors:["Navy","White"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Women's Casual Blouse",cat:"Women",price:990,old_price:1290,descr:"Lightweight casual blouse.",img:"https://images.unsplash.com/photo-1564257577-1a5c9a4e6a4d?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1564257577-1a5c9a4e6a4d?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L"],colors:["Cream","Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Women's Everyday Dress",cat:"Women",price:1590,old_price:1990,descr:"Easy everyday dress.",img:"https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L"],colors:["Black","Beige"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Women's Knit Sweater",cat:"Women",price:1390,old_price:1690,descr:"Soft knit sweater.",img:"https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L"],colors:["Cream","Brown"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Women's Denim Jacket",cat:"Women",price:1790,old_price:2190,descr:"Classic denim layer.",img:"https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=900&auto=format&fit=crop&q=85"],sizes:["S","M","L"],colors:["Blue"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Minimal Everyday Backpack",cat:"Accessories",price:1190,old_price:1490,descr:"Practical everyday backpack.",img:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&auto=format&fit=crop&q=85"],sizes:[],colors:["Black","Olive"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Classic Leather Wallet",cat:"Accessories",price:590,old_price:790,descr:"Slim everyday wallet.",img:"https://images.unsplash.com/photo-1627123424574-724758594e93?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1627123424574-724758594e93?w=900&auto=format&fit=crop&q=85"],sizes:[],colors:["Brown","Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Everyday Crossbody Bag",cat:"Accessories",price:990,old_price:1290,descr:"Compact crossbody bag.",img:"https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&auto=format&fit=crop&q=85"],sizes:[],colors:["Tan","Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Minimal Baseball Cap",cat:"Accessories",price:390,old_price:550,descr:"Adjustable everyday cap.",img:"https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900&auto=format&fit=crop&q=85"],sizes:[],colors:["Black","Navy"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Drop Shoulder Essential Tee - Black",cat:"T-Shirt",price:790,old_price:990,descr:"Relaxed drop-shoulder fit with a clean everyday silhouette.",img:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Black"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Drop Shoulder Essential Tee - White",cat:"T-Shirt",price:790,old_price:990,descr:"A versatile relaxed-fit tee made for everyday styling.",img:"https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["White"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Oversized Drop Shoulder Tee - Charcoal",cat:"T-Shirt",price:850,old_price:1090,descr:"Modern oversized shape with dropped shoulders and a soft hand feel.",img:"https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Charcoal"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Drop Shoulder Streetwear Tee - Olive",cat:"T-Shirt",price:850,old_price:1090,descr:"Street-inspired relaxed fit in an easy-to-style olive tone.",img:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Olive"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Minimal Drop Shoulder Tee - Beige",cat:"T-Shirt",price:790,old_price:990,descr:"Minimal everyday tee with a relaxed shoulder line.",img:"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Beige"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Graphic Drop Shoulder Tee - Navy",cat:"T-Shirt",price:890,old_price:1190,descr:"A contemporary graphic-look tee with a comfortable oversized fit.",img:"https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Navy"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Premium Drop Shoulder Tee - Stone",cat:"T-Shirt",price:890,old_price:1190,descr:"Premium casual styling with a roomy drop-shoulder cut.",img:"https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Stone"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Urban Drop Shoulder Tee - Maroon",cat:"T-Shirt",price:850,old_price:1090,descr:"Relaxed urban silhouette for casual daily outfits.",img:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Maroon"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Classic Oversized Tee - Grey",cat:"T-Shirt",price:790,old_price:990,descr:"Classic oversized tee with dropped shoulders and versatile styling.",img:"https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Grey"],stock_quantity:10,is_active:true,sold_out:[]},
    {name:"Everyday Drop Shoulder Tee - Sand",cat:"T-Shirt",price:790,old_price:990,descr:"Easy-wearing relaxed-fit tee in a neutral sand shade.",img:"https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=900&auto=format&fit=crop&q=85",images:["https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=900&auto=format&fit=crop&q=85"],sizes:["M","L","XL","XXL"],colors:["Sand"],stock_quantity:10,is_active:true,sold_out:[]}
  ];
  button.addEventListener("click", async () => {
    if (!db) { alert("Store database is unavailable. Refresh and sign in again."); return; }
    if (!confirm("Add or update 22 catalogue products, including 10 Drop Shoulder T-Shirts? You can edit or delete each product later from this product list.")) return;
    button.disabled = true;
    const oldText = button.textContent;
    button.textContent = "Updating products…";
    try {
      const { data: legacy, error: legacyError } = await db.from("products").select("id,name,descr").like("name", "DEMO - %");
      if (legacyError) throw legacyError;
      for (const row of (legacy || [])) {
        const cleanName = row.name.replace(/^DEMO - /, "");
        const cleanDescription = String(row.descr || "").replace(/^DEMO PRODUCT — replace with your real item before accepting orders\. /, "");
        const { error } = await db.from("products").update({name:cleanName,descr:cleanDescription}).eq("id",row.id);
        if (error) throw error;
      }
      const names = products.map(p => p.name);
      const { data: existing, error: checkError } = await db.from("products").select("name").in("name", names);
      if (checkError) throw checkError;
      const existingNames = new Set((existing || []).map(p => p.name));
      const missing = products.filter(p => !existingNames.has(p.name));
      if (missing.length) {
        const { error } = await db.from("products").insert(missing);
        if (error) throw error;
      }
      alert("Catalogue updated. 10 Drop Shoulder T-Shirts are included. You can edit or delete products individually.");
      location.reload();
    } catch (error) {
      alert("Could not update products: " + error.message);
      button.disabled = false;
      button.textContent = oldText;
    }
  });
})();