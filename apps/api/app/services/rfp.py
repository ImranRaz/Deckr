from __future__ import annotations

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.models.domain import ClarificationQuestion, Pursuit, Requirement, Storyboard, StoryboardSlide
from app.schemas.domain import AmendmentRequest, PursuitCreate, StoryboardRequest
from app.services.ai import AiProvider


class RfpIntelligenceService:
    def __init__(self, db: Session, ai_provider: AiProvider) -> None:
        self.db = db
        self.ai_provider = ai_provider

    def create_pursuit(self, payload: PursuitCreate) -> Pursuit:
        pursuit = Pursuit(
            name=payload.name,
            client_name=payload.client_name,
            stage=payload.stage,
            due_date=payload.due_date,
        )
        self.db.add(pursuit)
        self.db.commit()
        self.db.refresh(pursuit)
        return pursuit

    def get_pursuit(self, pursuit_id: str) -> Pursuit | None:
        return self.db.get(Pursuit, pursuit_id)

    def list_pursuits(self) -> list[Pursuit]:
        return list(self.db.query(Pursuit).order_by(Pursuit.created_at.desc()).all())

    async def process_rfp_upload(self, pursuit_id: str, upload: UploadFile) -> tuple[Pursuit, list[str]]:
        pursuit = self.get_pursuit(pursuit_id)
        if pursuit is None:
            raise ValueError("Pursuit not found")

        contents = await upload.read()
        await upload.seek(0)
        text = self._decode_text(contents)
        brief = self.ai_provider.generate_rfp_brief(text)
        pursuit.rfp_brief = brief
        pursuit.stage = "RFP review"

        requirement = Requirement(
            pursuit_id=pursuit.id,
            label="Compliance matrix",
            description="Create a requirements matrix from the uploaded RFP package.",
            priority="High",
        )
        self.db.add(requirement)

        for question in self.ai_provider.generate_clarification_questions(text):
            self.db.add(
                ClarificationQuestion(
                    pursuit_id=pursuit.id,
                    question=question["question"],
                    rationale=question["rationale"],
                )
            )

        self.db.commit()
        self.db.refresh(pursuit)
        return pursuit, [
            "RFP text extraction is a scaffold. Add DOCX/PDF parsers for production fidelity.",
            "Mock AI provider generated the brief and clarification questions.",
        ]

    def generate_storyboard(self, pursuit_id: str, payload: StoryboardRequest) -> Storyboard:
        pursuit = self.get_pursuit(pursuit_id)
        if pursuit is None:
            raise ValueError("Pursuit not found")

        storyboard = Storyboard(
            pursuit_id=pursuit.id,
            name=payload.title,
            narrative=pursuit.rfp_brief or "Storyboard generated before RFP brief completion.",
        )
        self.db.add(storyboard)
        self.db.flush()
        generated = self.ai_provider.generate_storyboard(
            pursuit.name,
            pursuit.rfp_brief,
            payload.target_slide_count,
        )
        for index, item in enumerate(generated, start=1):
            self.db.add(
                StoryboardSlide(
                    storyboard_id=storyboard.id,
                    position=index,
                    title=item["title"],
                    intent=item["intent"],
                    speaker_notes=item["speaker_notes"],
                )
            )
        pursuit.stage = "Storyboard"
        self.db.commit()
        self.db.refresh(storyboard)
        return storyboard

    def process_amendment(self, pursuit_id: str, payload: AmendmentRequest) -> Pursuit:
        pursuit = self.get_pursuit(pursuit_id)
        if pursuit is None:
            raise ValueError("Pursuit not found")
        pursuit.rfp_brief = (
            f"{pursuit.rfp_brief}\n\nAmendment: {payload.title}\n{payload.content}"
        ).strip()
        pursuit.stage = "Amendment review"
        self.db.commit()
        self.db.refresh(pursuit)
        return pursuit

    @staticmethod
    def _decode_text(contents: bytes) -> str:
        try:
            return contents.decode("utf-8")
        except UnicodeDecodeError:
            return ""

