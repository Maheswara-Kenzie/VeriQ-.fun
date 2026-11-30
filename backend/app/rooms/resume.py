import secrets

from app.rooms.game_question import send_question_to_player, send_score_update
from app.rooms.queue import queue_player
from app.rooms.result_session import restore_result_session
from app.rooms.send import notify_room, send, send_to_player


async def resume_player(manager, websocket, player_id, session_token):
    player = manager.players.get(player_id or "")
    token_ok = (
        player is not None
        and session_token is not None
        and secrets.compare_digest(player.session_token, session_token)
    )
    if not token_ok:
        await websocket.close(code=1008, reason="Identitas atau sesi tidak valid")
        return None
    had_result_session = player.result_match_id is not None
    async with manager._lock:
        player.websocket = websocket
    restored_result, opponent_id = await restore_result_session(manager, player_id)
    await send(
        websocket,
        "reconnected",
        "Sesi pemain tersambung kembali.",
        status="success",
        player_id=player_id,
        room_id=player.room_id,
    )
    if restored_result:
        await send(
            websocket,
            "result_session_resumed",
            "Hasil pertandingan tersambung kembali.",
            status="success",
        )
        await notify_result_reconnected(manager, opponent_id, player)
        return player_id
    if had_result_session:
        await send(
            websocket,
            "result_session_expired",
            "Masa reconnect hasil pertandingan telah berakhir.",
            status="info",
        )
        await websocket.close(code=1000, reason="Sesi hasil pertandingan berakhir")
        return player_id
    if player.room_id is None:
        player.result_match_id = None
        await queue_player(manager, player_id)
        return player_id
    room = manager.rooms.get(player.room_id)
    await notify_room(
        manager,
        player.room_id,
        player_id,
        "player_reconnected",
        "Lawan tersambung kembali.",
        player_id=player_id,
    )
    if room is not None and room.current_question >= 0:
        await send_question_to_player(manager, player_id, room, "new_question")
        await send_score_update(manager, player.room_id)
    return player_id


async def notify_result_reconnected(manager, opponent_id, player):
    if opponent_id is None:
        return
    await send_to_player(
        manager,
        opponent_id,
        "result_opponent_reconnected",
        f"Lawan ({player.player_name}) tersambung kembali.",
        status="success",
        opponent_name=player.player_name,
    )
