require("dotenv").config();

const express = require("express");

const Razorpay = require("razorpay");

const path = require("path");
const crypto = require("crypto");

const app = express();

app.use(express.json());
app.use("/images", express.static(path.join(__dirname, "images")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/bollywood-kashmir-tour/", (req, res) => {
  res.sendFile(path.join(__dirname, "bollywood-kashmir-tour.html"));
});

app.get("/hidden-places-in-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "hidden-places-in-kashmir", "index.html"));
});

app.get("/hidden-places-in-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "hidden-places-in-kashmir", "index.html"));
});


app.get("/styles.css", (req, res) => {

  res.sendFile(path.join(__dirname, "styles.css"));

});

app.get("/app.js", (req, res) => {

  res.sendFile(path.join(__dirname, "app.js"));

});


app.get("/sitemap.xml", (req, res) => {
  const sitemapPath = path.join(__dirname, "sitemap.xml");

  res.set("Content-Type", "application/xml; charset=utf-8");
  res.set("Cache-Control", "no-store");

  res.sendFile(sitemapPath, (err) => {
    if (err) {
      console.error("SITEMAP ERROR:", err);
    }
  });
});

const hasKeys =

  process.env.RAZORPAY_KEY_ID &&

  process.env.RAZORPAY_KEY_SECRET &&

  !process.env.RAZORPAY_KEY_ID.startsWith("your_");

const razorpay = hasKeys

  ? new Razorpay({

      key_id: process.env.RAZORPAY_KEY_ID,

      key_secret: process.env.RAZORPAY_KEY_SECRET

    })

  : null;

app.get("/api/config", (_req, res) => {

  res.json({

    paymentsConfigured: !!razorpay,

    keyId: razorpay ? process.env.RAZORPAY_KEY_ID : null

  });

});

// Approved package prices are controlled by the server, never by the browser.
const PACKAGE_PRICES = Object.freeze({
  "Kashmir essentials": 18999,
  "The valley collection": 29999,
  "Kashmir, unhurried": 39999
});

app.post("/api/create-order", async (req, res) => {
  try {
    if (!razorpay) return res.status(503).json({ error: "Online payments are not configured. Please contact us to arrange your booking." });

    const { packageName, customerName, travellers } = req.body || {};
    const pricePerPerson = PACKAGE_PRICES[packageName];
    const count = Number(travellers);
    const name = String(customerName || "").trim();

    if (!pricePerPerson) return res.status(400).json({ error: "Please select a valid tour package." });
    if (!Number.isInteger(count) || count < 1 || count > 20) return res.status(400).json({ error: "Traveller count must be between 1 and 20." });
    if (!name || name.length > 100) return res.status(400).json({ error: "Please provide a valid customer name." });

    const amount = pricePerPerson * count * 100;
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: "botv_" + Date.now(),
      notes: { packageName, customerName: name, travellers: String(count) }
    });

    return res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error) {
    console.error("Razorpay order creation failed:", error);
    return res.status(500).json({ error: "Could not create payment order. Please try again." });
  }
});

app.post("/api/verify-payment", async (req, res) => {
  try {
    if (!razorpay) return res.status(503).json({ verified: false, error: "Online payments are not configured." });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (
      typeof razorpay_order_id !== "string" || !razorpay_order_id ||
      typeof razorpay_payment_id !== "string" || !razorpay_payment_id ||
      typeof razorpay_signature !== "string" || !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) return res.status(400).json({ verified: false, error: "Missing or invalid payment details." });

    const expectedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id).digest("hex");
    const expected = Buffer.from(expectedSignature, "hex");
    const received = Buffer.from(razorpay_signature, "hex");

    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
      return res.status(400).json({ verified: false, error: "Payment signature could not be verified." });
    }

    const [payment, order] = await Promise.all([
      razorpay.payments.fetch(razorpay_payment_id),
      razorpay.orders.fetch(razorpay_order_id)
    ]);

    if (
      payment.order_id !== order.id ||
      payment.amount !== order.amount ||
      payment.currency !== "INR" ||
      order.currency !== "INR" ||
      payment.status !== "captured"
    ) return res.status(400).json({ verified: false, error: "Payment is not captured or its details do not match the order. Please contact us." });

    return res.json({
      verified: true,
      paymentStatus: payment.status,
      message: "Payment verified. Your itinerary still requires confirmation from our team."
    });
  } catch (error) {
    console.error("Razorpay payment verification failed:", error);
    return res.status(500).json({ verified: false, error: "We could not verify the payment yet. Please contact us before retrying." });
  }
});

// Srinagar destination page
app.get("/srinagar-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "srinagar-kashmir", "index.html"));
});

app.get("/srinagar-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "srinagar-kashmir", "index.html"));
});

app.get("/gulmarg-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "gulmarg-kashmir", "index.html"));
});

app.get("/gulmarg-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "gulmarg-kashmir", "index.html"));
});

app.get("/pahalgam-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "pahalgam-kashmir", "index.html"));
});

app.get("/pahalgam-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "pahalgam-kashmir", "index.html"));
});

app.get("/sonamarg-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "sonamarg-kashmir", "index.html"));
});

app.get("/sonamarg-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "sonamarg-kashmir", "index.html"));
});

app.get("/doodhpathri-kashmir", (req, res) => {
  res.sendFile(path.join(__dirname, "doodhpathri-kashmir", "index.html"));
});

app.get("/doodhpathri-kashmir/", (req, res) => {
  res.sendFile(path.join(__dirname, "doodhpathri-kashmir", "index.html"));
});

app.get("/robots.txt", (req, res) => {
  res.type("text/plain");
  res.set("Cache-Control", "no-store");

  res.send(
    "User-agent: *\n" +
    "Allow: /\n\n" +
    "Sitemap: https://brothersofthevalley.in/sitemap.xml\n"
  );
});

app.listen(process.env.PORT || 3000, () => {

  console.log("Brothers of the Valley is running.");

});
