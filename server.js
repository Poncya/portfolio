import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;

// __dirname をESMで使えるようにする
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => res.render("index"));
app.get("/about", (req, res) => res.render("about"));
app.get("/hobby", (req, res) => res.render("hobby"));
app.get("/project", (req, res) => res.render("project"));
app.get("/job", (req, res) => res.render("job"));

app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});
