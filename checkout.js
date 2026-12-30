(()=>{const db=window.fabzoraSupabase;const form=document.getElementById("checkout-form");const district=document.getElementById("district"),upazila=document.getElementById("upazila");const districtSearch=document.getElementById("district-search"),upazilaSearch=document.getElementById("upazila-search");const districtResults=document.getElementById("district-results"),upazilaResults=document.getElementById("upazila-results");let districtOptions=[],upazilaOptions=[];const errorBox=document.getElementById("checkout-error");const submit=document.getElementById("place-order");const money=n=>"Tk "+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});let couponCode="",couponDiscount=0;let cart=[];let districts=[];const DHAKA_METRO_THANAS=["Adabor","Airport","Badda","Bangshal","Bhashantek","Cantonment","Chawkbazar","Dakshinkhan","Darus Salam","Demra","Dhanmondi","Gendaria","Gulshan","Hazaribagh","Jatrabari","Kadamtali","Kafrul","Kalabagan","Kamrangirchar","Khilgaon","Khilkhet","Lalbagh","Mirpur","Mohammadpur","Motijheel","New Market","Pallabi","Paltan","Ramna","Rampura","Sabujbagh","Shah Ali","Shahbag","Shyampur","Sher-e-Bangla Nagar","Sutrapur","Tejgaon","Turag","Uttara West","Uttara East","Vatara","Wari"];function isDhakaInside(){return district.value==="Dhaka"&&DHAKA_METRO_THANAS.some(x=>x.toLowerCase()===String(upazila.value||"").toLowerCase());}function getDeliveryCharge(){if(!district.value||!upazila.value)return null;const cfg=window.fabzoraSettings||{};const n=Number(isDhakaInside()?(cfg.deliveryInside??70):(cfg.deliveryOutside??cfg.delivery??120));return Number.isFinite(n)&&n>=0?n:(isDhakaInside()?70:120);}function getBdPhoneDigits(value){const bn="০১২৩৪৫৬৭৮৯";let raw=String(value||"").replace(/[০-৯]/g,ch=>String(bn.indexOf(ch))).replace(/[^0-9]/g,"");if(raw.startsWith("00880"))raw=raw.slice(5);else if(raw.startsWith("880"))raw=raw.slice(3);else if(raw.startsWith("0"))raw=raw.slice(1);return raw;}function isBdVoipPhone(value){const digits=getBdPhoneDigits(value);return /^96(?:01|02|03|04|06|09|10|11|12|13|14|17|19|36|38|39|40|42|43|44|45|47|48|49|54|66|69|77|78|96|97)[0-9]{6}$/.test(digits);}function normalizeBdPhone(value){const digits=getBdPhoneDigits(value);if(/^1[3-9][0-9]{8}$/.test(digits))return "+880"+digits;return null;}
try{cart=JSON.parse(localStorage.getItem("fabzora-cart")||"[]");}catch{}
if(cart.length)window.fabzoraTrack?.("checkout_start",{product_id:cart.map(p=>String(p.id)).join(",")});
if(cart.length&&typeof window.fbq==="function"){const checkoutValue=cart.reduce((n,p)=>n+Number(p.price||0)*Number(p.qty||0),0);window.fbq("track","InitiateCheckout",{content_ids:cart.map(p=>String(p.id)),content_type:"product",value:checkoutValue,currency:"BDT",num_items:cart.reduce((n,p)=>n+Number(p.qty||0),0)});}
function persistCart(){localStorage.setItem("fabzora-cart",JSON.stringify(cart));}
function renderSummary(){const total=cart.reduce((n,p)=>n+Number(p.price||0)*Number(p.qty||0),0);const itemsBox=document.getElementById("checkout-items");if(!cart.length){itemsBox.innerHTML='<p class="checkout-subtitle">আপনার কার্ট খালি। <a href="./index.html#shop">পণ্য দেখুন</a></p>';submit.disabled=true;}else{itemsBox.innerHTML=cart.map((p,i)=>'<div class="checkout-item"><img src="'+p.image+'" alt=""><div class="checkout-item-info"><strong>'+p.name+'</strong><p>'+(p.size?'সাইজ: '+p.size+' · ':'')+(p.color?'রং: '+p.color+' · ':'')+'পরিমাণ: '+p.qty+'</p><button type="button" class="checkout-remove" data-remove-index="'+i+'">পণ্য সরান</button></div><strong>'+money(p.price*p.qty)+'</strong></div>').join("");submit.disabled=false;}document.getElementById("checkout-subtotal").textContent=money(Math.max(0,total-couponDiscount));const fee=getDeliveryCharge();document.getElementById("checkout-delivery").textContent=fee===null?"ঢাকার ভিতরে "+money(Number(window.fabzoraSettings?.deliveryInside??70))+" · ঢাকার বাইরে "+money(Number(window.fabzoraSettings?.deliveryOutside??window.fabzoraSettings?.delivery??120)):(isDhakaInside()?"ঢাকার ভিতরে ":"ঢাকার বাইরে ")+money(fee);document.getElementById("coupon-discount").textContent=money(couponDiscount);document.getElementById("checkout-total").textContent=fee===null?"জেলা নির্বাচন করুন":money(Math.max(0,total+fee-couponDiscount));const removeCoupon=document.getElementById("remove-coupon");if(removeCoupon)removeCoupon.hidden=!(couponCode&&couponDiscount>0);const applyCoupon=document.getElementById("apply-coupon");if(applyCoupon)applyCoupon.hidden=!!(couponCode&&couponDiscount>0);}
const whatsappOrderLink=document.getElementById("checkout-whatsapp-order");
whatsappOrderLink?.addEventListener("click",()=>{
 const customerName=String(form.querySelector('[name="name"]')?.value||"").trim();
 const customerPhone=String(form.querySelector('[name="phone"]')?.value||"").trim();
 const selectedDistrict=String(district.value||"").trim();
 const selectedUpazila=String(upazila.value||"").trim();
 const customerAddress=String(form.querySelector('[name="address"]')?.value||"").trim();
 const lines=["আসসালামু আলাইকুম, আমি FABZORA-তে WhatsApp-এর মাধ্যমে অর্ডার করতে চাই।","পণ্যের তালিকা:"];
 cart.forEach((p,i)=>lines.push((i+1)+". "+p.name+" | পরিমাণ: "+p.qty+(p.size?" | সাইজ: "+p.size:"")+(p.color?" | রং: "+p.color:"")+" | মূল্য: ৳"+(Number(p.price||0)*Number(p.qty||0))));
 if(customerName)lines.push("নাম: "+customerName);
 if(customerPhone)lines.push("মোবাইল: "+customerPhone);
 if(selectedDistrict)lines.push("জেলা: "+selectedDistrict);
 if(selectedUpazila)lines.push("উপজেলা/থানা: "+selectedUpazila);
 if(customerAddress)lines.push("ঠিকানা: "+customerAddress);
 const fee=getDeliveryCharge();
 if(fee!==null)lines.push("ডেলিভারি চার্জ: ৳"+fee);
 lines.push("অনুগ্রহ করে অর্ডারটি নিশ্চিত করতে সাহায্য করুন।");
 const wa=String(window.fabzoraSettings?.whatsapp||"01733804871").replace(/\D/g,"").replace(/^00/,"").replace(/^0/,"880");whatsappOrderLink.href="https://wa.me/"+wa+"?text="+encodeURIComponent(lines.join("\n"));
});
document.getElementById("checkout-items").addEventListener("click",e=>{const button=e.target.closest("[data-remove-index]");if(!button)return;const index=Number(button.dataset.removeIndex);if(!Number.isInteger(index)||index<0||index>=cart.length)return;cart.splice(index,1);couponCode="";couponDiscount=0;document.getElementById("coupon-message").textContent="কার্ট পরিবর্তন হয়েছে। কুপন আবার প্রয়োগ করুন।";persistCart();renderSummary();});
function optionLabel(x){return (x.bn_name||x.name)+(x.name&&x.bn_name?" ("+x.name+")":"");}
function fill(el,items,placeholder){el.innerHTML='<option value="">'+placeholder+'</option>'+items.map(x=>'<option value="'+x.name+'">'+optionLabel(x)+'</option>').join("");el.disabled=false;}
async function loadLocations(){try{const res=await fetch("./data/bd-locations.json");if(!res.ok)throw new Error("Location list unavailable");const divisions=await res.json();districts=divisions.flatMap(d=>d.districts||[]);districts.sort((a,b)=>a.name.localeCompare(b.name));districtOptions=districts.slice();fill(district,districtOptions,"জেলা নির্বাচন করুন");districtSearch.disabled=false;district.disabled=false;}catch(e){errorBox.textContent="জেলা ও উপজেলার তালিকা লোড হয়নি। পেজটি রিফ্রেশ করুন।";console.error(e);}}
function showMatches(box,items,query,type){const q=String(query||"").trim().toLocaleLowerCase();const matches=q?items.filter(x=>String(x.name||"").toLocaleLowerCase().includes(q)||String(x.bn_name||"").toLocaleLowerCase().includes(q)):items;box.replaceChildren();if(!q){box.classList.remove("is-open");return;}if(!matches.length){const empty=document.createElement("div");empty.className="location-no-results";empty.textContent="কোনো মিল পাওয়া যায়নি: "+(type==="district"?"জেলা":"উপজেলা / থানা");box.append(empty);}else{matches.slice(0,12).forEach(item=>{const button=document.createElement("button");button.type="button";button.className="location-result";button.setAttribute("role","option");button.dataset.locationName=item.name;button.dataset.locationType=type;button.textContent=optionLabel(item);box.append(button);});}box.classList.add("is-open");}
function chooseLocation(type,name){const isDistrict=type==="district";const select=isDistrict?district:upazila;const search=isDistrict?districtSearch:upazilaSearch;const box=isDistrict?districtResults:upazilaResults;const source=isDistrict?districtOptions:upazilaOptions;select.value=name;search.value=optionLabel(source.find(x=>x.name===name)||{name});if(isDistrict)search.classList.add("is-selected");box.classList.remove("is-open");if(isDistrict){upazilaOptions=[];upazila.value="";upazilaSearch.value="";upazilaSearch.disabled=false;upazilaResults.classList.remove("is-open");const item=districts.find(x=>x.name===district.value);let areas=(item?.upazilas||[]).map(x=>({name:x.name,bn_name:x.bn_name}));if(district.value==="Dhaka"){const metro=["Adabor","Airport","Badda","Bangshal","Bhashantek","Cantonment","Chawkbazar","Dakshinkhan","Darus Salam","Demra","Dhanmondi","Gendaria","Gulshan","Hazaribagh","Jatrabari","Kadamtali","Kafrul","Kalabagan","Kamrangirchar","Khilgaon","Khilkhet","Lalbagh","Mirpur","Mohammadpur","Motijheel","New Market","Pallabi","Paltan","Ramna","Rampura","Sabujbagh","Shah Ali","Shahbagh","Shyampur","Sher-e-Bangla Nagar","Sutrapur","Tejgaon","Turag","Uttara West","Uttara East","Vatara","Wari"];const known=new Set(areas.map(x=>x.name.toLowerCase()));metro.forEach(name=>{if(!known.has(name.toLowerCase()))areas.push({name,bn_name:""});});}areas.sort((a,b)=>a.name.localeCompare(b.name));upazilaOptions=areas;fill(upazila,upazilaOptions,"উপজেলা / থানা নির্বাচন করুন");upazila.disabled=false;}renderSummary();}
districtSearch.addEventListener("input",()=>{districtSearch.classList.remove("is-selected");district.value="";showMatches(districtResults,districtOptions,districtSearch.value,"district");upazilaOptions=[];upazila.value="";upazilaSearch.value="";upazilaSearch.disabled=true;upazilaResults.classList.remove("is-open");renderSummary();});
upazilaSearch.addEventListener("input",()=>{upazila.value="";showMatches(upazilaResults,upazilaOptions,upazilaSearch.value,"upazila");});
districtResults.addEventListener("click",e=>{const b=e.target.closest("[data-location-name]");if(b)chooseLocation("district",b.dataset.locationName);});
upazilaResults.addEventListener("click",e=>{const b=e.target.closest("[data-location-name]");if(b)chooseLocation("upazila",b.dataset.locationName);});
document.addEventListener("click",e=>{if(!districtResults.contains(e.target)&&e.target!==districtSearch)districtResults.classList.remove("is-open");if(!upazilaResults.contains(e.target)&&e.target!==upazilaSearch)upazilaResults.classList.remove("is-open");});

