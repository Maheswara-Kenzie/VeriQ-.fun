import asyncio
from uuid import uuid4

from app.rooms.models import ResultMatch
from app.rooms.queue import _open_room
from app.rooms.send import send_to_player

RECONNECT_GRACE_SECONDS = 5
REMATCH_RESPONSE_SECONDS = 10
RESULT_SESSION_TTL_SECONDS = 600


def _cancel_task(task):
    if task is not None and task is not asyncio.current_task() and not task.done():
        task.cancel()


def _cancel_match_timers(result_match):
    for task in result_match.request_timers.values():
        _cancel_task(task)
    for task in result_match.disconnect_timers.values():
        _cancel_task(task)
    _cancel_task(result_match.cleanup_task)
    result_match.request_timers.clear()
    result_match.disconnect_timers.clear()
    result_match.cleanup_task = None


def _remove_result_match(manager, result_match_id, result_match):
    _cancel_match_timers(result_match)
    manager.result_matches.pop(result_match_id, None)
    for player_id in result_match.player_ids:
        player = manager.players.get(player_id)
        if player is not None and player.result_match_id == result_match_id:
            player.result_match_id = None


async def _expire_result_match(manager, result_match_id):
    await asyncio.sleep(RESULT_SESSION_TTL_SECONDS)
    async with manager._lock:
        result_match = manager.result_matches.get(result_match_id)
        if result_match is not None:
            _remove_result_match(manager, result_match_id, result_match)


async def create_result_match(manager, room, room_id):
    async with manager._lock:
        if manager.rooms.get(room_id) is not room:
            return False
        result_match_id = f"result-{uuid4()}"
        result_match = ResultMatch(player_ids=room.player_ids)
        manager.result_matches[result_match_id] = result_match
        for player_id in room.player_ids:
            manager.players[player_id].room_id = None
            manager.players[player_id].result_match_id = result_match_id
        manager.rooms.pop(room_id, None)
        result_match.cleanup_task = asyncio.create_task(
            _expire_result_match(manager, result_match_id)
        )
        return True


def _schedule_request_timeout(manager, result_match_id, result_match, requester_id):
    existing = result_match.request_timers.get(requester_id)
    if existing is not None and not existing.done():
        return
    result_match.request_timers[requester_id] = asyncio.create_task(
        _expire_rematch_request(manager, result_match_id, requester_id)
    )


async def _expire_rematch_request(manager, result_match_id, requester_id):
    await asyncio.sleep(REMATCH_RESPONSE_SECONDS)
    opponent_id = None
    async with manager._lock:
        result_match = manager.result_matches.get(result_match_id)
        if result_match is None:
            return
        result_match.request_timers.pop(requester_id, None)
        if (
            result_match.rematch_closed
            or requester_id not in result_match.rematch_requests
        ):
            return
        opponent_id = next(
            player_id
            for player_id in result_match.player_ids
            if player_id != requester_id
        )
        opponent = manager.players.get(opponent_id)
        if (
            opponent is None
            or opponent.websocket is None
            or opponent_id in result_match.left_players
        ):
            return
        result_match.rematch_closed = True
    await send_to_player(
        manager,
        requester_id,
        "rematch_timeout",
        "Lawan belum menerima rematch.",
        status="error",
        opponent_name=manager.players[opponent_id].player_name,
    )
    await send_to_player(
        manager,
        opponent_id,
        "rematch_closed",
        "Permintaan rematch telah berakhir.",
        status="info",
    )


def schedule_result_disconnect(manager, player_id):
    player = manager.players.get(player_id)
    result_match_id = player.result_match_id if player is not None else None
    result_match = manager.result_matches.get(result_match_id or "")
    if (
        result_match is None
        or result_match.rematch_closed
        or player_id in result_match.left_players
    ):
        return
    existing = result_match.disconnect_timers.get(player_id)
    if existing is not None and not existing.done():
        return
    result_match.disconnect_timers[player_id] = asyncio.create_task(
        _expire_result_disconnect(manager, result_match_id, player_id)
    )


async def _expire_result_disconnect(manager, result_match_id, player_id):
    await asyncio.sleep(RECONNECT_GRACE_SECONDS)
    opponent_id = None
    pending_rematch = False
    async with manager._lock:
        result_match = manager.result_matches.get(result_match_id)
        player = manager.players.get(player_id)
        if result_match is None:
            return
        result_match.disconnect_timers.pop(player_id, None)
        if (
            player is None
            or player.result_match_id != result_match_id
            or player.websocket is not None
            or player_id in result_match.left_players
        ):
            return
        result_match.left_players.add(player_id)
        result_match.rematch_closed = True
        opponent_id = next(
            other_id for other_id in result_match.player_ids if other_id != player_id
        )
        pending_rematch = opponent_id in result_match.rematch_requests
        for task in result_match.request_timers.values():
            _cancel_task(task)
        result_match.request_timers.clear()
        if all(
            other_id in result_match.left_players
            for other_id in result_match.player_ids
        ):
            _remove_result_match(manager, result_match_id, result_match)
    opponent = manager.players.get(opponent_id)
    if opponent is None or opponent.websocket is None:
        return
    if pending_rematch:
        await send_to_player(
            manager,
            opponent_id,
            "rematch_opponent_left",
            f"Lawan ({manager.players[player_id].player_name}) telah keluar dari antrean.",
            status="error",
            opponent_name=manager.players[player_id].player_name,
        )
    else:
        await send_to_player(
            manager,
            opponent_id,
            "result_opponent_left",
            f"Lawan ({manager.players[player_id].player_name}) telah keluar dari antrean.",
            status="info",
            opponent_name=manager.players[player_id].player_name,
        )


