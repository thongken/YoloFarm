"""K2 Vietnamese ASR Inference Service."""
import logging, os, time, uuid, wave
from pathlib import Path

import numpy as np
import sherpa_onnx
from fastapi import FastAPI, File, UploadFile, HTTPException

logger = logging.getLogger(__name__)
app = FastAPI(title="YoloFarm Voice ASR")

MODEL_DIR = os.getenv("MODEL_DIR", "/app/model")
SAMPLE_RATE = 16000

# --- Model loading (singleton at startup) ---
recognizer = None

@app.on_event("startup")
def load_model():
    global recognizer
    encoder = os.path.join(MODEL_DIR, "encoder-epoch-20-avg-10.int8.onnx")
    decoder = os.path.join(MODEL_DIR, "decoder-epoch-20-avg-10.onnx")
    joiner  = os.path.join(MODEL_DIR, "joiner-epoch-20-avg-10.int8.onnx")
    tokens  = os.path.join(MODEL_DIR, "config.json")

    if not all(os.path.exists(f) for f in [encoder, decoder, joiner, tokens]):
        logger.warning("Model files missing — running in MOCK mode")
        return

    recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
        tokens=tokens, encoder=encoder, decoder=decoder, joiner=joiner,
        num_threads=2, sample_rate=SAMPLE_RATE, feature_dim=80,
        decoding_method="modified_beam_search", max_active_paths=15,
    )
    logger.info("Vietnamese ASR model loaded successfully")

MIN_SAMPLES = 16000  # 1 second minimum — encoder Conv layers require this


def read_wave(path: str):
    with wave.open(path) as f:
        assert f.getnchannels() == 1 and f.getsampwidth() == 2
        samples = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16)
        return samples.astype(np.float32) / 32768, f.getframerate()


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    """Transcribe audio file → Vietnamese text."""
    if recognizer is None:
        return {"text": "BẬT MÁY BƠM", "mock": True, "inference_time_ms": 0}

    # Save temp file
    tmp = Path(f"/tmp/{uuid.uuid4()}.wav")
    content = await file.read()
    tmp.write_bytes(content)

    # Convert to 16kHz mono WAV via ffmpeg
    out = Path(f"/tmp/{uuid.uuid4()}.wav")
    ret = os.system(f"ffmpeg -hide_banner -loglevel error -i '{tmp}' -ar 16000 -ac 1 '{out}' -y")
    tmp.unlink(missing_ok=True)

    if ret != 0 or not out.exists():
        raise HTTPException(status_code=422, detail="Could not decode audio file.")

    # Inference
    try:
        start = time.time()
        samples, sr = read_wave(str(out))

        # Pad to minimum length so Conv encoder doesn't crash on short clips
        if len(samples) < MIN_SAMPLES:
            logger.warning("Audio too short (%d samples), padding to %d", len(samples), MIN_SAMPLES)
            samples = np.pad(samples, (0, MIN_SAMPLES - len(samples)))

        stream = recognizer.create_stream()
        stream.accept_waveform(sr, samples)
        recognizer.decode_stream(stream)
        text = stream.result.text.strip()
        elapsed_ms = int((time.time() - start) * 1000)
    except Exception as exc:
        logger.error("Inference error: %s", exc)
        raise HTTPException(status_code=422, detail=f"Inference failed: {exc}") from exc
    finally:
        out.unlink(missing_ok=True)

    return {"text": text, "inference_time_ms": elapsed_ms}

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": recognizer is not None}
