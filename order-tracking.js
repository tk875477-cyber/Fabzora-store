(()=> {
  const button=document.getElementById("fz-track-fab");
  if(!button || document.getElementById("fz-track-backdrop")) return;
  const backdrop=document.createElement("div");backdrop.id="fz-track-backdrop";backdrop.className="fz-track-backdrop";
  backdrop.innerHTML='<section class="fz-track-modal" role="dialog" aria-modal="true" aria-labelledby="fz-track-title"><div class="fz-track-head"><h2 id="fz-track-title">আপনার অর্ডার ট্র্যাক করুন</h2><button class="fz-track-close" type="button" aria-label="বন্ধ করুন">×</button></div><form class="fz-track-form"><label for="fz-track-phone">মোবাইল নম্বর</label><input id="fz-track-phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9+() -]{11,16}" maxlength="16" placeholder="01XXXXXXXXX" autocomplete="tel" required><button class="fz-track-submit" type="submit">অর্ডারের অবস্থা দেখুন</button><p class="fz-track-msg" role="status" aria-live="polite"></p></form><div class="fz-track-output"></div></section>';
  document.body.append(backdrop);
  const close=()=>{backdrop.classList.remove("is-open");button.focus();};
  button.addEventListener("click",()=>{backdrop.classList.add("is-open");backdrop.querySelector("input").focus();});
  backdrop.querySelector(".fz-track-close").addEventListener("click",close);
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&backdrop.classList.contains("is-open"))close();});
  const form=backdrop.querySelector("form"),msg=backdrop.querySelector(".fz-track-msg"),out=backdrop.querySelector(".fz-track-output"),submit=backdrop.querySelector(".fz-track-submit");
  const labels={pending:"অর্ডার গ্রহণ করা হয়েছে",confirmed:"অর্ডার কনফার্ম হয়েছে",processing:"প্রস্তুত করা হচ্ছে",shipped:"কুরিয়ারে পাঠানো হয়েছে",in_transit:"পথে আছে",delivered:"ডেলিভারি সম্পন্ন",cancelled:"অর্ডার বাতিল",returned:"রিটার্ন হয়েছে"};
  form.addEventListener("submit",async e=>{
    e.preventDefault();msg.textContent="";out.innerHTML="";submit.disabled=true;submit.textContent="খোঁজা হচ্ছে…";
    try{
      const phone=String(new FormData(form).get("phone")||"").trim();
      const response=await fetch("https://oqwfgnnsxsnfotplivup.supabase.co/functions/v1/order-tracking",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"অর্ডার পাওয়া যায়নি।");
      const orders=Array.isArray(data.orders)?data.orders:[];
      if(!orders.length)throw new Error("এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।");
      out.innerHTML=orders.map(o=>{
        const status=String(o.status||"").toLowerCase(),items=Array.isArray(o.items)?o.items:[];
        const date=o.created_at?new Date(o.created_at).toLocaleString("bn-BD"):"—";
        const itemHtml=items.map(x=>'<li>'+esc(x.name||"পণ্য")+' × '+Math.max(1,Number(x.quantity||1))+'</li>').join("");
        const courierUrl=String(o.tracking_url||"");
        return '<div class="fz-track-result"><h3>অর্ডার: '+esc(o.order_no||"")+'</h3><span class="fz-track-status">'+esc(labels[status]||o.status||"আপডেট")+'</span><p class="fz-track-meta">অর্ডারের তারিখ: '+esc(date)+'<br>মোট: ৳'+Number(o.total||0).toLocaleString("en-BD")+(o.courier?'<br>কুরিয়ার: '+esc(o.courier):"")+(o.tracking_id?'<br>ট্র্যাকিং আইডি: '+esc(o.tracking_id):"")+'</p>'+(itemHtml?'<strong>পণ্যসমূহ</strong><ul class="fz-track-items">'+itemHtml+'</ul>':"")+(courierUrl&&/^https:\/\//i.test(courierUrl)?'<a class="fz-track-courier" href="'+esc(courierUrl)+'" target="_blank" rel="noopener noreferrer">কুরিয়ার ট্র্যাকিং খুলুন ↗</a>':"")+'</div>';
      }).join("");
    }catch(err){msg.textContent=err.message||"এখন তথ্য পাওয়া যাচ্ছে না। পরে আবার চেষ্টা করুন.";}
    finally{submit.disabled=false;submit.textContent="অর্ডারের অবস্থা দেখুন";}
  });
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
})();