# Why the 4-5 Dec burst (48 videos) was bad

## a) Audio: the voice read its own stage direction aloud
- Every video starts with the same 4 seconds: "Calm, curious documentary narrator. Brisk natural pace like a confident YouTube Shorts narrator. Short pauses only, no drama." Then the script.
- Evidence: whisper transcripts of rc-tiny-01, wib-country-01, wib-toy-01 (burst_transcripts.txt here). All three open with that sentence.
- The wav files are not literally the same: the md5 is different for every video. They sound the same because every one opens with the same spoken direction, in the same voice (Charon), at the same flat pace.
- Cause: voice_gemini.py has two request shapes. "generate" (generateContent) put the style text in front of the script in the one text field, and the TTS model speaks every word it gets. voices_gemini.json had remembered `"api": "generate"` from an earlier fallback, so the default "auto" mode used it for all 48 videos. render.py passed my style sentence on every call.
- Knock-on effect: the per-line timings were counted from the start of the audio, so every caption and picture change was shifted against the speech. That is why "it doesn't make sense".
- Fixed in video-v3/voice_gemini.py (backup in this folder):
  1. "generate" now sends only the script, never the style.
  2. After the take, whisper must hear the first words of the script at the start. If it doesn't, the run stops with "voice does not start with the script".
  3. voices_gemini.json is back to "interactions". The selftest passes.

## b) The same ugly opening text on every video
- burst-1204/render.py drew `hook_text` with `text_img(..., 104)` at y=330 for the whole first line, on top of every first shot. It was one fixed white outlined block with the same font and place in all 48 videos. The captions were also one block per line (`text_img(l["text"], 100)` at y=1180), not 2-3 words timed to speech.

## c) Slideshow
- Confirmed: render.py `still_frame()` only crops one still and moves it 6% (push, pull or pan) per shot, with hard cuts between. Nothing in any picture moves: no character, no face, no object. WIB-COUNTRY was text cards and bars on a plain gradient.

## d) Why the gates passed it
- audio_gate.py checks only that audio exists, its mean loudness and the silent gaps. A voice reading the wrong words passes.
- ship.py checked file size, banned words and title length. Nothing compared a transcript with the script, and nothing measured motion.
- My own check was one 8-frame strip per video, looked at as pictures. I never listened to a single video and never transcribed one. That is the real failure: "quantity over quality" was read as "skip listening", and it should not have been.

## New gates from now on (used on the sample)
1. Whisper the final mp4 and diff it against the script word for word. Any extra or missing sentence fails.
2. Measure motion inside each shot (frame difference between frames 0.5 s apart within a shot). A shot that is only a pan or zoom fails.
3. A person watches and listens to the first 3 seconds before anything is delivered.
