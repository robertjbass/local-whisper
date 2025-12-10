import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  CONFIG_DIR,
  CONFIG_FILE,
  DEFAULT_MODEL,
  MODELS,
  MODELS_DIR,
  type ModelName,
} from '../constants'

export type Config = {
  defaultModel: ModelName
  modelsDir: string
  metalEnabled: boolean
  whisperPath: string | null
  soxPath: string | null
}

const DEFAULT_CONFIG: Config = {
  defaultModel: DEFAULT_MODEL,
  modelsDir: MODELS_DIR,
  metalEnabled: true,
  whisperPath: null,
  soxPath: null,
}

export function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true })
  }
  if (!existsSync(MODELS_DIR)) {
    mkdirSync(MODELS_DIR, { recursive: true })
  }
}

export function loadConfig(): Config {
  ensureConfigDir()

  if (!existsSync(CONFIG_FILE)) {
    return DEFAULT_CONFIG
  }

  try {
    const content = readFileSync(CONFIG_FILE, 'utf-8')
    return { ...DEFAULT_CONFIG, ...JSON.parse(content) }
  } catch {
    return DEFAULT_CONFIG
  }
}

export function saveConfig(config: Partial<Config>): void {
  ensureConfigDir()
  const current = loadConfig()
  const updated = { ...current, ...config }
  writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2))
}

export function getModelPath(modelName: ModelName): string {
  const config = loadConfig()
  const modelInfo = MODELS[modelName]
  return join(config.modelsDir, modelInfo.file)
}
