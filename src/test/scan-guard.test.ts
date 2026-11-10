import { describe, expect, it, vi } from 'vitest';
import { reserveScan, releaseScan } from '../../netlify/functions/_lib/scanGuard.js';

describe('shared scan reservation', () => {
  it.each(['busy', 'limit', 'brand_limit', 'attempt_limit'])('blocks %s before any provider call', async (status) => {
    const client = { rpc: vi.fn().mockResolvedValue({ data: { status }, error: null }) };
    const result = await reserveScan(client, 'user-1', 'Presora');
    expect(result.statusCode).toBe(429);
    expect(result.token).toBeUndefined();
  });
  it('fails closed when the allowance database is unavailable', async () => {
    await expect(reserveScan({ rpc: vi.fn().mockResolvedValue({ error: { message: 'offline' } }) }, 'u', 'b')).rejects.toThrow();
  });
  it('releases only the lease owned by this request', async () => {
    const eq = vi.fn();
    eq.mockReturnValueOnce({ eq }).mockResolvedValueOnce({ error: null });
    await releaseScan({ from: () => ({ update: () => ({ eq }) }) }, 'u', 'token-1');
    expect(eq.mock.calls).toEqual([['user_id', 'u'], ['lease_token', 'token-1']]);
  });
});
