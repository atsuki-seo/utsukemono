/**
 * Web Crypto による役職秘匿。Firestore には平文 role を置かず、
 * プレイヤー doc の secrets に暗号文と（本人のみ読める）鍵素材を保存する。
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export type RoleSecretMaterial = {
  ciphertext: string;
  iv: string;
  keyB64: string;
};

async function importAesKey(raw: BufferSource): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

function bufToB64(buf: ArrayBuffer | Uint8Array): string {
  const view = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...view));
}

function b64ToBuf(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export async function encryptRoleForPlayer(
  roleId: string,
): Promise<RoleSecretMaterial> {
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const playerKey = await importAesKey(rawKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    playerKey,
    textEncoder.encode(JSON.stringify({ roleId })),
  );
  return {
    ciphertext: bufToB64(ciphertext),
    iv: bufToB64(iv),
    keyB64: bufToB64(rawKey),
  };
}

export async function decryptRole(material: RoleSecretMaterial): Promise<string> {
  const playerKey = await importAesKey(b64ToBuf(material.keyB64));
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBuf(material.iv) },
    playerKey,
    b64ToBuf(material.ciphertext),
  );
  const parsed = JSON.parse(textDecoder.decode(plain)) as { roleId: string };
  return parsed.roleId;
}