"""AI Plant Disease Segmentation Service.

FastAPI service using YOLO11n-seg model to detect/segment diseased regions
on plant leaf images.

Model file:
    backend/ai-services/plant-disease/model/best.pt
"""

import logging
import time
import uuid
from io import BytesIO
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image
from ultralytics import YOLO

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="YoloFarm Plant Disease AI", version="1.0.0")

# Cho phép frontend localhost:5173 gọi sang AI service localhost:8001
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Paths ----------

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"
MODEL_PATH = MODEL_DIR / "best.pt"

UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "outputs"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Serve output images at /outputs/xxx.jpg
app.mount("/outputs", StaticFiles(directory=str(OUTPUT_DIR)), name="outputs")

# ---------- Model Loading ----------

yolo_model = None


def load_model():
    """Load YOLO segmentation model once at startup."""
    global yolo_model

    if not MODEL_PATH.exists():
        logger.warning("No YOLO model found at %s", MODEL_PATH)
        return

    try:
        yolo_model = YOLO(str(MODEL_PATH))
        logger.info("YOLO segmentation model loaded from %s", MODEL_PATH)
        logger.info("Model names: %s", yolo_model.names)
    except Exception as exc:
        logger.exception("Failed to load YOLO model: %s", exc)
        yolo_model = None


load_model()


# ---------- Helpers ----------

def read_upload_image(content: bytes) -> Image.Image:
    """Read uploaded image bytes as RGB PIL image."""
    try:
        image = Image.open(BytesIO(content)).convert("RGB")
        return image
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}")


def get_severity(area_percent: float) -> str:
    """Estimate severity based on segmented diseased area percentage."""
    if area_percent <= 0:
        return "healthy"
    if area_percent < 5:
        return "mild"
    if area_percent < 20:
        return "moderate"
    return "severe"


def get_treatment(severity: str) -> str:
    """Generic treatment suggestion for segmented disease regions."""
    if severity == "healthy":
        return "Không phát hiện vùng bệnh rõ ràng. Tiếp tục theo dõi cây."
    if severity == "mild":
        return "Phát hiện vùng bệnh nhẹ. Nên cắt bỏ lá/vùng bị bệnh và theo dõi thêm."
    if severity == "moderate":
        return "Phát hiện vùng bệnh mức trung bình. Nên cách ly cây, giảm tưới lên lá và cân nhắc dùng thuốc phù hợp."
    return "Phát hiện vùng bệnh nặng. Nên loại bỏ phần bệnh, cách ly cây và tham khảo chuyên gia nông nghiệp."


def calculate_mask_area_percent(result) -> float:
    """Calculate union mask area percentage from YOLO segmentation result."""
    if result.masks is None or result.masks.data is None:
        return 0.0

    masks = result.masks.data.cpu().numpy()

    if masks.size == 0:
        return 0.0

    union_mask = np.any(masks > 0.5, axis=0)
    area_percent = float(union_mask.sum() / union_mask.size * 100)

    return round(area_percent, 2)


def extract_detections(result) -> list[dict]:
    """Extract detection boxes, confidence, class name from YOLO result."""
    detections = []

    if result.boxes is None or len(result.boxes) == 0:
        return detections

    boxes = result.boxes.xyxy.cpu().numpy()
    confidences = result.boxes.conf.cpu().numpy()
    classes = result.boxes.cls.cpu().numpy().astype(int)

    names = result.names if hasattr(result, "names") else {}

    for box, conf, cls_id in zip(boxes, confidences, classes):
        x1, y1, x2, y2 = box.tolist()

        detections.append(
            {
                "class_id": int(cls_id),
                "class_name": names.get(int(cls_id), f"class_{cls_id}"),
                "confidence": round(float(conf), 4),
                "bbox_xyxy": [
                    round(float(x1), 2),
                    round(float(y1), 2),
                    round(float(x2), 2),
                    round(float(y2), 2),
                ],
            }
        )

    return detections


def save_mask_only_image(result, output_path: Path):
    """Save result image with segmentation mask only, without boxes/labels."""
    plotted = result.plot(
        boxes=False,
        labels=False,
        conf=False,
    )

    cv2.imwrite(str(output_path), plotted)


# ---------- Endpoints ----------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": yolo_model is not None,
        "model_type": "YOLO11n segmentation",
        "model_path": str(MODEL_PATH),
        "classes": yolo_model.names if yolo_model is not None else None,
        "output_dir": str(OUTPUT_DIR),
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...), conf: float = 0.4):
    """Segment diseased regions from an uploaded plant leaf image.

    Returns:
        disease_detected: True/False
        class: "disease" or "healthy_or_no_visible_disease"
        confidence: max confidence among detected regions
        num_regions: number of segmented disease regions
        disease_area_percent: percentage of image covered by disease mask
        severity: healthy / mild / moderate / severe
        treatment: Vietnamese recommendation
        result_image_url: URL to mask visualization image
        detections: list of detected regions
        inference_time_ms: inference time
    """

    if yolo_model is None:
        raise HTTPException(
            status_code=503,
            detail=f"YOLO model not loaded. Expected model at: {MODEL_PATH}",
        )

    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    content = await file.read()
    image = read_upload_image(content)

    request_id = uuid.uuid4().hex

    input_path = UPLOAD_DIR / f"{request_id}.jpg"
    output_path = OUTPUT_DIR / f"{request_id}_mask.jpg"

    image.save(input_path)

    start = time.perf_counter()

    results = yolo_model.predict(
        source=str(input_path),
        imgsz=640,
        conf=conf,
        iou=0.5,
        retina_masks=True,
        verbose=False,
    )

    elapsed_ms = (time.perf_counter() - start) * 1000

    result = results[0]

    detections = extract_detections(result)
    disease_detected = len(detections) > 0

    max_confidence = max([d["confidence"] for d in detections], default=0.0)
    disease_area_percent = calculate_mask_area_percent(result)
    severity = get_severity(disease_area_percent)

    save_mask_only_image(result, output_path)

    if disease_detected:
        predicted_class = "disease"
        description = (
            f"Phát hiện {len(detections)} vùng có dấu hiệu bệnh trên lá. "
            f"Tỉ lệ vùng bệnh ước tính khoảng {disease_area_percent}% ảnh."
        )
    else:
        predicted_class = "healthy_or_no_visible_disease"
        description = "Không phát hiện vùng bệnh rõ ràng trong ảnh."

    return {
        "disease_detected": disease_detected,
        "class": predicted_class,
        "confidence": round(float(max_confidence), 4),
        "num_regions": len(detections),
        "disease_area_percent": disease_area_percent,
        "severity": severity,
        "description": description,
        "treatment": get_treatment(severity),
        "result_image_url": f"/outputs/{output_path.name}",
        "result_image_path": str(output_path),
        "detections": detections,
        "inference_time_ms": round(elapsed_ms, 1),
        "mock": False,
    }