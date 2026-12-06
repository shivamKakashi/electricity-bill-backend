const express = require("express");
const multer = require("multer");
const cors = require("cors");
const { extractBillText } = require("./bill/extractText");
const { extractBill, listProviders } = require("./bill/extractBill");
const auth = require("./auth/routes");
const properties = require("./properties/routes");
const bills = require("./bills/routes");
const share = require("./share/routes");

const app = express();
const routes = express.Router();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://electricity-bill-splitter.netlify.app"
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// Keep uploads in memory: bills are small and nothing is left on disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

routes.use("/auth", auth.router);
routes.use("/share", share.router);
routes.use("/properties", auth.requireAuth, properties.router);
routes.use("/properties/:propertyId/bills", auth.requireAuth, bills.router);

routes.get("/providers", (req, res) => {
  res.json({ providers: listProviders() });
});

routes.post("/upload-bill", auth.requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No file uploaded" });
  }

  try {
    const { text, consumerName } = await extractBillText(req.file.buffer);
    const result = await extractBill(text, req.body.provider || "auto");

    res.json({
      success: true,
      data: { ...result.data, consumerName },
      provider: result.provider,
      model: result.model,
      warnings: result.warnings,
      attempts: result.attempts,
    });
  } catch (error) {
    console.error(error);
    res.status(502).json({
      success: false,
      message: error.message || "Error processing PDF",
      attempts: error.attempts,
    });
  }
});

app.use(routes);

module.exports = app;
