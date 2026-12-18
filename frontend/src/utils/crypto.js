import CryptoJS from "crypto-js";

const ENCRYPTION_KEY = import.meta.env.VITE_ENCRYPTION_KEY;
const IV = CryptoJS.enc.Utf8.parse("1234567890abcdef");

export function encryptValue(value) {
  const key = CryptoJS.SHA256(ENCRYPTION_KEY);
  const encrypted = CryptoJS.AES.encrypt(value, key, {
    iv: IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  // Convert to URL-safe base64: replace +->-, /->_, strip trailing =
  // This avoids %2F breaking path params and %2B/%3D issues in query params
  return encrypted.toString()
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function decryptValue(encryptedValue) {
  if (!encryptedValue) return encryptedValue;
  try {
    let value = String(encryptedValue);
    if (value.includes('%')) value = decodeURIComponent(value);
    value = value.replace(/-/g, '+').replace(/_/g, '/');
    const pad = value.length % 4;
    if (pad === 2) value += '==';
    else if (pad === 3) value += '=';

    const key = CryptoJS.SHA256(ENCRYPTION_KEY);
    const decrypted = CryptoJS.AES.decrypt(value, key, {
      iv: IV,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    console.error("Decryption failed:", e);
    return null;
  }
}
