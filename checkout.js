(()=>{const db=window.fabzoraSupabase;const form=document.getElementById("checkout-form");const division=document.getElementById("division"),district=document.getElementById("district"),upazila=document.getElementById("upazila");const errorBox=document.getElementById("checkout-error");const submit=document.getElementById("place-order");const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");let cart=[];let locations=[];function getDeliveryCharge(){const area=form.querySelector('input[name="delivery_area"]:checked')?.value;return area?(area==="inside"?70:120):null;}
try{cart=JSON.parse(localStorage.getItem("fabzora-cart")||"[]");}catch{}function persistCart(){localStorage.setItem("fabzora-cart",JSON.stringify(cart));}
function renderSummary(){
 const total=cart.reduce((n,p)=>n+Number(p.price||0)*Number(p.qty||0),0);
 const itemsBox=document.getElementById("checkout-items");
 if(!cart.length){
  itemsBox.innerHTML='<p class="checkout-subtitle">Your bag is empty. <a href="./index.html#shop">Browse products</a></p>';
  submit.disabled=true;
 }else{
  itemsBox.innerHTML=cart.map((p,i)=>'<div class="checkout-item"><img src="'+p.image+'" alt=""><div class="checkout-item-info"><strong>'+p.name+'</strong><p>'+(p.size?'Size: '+p.size+' · ':'')+(p.color?'Colour: '+p.color+' · ':'')+'Qty: '+p.qty+'</p><button type="button" class="checkout-remove" data-remove-index="'+i+'">Remove</button></div><strong>'+money(p.price*p.qty)+'</strong></div>').join("");
  submit.disabled=false;
 }
 document.getElementById("checkout-subtotal").textContent=money(total);
 const fee=getDeliveryCharge();
 document.getElementById("checkout-delivery").textContent=fee===null?"Select delivery area":money(fee);
 document.getElementById("checkout-total").textContent=fee===null?"Select delivery area":money(total+fee);
 document.getElementById("checkout-payable").textContent=fee===null?"Select delivery area":money(total+fee);
}
document.getElementById("checkout-items").addEventListener("click",e=>{
 const button=e.target.closest("[data-remove-index]");
 if(!button)return;
 const index=Number(button.dataset.removeIndex);
 if(!Number.isInteger(index)||index<0||index>=cart.length)return;
 cart.splice(index,1);
 persistCart();
 renderSummary();
});
function optionLabel(x){return (x.bn_name||x.name)+(x.name&&x.bn_name?" ("+x.name+")":"");}
function fill(el,items,placeholder){el.innerHTML='<option value="">'+placeholder+'</option>'+items.map(x=>'<option value="'+x.name+'">'+optionLabel(x)+'</option>').join("");el.disabled=false;}
async function loadLocations(){try{const res=await fetch("./data/bd-locations.json");if(!res.ok)throw new Error("Location list unavailable");locations=await res.json();fill(division,locations,"Select division");}catch(e){errorBox.textContent="Location list could not be loaded. Please refresh the page.";console.error(e);}}
division.addEventListener("change",()=>{const d=locations.find(x=>x.name===division.value);fill(d?.districts?district:district,d?.districts||[],"Select district");upazila.innerHTML='<option value="">Select upazila</option>';upazila.disabled=true;renderSummary();});
district.addEventListener("change",()=>{const d=locations.find(x=>x.name===division.value);const item=d?.districts?.find(x=>x.name===district.value);fill(upazila,item?.upazilas||[],"Select upazila");});
form.querySelectorAll('input[name="delivery_area"]').forEach(el=>el.addEventListener("change",renderSummary));
form.addEventListener("submit",async e=>{e.preventDefault();errorBox.textContent="";if(!cart.length){errorBox.textContent="Your bag is empty.";return;}if(!db){errorBox.textContent="Order service is unavailable. Please try again later.";return;}const fd=new FormData(form);const name=String(fd.get("name")).trim(),phone=String(fd.get("phone")).trim(),div=String(fd.get("division")),dist=String(fd.get("district")),upa=String(fd.get("upazila")),address=String(fd.get("address")).trim(),deliveryArea=String(fd.get("delivery_area"));if(!/^01[3-9][0-9]{8}$/.test(phone)){errorBox.textContent="Enter a valid Bangladesh mobile number.";return;}const items=cart.map(p=>({product_id:p.id,product_name:p.name+(p.size?" / Size: "+p.size:"")+(p.color?" / Colour: "+p.color:""),size:p.size||null,color:p.color||null,quantity:p.qty,price:p.price}));const deliveryCharge=getDeliveryCharge();if(deliveryCharge===null){errorBox.textContent="Please select a delivery area.";return;}const total=cart.reduce((n,p)=>n+p.price*p.qty,0)+deliveryCharge;submit.disabled=true;submit.textContent="Placing order…";const orderNo="FZ"+Date.now().toString().slice(-10);const fullAddress="Division: "+div+"; Upazila: "+upa+"; Delivery area: "+(deliveryArea==="inside"?"Dhaka Inside":"Outside")+"; Delivery charge: ৳"+deliveryCharge+"; Address: "+address;const{error}=await db.from("orders").insert({order_no:orderNo,status:"pending",customer_name:name,phone,address:fullAddress,district:dist,items,total});if(error){console.error("Fabzora order insert failed:",error);errorBox.textContent="Order failed: "+(error.message||"Database permission error")+(error.code?" ("+error.code+")":"");submit.disabled=false;submit.innerHTML='Place Order <span>→</span>';return;}localStorage.removeItem("fabzora-cart");document.querySelector(".checkout-layout").innerHTML='<section class="checkout-panel"><h1>Thank you!</h1><p>Your order <strong>'+orderNo+'</strong> has been received.</p><p>Payment method: Cash on Delivery.</p><a class="primary-button" href="./index.html">Continue Shopping <span>→</span></a></section>';});
renderSummary();loadLocations();})();