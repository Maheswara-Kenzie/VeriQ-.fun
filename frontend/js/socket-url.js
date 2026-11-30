export function socketUrl(name, playerSession = null) {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const hostname = location.hostname || "127.0.0.1";
  const query = new URLSearchParams({ player_name: name });
  if (playerSession) {
    query.set("player_id", playerSession.playerId);
    query.set("session_token", playerSession.sessionToken);
  }
  return `${protocol}//${hostname}:8000/ws?${query}`;
}
