// node tools/maintenance/decrypt-digest.mjs <digest.enc.json> <private-key.pem>
import fs from "node:fs";
import { decryptDigest } from "./crypto.mjs";
const [file, keyFile] = process.argv.slice(2);
if (!file || !keyFile) { console.error("usage: node decrypt-digest.mjs <digest.enc.json> <private-key.pem>"); process.exit(2); }
process.stdout.write(decryptDigest(JSON.parse(fs.readFileSync(file, "utf8")), fs.readFileSync(keyFile, "utf8")) + "\n");
