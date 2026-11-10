import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const removeUserStorageObjects = async (bucket, userId) => {
  const pendingFolders = [userId];
  const objectPaths = [];

  while (pendingFolders.length > 0) {
    const folder = pendingFolders.pop();
    let offset = 0;
    let page;
    do {
      const { data, error } = await bucket.list(folder, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw new Error(`Could not list account storage objects: ${error.message}`);
      page = data ?? [];
      offset += page.length;
      for (const item of page) {
        if (!item.name || item.name.includes('/') || item.name.includes('\\')) {
          throw new Error('Storage returned an invalid account object path.');
        }
        const path = `${folder}/${item.name}`;
        if (item.id === null) pendingFolders.push(path);
        else objectPaths.push(path);
      }
    } while (page.length === 1000);
  }

  for (let start = 0; start < objectPaths.length; start += 1000) {
    const { error } = await bucket.remove(objectPaths.slice(start, start + 1000));
    if (error) throw new Error(`Could not remove account storage objects: ${error.message}`);
  }
};

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }
  if (event.body && event.body.length > 2 * 1024) {
    return { statusCode: 413, body: JSON.stringify({ error: 'Payload too large' }) };
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server misconfiguration' }) };
  }

  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  const token = typeof authHeader === 'string' ? authHeader.replace(/^Bearer\s+/i, '').trim() : '';
  if (!token) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('stripe_subscription_id')
      .eq('id', user.id)
      .maybeSingle();
    if (profileError) throw new Error(`Could not load billing profile: ${profileError.message}`);

    if (profile?.stripe_subscription_id) {
      if (!process.env.STRIPE_SECRET_KEY) {
        return { statusCode: 503, body: JSON.stringify({ error: 'Billing could not be verified. Please try again later.' }) };
      }

      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const subscription = await stripe.subscriptions.retrieve(profile.stripe_subscription_id);
      if (subscription.metadata?.userId && subscription.metadata.userId !== user.id) {
        return { statusCode: 403, body: JSON.stringify({ error: 'Subscription does not belong to this account.' }) };
      }
      if (!['canceled', 'incomplete_expired'].includes(subscription.status)) {
        await stripe.subscriptions.cancel(subscription.id);
      }
    }

    await removeUserStorageObjects(supabase.storage.from('avatars'), user.id);

    if (user.email) {
      for (const table of ['newsletter_subscribers', 'password_reset_otps']) {
        const { error } = await supabase.from(table).delete().eq('email', user.email);
        if (error) throw new Error(`Could not remove account email data: ${error.message}`);
      }
    }

    const { error: signOutError } = await supabase.auth.admin.signOut(token, 'global');
    if (signOutError) throw new Error(`Could not revoke account sessions: ${signOutError.message}`);
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
    if (deleteError) throw new Error(`Could not delete auth user: ${deleteError.message}`);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true }),
    };
  } catch (error) {
    console.error('delete-account error:', error.message);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Could not delete your account. Please try again.' }),
    };
  }
};
