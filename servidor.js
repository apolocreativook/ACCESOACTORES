const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const USERS_FILE = path.join(ROOT, 'usuarios.json');
const sessions = new Map();
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.pdf':'application/pdf'};

function send(res, status, data, headers={}) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve,reject)=>{
    let body=''; req.on('data',chunk=>{body+=chunk;if(body.length>10000){reject(new Error('Solicitud demasiado grande'));req.destroy();}});
    req.on('end',()=>{try{resolve(JSON.parse(body||'{}'));}catch{reject(new Error('Datos inválidos'));}});
    req.on('error',reject);
  });
}
function cookies(req) {
  const result={};
  (req.headers.cookie||'').split(';').forEach(part=>{const i=part.indexOf('=');if(i>0)result[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim());});
  return result;
}
function getUser(req) {
  const token=cookies(req).apolo_session;
  return token ? sessions.get(token) : null;
}
function loadUsers() {
  const raw=JSON.parse(fs.readFileSync(USERS_FILE,'utf8'));
  if(!Array.isArray(raw)) throw new Error('usuarios.json debe contener una lista.');
  return raw.filter(u=>u && u.activo!==false && typeof u.nombre==='string' && typeof u.codigo==='string' && Array.isArray(u.producciones));
}
function safeUser(user) {
  return {nombre:user.nombre, rol:user.rol||'Integrante', producciones:user.producciones};
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='POST' && url.pathname==='/api/login'){
    try{
      const body=await readBody(req); const code=String(body.codigo||'').trim();
      if(!code || code.length>120) return send(res,400,{error:'Ingresá tu código de acceso.'});
      const user=loadUsers().find(u=>u.codigo===code);
      if(!user) return send(res,401,{error:'El código ingresado no es válido. Revisalo e intentá nuevamente.'});
      const token=crypto.randomBytes(32).toString('hex'); sessions.set(token,safeUser(user));
      return send(res,200,{usuario:safeUser(user)},{'Set-Cookie':`apolo_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800${process.env.NODE_ENV==='production'?'; Secure':''}`});
    }catch(error){return send(res,500,{error:'No se pudo validar el acceso. Revisá usuarios.json.'});}
  }
  if(req.method==='GET' && url.pathname==='/api/me'){
    const user=getUser(req); return user?send(res,200,{usuario:user}):send(res,401,{error:'Sesión no iniciada.'});
  }
  if(req.method==='POST' && url.pathname==='/api/logout'){
    const token=cookies(req).apolo_session;if(token)sessions.delete(token);
    return send(res,200,{ok:true},{'Set-Cookie':'apolo_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'});
  }
  if(url.pathname.startsWith('/api/')) return send(res,404,{error:'Ruta no encontrada.'});
  if(req.method!=='GET' && req.method!=='HEAD') return send(res,405,{error:'Método no permitido.'});
  let requested=decodeURIComponent(url.pathname);
  if(requested==='/' || requested==='/index.html') requested='/index.html';
  const file=path.resolve(ROOT,'.'+requested);
  if(!file.startsWith(ROOT+path.sep) || path.basename(file)==='usuarios.json' || path.basename(file)==='servidor.js' || path.basename(file)==='package.json' || path.basename(file)==='.env') return send(res,404,{error:'No encontrado.'});
  fs.readFile(file,(error,content)=>{
    if(error)return send(res,404,{error:'No encontrado.'});
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:content);
  });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Apolo Portal activo en puerto ${PORT}`));
