# Aperture — AI Image Explainer

A full-stack app that accepts an image upload and returns an AI-generated
explanation of what's in it, powered by Claude's vision capabilities.

**Stack:** React (Vite) · Python · Flask · Gemini API

## How it works

1. The React frontend lets you drag-and-drop or select an image, with an
   optional custom question (e.g. "What breed is this dog?").
2. The image is sent as `multipart/form-data` to a Flask REST endpoint.
3. Flask base64-encodes the image and sends it to Claude via the Anthropic
   API as a vision request.
4. Claude's explanation is returned as JSON and rendered in the UI.

## Project structure

```
ai-image-explainer/
├── backend/
│   ├── app.py              Flask app + /api/explain endpoint
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx          Upload UI + API calls
    │   ├── App.css
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Setup

### 1. Backend (Flask)

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# edit .env and add your real ANTHROPIC_API_KEY (get one at console.anthropic.com)

python app.py
```

The API runs at `http://localhost:5000`.

### 2. Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

By default the frontend talks to `http://localhost:5000`. To point it at a
different backend URL, create `frontend/.env` with:

```
VITE_API_URL=http://your-backend-host:5000
```

## API reference

### `POST /api/explain`

Multipart form fields:

| Field    | Required | Description                                      |
|----------|----------|---------------------------------------------------|
| `image`  | yes      | JPEG, PNG, GIF, or WebP file, up to 5 MB           |
| `prompt` | no       | Custom question about the image (defaults to a general "explain this image" prompt) |

Response:

```json
{ "explanation": "A short paragraph describing the image." }
```

Errors return `{ "error": "message" }` with a 4xx/5xx status.

## Notes for extending this project

- Swap the Flask dev server for `gunicorn` before deploying.
- Add rate limiting (e.g. `flask-limiter`) if this goes public — image
  analysis calls cost tokens.
- Consider streaming the response for longer explanations.
- The frontend design is a self-contained "viewfinder" system in `App.css`
  — the CSS variables at the top of `index.css` control the whole palette.
