import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import ora from 'ora'
import { MODELS, type ModelName } from '../constants'
import { loadConfig } from './config'
import { getWhisperMetalPath } from './dependencies'

type TranscribeOptions = {
  audioPath: string
  model: ModelName
  verbose?: boolean
}

type TranscribeResult = {
  text: string
  success: boolean
}

export async function transcribe(options: TranscribeOptions): Promise<TranscribeResult> {
  const { audioPath, model, verbose = false } = options
  const config = loadConfig()

  const modelInfo = MODELS[model]
  const modelPath = join(config.modelsDir, modelInfo.file)

  if (!existsSync(modelPath)) {
    console.error(chalk.red(`Model not found: ${modelPath}`))
    console.error(chalk.yellow(`Run: local-whisper to download models`))
    return { text: '', success: false }
  }

  const spinner = ora({
    text: `Transcribing with ${model}...`,
    discardStdin: false,
  }).start()

  try {
    // Set up environment for Metal acceleration
    const env = { ...process.env }
    const metalPath = getWhisperMetalPath()
    if (metalPath && config.metalEnabled) {
      env.GGML_METAL_PATH_RESOURCES = metalPath
    }

    // Run whisper-cli (the whisper-cpp binary)
    const result = spawnSync(
      'whisper-cli',
      ['-m', modelPath, '-f', audioPath, '--no-timestamps', '-l', 'en'],
      {
        env,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
      },
    )

    if (result.error) {
      throw result.error
    }

    if (result.status !== 0) {
      throw new Error(result.stderr || 'Transcription failed')
    }

    // Parse output - whisper-cpp outputs to stdout
    // Filter out lines that start with [ (timestamps/info) or whisper_ (debug)
    const text = result.stdout
      .split('\n')
      .filter((line) => {
        const trimmed = line.trim()
        return trimmed && !trimmed.startsWith('[') && !trimmed.startsWith('whisper_')
      })
      .join(' ')
      .trim()

    if (!text) {
      spinner.warn('No speech detected')
      return { text: '', success: true }
    }

    spinner.succeed('Transcription complete')
    return { text, success: true }
  } catch (error) {
    spinner.fail('Transcription failed')
    if (verbose && error instanceof Error) {
      console.error(chalk.red(error.message))
    }
    return { text: '', success: false }
  }
}
