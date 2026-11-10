// Shared across browser scans, API keys and stateless function instances.
export async function reserveScan(client, userId, brand) {
  if (!client || typeof client.rpc !== 'function') {
    return {
      statusCode: 503,
      body: { error: 'Could not start analysis. Please try again.', analysisLimitReached: false },
    };
  }

  const { data, error } = await client.rpc('reserve_analysis_scan', { p_user_id: userId, p_brand: brand });
  if (error || !data?.status) throw new Error('Could not reserve analysis allowance');
  const messages = {
    busy: 'An analysis is already running for your account. Please wait for it to finish.',
    limit: 'Monthly analysis limit reached. Upgrade your plan to continue.',
    brand_limit: 'Tracked brand limit reached for your plan.',
    attempt_limit: 'Monthly scan attempt limit reached after repeated attempts. Please contact support.',
    missing_profile: 'Could not verify your account. Please contact support.',
  };
  if (data.status !== 'reserved' || !data.token) {
    return { statusCode: data.status === 'missing_profile' ? 503 : 429,
      body: { error: messages[data.status] || 'Could not start analysis.', analysisLimitReached: data.status === 'limit' } };
  }
  return { token: data.token };
}

export async function releaseScan(client, userId, token) {
  if (!token) return;
  try {
    const { error } = await client.from('analysis_scan_guards')
      .update({ lease_token: null, lease_until: null })
      .eq('user_id', userId).eq('lease_token', token);
    if (error) console.error('Could not release scan reservation:', error.message);
  } catch (error) {
    // The lease expires automatically if the database or function goes away.
    console.error('Could not release scan reservation:', error.message);
  }
}
