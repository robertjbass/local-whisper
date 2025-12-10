import { execSync, spawnSync } from 'node:child_process'
import readline from 'node:readline'
import { Command } from 'commander'
import chalk from 'chalk'
import { MODELS, type ModelName } from './constants'
import { loadConfig } from './lib/config'
import { checkDependencies } from './lib/dependencies'
import { isModelInstalled } from './lib/downloader'
import { recordAudio } from './lib/recorder'
import { transcribe } from './lib/transcriber'

function typeText(text: string): void {
  const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  spawnSync('osascript', ['-e', `tell application "System Events" to keystroke "${escaped}"`])
}

async function recordAndTranscribe(options: {
  model: ModelName
  verbose?: boolean
  type?: boolean
}): Promise<void> {
  // Record audio
  let audioResult
  try {
    audioResult = await recordAudio()
  } catch (error) {
    console.error(chalk.red('Recording failed'))
    if (error instanceof Error) {
      console.error(chalk.red(error.message))
    }
    return
  }

  // Transcribe
  try {
    const result = await transcribe({
      audioPath: audioResult.audioPath,
      model: options.model,
      verbose: options.verbose,
    })

    audioResult.cleanup()

    if (!result.success || !result.text) {
      return
    }

    if (options.type) {
      console.log(chalk.cyan('Click where you want the text...'))
      await new Promise((resolve) => setTimeout(resolve, 2000))
      typeText(result.text)
    } else {
      execSync('pbcopy', { input: result.text })
      console.log(chalk.green('Copied to clipboard'))
    }
  } catch (error) {
    audioResult.cleanup()
    throw error
  }
}

function waitForEnter(): Promise<void> {
  return new Promise((resolve) => {
    try {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      })

      rl.on('error', () => {
        // stdin may be in a bad state after Ctrl+C during recording
        process.exit(0)
      })

      rl.question(chalk.gray('Press Enter to record again or Ctrl+C to quit... '), () => {
        rl.close()
        resolve()
      })
    } catch {
      // If readline fails, just exit cleanly
      process.exit(0)
    }
  })
}

const program = new Command()

program
  .name('voice')
  .description('Record audio and transcribe to text using whisper-cpp')
  .version('0.1.0')
  .option('-m, --model <name>', `Model to use (${Object.keys(MODELS).join(', ')})`)
  .option('-v, --verbose', 'Show detailed output')
  .option('-t, --type', 'Type the result at cursor position (simulates keystrokes)')
  .action(async (options: { model?: string; verbose?: boolean; type?: boolean }) => {
    // Check dependencies
    const status = checkDependencies()

    if (!status.whisperCpp) {
      console.error(chalk.red('whisper-cpp is not installed.'))
      console.error(chalk.yellow('Run: local-whisper'))
      process.exit(1)
    }

    if (!status.sox) {
      console.error(chalk.red('sox is not installed.'))
      console.error(chalk.yellow('Run: brew install sox'))
      process.exit(1)
    }

    // Determine model
    const config = loadConfig()
    const modelName = options.model || config.defaultModel

    if (!(modelName in MODELS)) {
      console.error(chalk.red(`Unknown model: ${modelName}`))
      console.log(`Available: ${Object.keys(MODELS).join(', ')}`)
      process.exit(1)
    }

    const model = modelName as ModelName

    if (!isModelInstalled(model)) {
      console.error(chalk.red(`Model ${model} is not downloaded.`))
      console.error(chalk.yellow(`Run: local-whisper`))
      process.exit(1)
    }

    // Main loop
    while (true) {
      await recordAndTranscribe({
        model,
        verbose: options.verbose,
        type: options.type,
      })

      // Exit after typing mode (one-shot)
      if (options.type) {
        process.exit(0)
      }

      await waitForEnter()
    }
  })

program.parse()
