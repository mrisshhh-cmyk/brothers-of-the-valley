require("dotenv").config();

const express = require("express");

const Razorpay = require("razorpay");

const path = require("path");

const app = express();

app.use(express.json());
app.use("/images", express.static(path.join(__dirname, "images")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/tour-plans/", (req, res) => {
  res.sendFile(path.join(__dirname, "tour-plans.html"));
});
app.get("/tour-plans", (req, res) => {
  res.redirect(301, "/tour-plans/");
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

app.get("/premium.css", (req, res) => {
  res.type("text/css");
  res.sendFile(path.join(__dirname, "premium.css"));
});


app.get("/motion.css", (req, res) => {
  res.type("text/css");
  res.sendFile(path.join(__dirname, "motion.css"));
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

app.post("/api/create-order", async (req, res) => {

  try {

    if (!razorpay) {

      return res.status(503).json({

        error: "Online payments are not configured yet. Please contact us to arrange your booking."

      });

    }

    const { amount, packageName, customerName } = req.body || {};

    const value = Number(amount);

    if (!Number.isInteger(value) || value < 100 || value > 5000000) {

      return res.status(400).json({ error: "Invalid booking amount." });

    }

    if (!String(packageName || "").trim() || !String(customerName || "").trim()) {

      return res.status(400).json({

        error: "Please provide your name and select a tour."

      });

    }

    const order = await razorpay.orders.create({

      amount: value,

      currency: "INR",

      receipt: "botv_" + Date.now(),

      notes: {

        packageName: String(packageName).slice(0, 100),

        customerName: String(customerName).slice(0, 100)

      }

    });

    res.json({

      orderId: order.id,

      amount: order.amount,

      currency: order.currency

    });

  } catch (e) {

    console.error(e);

    res.status(500).json({

      error: "Could not create payment order. Please try again."

    });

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
