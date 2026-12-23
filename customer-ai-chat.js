(()=>{
if(document.getElementById("fz-ai-chat"))return;
const root=document.createElement("div");
root.id="fz-ai-chat";
root.innerHTML='<section class="fz-chat-panel" role="dialog" aria-label="FABZORA Assistant" aria-modal="false"><header class="fz-chat-head"><div class="fz-chat-brand"><span class="fz-brand-mark" aria-hidden="true"><svg viewBox="0 0 512 320"><path d="M30 292 112 125C137 75 177 50 238 47L482 35C464 78 438 96 399 98L238 108C197 111 176 130 157 169L105 270C87 298 61 305 30 292Z"/><path d="M153 294 207 190C229 149 260 135 307 133L438 126C421 160 399 177 365 179L309 182C280 184 264 197 250 225L216 290Z"/><path d="M276 289 302 255C316 237 335 230 360 229L411 226C396 265 374 284 340 287Z"/></svg></span><span><strong>FABZORA</strong><small><span class="fz-online-dot"></span> অনলাইনে · পণ্য ও অর্ডার বিষয়ে জিজ্ঞেস করুন</small></span></div><button class="fz-chat-close" type="button" aria-label="Close chat">×</button></header><div class="fz-chat-messages" aria-live="polite"><div class="fz-chat-welcome"><strong>আসসালামু আলাইকুম! 👋</strong><p>নতুন Hoodie বা T-shirt খুঁজছেন? আপনার পছন্দের পণ্য, দাম ও স্টক জানতে আমাকে মেসেজ করুন।</p><span>কীভাবে সাহায্য করতে পারি?</span><div class="fz-chat-suggestions"><button type="button" data-fz-prompt="নতুন পণ্যগুলো দেখাও">🛍️ নতুন পণ্য দেখুন</button><button type="button" data-fz-prompt="Hoodie-এর দাম ও স্টক কত?">💰 দাম ও স্টক জানুন</button><button type="button" data-fz-prompt="আমি একটি পণ্য অর্ডার করতে চাই">📦 অর্ডার করতে চাই</button></div></div></div><form class="fz-chat-compose"><input class="fz-chat-input" maxlength="1500" autocomplete="off" placeholder="আপনার প্রশ্ন লিখুন..." aria-label="Your message"><button class="fz-chat-mic" type="button" aria-label="ভয়েসে প্রশ্ন করুন" title="ভয়েসে প্রশ্ন করুন">🎙</button><button class="fz-chat-send" type="submit" aria-label="Send message">➤</button></form><div class="fz-chat-foot">FABZORA · আপনাকে সাহায্য করতে প্রস্তুত</div></section><button class="fz-chat-teaser" type="button"><span class="fz-teaser-close" aria-hidden="true">×</span><strong>👋 কোনো পণ্য খুঁজছেন?</strong><small>দাম, স্টক বা অর্ডার জানতে মেসেজ করুন</small></button><button class="fz-chat-toggle" type="button" aria-label="Open FABZORA chat"><svg viewBox="0 0 512 320" aria-hidden="true"><path d="M30 292 112 125C137 75 177 50 238 47L482 35C464 78 438 96 399 98L238 108C197 111 176 130 157 169L105 270C87 298 61 305 30 292Z"/><path d="M153 294 207 190C229 149 260 135 307 133L438 126C421 160 399 177 365 179L309 182C280 184 264 197 250 225L216 290Z"/><path d="M276 289 302 255C316 237 335 230 360 229L411 226C396 265 374 284 340 287Z"/></svg></button>';
document.body.appendChild(root);
const panel=root.querySelector(".fz-chat-panel"),messages=root.querySelector(".fz-chat-messages"),form=root.querySelector("form"),input=root.querySelector("input"),send=root.querySelector(".fz-chat-send");
let history=[],busy=false;
const logo='<span class="fz-msg-avatar" aria-hidden="true"><svg viewBox="0 0 512 320"><path d="M30 292 112 125C137 75 177 50 238 47L482 35C464 78 438 96 399 98L238 108C197 111 176 130 157 169L105 270C87 298 61 305 30 292Z"/><path d="M153 294 207 190C229 149 260 135 307 133L438 126C421 160 399 177 365 179L309 182C280 184 264 197 250 225L216 290Z"/><path d="M276 289 302 255C316 237 335 230 360 229L411 226C396 265 374 284 340 287Z"/></svg></span>';
const cleanReply=value=>{
 let s=String(value??"");
 s=s.replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#39;/gi,"'");
 s=s.replace(/<\|[^|]{1,40}\|>/g," ");
 s=s.replace(/\b(?:thought|analysis|final|commentary)\s*<channel\b[^\n]*/gi," ");
 s=s.replace(/<channel\b[^\n]*/gi," ");
 s=s.replace(/^\s*(?:thought|analysis|final)\s*(?:\n|:)+/i,"");
 s=s.replace(/\n{3,}/g,"\n\n").trim();
 return s||"দুঃখিত, এই মুহূর্তে উত্তরটি পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করবেন?";
};
const add=(value,role="bot",err=false)=>{
 const row=document.createElement("div");row.className="fz-chat-row "+role+(err?" err":"");
 if(role==="bot"){row.insertAdjacentHTML("beforeend",logo);}
 const bubble=document.createElement("div");bubble.className="fz-chat-msg "+role+(err?" err":"");bubble.textContent=role==="bot"?cleanReply(value):String(value??"");
 row.appendChild(bubble);messages.appendChild(row);messages.scrollTop=messages.scrollHeight;return row;
};
const typing=()=>{
 const row=document.createElement("div");row.className="fz-chat-row bot fz-typing-row";row.insertAdjacentHTML("beforeend",logo);
 const bubble=document.createElement("div");bubble.className="fz-chat-msg bot fz-typing";bubble.setAttribute("aria-label","উত্তর লেখা হচ্ছে");bubble.innerHTML="<i></i><i></i><i></i>";row.appendChild(bubble);messages.appendChild(row);messages.scrollTop=messages.scrollHeight;return row;
};
const open=()=>{root.classList.add("open");input.focus();};
root.querySelectorAll("[data-fz-prompt]").forEach(button=>button.addEventListener("click",()=>{input.value=button.dataset.fzPrompt||"";form.requestSubmit();}));
root.querySelector(".fz-chat-teaser").addEventListener("click",open);
root.querySelector(".fz-chat-toggle").addEventListener("click",()=>root.classList.contains("open")?root.classList.remove("open"):open());
root.querySelector(".fz-chat-close").addEventListener("click",()=>root.classList.remove("open"));
root.querySelector(".fz-teaser-close").addEventListener("click",event=>{event.stopPropagation();root.querySelector(".fz-chat-teaser").remove();});
const mic=root.querySelector(".fz-chat-mic"),SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;let recognition=null,recording=false;
if(mic){if(!SpeechRecognition){mic.title="এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়";mic.disabled=true;mic.style.opacity=".45";}else{recognition=new SpeechRecognition();recognition.lang="bn-BD";recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onstart=()=>{recording=true;mic.classList.add("recording");mic.textContent="■";};recognition.onend=()=>{recording=false;mic.classList.remove("recording");mic.textContent="🎙";};recognition.onerror=()=>add("ভয়েস শোনা যায়নি। আবার চেষ্টা করুন অথবা লিখে পাঠান।","bot",true);recognition.onresult=event=>{const transcript=event.results?.[0]?.[0]?.transcript||"";if(transcript){input.value=(input.value+" "+transcript).trim();input.focus();}};mic.addEventListener("click",()=>{if(recording){recognition.stop();return;}try{recognition.lang=/[A-Za-z]/.test(input.value)&&!/[\u0980-\u09FF]/.test(input.value)?"en-US":"bn-BD";recognition.start();}catch(e){add("মাইক্রোফোন চালু করা যায়নি। ব্রাউজারের Microphone permission দিন।","bot",true);}});}}
form.addEventListener("submit",async e=>{
 e.preventDefault();const message=input.value.trim();if(!message||busy)return;input.value="";add(message,"user");const prior=history.slice(-8);history.push({role:"user",content:message});busy=true;send.disabled=true;send.textContent="…";const wait=typing();
 try{const res=await fetch("https://fabzora-ai-runtime.tk875477.workers.dev",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,history:prior})});const data=await res.json();wait.remove();if(!res.ok)throw new Error(data.error||"সাময়িক সমস্যা হয়েছে।");const reply=cleanReply(data.reply);add(reply);history.push({role:"assistant",content:reply});history=history.slice(-10);}
 catch(err){wait.remove();add(err.message||"সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।","bot",true);}
 finally{busy=false;send.disabled=false;send.textContent="➤";input.focus();}
});
})();