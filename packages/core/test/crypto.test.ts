import { describe, it, expect } from 'vitest';
import { decryptRole, encryptRoleForPlayer } from '../src/crypto/roles.js';

describe('役職暗号', () => {
  it('roundtrip で roleId が取り出せる', async () => {
    const material = await encryptRoleForPlayer('seer');
    const roleId = await decryptRole(material);
    expect(roleId).toBe('seer');
  });
});