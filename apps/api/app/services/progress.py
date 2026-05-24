from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import AsyncGenerator


@dataclass
class ProgressEvent:
    stage: str
    current: int = 0
    total: int = 0
    progress: int = 0
    message: str = ""


class ProgressTracker:
    """Thread-safe progress tracker that bridges sync ingest work to async SSE consumers."""

    def __init__(self) -> None:
        self._events: list[ProgressEvent] = []
        self._waiters: list[asyncio.Event] = []
        self._complete = False

    def emit(
        self, stage: str, *, current: int = 0, total: int = 0, progress: int = 0, message: str = ""
    ) -> None:
        event = ProgressEvent(
            stage=stage, current=current, total=total, progress=progress, message=message
        )
        self._events.append(event)
        for waiter in self._waiters:
            waiter.set()

    def complete(self) -> None:
        self._complete = True
        for waiter in self._waiters:
            waiter.set()

    @property
    def is_complete(self) -> bool:
        return self._complete

    async def stream(self) -> AsyncGenerator[ProgressEvent, None]:
        cursor = 0
        while True:
            while cursor < len(self._events):
                yield self._events[cursor]
                cursor += 1
            if self._complete:
                break
            waiter = asyncio.Event()
            self._waiters.append(waiter)
            await waiter.wait()
            self._waiters.remove(waiter)


_active_tasks: dict[str, ProgressTracker] = {}


def create_tracker(task_id: str) -> ProgressTracker:
    tracker = ProgressTracker()
    _active_tasks[task_id] = tracker
    return tracker


def get_tracker(task_id: str) -> ProgressTracker | None:
    return _active_tasks.get(task_id)


def remove_tracker(task_id: str) -> None:
    _active_tasks.pop(task_id, None)
