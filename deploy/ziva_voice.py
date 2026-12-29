"""Ziva's voice. POST /tts with `text` and `language` (en, te, hi or es) gives a WAV.

Everything happens on our own server and nothing is sent anywhere.
Model: Kokoro 82M (Apache 2.0), packed by sherpa-onnx. It is run directly, with espeak-ng for the pronunciation, because
that knows names and other languages too. There is no Telugu voice in it: she reads Telugu sounds with her Hindi voice.
"""
import hashlib, io, os, re, sys, tarfile, threading, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import espeakng_loader
import numpy as np
import onnxruntime
import soundfile
from phonemizer import phonemize
from phonemizer.backend.espeak.wrapper import EspeakWrapper

RATE = 24000
CACHE = os.environ.get("CACHE", "/cache")
NAME = "kokoro-multi-lang-v1_0"
MODEL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{NAME}.tar.bz2"
SUM = "554078e536e7f426be00f3bda601307dbc26b3baa3607af962abe61fe167c25c"
# How espeak calls the language, which of the voices speaks it, and how fast.
VOICES = {"en": ("en-us", 3, 0.95), "es": ("es", 28, 0.95), "hi": ("hi", 31, 0.95), "te": ("te", 31, 0.95)}
# Names that an English voice would get wrong.
SAID = {"dˈaɪnəʃ": "dɪnˈɛʃ", "zˈaɪvə": "zˈiːvə"}
LATIN = re.compile(r"([A-Za-z][A-Za-z0-9'’.&-]*(?:[ ,]+[A-Za-z0-9][A-Za-z0-9'’.&-]*)*)")


def home():
    place = f"{CACHE}/{NAME}"
    if not os.path.exists(f"{place}/ready"):
        packed = io.BytesIO()
        with urllib.request.urlopen(MODEL, timeout=300) as answer:
            while piece := answer.read(1 << 20):
                packed.write(piece)
        if hashlib.sha256(packed.getbuffer()).hexdigest() != SUM:
            sys.exit("This is not the model that was chosen.")
        packed.seek(0)
        with tarfile.open(fileobj=packed) as files:
            files.extractall(CACHE, filter="data")
        open(f"{place}/ready", "w").close()
    return place


class Voice:
    def __init__(self):
        EspeakWrapper.set_library(espeakng_loader.get_library_path())
        EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        place = home()
        with open(f"{place}/tokens.txt", encoding="utf8") as file:
            pairs = [line.rstrip("\n").rsplit(" ", 1) for line in file]
        self.tokens = {sign or " ": int(number) for sign, number in pairs}
        self.voices = np.fromfile(f"{place}/voices.bin", dtype=np.float32).reshape(-1, 510, 1, 256)
        how = onnxruntime.SessionOptions()
        how.intra_op_num_threads = 2
        self.model = onnxruntime.InferenceSession(f"{place}/model.onnx", how, providers=["CPUExecutionProvider"])
        self.lock = threading.Lock()

    def sounds(self, text, language):
        """English names in the middle of another script are said the English way."""
        parts = [text] if language in ("en", "es") else [part for part in LATIN.split(text) if part.strip()]
        said = []
        for part in parts:
            spoken = "en-us" if language not in ("en", "es") and LATIN.fullmatch(part) else VOICES[language][0]
            heard = phonemize(part, language=spoken, backend="espeak", strip=True, preserve_punctuation=True, with_stress=True, language_switch="remove-flags")
            for wrong, right in SAID.items():
                heard = heard.replace(wrong, right)
            said.append(heard.strip())
        return " ".join(said)

    def say(self, text, language, pace=1.0):
        _, speaker, speed = VOICES[language]
        with self.lock:
            ids = [self.tokens[sign] for sign in self.sounds(text, language) if sign in self.tokens][:508]
            if not ids:
                return np.zeros(0, dtype=np.float32)
            sound = self.model.run(None, {
                "tokens": np.array([[0, *ids, 0]], np.int64), "style": self.voices[speaker][len(ids)], "speed": np.array([speed * pace], np.float32),
            })[0].ravel()
        top = float(np.abs(sound).max(initial=0))
        return sound * (0.85 / top) if top else sound


def serve(voice):
    class Door(BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.end_headers()

        def do_POST(self):
            form = urllib.parse.parse_qs(self.rfile.read(min(int(self.headers.get("content-length", 0)), 20000)).decode())
            text, language = form.get("text", [""])[0].strip()[:500], form.get("language", ["en"])[0]
            try:
                pace = min(1.5, max(0.5, float(form.get("speed", ["1"])[0])))
            except ValueError:
                pace = 1.0
            sound = voice.say(text, language, pace) if self.path == "/tts" and text and language in VOICES else []
            if not len(sound):
                return self.send_error(400)
            wav = io.BytesIO()
            soundfile.write(wav, sound, RATE, format="WAV", subtype="PCM_16")
            self.send_response(200)
            self.send_header("content-type", "audio/wav")
            self.send_header("content-length", str(wav.tell()))
            self.end_headers()
            self.wfile.write(wav.getvalue())

        def log_message(self, *_):
            pass  # what she says is between her and the owner

    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8000"))), Door).serve_forever()


if __name__ == "__main__":
    began = time.time()
    voice = Voice()
    voice.say("Hello there.", "en")
    print(f"ready after {time.time() - began:.0f}s", flush=True)
    serve(voice)
