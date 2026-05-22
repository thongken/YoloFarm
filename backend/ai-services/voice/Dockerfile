FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
# sherpa-onnx is not on PyPI — install from the official k2-fsa CPU wheel index
RUN pip install --no-cache-dir sherpa-onnx \
    --find-links https://k2-fsa.github.io/sherpa/onnx/cpu.html
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8002
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8002"]
