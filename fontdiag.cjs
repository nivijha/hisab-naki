const fs = require("fs");
const p = "/app/node_modules/next/dist/compiled/@next/font/dist/google/loader.js";
let s = fs.readFileSync(p, "utf8");
const needle = "const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];";
if (!s.includes(needle)) { console.error("NEEDLE NOT FOUND"); process.exit(1); }
s = s.replace(needle, 'console.error("DIAG URL=" + JSON.stringify(googleFontFileUrl));' + needle);
fs.writeFileSync(p, s);
console.log("patched loader");