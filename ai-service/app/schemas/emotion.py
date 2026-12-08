
"""Request and response schemas for emotion classification."""

from datetime import UTC, datetime

from pydantic import BaseModel, ConfigDict, Field


class EmotionRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    text: str = Field(..., min_length=1, max_length=4000)
    threshold: float = Field(default=0.5, ge=0.0, le=1.0)


class EmotionScore(BaseModel):
    label: str
    score: float = Field(..., ge=0.0, le=1.0)


class EmotionResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    detected_emotions: list[EmotionScore] = Field(alias="detectedEmotions")
    all_scores: dict[str, float] = Field(alias="allScores")
    is_uncertain: bool = Field(alias="isUncertain")
    model_version: str = Field(alias="modelVersion")
    timestamp: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())