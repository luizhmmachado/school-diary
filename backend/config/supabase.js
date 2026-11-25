const { getSupabase } = require('./dbClient');

function toUser(row) {
  if (!row) return null;

  return {
    userId: row.id,
    email: row.email,
    name: row.name,
    picture: row.picture,
    googleId: row.google_id,
    authProvider: row.auth_provider,
    password: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createOrUpdateUser(userData) {
  const { data, error } = await getSupabase()
    .from('users')
    .upsert({
      id: userData.userId,
      email: userData.email,
      name: userData.name,
      picture: userData.picture || null,
      google_id: userData.googleId || null,
      auth_provider: userData.authProvider,
      password_hash: userData.password || null,
      created_at: userData.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  return { success: true, user: toUser(data) };
}

async function getUserByEmail(email) {
  const { data, error } = await getSupabase()
    .from('users')
    .select()
    .eq('email', email)
    .maybeSingle();

  if (error) throw error;
  return toUser(data);
}

async function getUserByGoogleId(googleId) {
  const { data, error } = await getSupabase()
    .from('users')
    .select()
    .eq('google_id', googleId)
    .maybeSingle();

  if (error) throw error;
  return toUser(data);
}

async function getUserById(userId) {
  const { data, error } = await getSupabase()
    .from('users')
    .select()
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return toUser(data);
}

module.exports = {
  createOrUpdateUser,
  getUserByEmail,
  getUserByGoogleId,
  getUserById,
};
