// node tools/maintenance/read-run.mjs <job log> <private-key.pem>
// Prints {digest, smoke} from a Maintenance digest job log (both lines are hex; the digest is encrypted).
import fs from "node:fs";
import { decryptDigest } from "./crypto.mjs";
const [logFile, keyFile] = process.argv.slice(2);
const log = fs.readFileSync(logFile, "utf8");
const hex = name => new RegExp(`${name}:([0-9a-f]+)`).exec(log)?.[1];
const fromHex = value => Buffer.from(value, "hex").toString("utf8");
const digestHex = hex("DIGEST");
const smokeHex = hex("SMOKE");
const digest = digestHex && keyFile ? JSON.parse(decryptDigest(JSON.parse(fromHex(digestHex)), fs.readFileSync(keyFile, "utf8"))) : null;
const smoke = smokeHex ? JSON.parse(fromHex(smokeHex)) : null;
process.stdout.write(JSON.stringify({ digest, smoke }, null, 2) + "\n");
