"""AI Plant Disease Inference Service.

FastAPI wrapper around an ONNX model for plant leaf disease classification.
If no model file is found, it returns mock predictions with a warning flag
so the rest of the system can be tested end-to-end.
"""

import logging
import time
from pathlib import Path

import numpy as np
from fastapi import FastAPI, File, UploadFile
from PIL import Image

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="YoloFarm Plant Disease AI", version="0.1.0")

# ---------- Model Loading ----------

MODEL_DIR = Path(__file__).parent / "model"
MODEL_PATH = MODEL_DIR / "plant_disease.onnx"

# ONNX session — loaded once at startup
ort_session = None

# Default class labels (can be overridden by a labels.txt in model dir)
DEFAULT_LABELS = [
    "Apple___Apple_scab",
    "Apple___Black_rot",
    "Apple___Cedar_apple_rust",
    "Apple___healthy",
    "Corn___Cercospora_leaf_spot",
    "Corn___Common_rust",
    "Corn___Northern_Leaf_Blight",
    "Corn___healthy",
    "Grape___Black_rot",
    "Grape___Esca_(Black_Measles)",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
    "Grape___healthy",
    "Pepper,_bell___Bacterial_spot",
    "Pepper,_bell___healthy",
    "Potato___Early_blight",
    "Potato___Late_blight",
    "Potato___healthy",
    "Strawberry___Leaf_scorch",
    "Strawberry___healthy",
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites_(Two-spotted_spider_mite)",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
]

LABELS: list[str] = DEFAULT_LABELS

# Severity mapping based on disease name pattern
SEVERITY_MAP = {
    "healthy": "healthy",
    "scab": "mild",
    "rot": "severe",
    "rust": "moderate",
    "blight": "severe",
    "spot": "moderate",
    "mold": "moderate",
    "virus": "severe",
    "scorch": "moderate",
    "mite": "mild",
    "measles": "severe",
}

# Treatment suggestions
TREATMENT_MAP = {
    "healthy": "Cây khỏe mạnh, không cần xử lý.",
    "scab": "Phun thuốc trừ nấm có chứa captan hoặc myclobutanil. Loại bỏ lá bị bệnh.",
    "rot": "Cắt bỏ phần bị thối. Phun thuốc trừ nấm đồng. Cải thiện thoát nước.",
    "rust": "Phun thuốc trừ nấm chứa sulfur hoặc triadimefon. Loại bỏ lá bị nhiễm.",
    "blight": "Phun thuốc trừ nấm chứa chlorothalonil hoặc mancozeb. Tưới nước gốc, tránh ướt lá.",
    "spot": "Phun thuốc trừ nấm có chứa đồng. Luân canh cây trồng.",
    "mold": "Cải thiện thông gió. Giảm độ ẩm. Phun thuốc trừ nấm.",
    "virus": "Loại bỏ cây bị nhiễm. Kiểm soát côn trùng truyền bệnh. Không có thuốc chữa trực tiếp.",
    "scorch": "Tưới nước đầy đủ. Che bóng khi nắng gắt. Bón phân cân đối.",
    "mite": "Phun thuốc trừ nhện chứa abamectin. Tăng độ ẩm không khí.",
    "measles": "Cắt tỉa phần bị bệnh. Phun thuốc trừ nấm hệ thống.",
}


def load_model():
    """Try to load the ONNX model at startup."""
    global ort_session, LABELS

    # Try to load labels from file
    labels_path = MODEL_DIR / "labels.txt"
    if labels_path.exists():
        LABELS = [line.strip() for line in labels_path.read_text().splitlines() if line.strip()]
        logger.info("Loaded %d labels from labels.txt", len(LABELS))

    if not MODEL_PATH.exists():
        logger.warning(
            "⚠️  No model file found at %s — running in MOCK mode. "
            "Place your ONNX model file as 'plant_disease.onnx' in the model/ directory.",
            MODEL_PATH,
        )
        return

    try:
        import onnxruntime as ort

        ort_session = ort.InferenceSession(str(MODEL_PATH))
        logger.info("✅ ONNX model loaded successfully from %s", MODEL_PATH)
        input_info = ort_session.get_inputs()[0]
        logger.info("   Input: name=%s, shape=%s, type=%s", input_info.name, input_info.shape, input_info.type)
    except Exception as exc:
        logger.error("Failed to load ONNX model: %s", exc)
        ort_session = None


