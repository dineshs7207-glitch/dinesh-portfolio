"""Dinesh's own voice for the lines nobody filmed, and his ears. POST /tts with `text` gives a WAV.
POST /hear with 16-bit mono sound at 16 kHz gives the words in it, so that a call works in every browser.

The voice is learnt at the start from the sound of his own films, on our own server, and nothing is sent anywhere.
Models: Kyutai Pocket TTS and NVIDIA Parakeet TDT 0.6B v2 (both CC BY 4.0), run by sherpa-onnx (Apache 2.0).
"""
import io, json, os, sys, tarfile, threading, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import av
import numpy as np
import sherpa_onnx as sherpa
import soundfile

RATE = 24000
CACHE = os.environ.get("CACHE", "/cache")
NAME = "sherpa-onnx-pocket-tts-int8-2026-01-26"
EARS = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
RELEASES = "https://github.com/k2-fsa/sherpa-onnx/releases/download"
HEARS_AT = 16000
MOST_HEARD = 25 * HEARS_AT * 2  # bytes: 25 seconds
FILMS = os.environ.get("FILMS", "http://web:3000/films")
FILM = os.environ.get("FILM", "greeting")
STEPS = int(os.environ.get("STEPS", "4"))


def fetch(url):
    with urllib.request.urlopen(url, timeout=300) as answer:
        return answer.read()


def files(kind, name):
    """The files of a model, fetched the first time."""
    home = f"{CACHE}/{name}"
    if not os.path.exists(f"{home}/ready"):
        with urllib.request.urlopen(f"{RELEASES}/{kind}/{name}.tar.bz2", timeout=300) as answer, tarfile.open(fileobj=answer, mode="r|bz2") as packed:
            packed.extractall(CACHE, filter="data")
        open(f"{home}/ready", "w").close()
    return lambda part: f"{home}/{part}"


def model():
    part = files("tts-models", NAME)
    return sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=sherpa.OfflineTtsModelConfig(
        num_threads=2,
        pocket=sherpa.OfflineTtsPocketModelConfig(
            lm_flow=part("lm_flow.int8.onnx"), lm_main=part("lm_main.int8.onnx"), encoder=part("encoder.onnx"),
            decoder=part("decoder.int8.onnx"), text_conditioner=part("text_conditioner.onnx"),
            vocab_json=part("vocab.json"), token_scores_json=part("token_scores.json")))))


def sound_of(films):
    """One film, or more of them joined with a plus."""
    return np.concatenate([sound_in(film) for film in films.split("+")])


def sound_in(film):
    """The sound of a film, without the quiet at both ends."""
    with av.open(io.BytesIO(fetch(f"{FILMS}/{film}.mp4"))) as file:
        to = av.AudioResampler(format="flt", layout="mono", rate=RATE)
        pieces = [out.to_ndarray().ravel() for frame in file.decode(audio=0) for out in to.resample(frame)]
    return trim(np.concatenate(pieces))


def trim(sound, keep=0.1):
    loud = np.flatnonzero(np.abs(sound) > 0.012)
    if not len(loud):
        return sound
    return sound[max(0, loud[0] - int(keep * RATE)): loud[-1] + int(2 * keep * RATE)]


class Voice:
    def __init__(self, film=FILM, steps=STEPS):
        self.tts, self.lock = model(), threading.Lock()
        self.like(film, steps)

    def like(self, film, steps, **extra):
        self.how = sherpa.GenerationConfig()
        self.how.reference_audio, self.how.reference_sample_rate, self.how.num_steps = sound_of(film), RATE, steps
        self.how.extra = {"max_reference_audio_len": "30", "temperature": "0.4", "seed": "3", **extra}

    def say(self, text):
        with self.lock:
            made = self.tts.generate(text, self.how)
        sound = trim(np.asarray(made.samples, dtype=np.float32))
        top = float(np.abs(sound).max(initial=0))
        # As loud as he is in his films, so that nobody has to reach for the volume between two sentences.
        return sound * min(4.0, 0.97 / top, loudness(self.how.reference_audio) / loudness(sound)) if top else sound


class Ears:
    """Nothing is kept: the sound is gone once its words are known."""
    def __init__(self):
        part = files("asr-models", EARS)
        self.lock = threading.Lock()
        self.model = sherpa.OfflineRecognizer.from_transducer(
            encoder=part("encoder.int8.onnx"), decoder=part("decoder.int8.onnx"), joiner=part("joiner.int8.onnx"),
            tokens=part("tokens.txt"), num_threads=2, model_type="nemo_transducer")

    def hear(self, raw):
        sound = np.frombuffer(raw[: len(raw) // 2 * 2], dtype="<i2").astype(np.float32) / 32768
        top = float(np.abs(sound).max(initial=0))
        if len(sound) < HEARS_AT // 5 or top < 0.002:
            return ""
        with self.lock:
            stream = self.model.create_stream()
            # Quiet microphones are brought up, and a little silence at the end keeps the last word whole.
            stream.accept_waveform(HEARS_AT, np.concatenate([sound * min(8.0, 0.7 / top), np.zeros(HEARS_AT // 4, np.float32)]))
            self.model.decode_stream(stream)
            return stream.result.text.strip()


def loudness(sound):
    sound = np.asarray(sound)
    return float(np.sqrt(np.mean(sound[np.abs(sound) > 0.01] ** 2))) or 1.0


def serve(voice):
    ears = []
    def listen():
        while not ears:
            try:
                ears.append(Ears())
                print("listening too", flush=True)
            except Exception as error:  # the download failed: the voice works without it
                print(f"can't listen yet: {error}", flush=True)
                time.sleep(60)
    threading.Thread(target=listen, daemon=True).start()

    class Door(BaseHTTPRequestHandler):
        def answer(self, body, kind="application/json"):
            self.send_response(200)
            self.send_header("content-type", kind)
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path != "/hear" or not ears:
                return self.send_error(503)
            self.answer(b'{"ready":true}')

        def do_POST(self):
            if self.path == "/hear":
                size = int(self.headers.get("content-length", 0))
                if not ears or size > MOST_HEARD:
                    return self.send_error(413 if ears else 503)
                return self.answer(json.dumps({"text": ears[0].hear(self.rfile.read(size))}).encode())
            form = urllib.parse.parse_qs(self.rfile.read(min(int(self.headers.get("content-length", 0)), 20000)).decode())
            text = form.get("text", [""])[0].strip()[:1000]
            sound = voice.say(text) if self.path == "/tts" and text else []
            if not len(sound):
                return self.send_error(400)
            wav = io.BytesIO()
            soundfile.write(wav, sound, RATE, format="WAV", subtype="PCM_16")
            self.answer(wav.getvalue(), "audio/wav")

        def log_message(self, *_):
            pass  # what is said in a call is nobody's business

    ThreadingHTTPServer(("0.0.0.0", 8000), Door).serve_forever()


if __name__ == "__main__":
    began = time.time()
    voice = Voice()
    voice.say("Hello there.")
    print(f"ready after {time.time() - began:.0f}s", flush=True)
    sys.exit(serve(voice))
