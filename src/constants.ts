import { homedir } from 'node:os'
import { join } from 'node:path'

export const CONFIG_DIR = join(homedir(), '.local-whisper')
export const MODELS_DIR = join(CONFIG_DIR, 'models')
export const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

export const HUGGINGFACE_BASE_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main'

export type ModelInfo = {
  file: string
  size: string
  description: string
}

export const MODELS: Record<string, ModelInfo> = {
  'tiny.en': {
    file: 'ggml-tiny.en.bin',
    size: '74MB',
    description: 'Fastest, basic accuracy',
  },
  'base.en': {
    file: 'ggml-base.en.bin',
    size: '141MB',
    description: 'Good balance (recommended)',
  },
  'small.en': {
    file: 'ggml-small.en.bin',
    size: '466MB',
    description: 'Better accuracy',
  },
  'medium.en': {
    file: 'ggml-medium.en.bin',
    size: '1.5GB',
    description: 'High accuracy, slower',
  },
  'large-v3-turbo': {
    file: 'ggml-large-v3-turbo.bin',
    size: '1.5GB',
    description: 'Best speed/accuracy ratio',
  },
}

export type ModelName = keyof typeof MODELS

export const DEFAULT_MODEL: ModelName = 'base.en'
