from app.rooms.answers import submit_answer
from app.rooms.queue import queue_player
from app.rooms.result_session import leave_result, request_rematch
from app.rooms.send import send_to_player


async def handle_message(manager, player_id, data):
    if not isinstance(data, dict):
        await send_to_player(
            manager,
            player_id,
            "error",
            "Pesan harus berupa objek JSON.",
            status="error",
        )
        return
    action = data.get("action")
    if action == "find_match":
        player = manager.players.get(player_id)
        if player is not None and player.result_match_id is not None:
            await request_rematch(manager, player_id)
        else:
            await queue_player(manager, player_id)
        return
    if action == "request_rematch":
        await request_rematch(manager, player_id)
        return
    if action == "leave_result":
        await leave_result(manager, player_id)
        return
    if action == "submit_answer":
        await submit_answer(manager, player_id, data)
        return
    await send_to_player(
        manager, player_id, "error", "Aksi tidak dikenal.", status="error"
    )
