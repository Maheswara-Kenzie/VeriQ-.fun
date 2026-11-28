import { ui, refs } from "./state.js";

export function syncLobby() {
  const id = 1;
  const input = document.querySelector(`[data-name="${id}"]`);
  const connect = document.querySelector(`[data-connect="${id}"]`);
  const disconnect = document.querySelector(`[data-disconnect="${id}"]`);
  const indicator = document.querySelector(`[data-indicator="${id}"]`);
  if (!input || !connect || !disconnect || !indicator) return;
  if (input.value !== ui.names[id]) input.value = ui.names[id];
  input.disabled = ui.connected[id];
  connect.disabled = ui.connected[id] || !ui.names[id].trim();
  disconnect.disabled = !ui.connected[id];
  const online = ui.connected[id];
  const waiting = ui.serverMessage.status === "waiting";
  indicator.className = `connection-indicator ${online ? "is-connected" : waiting ? "is-waiting" : "is-disconnected"}`;
  const power = document.querySelector("[data-power]");
  if (power) power.classList.toggle("is-connected", online);
  if (power) power.classList.toggle("is-waiting", waiting);
  const label = indicator.querySelector("[data-indicator-label]");
  if (label) label.textContent = waiting ? "Menunggu" : online ? "Terhubung" : "Offline";
  const powerStatus = document.querySelector("[data-power-status]");
  if (powerStatus) {
    powerStatus.textContent = waiting
      ? "Mencari lawan..."
      : online
        ? "Terhubung · siap bermain"
        : ui.names[id].trim()
          ? "Nama siap · hubungkan untuk mencari lawan"
          : "Belum terhubung · isi nama dulu";
  }
}
