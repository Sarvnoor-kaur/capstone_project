"""Pretrained GoEmotions emotion-classification endpoint."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import verify_api_key
from app.schemas.emotion import EmotionRequest, EmotionResponse, EmotionScore
from app.services.emotion_classifier import get_go_emotions_classifier

router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.post(
    "/predict",
    response_model=EmotionResponse,
    summary="Detect emotions in student text",
)
def predict_emotions(request: EmotionRequest) -> EmotionResponse:
    text = request.text.strip()
    if not text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Text must contain non-whitespace characters.",
        )

    classifier = get_go_emotions_classifier()
    scores = classifier.predict_scores(text)

    detected = [
        EmotionScore(label=label, score=score)
        for label, score in sorted(
            scores.items(), key=lambda item: item[1], reverse=True
        )
        if score >= request.threshold
    ]

    return EmotionResponse(
        detected_emotions=detected,
        all_scores=scores,
        is_uncertain=not bool(detected),
        model_version=classifier.model_id,
    )