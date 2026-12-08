
"""Inference wrapper for the pretrained GoEmotions RoBERTa model."""

from functools import lru_cache
import os

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

DEFAULT_MODEL_ID = "SamLowe/roberta-base-go_emotions"


class GoEmotionsClassifier:
    def __init__(self, model_id: str) -> None:
        self.model_id = model_id
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        self.tokenizer = AutoTokenizer.from_pretrained(model_id)
        self.model = AutoModelForSequenceClassification.from_pretrained(model_id)
        self.model.to(self.device)
        self.model.eval()

        id2label = self.model.config.id2label
        self.labels = [
            id2label.get(i, id2label.get(str(i), f"LABEL_{i}"))
            for i in range(self.model.config.num_labels)
        ]

    def predict_scores(self, text: str) -> dict[str, float]:
        encoded = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=256,
        )
        encoded = {key: value.to(self.device) for key, value in encoded.items()}

        with torch.inference_mode():
            logits = self.model(**encoded).logits[0]
            scores = torch.sigmoid(logits).cpu().tolist()

        return {
            label: float(score)
            for label, score in zip(self.labels, scores, strict=True)
        }


@lru_cache(maxsize=1)
def get_go_emotions_classifier() -> GoEmotionsClassifier:
    model_id = os.getenv("GOEMOTIONS_MODEL_ID", DEFAULT_MODEL_ID)
    return GoEmotionsClassifier(model_id)