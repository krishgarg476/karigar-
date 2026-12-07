"""Serve the reviewed, locally supplied E5 weights on loopback. No download occurs here."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock

import torch
import torch.nn.functional as functional
from transformers import AutoModel, AutoTokenizer


def serve(model_dir: Path, port: int):
    model_id = "intfloat/multilingual-e5-small"
    torch.set_num_threads(3)
    tokenizer = AutoTokenizer.from_pretrained(model_dir, local_files_only=True)
    model = AutoModel.from_pretrained(model_dir, local_files_only=True, use_safetensors=True)
    model.eval()
    inference = Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def reply(self, status, body):
            binary = json.dumps(body, allow_nan=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(binary)))
            self.end_headers()
            self.wfile.write(binary)

        def do_GET(self):
            self.reply(200, {"model": model_id}) if self.path == "/health" else self.reply(404, {"error": "not_found"})

        def do_POST(self):
            if self.path != "/v1/embeddings" or self.headers.get("Origin"):
                self.reply(404, {"error": "not_found"})
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 90000:
                    raise ValueError()
                body = json.loads(self.rfile.read(size))
                inputs = body.get("input") if isinstance(body, dict) else None
                if (
                    not isinstance(inputs, list) or not 1 <= len(inputs) <= 8
                    or body.get("model") != model_id
                    or any(not isinstance(text, str) or not 1 <= len(text) <= 2300 for text in inputs)
                ):
                    raise ValueError()
            except (ValueError, UnicodeError):
                self.reply(400, {"error": "invalid_request"})
                return
            if not inference.acquire(timeout=0.35):
                self.reply(503, {"error": "busy"})
                return
            try:
                with torch.inference_mode():
                    encoded = tokenizer(inputs, max_length=384, padding=True, truncation=True, return_tensors="pt")
                    tokens = model(**encoded).last_hidden_state
                    mask = encoded["attention_mask"].unsqueeze(-1)
                    pooled = (tokens * mask).sum(1) / mask.sum(1)
                    vectors = functional.normalize(pooled, p=2, dim=1).tolist()
            except (RuntimeError, ValueError):
                self.reply(503, {"error": "inference_failed"})
                return
            finally:
                inference.release()
            self.reply(200, {"model": model_id, "data": [{"index": i, "embedding": vector} for i, vector in enumerate(vectors)]})

    print(f"Local embeddings ready at 127.0.0.1:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_dir", type=Path)
    parser.add_argument("--port", type=int, default=8893)
    args = parser.parse_args()
    if not (args.model_dir / "model.safetensors").is_file():
        parser.error("Supply a local model directory containing model.safetensors and its tokenizer files.")
    serve(args.model_dir.resolve(), args.port)