/* Save each distinct customer's contact details without overwriting another phone number. */
let checkoutLeadTimer=null;
let checkoutLeadBusy=false;
let checkoutLeadQueued=false;
let checkoutLeadLastKey="";
let checkoutLeadVisitor="";
// Lead capture runs silently in the background; no customer-facing status text.
const leadStatus={textContent:""};
function getCheckoutLeadVisitor(phone){
 const storageKey="fabzora-checkout-lead-visitors-v2";
 let visitors={};
 try{visitors=JSON.parse(localStorage.getItem(storageKey)||"{}");}catch{}
 if(!visitors||typeof visitors!=="object"||Array.isArray(visitors))visitors={};
 if(!visitors[phone]){
  visitors[phone]=crypto.randomUUID();
  try{localStorage.setItem(storageKey,JSON.stringify(visitors));}catch(e){console.warn("Checkout lead identity could not be stored",e);}
 }
 return visitors[phone];
}
async function saveCheckoutLead(){
 if(checkoutLeadBusy){checkoutLeadQueued=true;return false;}
 if(!db||!cart.length)return false;
 const customerName=String(form.querySelector('[name="name"]')?.value||"").trim();
 const rawPhone=String(form.querySelector('[name="phone"]')?.value||"").trim();
 const normalizedPhone=normalizeBdPhone(rawPhone);
 const localPhone=normalizedPhone?normalizedPhone.replace(/^\+880/,"0"):null;
 if(customerName.length<2||!localPhone)return false;
 checkoutLeadVisitor=getCheckoutLeadVisitor(localPhone);
 const leadItems=cart.map(p=>({product_id:p.id,product_name:p.name,size:p.size||null,color:p.color||null,quantity:Number(p.qty||1),price:Number(p.price||0)}));
 const cartValue=leadItems.reduce((sum,p)=>sum+p.price*p.quantity,0);
 const leadKey=checkoutLeadVisitor+"|"+localPhone+"|"+customerName+"|"+cartValue+"|"+JSON.stringify(leadItems);
 if(leadKey===checkoutLeadLastKey)return true;
 checkoutLeadBusy=true;
 
 try{
  const {data,error}=await db.rpc("save_checkout_lead",{p_visitor_id:checkoutLeadVisitor,p_customer_name:customerName,p_phone:localPhone,p_cart_items:leadItems,p_cart_total:cartValue});
  if(error||data!==true){console.warn("Fabzora checkout lead save failed",error?.message||data);return false;}
  checkoutLeadLastKey=leadKey;
  
  return true;
 }catch(error){
  console.warn("Fabzora checkout lead save failed",error);
  
  return false;
 }finally{
  checkoutLeadBusy=false;
  if(checkoutLeadQueued){checkoutLeadQueued=false;setTimeout(saveCheckoutLead,100);}
 }
}
["name","phone"].forEach(field=>{
 const input=form.querySelector('[name="'+field+'"]');
 input?.addEventListener("input",()=>{clearTimeout(checkoutLeadTimer);checkoutLeadTimer=setTimeout(saveCheckoutLead,500);});
 input?.addEventListener("change",()=>{clearTimeout(checkoutLeadTimer);saveCheckoutLead();});
 input?.addEventListener("blur",()=>{clearTimeout(checkoutLeadTimer);saveCheckoutLead();});
});
form.addEventListener("submit",async e=>{e.preventDefault();await window.fabzoraSettingsPromise;errorBox.textContent="";if(!cart.length){errorBox.textContent="আপনার কার্ট খালি।";return;}if(!db){errorBox.textContent="অর্ডার নেওয়া যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।";return;}const fd=new FormData(form);const name=String(fd.get("name")).trim(),phoneInput=String(fd.get("phone")).trim(),phone=normalizeBdPhone(phoneInput),dist=String(fd.get("district")),upa=String(fd.get("upazila")),address=String(fd.get("address")).trim();if(!dist||!upa){errorBox.textContent="লাইভ সার্চ থেকে জেলা এবং উপজেলা / থানা নির্বাচন করুন।";return;}if(isBdVoipPhone(phoneInput)){errorBox.textContent="Brilliant Connect, Alaap, Amber IT IP Phone-সহ IP Telephony নম্বর দিয়ে অর্ডার করা যাবে না। অনুগ্রহ করে সাধারণ মোবাইল SIM নম্বর দিন।";return;}if(!phone){errorBox.textContent="সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন: 01XXXXXXXXX, 8801XXXXXXXXX অথবা +8801XXXXXXXXX।";return;}form.elements.phone.value=phone;const items=cart.map(p=>({product_id:p.id,product_name:p.name+(p.size?" / Size: "+p.size:"")+(p.color?" / Colour: "+p.color:""),size:p.size||null,color:p.color||null,quantity:p.qty,price:p.price}));const deliveryCharge=getDeliveryCharge();if(deliveryCharge===null){errorBox.textContent="অনুগ্রহ করে জেলা নির্বাচন করুন।";return;}const total=cart.reduce((n,p)=>n+p.price*p.qty,0)+deliveryCharge-couponDiscount;submit.disabled=true;submit.textContent="অর্ডার পাঠানো হচ্ছে…";const orderNo="FZ"+Date.now().toString().slice(-10);const deliveryArea=isDhakaInside()?"ঢাকার ভিতরে":"ঢাকার বাইরে";const fullAddress="উপজেলা / থানা: "+upa+"; ডেলিভারি এলাকা: "+deliveryArea+"; ডেলিভারি চার্জ: ৳"+deliveryCharge+"; ঠিকানা: "+address;const{data:{user:accountUser}}=await db.auth.getUser();const{error}=await db.from("orders").insert({order_no:orderNo,status:"pending",customer_id:accountUser?.id||null,customer_name:name,phone,address:fullAddress,district:dist,items,coupon_code:couponCode||null,total_amount:total,total:Math.round(total)});if(error){console.error("Fabzora order insert failed:",error);errorBox.textContent="অর্ডার সম্পন্ন হয়নি: "+(error.message||"Database permission error")+(error.code?" ("+error.code+")":"");submit.disabled=false;submit.textContent="অর্ডার নিশ্চিত করুন";return;}if(typeof window.fbq==="function"){window.fbq("track","Purchase",{content_ids:items.map(item=>String(item.product_id)),content_type:"product",contents:items.map(item=>({id:String(item.product_id),quantity:Number(item.quantity||1),item_price:Number(item.price||0)})),value:total,currency:"BDT",num_items:items.reduce((n,item)=>n+Number(item.quantity||0),0)});}
window.fabzoraTrack?.("purchase",{product_id:items.map(item=>String(item.product_id)).join(","),product_name:orderNo});localStorage.removeItem("fabzora-cart");document.querySelector(".checkout-layout").innerHTML='<section class="checkout-panel"><h1>ধন্যবাদ!</h1><p>আপনার অর্ডার <strong>'+orderNo+'</strong> গ্রহণ করা হয়েছে।</p><a class="primary-button" href="./index.html">কেনাকাটা চালিয়ে যান</a></section>';});
document.getElementById("coupon-code").addEventListener("input",()=>{couponCode="";couponDiscount=0;document.getElementById("coupon-message").textContent="";renderSummary();});
document.getElementById("remove-coupon")?.addEventListener("click",()=>{couponCode="";couponDiscount=0;document.getElementById("coupon-code").value="";document.getElementById("coupon-message").textContent="কুপন সরানো হয়েছে।";renderSummary();});
document.getElementById("apply-coupon").addEventListener("click",async()=>{
 const code=document.getElementById("coupon-code").value.trim().toUpperCase(),msg=document.getElementById("coupon-message"),btn=document.getElementById("apply-coupon");
 couponCode="";couponDiscount=0;renderSummary();
 if(!code||!cart.length||!db){msg.textContent="কুপন কোড লিখুন এবং কার্টে পণ্য রাখুন।";return;}
 const subtotal=cart.reduce((n,p)=>n+Number(p.price||0)*Number(p.qty||0),0);
 btn.disabled=true;msg.textContent="যাচাই হচ্ছে…";
 const {data,error}=await db.rpc("fabzora_coupon_quote",{p_code:code,p_subtotal:subtotal});
 btn.disabled=false;
 if(error){msg.textContent=error.message||"কুপন প্রয়োগ হয়নি।";return;}
 couponCode=code;couponDiscount=Number(data||0);if(!(couponDiscount>0)){couponCode="";msg.textContent="এই কুপনে কোনো ছাড় পাওয়া যায়নি।";renderSummary();return;}msg.textContent="কুপন প্রয়োগ হয়েছে — "+money(couponDiscount)+" ছাড়।";renderSummary();
});
renderSummary();window.fabzoraSettingsPromise?.then(()=>{renderSummary();const cfg=window.fabzoraSettings||{};document.querySelectorAll(".checkout-delivery-option small").forEach((el,i)=>{el.textContent="ডেলিভারি চার্জ "+money(Number(i?(cfg.deliveryOutside??cfg.delivery??120):(cfg.deliveryInside??70)));});});loadLocations();})();