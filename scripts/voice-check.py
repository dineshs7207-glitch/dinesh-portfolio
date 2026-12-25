"""How much the made voice is like his real one, how clear it is, and how fast. Run next to deploy/voice.py."""
import io, os, sys, tarfile, time, urllib.parse, urllib.request
import numpy as np, sherpa_onnx as sherpa, soundfile
sys.path.insert(0, os.environ.get("VOICE_DIR", "deploy"))
import voice as v

HUB = "https://github.com/k2-fsa/sherpa-onnx/releases/download"
open("/tmp/who.onnx", "wb").write(v.fetch(f"{HUB}/speaker-recongition-models/wespeaker_en_voxceleb_resnet34_LM.onnx"))
who = sherpa.SpeakerEmbeddingExtractor(sherpa.SpeakerEmbeddingExtractorConfig(model="/tmp/who.onnx"))
tarfile.open(fileobj=io.BytesIO(v.fetch(f"{HUB}/asr-models/sherpa-onnx-whisper-tiny.en.tar.bz2"))).extractall("/tmp", filter="data")
W = "/tmp/sherpa-onnx-whisper-tiny.en/tiny.en"
ear = sherpa.OfflineRecognizer.from_whisper(encoder=f"{W}-encoder.int8.onnx", decoder=f"{W}-decoder.int8.onnx", tokens=f"{W}-tokens.txt")

def print_of(sound):
    s = who.create_stream(); s.accept_waveform(v.RATE, sound); s.input_finished()
    e = np.array(who.compute(s)); return e / np.linalg.norm(e)
def heard(sound):
    s = ear.create_stream(); s.accept_waveform(v.RATE, sound); ear.decode_stream(s); return s.result.text.strip()

LINES = ["Okay, here's the café website, Between Us. Should I explain it quickly?", "Here you go, this is Balam, my fitness app.", "Sorry, can you repeat that for me?",
         "Honestly, the hard part was the documents. Every one of them came in a different shape."]
real = [print_of(v.sound_of(f)) for f in ("cafe", "team", "vialto", "hello")]
like = lambda sounds: np.mean([print_of(np.concatenate(sounds)) @ r for r in real])
print("REAL him against himself", round(float(np.mean([a @ b for i, a in enumerate(real) for b in real[i + 1:]])), 2), flush=True)
old = []
for line in LINES:
    wav = urllib.request.urlopen(f"{os.environ['OLD']}/tts", urllib.parse.urlencode({"text": line}).encode()).read()
    old.append(np.frombuffer(wav[44:], np.int16).astype(np.float32) / 32768)
print("OLD voice against him", round(float(like(old)), 2), flush=True)
made = v.Voice()
for film in ("greeting", "about", "strengths", "greeting+about", "strengths+experience+about"):
    for steps, extra in ((2, {}), (8, {}), (4, {"temperature": "0.4"}), (4, {"temperature": "0.4", "seed": "3"})):
        made.like(film, steps, **extra); made.say("Hello there.")
        began = time.time(); sounds = [made.say(line) for line in LINES]; took = time.time() - began
        seconds = sum(map(len, sounds)) / v.RATE
        print("NEW", film, "steps", steps, extra, "like him", round(float(like(sounds)), 2), f"{took:.1f}s for {seconds:.1f}s", "|", " / ".join(map(heard, sounds)), flush=True)
