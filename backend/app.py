"""
AI Image Explainer — Flask backend

Accepts an uploaded image, sends it to Gemini (Google AI API) with a
vision-capable model, and returns a natural-language explanation of
what's in the image.

Run:
    pip install -r requirements.txt
    export GEMINI_API_KEY=...
    python app.py
"""

import os

import google.generativeai as genai
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

load_dotenv()

app = Flask(__name__)
CORS(app)  # allow the React dev server (different port) to call this API

genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

# Gemini needs to know the MIME type of the image it's looking at.
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
}

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB, comfortably under the API limit

# Stable, cost-effective, natively multimodal. Swap for "gemini-3.5-flash"
# if you want Google's newest model instead.
MODEL = "gemini-2.5-flash"

DEFAULT_PROMPT = (
    "Explain what's in this image. Describe the key subject(s), the "
    "setting, and anything notable or unusual. Keep it to a short, "
    "clear paragraph a general audience would understand."
)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/api/explain", methods=["POST"])
def explain_image():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided. Attach it under the 'image' field."}), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    mime_type = file.mimetype
    if mime_type not in ALLOWED_MIME_TYPES:
        return jsonify({
            "error": f"Unsupported file type '{mime_type}'. Use JPEG, PNG, GIF, or WebP."
        }), 400

    image_bytes = file.read()
    if len(image_bytes) > MAX_FILE_SIZE_BYTES:
        return jsonify({"error": "Image is too large. Max size is 5 MB."}), 400

    # Let the caller override the default question, e.g. "What breed is this dog?"
    user_prompt = request.form.get("prompt", "").strip() or DEFAULT_PROMPT

    try:
        model = genai.GenerativeModel(MODEL)
        response = model.generate_content(
            [
                {"mime_type": mime_type, "data": image_bytes},
                user_prompt,
            ]
        )
    except Exception as exc:  # noqa: BLE001 — surface the real error to the client
        return jsonify({"error": f"Gemini API request failed: {exc}"}), 502

    explanation = (response.text or "").strip()

    return jsonify({"explanation": explanation})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
