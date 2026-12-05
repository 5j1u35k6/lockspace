// Seals a password-reset request (recovery code + new password) before it is
// written to Firestore, so neither is ever stored in plain text. AES-256-GCM
// for the data, its key wrapped with RSA-OAEP (SHA-256) using the public key
// below. Only .github/workflows/password-resets.yml holds the private key
// (secret RESET_PRIVATE_KEY); tools/password-resets/reset-core.mjs opens it.
//
// Format: "v1.<wrapped key>.<iv>.<ciphertext+tag>", each part base64.

export const RESET_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA50ISGqGfWd9wnHqehFKo
5DDNttHzFJ8bqZOfN0Fc4+IdjvQeUwtfvzVFjTrHPVST7cnYRJuX4DvFLxknYdad
KxrS7i6v0U1AbPyFQoB/u5ZoT0x7ociQ+DFu2xW2iBPveYBtYXqXuryWHMC8B0PX
z2YUH+TDIRj3oJOOHXpvl+pkL6uAOpWWW9xcwqvjDuodLJjwSuilpNpnj7hByJBw
9Jr61LpIohP8naOVG685+5LAnrrPwuBsBdazednZkT3pXefpydGsnfqC1QIXNMOP
5EKByBPLeK0SJH9hg2xLfHSLZM5OjIj60na1VNH3xlCocTtTM07XCTaKCSMEdeau
CnBBXFdco7oK/qtObX73+38/0CHk19JIcjB/mkzwh2FvoXQ/i+oRcI89qVfAaVZd
81/p4dOU5vLu49/i+1p8jIFq/XvulkhymVpZftNHEI2RACCWCOMJRzTkgx07z45s
TleTmybcx5nnCU1z5WbpjrTrs5noBwNBtN9pG6bKBKGhAgMBAAE=
-----END PUBLIC KEY-----`;

const b64 = bytes => { let s = ""; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); };

async function importPublicKey(pem) {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), c => c.charCodeAt(0));
  return crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
}

export async function sealReset({ code, newPassword }, publicKeyPem = RESET_PUBLIC_KEY) {
  const rsa = await importPublicKey(publicKeyPem);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify({ code, newPassword }));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, plain);
  const wrapped = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsa, await crypto.subtle.exportKey("raw", aes));
  return `v1.${b64(wrapped)}.${b64(iv)}.${b64(data)}`;
}
