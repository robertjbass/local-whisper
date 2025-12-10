# Local Whisper - Project Guide

## Overview

TypeScript CLI for local voice-to-text transcription using whisper-cpp. Records audio via sox, transcribes with whisper-cpp (Metal-accelerated on Apple Silicon), copies result to clipboard.

## Commands

- `local-whisper` - Installation wizard (installs whisper-cpp, sox, downloads model)
- `voice` - Record and transcribe (copies to clipboard, loops until Ctrl+C)
- `voice -m <model>` - Use specific model (e.g., `voice -m small.en`)
- `voice -t` - Type result at cursor position (one-shot, 2s delay to position cursor)
- `voice -v` - Verbose output

## Project Structure

```
src/
├── install.ts          # Installation wizard entry point
├── voice.ts            # Main voice recording/transcription CLI
├── constants.ts        # Model definitions, paths
└── lib/
    ├── config.ts       # ~/.local-whisper/config.json management
    ├── dependencies.ts # Brew package detection/installation
    ├── downloader.ts   # Model downloads from HuggingFace
    ├── recorder.ts     # Audio recording with sox
    └── transcriber.ts  # whisper-cpp execution
```

## System Dependencies

- `whisper-cpp` - Transcription engine (via Homebrew)
- `sox` - Audio recording (`rec` command)

## User Data

Config and models stored at `~/.local-whisper/`:
- `config.json` - Settings (default model, paths)
- `models/` - Downloaded .bin model files

## Available Models

| Model | Size | Notes |
|-------|------|-------|
| tiny.en | 74MB | Fastest |
| base.en | 141MB | Default, good balance |
| small.en | 466MB | Better accuracy |
| medium.en | 1.5GB | High accuracy |
| large-v3-turbo | 1.5GB | Best speed/accuracy |

## Key Technical Details

### Recording
- sox records 16-bit WAV at 16kHz mono (whisper-cpp requirement)
- Ctrl+C stops recording

### Transcription
- Metal acceleration via `GGML_METAL_PATH_RESOURCES` env var
- whisper-cpp binary at `/opt/homebrew/bin/whisper-cpp`

### Hammerspoon Integration (Not Implemented)
Attempted but abandoned due to macOS TCC (Transparency, Consent, Control) restrictions. Child processes spawned by Hammerspoon cannot access the microphone - this is a fundamental macOS security limitation. Tried:
- sox/rec from Hammerspoon
- ffmpeg with AVFoundation
- Swift helper with AVFoundation
- Standalone macOS app bundle

None worked because TCC permissions don't propagate to child processes.

## Development

```bash
pnpm install
pnpm link --global  # Makes 'voice' and 'local-whisper' available globally
```

Run directly with tsx (no build step needed).
