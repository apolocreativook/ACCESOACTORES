require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.SESSION_SECRET;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const PRIVATE = path.join(ROOT, "private");

if (!SECRET || SECRET.length < 32) {
  console.error("Falta SESSION_SECRET. Configurá una clave aleatoria de al menos 32 caracteres.");
  process.exit(1);
}

app.disable("x-powered-by");
app.use(express.json({limit:"100kb"}));
app.use(express.urlencoded({extended:false}));
app.use(express.static(PUBLIC, {index:"index.html"}));

const loginLimiter = rateLimit({
  windowMs: 15 *  60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {error:"Demasiados intentos. Esperá unos minutos y volvé a intentar."}
});

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
}
function hash(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}
function getParticipant(token) {
  try {
    const payload = jwt.verify(token, SECRET);
    const people = readJson("data/integrantes.json");
    return people.find(p => p.id === payload.pid && p.active && p.production_id === payload.production_id) || null;
  } catch (_) { return null; }
}
function auth(req, res, next) {
  const token = req.cookiesToken || (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const participant = getParticipant(token);
  if (!participant) return res.status(401).json({error:"Tu sesión venció o el acceso fue deshabilitado. Ingresá nuevamente."});
  req.participant = participant;
  req.token = token;
  next();
}

// Cookie parser pequeño, sin dependencia adicional.
app.use((req, _res, next) => {
  const raw = req.headers.cookie || "";
  const item = raw.split(";").map(x => x.trim()).find(x => x.startsWith("apolo_session="));
  req.cookiesToken = item ? decodeURIComponent(item.slice("apolo_session=".length)) : "";
  next();
});

app.post("/api/login", loginLimiter, (req, res) => {
  const code = String(req.body.code || "").trim();
  if (!code || code.length > 100) return res.status(400).json({error:"Ingresá tu código de integrante."});
  const digest = hash(code);
  const participant = readJson("data/integrantes.json").find(p => p.active && p.code_hash === digest);
  if (!participant) return res.status(401).json({error:"El código no es válido o no está habilitado."});
  const token = jwt.sign({pid:participant.id, production_id:participant.production_id}, SECRET, {expiresIn:"12h"});
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  res.setHeader("Set-Cookie", `apolo_session=${encodeURIComponent(token)}; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=43200`);
  res.json({ok:true});
});

app.post("/api/logout", (_req, res) => {
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  res.setHeader("Set-Cookie", `apolo_session=; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ok:true});
});

app.get("/api/me", auth, (req, res) => {
  const production = readJson("data/producciones.json")[req.participant.production_id];
  if (!production) return res.status(404).json({error:"No encontramos la producción asignada."});
  res.json({
    participant:{name:req.participant.name, role:req.participant.role},
    production:{id:req.participant.production_id, ...production}
  });
});

// Los PDF se entregan solo después de validar la sesión y la producción asignada.
app.get("/api/pdf/:filename", auth, (req, res) => {
  const safe = path.basename(req.params.filename);
  const dir = path.join(PRIVATE, "producciones", req.participant.production_id, "pdf");
  const file = path.join(dir, safe);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.status(404).send("PDF no disponible.");
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${safe}"`);
  res.sendFile(file);
});

app.get("/health", (_req,res) => res.json({ok:true, service:"Apolo Creativo Portal"}));

app.listen(PORT, () => console.log(`Apolo Portal escuchando en ${PORT}`));
