(() => {
  const form = document.getElementById("order-track-form");
  if (!form) return;
  const result = document.getElementById("order-track-result");
  const db = window.fabzoraSupabase;
  const labels = {pending:"Order received",confirmed:"Order confirmed",processing:"Preparing your order",shipped:"On the way",delivered:"Delivered",cancelled:"Cancelled"};
  form.addEventListener("submit", async event => {
    event.preventDefault();
    result.textContent = "Checking your order…";
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    const fd = new FormData(form);
    if (!db) { result.textContent = "Order tracking is temporarily unavailable."; button.disabled=false; return; }
    const {data,error} = await db.rpc("track_order", {p_order_no:String(fd.get("order_no")).trim(),p_phone:String(fd.get("phone")).trim()});
    button.disabled = false;
    if (error) { result.textContent = "Tracking setup is not complete yet. Please contact customer support."; return; }
    const order = Array.isArray(data) ? data[0] : data;
    if (!order) { result.textContent = "No matching order found. Check the order number and phone number."; return; }
    result.innerHTML = "";
    const heading = document.createElement("strong");
    heading.textContent = order.order_no + " — " + (labels[order.status] || order.status);
    const meta = document.createElement("span");
    meta.textContent = "Total: ৳" + Number(order.total || 0).toLocaleString("en-BD") + " · Placed: " + new Date(order.created_at).toLocaleDateString();
    result.append(heading, meta);
  });
})();