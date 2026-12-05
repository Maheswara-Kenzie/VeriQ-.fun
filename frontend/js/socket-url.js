export function socketUrl(name, playerSession = null) {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const hostname = location.hostname || "127.0.0.1";
  const query = new URLSearchParams({ player_name: name });
  if (playerSession) {
    query.set("player_id", playerSession.playerId);
    query.set("session_token", playerSession.sessionToken);
  }

  const isLocal = ["localhost", "127.0.0.1"].includes(hostname);
  const host = isLocal ? `${hostname}:8000` : location.host;
  return `${protocol}//${host}/ws?${query}`;
}
