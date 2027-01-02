/* Admin coupon manager: uses the same settings as checkout's coupon quote. */
(()=>{
const db=window.fabzoraSupabase, panel=document.getElementById("coupon-manager");
if(!db||!panel)return;
const form=panel.querySelector("form"), list=panel.querySelector("#coupon-list"), msg=panel.querySelector("#coupon-admin-message");
let rows=[];
async function load(){
 const {data,error}=await db.from("settings").select("data").eq("id",1).single();
 if(error){msg.textContent=error.message;return null;}
 rows=Array.isArray(data.data?.coupons)?data.data.coupons:[]; render();return data.data||{};
}
function render(){
 list.replaceChildren();
 if(!rows.length){list.textContent="কোনো কুপন নেই।";return;}
 rows.forEach(c=>{
  const line=document.createElement("p"), b=document.createElement("button"), edit=document.createElement("button");
  line.textContent=c.code+" · "+c.value+(c.type==="percent"?"%":" টাকা")+" · "+(c.active?"Active":"Off")+" · "+(c.expires||"No expiry")+" ";
  b.type=edit.type="button";b.textContent=c.active?"বন্ধ":"চালু";edit.textContent="Edit";
  b.onclick=async()=>{const data=await load();if(!data)return;const next=rows.map(x=>x.code===c.code?{...x,active:!x.active}:x);await save(data,next);};
  edit.onclick=()=>{form.elements.code.value=c.code;form.elements.type.value=c.type;form.elements.value.value=c.value;form.elements.minimum.value=c.minimum||0;form.elements.expires.value=c.expires||"";form.elements.active.checked=!!c.active;};
  line.append(b,edit);list.append(line);
 });
}
async function save(data,next){
 const {error}=await db.from("settings").update({data:{...data,coupons:next}}).eq("id",1);
 if(error){msg.textContent="Save failed: "+error.message;return;}
 msg.textContent="কুপন সংরক্ষণ হয়েছে।";await load();
}
form.addEventListener("submit",async e=>{
 e.preventDefault();const f=form.elements,code=f.code.value.trim().toUpperCase(),value=Number(f.value.value),minimum=Number(f.minimum.value||0);
 if(!code||!Number.isFinite(value)||value<=0||!Number.isFinite(minimum)||minimum<0||(f.type.value==="percent"&&value>100)){msg.textContent="কুপনের তথ্য সঠিক নয়।";return;}
 const data=await load();if(!data)return;
 const c={code,type:f.type.value,value,minimum,expires:f.expires.value,active:f.active.checked};
 await save(data,[...rows.filter(x=>String(x.code).toUpperCase()!==code),c]);
});
panel.querySelector("#coupon-refresh").onclick=load;
document.getElementById("admin-content").addEventListener("visibilitychange",()=>{});
panel.addEventListener("toggle",()=>{if(panel.open)load();});
})();