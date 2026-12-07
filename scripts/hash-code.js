const crypto = require("crypto");
const code = process.argv[2];
if (!code) {
  console.log("Uso: npm run hash -- TU-CODIGO");
  process.exit(1);
}
console.log(crypto.createHash("sha256").update(code.trim()).digest("hex"));
