import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

const app = express();
const PORT = process.env.PORT || 3000;

// __dirname をESMで使えるようにする
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ dotenv は1回だけ。しかも server.js と同じ階層の .env を読む
dotenv.config({ path: path.join(__dirname, ".env") });

// ✅ これがないと /api/contact の JSON を受け取れない
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));

// ===== ルート =====
app.get("/", (req, res) => res.render("index"));
app.get("/about", (req, res) => res.render("about"));
app.get("/hobby", (req, res) => res.render("hobby"));
app.get("/project", (req, res) => res.render("project"));
app.get("/job", (req, res) => res.render("job"));
app.get("/hobby/video", (req, res) => res.render("hobby-video"));
app.get("/hobby/dance", (req, res) => res.render("dance"));


// ===== Gmail送信（Nodemailer）=====
function makeTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error("ENVが読めていません。GMAIL_USER / GMAIL_APP_PASSWORD を確認してください。");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({ ok: false, error: "未入力があります。" });
    }

    const transporter = makeTransporter();

    // 失敗原因をはっきりさせたい時だけON（普段はコメントアウトでOK）
    // await transporter.verify();

    const to = process.env.MAIL_TO || process.env.GMAIL_USER;

    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to,
      replyTo: email,
      subject: `[Portfolio Contact] ${name} 様より`,
      text:
        `名前: ${name}\n` +
        `メール: ${email}\n\n` +
        `内容:\n${message}\n`,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error("CONTACT ERROR:", err);
    return res.status(500).json({
      ok: false,
      error: err?.message || "送信に失敗しました。",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
  console.log("ENV CHECK:", {
    GMAIL_USER: process.env.GMAIL_USER ? "OK" : "NG",
    GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD ? "OK" : "NG",
    MAIL_TO: process.env.MAIL_TO ? "OK" : "NG",
  });
});
