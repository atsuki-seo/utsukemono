export async function chainHash(
  prevHash: string,
  payload: unknown,
): Promise<string> {
  const data = new TextEncoder().encode(
    prevHash + JSON.stringify(payload),
  );
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}