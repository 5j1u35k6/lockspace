// Publishes ../../firestore.rules through the Firebase Admin SDK (Security Rules API). Used by
// .github/workflows/firestore-rules.yml: the service account cannot call the Service Usage API that
// `firebase deploy` checks first, but it can create and release rulesets. Env: FIREBASE_SERVICE_ACCOUNT.
import fs from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getSecurityRules } from "firebase-admin/security-rules";

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.error("FIREBASE_SERVICE_ACCOUNT is missing"); process.exit(1); }
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const source = fs.readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
const ruleset = await getSecurityRules().releaseFirestoreRulesetFromSource(source);
console.log(`Released Firestore ruleset ${ruleset.name} (created ${ruleset.createTime}).`);
