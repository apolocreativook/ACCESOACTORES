const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const sessions = new Map();
const MIME = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon"};

function send(res, status, data, headers={}) {
  res.writeHead(status, {"Cache-Control":"no-store", ...headers});
  res.end(data);
}
function json(res, status, data, headers={}) {
  send(res, status, JSON.stringify(data), {"Content-Type":"application/json; charset=utf-8", ...headers});
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 10000) reject(new Error("Solicitud demasiado grande")); });
    req.on("end", () => { try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("Datos inválidos")); } });
    req.on("error", reject);
  });
}
function getCookie(req, name) {
  const raw = req.headers.cookie || "";
  const entry = raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return entry ? entry.slice(name.length+1) : "";
}
function userFor(req) {
  const token = getCookie(req, "apolo_session");
  const user = sessions.get(token);
  if (!user) return null;
  return user;
}
function loadUsers() {
  const parsed = JSON.parse(fs.readFileSync(path.join(ROOT,"usuarios.json"),"utf8"));
  if (!Array.isArray(parsed)) throw new Error("usuarios.json debe contener una lista.");
  return parsed;
}
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "POST" && url.pathname === "/api/login") {
    try {
      const body = await readBody(req);
      const code = String(body.codigo || "").trim();
      if (!code) return json(res,400,{error:"Ingresá tu código de acceso."});
      const users = loadUsers();
      const user = users.find(u => u && u.activo !== false && String(u.codigo || "") === code);
      if (!user) return json(res,401,{error:"El código no es válido. Revisalo o consultá con producción."});
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, {nombre:String(user.nombre || "Integrante"), rol:String(user.rol || "Integrante"), obras:Array.isArray(user.obras)?user.obras:[]});
      return json(res,200,{usuario:sessions.get(token)},{ "Set-Cookie":`apolo_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200` });
    } catch (e) { return json(res,500,{error:"No se pudo leer la lista de usuarios. Revisá usuarios.json."}); }
  }
  if (req.method === "POST" && url.pathname === "/api/logout") {
    const token=getCookie(req,"apolo_session"); if(token) sessions.delete(token);
    return json(res,200,{ok:true},{"Set-Cookie":"apolo_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"});
  }
  if (req.method === "GET" && url.pathname === "/api/me") {
    const user=userFor(req); return user ? json(res,200,{usuario:user}) : json(res,401,{error:"Sesión no iniciada."});
  }
  if (url.pathname.startsWith("/api/")) return json(res,404,{error:"Ruta no encontrada."});
  let requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const full = path.resolve(ROOT, "." + requested);
  if (!full.startsWith(ROOT + path.sep) && full !== path.join(ROOT,"index.html")) return send(res,403,"Prohibido");
  if (path.basename(full).toLowerCase() === "usuarios.json" || path.basename(full).toLowerCase() === "servidor.js" || path.basename(full).toLowerCase() === "package.json") return send(res,404,"No encontrado");
  fs.readFile(full,(err,buffer)=>{
    if(err) return send(res,404,"No encontrado");
    send(res,200,buffer,{"Content-Type":MIME[path.extname(full)]||"application/octet-stream"});
  });
});
server.listen(PORT,"0.0.0.0",()=>console.log(`Apolo Creativo Portal activo en puerto ${PORT}`));
