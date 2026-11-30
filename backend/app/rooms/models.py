import asyncio
from dataclasses import dataclass, field

from fastapi import WebSocket

from app.questions.types import QuizQuestion


@dataclass
class PlayerSession:
    player_name: str
    session_token: str
    websocket: WebSocket | None
    room_id: str | None = None
    result_match_id: str | None = None


@dataclass
class ResultMatch:
    player_ids: tuple[str, str]
    rematch_requests: set[str] = field(default_factory=set)
    left_players: set[str] = field(default_factory=set)
    rematch_closed: bool = False
    request_timers: dict[str, asyncio.Task] = field(default_factory=dict)
    disconnect_timers: dict[str, asyncio.Task] = field(default_factory=dict)
    cleanup_task: asyncio.Task | None = None


@dataclass
class GameRoom:
    player_ids: tuple[str, str]
    questions: list[QuizQuestion]
    scores: dict[str, int]
    current_question: int = -1
    answers: dict[str, int] = field(default_factory=dict)
    advancing: bool = False
    player_results: dict[str, dict[int, bool]] = field(default_factory=dict)
    player_current_question: dict[str, int] = field(default_factory=dict)
    player_finished: dict[str, bool] = field(default_factory=dict)
    player_start_times: dict[str, float] = field(default_factory=dict)
    player_durations: dict[str, float] = field(default_factory=dict)
