
const packages = {
  "Kashmir essentials": 18999,
  "The valley collection": 29999,
  "Kashmir, unhurried": 39999
};

// EmailJS configuration
const EMAILJS_SERVICE_ID = "service_d1dzhyt";
const EMAILJS_TEMPLATE_ID = "template_a83leq6";
const EMAILJS_PUBLIC_KEY = "cuypoNreKa0nTTVAW";

const form = document.getElementById("bookingForm");
const select = document.getElementById("packageSelect");
const priceDisplay = document.getElementById("priceDisplay");
const message = document.getElementById("formMessage");
const paymentNote = document.getElementById("paymentNote");
const dateInput = document.getElementById("travelDate");

dateInput.min = new Date().toISOString().slice(0, 10);
document.getElementById("year").textContent = new Date().getFullYear();

// Initialize EmailJS
emailjs.init({
  publicKey: EMAILJS_PUBLIC_KEY
});

function updatePrice() {
  const p = packages[select.value];
  const travellers = Math.max(1, Number(form.travellers.value || 1));

  priceDisplay.textContent = p
    ? "₹" + (p * travellers).toLocaleString("en-IN") + " (indicative)"
    : "Quote on request";
}

select.addEventListener("change", updatePrice);
form.travellers.addEventListener("input", updatePrice);

document.querySelectorAll(".choose").forEach(btn => {
  btn.addEventListener("click", () => {
    select.value = btn.dataset.package;
    updatePrice();
    document.getElementById("booking").scrollIntoView({
      behavior: "smooth"
    });
  });
});

document.getElementById("menuBtn").addEventListener("click", () => {
  document.getElementById("nav").classList.toggle("open");
});

document.querySelectorAll("#nav a").forEach(a => {
  a.addEventListener("click", () => {
    document.getElementById("nav").classList.remove("open");
  });
});

async function paymentConfigured() {
  try {
    return await (await fetch("/api/config")).json();
  } catch (_) {
    return { paymentsConfigured: false };
  }
}

// Show a WhatsApp link containing the booking details
function showWhatsAppLink(data) {
  const text =
    "Hello Brothers of the Valley! I have submitted a booking enquiry.\n\n" +
    "Name: " + data.name + "\n" +
    "Email: " + data.email + "\n" +
    "Package: " + data.package + "\n" +
    "Travel date: " + data.date + "\n" +
    "Travellers: " + data.travellers + "\n" +
    "Hotel preference: " + (data.hotelPreference || "No preference") + "\n" +
    "Vehicle preference: " + (data.vehiclePreference || "No preference") + "\n" +
    "Destination / route: " + (data.destinationPreference || "Not specified") + "\n" +
    "Travel style: " + (data.travelStyle || "Not specified") + "\n" +
    "Special requests: " + (data.notes || "None");

  const link = document.createElement("a");
  link.href = "https://wa.me/919622818563?text=" + encodeURIComponent(text);
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Send booking details on WhatsApp";
  link.style.display = "inline-block";
  link.style.marginTop = "12px";
  link.style.color = "#167c42";
  link.style.fontWeight = "bold";

  message.appendChild(document.createElement("br"));
  message.appendChild(link);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  message.textContent = "";

  if (!form.reportValidity()) return;

  const data = Object.fromEntries(new FormData(form).entries());

  const templateParams = {
    name: data.name,
    email: data.email,
    package: data.package,
    date: data.date,
    travellers: data.travellers,
    message:
      "Hotel preference: " + (data.hotelPreference || "No preference") + "\n" +
      "Vehicle preference: " + (data.vehiclePreference || "No preference") + "\n" +
      "Destination / route: " + (data.destinationPreference || "Not specified") + "\n" +
      "Travel style: " + (data.travelStyle || "Not specified") + "\n" +
      "Special requests: " + (data.notes || "None")
  };

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Sending enquiry...";

  try {
    // Send booking enquiry by email
    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams
    );

    message.textContent =
      "Your enquiry has been emailed successfully! Please also send your details through WhatsApp below.";

    showWhatsAppLink(data);

  } catch (err) {
    console.error("EmailJS error:", err);
    message.textContent =
      "Email delivery could not be confirmed. You can still send your enquiry through WhatsApp below.";

    showWhatsAppLink(data);
    submitButton.disabled = false;
    submitButton.textContent = "Continue to booking ↗";
    return;
  }

  const amountPerPerson = packages[data.package];

  // Custom itinerary: enquiry only, no online checkout
  if (!amountPerPerson) {
    message.insertAdjacentText(
      "beforeend",
      " Our team will contact you with a tailored quote."
    );
    submitButton.disabled = false;
    submitButton.textContent = "Continue to booking ↗";
    return;
  }

  const cfg = await paymentConfigured();

  if (!cfg.paymentsConfigured) {
    paymentNote.textContent =
      "Payment checkout is not activated yet. Our team will confirm availability and payment.";
    submitButton.disabled = false;
    submitButton.textContent = "Continue to booking ↗";
    return;
  }

  const amount =
    amountPerPerson * Number(data.travellers) * 100;

  try {
    const orderRes = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        packageName: data.package,
        customerName: data.name
      })
    });

    const order = await orderRes.json();

    if (!orderRes.ok) {
      throw new Error(order.error || "Unable to start checkout.");
    }

    const checkout = new Razorpay({
      key: cfg.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "Brothers of the Valley",
      description: data.package,
      order_id: order.orderId,
      prefill: {
        name: data.name,
        email: data.email
      },
      notes: {
        travelDate: data.date,
        travellers: data.travellers
      },
      theme: { color: "#263b31" },
      handler: function () {
        message.insertAdjacentText(
          "beforeend",
          " Payment submitted. The booking still requires itinerary confirmation."
        );
      }
    });

    checkout.on("payment.failed", () => {
      message.insertAdjacentText(
        "beforeend",
        " Payment did not complete. No booking is confirmed."
      );
    });

    checkout.open();

  } catch (err) {
    message.insertAdjacentText("beforeend", " " + err.message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Continue to booking ↗";
  }
});