load_model()


# ---------- Helpers ----------

def get_severity(disease_name: str) -> str:
    """Determine severity from disease name keywords."""
    name_lower = disease_name.lower()
    for keyword, severity in SEVERITY_MAP.items():
        if keyword in name_lower:
            return severity
    return "unknown"


def get_treatment(disease_name: str) -> str:
    """Get treatment suggestion from disease name keywords."""
    name_lower = disease_name.lower()
    for keyword, treatment in TREATMENT_MAP.items():
        if keyword in name_lower:
            return treatment
    return "Tham khảo ý kiến chuyên gia nông nghiệp để được tư vấn cụ thể."


def get_description(disease_name: str) -> str:
    """Generate a human-readable Vietnamese description."""
    parts = disease_name.replace("___", " — ").replace("_", " ")
    if "healthy" in disease_name.lower():
        return f"Lá cây khỏe mạnh, không phát hiện bệnh. ({parts})"
    return f"Phát hiện bệnh: {parts}. Cần xử lý kịp thời để tránh lây lan."


def preprocess_image(image: Image.Image) -> np.ndarray:
    """Preprocess image for ONNX model: resize, normalize, reshape."""
    image = image.convert("RGB").resize((640, 640))
    arr = np.array(image, dtype=np.float32) / 255.0
    # HWC -> CHW -> NCHW
    arr = arr.transpose(2, 0, 1)
    arr = np.expand_dims(arr, axis=0)
    return arr


def mock_predict(image: Image.Image) -> dict:
    """Return a mock prediction when no model is loaded."""
    import random

    label = random.choice(LABELS)
    confidence = round(random.uniform(0.70, 0.99), 4)
    return {
        "class": label,
        "confidence": confidence,
        "severity": get_severity(label),
        "description": get_description(label),
        "treatment": get_treatment(label),
        "inference_time_ms": round(random.uniform(50, 200), 1),
        "mock": True,
    }


# ---------- Endpoints ----------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": ort_session is not None,
        "model_path": str(MODEL_PATH),
        "num_labels": len(LABELS),
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """Run plant disease inference on an uploaded leaf image.

    Returns:
        class: predicted disease label
        confidence: prediction confidence (0-1)
        severity: healthy / mild / moderate / severe
        description: human-readable description (Vietnamese)
        treatment: treatment suggestion (Vietnamese)
        inference_time_ms: inference time in milliseconds
        mock: True if using mock predictions (no model loaded)
    """
    content = await file.read()

    from io import BytesIO
    image = Image.open(BytesIO(content))

    # Use mock if no model loaded
    if ort_session is None:
        logger.info("Using mock prediction (no model loaded)")
        return mock_predict(image)

    # Real inference
    start = time.perf_counter()

    input_tensor = preprocess_image(image)
    input_name = ort_session.get_inputs()[0].name
    outputs = ort_session.run(None, {input_name: input_tensor})

    # Assume output[0] is logits/probabilities of shape (1, num_classes)
    logits = outputs[0][0]

    # Apply softmax if outputs look like raw logits
    if logits.min() < 0 or logits.max() > 1:
        exp_logits = np.exp(logits - np.max(logits))
        probabilities = exp_logits / exp_logits.sum()
    else:
        probabilities = logits

    predicted_idx = int(np.argmax(probabilities))
    confidence = float(probabilities[predicted_idx])

    elapsed_ms = (time.perf_counter() - start) * 1000

    if predicted_idx < len(LABELS):
        label = LABELS[predicted_idx]
    else:
        label = f"class_{predicted_idx}"

    return {
        "class": label,
        "confidence": round(confidence, 4),
        "severity": get_severity(label),
        "description": get_description(label),
        "treatment": get_treatment(label),
        "inference_time_ms": round(elapsed_ms, 1),
        "mock": False,
    }
