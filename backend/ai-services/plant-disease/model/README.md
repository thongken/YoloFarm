# Plant Disease ONNX Model

Place your ONNX model file here as `plant_disease.onnx`.

## Expected Model Specification

| Property | Value |
|---|---|
| **Format** | ONNX |
| **Input shape** | `(1, 3, 640, 640)` — batch, channels (RGB), height, width |
| **Input type** | float32, normalized [0, 1] |
| **Output shape** | `(1, num_classes)` — logits or probabilities |

## Optional: `labels.txt`

Place a `labels.txt` file in this directory with one class label per line.
If not provided, the service will use built-in default labels.

## Mock Mode

If no model file is present, the service will return **mock predictions** with
a `"mock": true` flag in the response. This allows the rest of the system to
be tested end-to-end without a trained model.
