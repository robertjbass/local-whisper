# local-whisper

Local voice-to-text transcription using [whisper.cpp](https://github.com/ggml-org/whisper.cpp). Speak into your microphone, get text in your terminal and clipboard.

## Requirements

- macOS (Apple Silicon or Intel)
- [Homebrew](https://brew.sh)
- Node.js 20+

## Installation

```bash
# Clone the repo
git clone https://github.com/robertjbass/local-whisper.git
cd local-whisper

# Install dependencies
pnpm install

# Run the installer (installs whisper-cpp, sox, downloads a model)
./bin/local-whisper.js

# Make 'voice' available globally
pnpm link --global
```

## Usage

```bash
# Record and transcribe (press Ctrl+C to stop recording)
# Result is printed and copied to clipboard
voice

# Use a specific model
voice -m small.en

# Type result at cursor position (2 second delay to position cursor)
voice -t

# Copy to clipboard only (no output)
voice -c

# Show detailed output
voice -v
```

## Available Models

| Model          | Size  | Notes                     |
| -------------- | ----- | ------------------------- |
| tiny.en        | 74MB  | Fastest, basic accuracy   |
| base.en        | 141MB | Good balance (default)    |
| small.en       | 466MB | Better accuracy           |
| medium.en      | 1.5GB | High accuracy, slower     |
| large-v3-turbo | 1.5GB | Best speed/accuracy ratio |

## How It Works

1. Records audio from your microphone using `sox`
2. Transcribes using `whisper-cpp` with Metal acceleration on Apple Silicon
3. Copies text to clipboard and prints to stdout

## Configuration

Config and models are stored in `~/.local-whisper/`:

```
~/.local-whisper/
├── config.json    # Settings
└── models/        # Downloaded model files
```

## License

MIT
# local-whisper
