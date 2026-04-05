import os
import base64
import cv2
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO

print("🚀 Starting YOLO Detection Server...")

app = Flask(__name__)
CORS(app)

# ==============================
# LOAD MODEL (yolov8s for stability)
# ==============================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "yolov8s.pt")

print("🔄 Loading YOLO model...")
model = YOLO(MODEL_PATH)
print("✅ YOLO model loaded successfully")


# ==============================
# DETECTION ROUTE
# ==============================
@app.route("/detect", methods=["POST"])
def detect():
    try:
        data = request.json

        if "image" not in data:
            return jsonify({"error": "No image provided"}), 400

        image_data = data["image"]

        # Decode base64 image
        image_bytes = base64.b64decode(image_data.split(",")[1])
        np_arr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if frame is None:
            return jsonify({"error": "Invalid frame"}), 400

        # Run YOLO with higher confidence for stability
        results = model(frame, conf=0.5)

        detections = []

        for box in results[0].boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            class_name = model.names[cls_id]

            detections.append({
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
                "confidence": conf,
                "class": class_name
            })

        return jsonify({"detections": detections})

    except Exception as e:
        print("❌ Detection Error:", str(e))
        return jsonify({"error": str(e)}), 500


# ==============================
# RUN SERVER
# ==============================
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
