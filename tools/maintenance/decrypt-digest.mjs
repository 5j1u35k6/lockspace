// node tools/maintenance/decrypt-digest.mjs <digest.enc.json | job log containing a DIGEST: line> <private-key.pem>
import fs from "node:fs";
import { decryptDigest } from "./crypto.mjs";
const [file, keyFile] = process.argv.slice(2);
if (!file || !keyFile) { console.error("usage: node decrypt-digest.mjs <digest.enc.json> <private-key.pem>"); process.exit(2); }
const text = fs.readFileSync(file, "utf8");
const line = /DIGEST:([A-Za-z0-9+/=]+)/.exec(text);
const box = JSON.parse(line ? Buffer.from(line[1], "base64").toString("utf8") : text);
process.stdout.write(decryptDigest(box, fs.readFileSync(keyFile, "utf8")) + "\n");
