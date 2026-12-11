const { requireSupabase } = require("../config/supabase");

async function requireUser(request, response, next) {
  const authorization = request.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    response.status(401).json({ error: "Sign in to access your favorites." });
    return;
  }

  try {
    const client = requireSupabase();
    const { data, error } = await client.auth.getUser(match[1]);
    if (error || !data.user) {
      response.status(401).json({ error: "Your session is invalid or has expired. Please sign in again." });
      return;
    }
    request.user = data.user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireUser };
