import { ui, refs, initialQuiz } from "./state.js";
import { clearAnswerFeedback } from "./actions.js";
import { addLog } from "./log-view.js";
import { clearNavNotice } from "./nav-view.js";
import { render } from "./render.js";
import { clearPlayerSession } from "./player-session.js";
import { cancelResultReconnect } from "./connect.js";
import { clearRematchCountdown } from "./rematch.js";

export function disconnectPlayer(playerId) {
  const socket = refs.sockets[playerId];
  if (!socket) return;
  const open = socket.readyState === WebSocket.OPEN;
  const opening = socket.readyState === WebSocket.CONNECTING;
  if (open && ui.quiz.stage === "result" && ui.quiz.completed) {
    try {
      socket.send(JSON.stringify({ action: "leave_result" }));
    } catch (error) {
      console.error("Could not notify the server before leaving the result.", error);
    }
  }
  if (open || opening) socket.close(1000, "Disconnected by user");
  clearAnswerFeedback();
  clearRematchCountdown();
  cancelResultReconnect();
  clearPlayerSession();
  refs.sockets[playerId] = null;
  if (refs.activeSocket === socket) {
    refs.activeSocket = null;
    refs.activePlayerId = null;
  }
  ui.canFindAgain = false;
  ui.connected[playerId] = false;
  ui.quiz = initialQuiz();
  clearNavNotice();
  addLog(ui.names[playerId], "Disconnect requested.", "info");
  render();
}

export function returnToLobby() {
  ui.activeTab = "hero";
  if (refs.activePlayerId !== null) {
    disconnectPlayer(refs.activePlayerId);
    return;
  }
  clearAnswerFeedback();
  clearRematchCountdown();
  cancelResultReconnect();
  clearPlayerSession();
  ui.quiz = initialQuiz();
  ui.canFindAgain = false;
  clearNavNotice();
  render();
}
