from datetime import datetime

from pydantic import BaseModel


class DiagnosisOut(BaseModel):
    id: int
    image_url: str
    disease_name: str
    confidence: float
    severity: str
    description: str
    treatment: str
    inference_time_ms: int
    created_at: datetime

    model_config = {"from_attributes": True}


class DiagnosisListOut(BaseModel):
    items: list[DiagnosisOut]
    total: int
