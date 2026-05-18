from __future__ import annotations

from hashlib import sha256
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.config import settings


class LocalStorage:
    def __init__(self, root: Path | None = None) -> None:
        self.root = root or settings.storage_root
        self.root.mkdir(parents=True, exist_ok=True)

    async def save_upload(self, upload: UploadFile, folder: str) -> tuple[Path, int, str]:
        extension = Path(upload.filename or "upload").suffix
        target_dir = self.root / folder
        target_dir.mkdir(parents=True, exist_ok=True)
        target = target_dir / f"{uuid4()}{extension}"
        digest = sha256()
        size = 0

        with target.open("wb") as output:
            while chunk := await upload.read(1024 * 1024):
                size += len(chunk)
                digest.update(chunk)
                output.write(chunk)

        await upload.seek(0)
        return target, size, digest.hexdigest()

