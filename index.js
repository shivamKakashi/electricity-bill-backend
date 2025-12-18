const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const fs = require("fs");
const cors = require("cors");
const { parseBillText } = require("./parser");
const path = require("path");


const cors = require("cors");
const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "https://electricity-bill-splitter.netlify.app"
    ],
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);


const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
const upload = multer({ dest: "uploads/" });

app.post("/upload-bill", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    console.log("DEBUG: Type is", typeof pdfParse);
console.log("DEBUG: Value is", pdfParse);
    if (typeof pdfParse !== 'function') {
        throw new Error("pdf-parse library not loaded correctly");
    }
    
    const fileBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(fileBuffer);
    

    const extractedText = pdfData.text;

    const parsedData = parseBillText(extractedText);

    fs.unlinkSync(req.file.path); // delete uploaded file

    res.json({
      success: true,
      data: parsedData,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error processing PDF" });
  }
});
const PORT = process.env.PORT || 5000;
app.listen(5000, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
