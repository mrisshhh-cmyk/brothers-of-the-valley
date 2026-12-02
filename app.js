const packages = {
  "Kashmir essentials": 18999,
  "The valley collection": 29999,
  "Kashmir, unhurried": 39999
};
const form = document.getElementById("bookingForm");
const select = document.getElementById("packageSelect");
const priceDisplay = document.getElementById("priceDisplay");
const message = document.getElementById("formMessage");
const paymentNote = document.getElementById("paymentNote");
const dateInput = document.getElementById("travelDate");
dateInput.min = new Date().toISOString().slice(0,10);
document.getElementById("year").textContent = new Date().getFullYear();

function updatePrice() {
  const p = packages[select.value];
  const travellers = Math.max(1, Number(form.travellers.value || 1));
  priceDisplay.textContent = p ? "₹" + (p * travellers).toLocaleString("en-IN") + " (indicative)" : "Quote on request";
}
select.addEventListener("change", updatePrice);
form.travellers.addEventListener("input", updatePrice);
document.querySelectorAll(".choose").forEach(btn => btn.addEventListener("click", () => {
  select.value = btn.dataset.package; updatePrice();
  document.getElementById("booking").scrollIntoView({behavior:"smooth"});
}));
document.getElementById("menuBtn").addEventListener("click", () => document.getElementById("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => document.getElementById("nav").classList.remove("open")));

async function paymentConfigured() {
  try { return await (await fetch("/api/config")).json(); }
  catch (_) { return {paymentsConfigured:false}; }
}
form.addEventListener("submit", async (e) => {
  e.preventDefault(); message.textContent = "";
  if (!form.reportValidity()) return;
  const cfg = await paymentConfigured();
  const data = Object.fromEntries(new FormData(form).entries());
  const amountPerPerson = packages[data.package];
  if (!amountPerPerson) {
    message.textContent = "Thanks! Your custom trip request is ready. Please contact our team to receive a tailored quote.";
    return;
  }
  if (!cfg.paymentsConfigured) {
    message.textContent = "Your enquiry is ready, but online payments are not activated yet. Please contact the travel team to confirm availability and payment.";
    paymentNote.textContent = "Payment checkout activates after the owner adds verified Razorpay API keys.";
    return;
  }
  const amount = amountPerPerson * Number(data.travellers) * 100;
  try {
    const orderRes = await fetch("/api/create-order", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({amount, packageName:data.package, customerName:data.name})
    });
    const order = await orderRes.json();
    if (!orderRes.ok) throw new Error(order.error || "Unable to start checkout.");
    const checkout = new Razorpay({
      key: cfg.keyId, amount: order.amount, currency: order.currency,
      name: "Brothers of the Valley", description: data.package,
      order_id: order.orderId,
      prefill: {name:data.name, email:data.email},
      notes: {travelDate:data.date, travellers:data.travellers},
      theme: {color:"#263b31"},
      handler: function () {
        message.textContent = "Payment submitted. Please contact the team with your booking details so the itinerary can be confirmed.";
      }
    });
    checkout.on("payment.failed", () => { message.textContent = "Payment did not complete. No booking is confirmed; please try again or contact us."; });
    checkout.open();
  } catch (err) { message.textContent = err.message; }
});