async def leave_result(manager, player_id):
    opponent_id = None
    pending_rematch = False
    async with manager._lock:
        player = manager.players.get(player_id)
        result_match_id = player.result_match_id if player is not None else None
        result_match = manager.result_matches.get(result_match_id or "")
        if result_match is None or player_id in result_match.left_players:
            return
        result_match.left_players.add(player_id)
        result_match.rematch_closed = True
        disconnect_task = result_match.disconnect_timers.pop(player_id, None)
        _cancel_task(disconnect_task)
        opponent_id = next(
            other_id for other_id in result_match.player_ids if other_id != player_id
        )
        pending_rematch = opponent_id in result_match.rematch_requests
        for task in result_match.request_timers.values():
            _cancel_task(task)
        result_match.request_timers.clear()
        if all(
            other_id in result_match.left_players
            for other_id in result_match.player_ids
        ):
            _remove_result_match(manager, result_match_id, result_match)
    opponent = manager.players.get(opponent_id)
    if opponent is None or opponent.websocket is None:
        return
    if pending_rematch:
        await send_to_player(
            manager,
            opponent_id,
            "rematch_opponent_left",
            f"Lawan ({manager.players[player_id].player_name}) telah keluar dari antrean.",
            status="error",
            opponent_name=manager.players[player_id].player_name,
        )
    else:
        await send_to_player(
            manager,
            opponent_id,
            "result_opponent_left",
            f"Lawan ({manager.players[player_id].player_name}) telah keluar dari antrean.",
            status="info",
            opponent_name=manager.players[player_id].player_name,
        )


async def request_rematch(manager, player_id):
    event = None
    event_message = ""
    event_payload = {}
    event_status = "waiting"
    notify_opponent = False
    opponent_id = None
    async with manager._lock:
        player = manager.players.get(player_id)
        result_match_id = player.result_match_id if player is not None else None
        result_match = manager.result_matches.get(result_match_id or "")
        if player is None or player.websocket is None:
            return
        if result_match is None:
            event = "error"
            event_message = "Hasil pertandingan sudah tidak tersedia."
            event_status = "error"
        else:
            opponent_id = next(
                other_id
                for other_id in result_match.player_ids
                if other_id != player_id
            )
            opponent = manager.players.get(opponent_id)
            opponent_name = opponent.player_name if opponent is not None else "Lawan"
            if (
                result_match.rematch_closed
                or player_id in result_match.left_players
                or opponent_id in result_match.left_players
            ):
                if opponent_id in result_match.left_players:
                    event = "rematch_opponent_left"
                    event_message = f"Lawan ({opponent_name}) telah keluar dari antrean."
                    event_payload = {"opponent_name": opponent_name}
                    event_status = "error"
                else:
                    event = "rematch_timeout"
                    event_message = "Permintaan rematch telah berakhir."
                    event_payload = {"opponent_name": opponent_name}
                    event_status = "error"
            else:
                result_match.rematch_requests.add(player_id)
                if opponent_id in result_match.rematch_requests:
                    _remove_result_match(manager, result_match_id, result_match)
                    await _open_room(manager, player_id, opponent_id)
                    return
                event = "rematch_waiting"
                event_message = "Menunggu lawan menerima rematch."
                event_payload = {"opponent_name": opponent_name}
                if opponent is not None and opponent.websocket is not None:
                    notify_opponent = True
                    _schedule_request_timeout(
                        manager, result_match_id, result_match, player_id
                    )
    await send_to_player(
        manager,
        player_id,
        event,
        event_message,
        status=event_status,
        **event_payload,
    )
    if notify_opponent:
        await send_to_player(
            manager,
            opponent_id,
            "rematch_requested",
            f"Lawan ({player.player_name}) ingin bermain lagi.",
            status="info",
            requester_name=player.player_name,
        )


async def restore_result_session(manager, player_id):
    opponent_id = None
    async with manager._lock:
        player = manager.players.get(player_id)
        result_match_id = player.result_match_id if player is not None else None
        result_match = manager.result_matches.get(result_match_id or "")
        if (
            result_match is None
            or player_id in result_match.left_players
            or result_match.rematch_closed
        ):
            return False, None
        disconnect_task = result_match.disconnect_timers.pop(player_id, None)
        _cancel_task(disconnect_task)
        opponent_id = next(
            other_id for other_id in result_match.player_ids if other_id != player_id
        )
        opponent = manager.players.get(opponent_id)
        if (
            opponent is not None
            and opponent.websocket is not None
            and opponent_id in result_match.rematch_requests
            and player_id not in result_match.rematch_requests
        ):
            _schedule_request_timeout(
                manager, result_match_id, result_match, opponent_id
            )
        return True, opponent_id
