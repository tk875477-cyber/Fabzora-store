// Admin catalogue UI. Data API and secure sign-in are connected in the next setup step.
const demoProducts=[
{id:1,name:"Everyday Oversized Tee",category:"Men",price:890,stock:20,image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=300&q=80",tag:"BESTSELLER"},
{id:2,name:"Soft Form Shirt",category:"Women",price:1290,stock:12,image:"https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=300&q=80",tag:"NEW"},
{id:3,name:"Essential Knitwear",category:"Men",price:1690,stock:8,image:"https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=300&q=80",tag:""},
{id:4,name:"Everyday Tote",category:"Accessories",price:650,stock:15,image:"https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=300&q=80",tag:""}
];
let products=JSON.parse(localStorage.getItem("fabzora-admin-preview")||"null")||demoProducts;
const form=document.getElementById("product-form"),list=document.getElementById("products-list");
const money=n=>"৳"+Number(n||0).toLocaleString("en-BD");
function save(){localStorage.setItem("fabzora-admin-preview",JSON.stringify(products));render();}
function render(){document.getElementById("product-count").textContent=products.length;document.getElementById("stock-count").textContent=products.reduce((n,p)=>n+Number(p.stock||0),0);list.innerHTML=products.length?products.map(p=>'<div class="product-row"><img src="'+p.image+'" alt=""><div><strong>'+p.name+'</strong><small>'+p.category+' · '+money(p.price)+' · Stock: '+p.stock+'</small></div><div class="row-actions"><button data-edit="'+p.id+'">Edit</button><button data-delete="'+p.id+'">Delete</button></div></div>').join(""):'<p class="empty">No products yet.</p>';}
function reset(){form.reset();form.elements.id.value="";form.hidden=true;document.getElementById("form-message").textContent="";}
document.getElementById("add-toggle").addEventListener("click",()=>{form.hidden=!form.hidden;form.reset();form.elements.id.value="";});
document.getElementById("cancel-edit").addEventListener("click",reset);
form.addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));const item={id:d.id?Number(d.id):Date.now(),name:d.name.trim(),category:d.category,price:Number(d.price),sale_price:Number(d.sale_price||0),stock:Number(d.stock),image:d.image.trim(),tag:d.tag.trim()};const i=products.findIndex(p=>p.id===item.id);if(i>=0)products[i]=item;else products.unshift(item);save();reset();});
list.addEventListener("click",e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));for(const [k,v] of Object.entries(p))if(form.elements[k])form.elements[k].value=v;form.hidden=false;form.scrollIntoView({behavior:"smooth",block:"start"});}if(del&&confirm("Delete this product from this device preview?")){products=products.filter(p=>p.id!==Number(del.dataset.delete));save();}});
render();