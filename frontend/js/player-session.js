const PLAYER_ID_KEY = "veriq-player-id";
const SESSION_TOKEN_KEY = "veriq-session-token";

export function readPlayerSession() {
  try {
    const playerId = sessionStorage.getItem(PLAYER_ID_KEY);
    const sessionToken = sessionStorage.getItem(SESSION_TOKEN_KEY);
    return playerId && sessionToken ? { playerId, sessionToken } : null;
  } catch (error) {
    console.warn("Player session could not be restored.", error);
    return null;
  }
}

export function savePlayerSession(playerId, sessionToken) {
  try {
    sessionStorage.setItem(PLAYER_ID_KEY, playerId);
    sessionStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
  } catch (error) {
    console.warn("Player session could not be saved.", error);
  }
}

export function clearPlayerSession() {
  try {
    sessionStorage.removeItem(PLAYER_ID_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  } catch (error) {
    console.warn("Player session could not be cleared.", error);
  }
}
