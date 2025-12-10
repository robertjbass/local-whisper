import chalk from 'chalk'
import inquirer from 'inquirer'
import { DEFAULT_MODEL, MODELS, type ModelName } from './constants'
import { ensureConfigDir, saveConfig } from './lib/config'
import { checkDependencies, installDependency } from './lib/dependencies'
import { downloadModel, isModelInstalled } from './lib/downloader'

async function main() {
  console.log(chalk.bold('\n🎤 Local Whisper Installation\n'))

  // Step 1: Check dependencies
  console.log(chalk.blue('Checking dependencies...'))
  const status = checkDependencies()

  // Check Homebrew
  if (!status.homebrew) {
    console.log(chalk.red('Homebrew is not installed.'))
    console.log(chalk.yellow('Install from: https://brew.sh'))
    console.log(
      chalk.cyan(
        'Run: /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
      ),
    )
    process.exit(1)
  }
  console.log(chalk.green('✓ Homebrew installed'))

  // Install whisper-cpp if needed
  if (!status.whisperCpp) {
    const { shouldInstall } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'shouldInstall',
        message: 'whisper-cpp is not installed. Install it now?',
        default: true,
      },
    ])

    if (shouldInstall) {
      const success = await installDependency({
        name: 'whisper-cpp',
        brewPackage: 'whisper-cpp',
      })
      if (!success) process.exit(1)
    } else {
      console.log(chalk.yellow('whisper-cpp is required. Exiting.'))
      process.exit(1)
    }
  } else {
    console.log(chalk.green(`✓ whisper-cpp installed at ${status.whisperPath}`))
  }

  // Install sox if needed
  if (!status.sox) {
    const { shouldInstall } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'shouldInstall',
        message: 'sox (audio recorder) is not installed. Install it now?',
        default: true,
      },
    ])

    if (shouldInstall) {
      const success = await installDependency({
        name: 'sox',
        brewPackage: 'sox',
      })
      if (!success) process.exit(1)
    } else {
      console.log(chalk.yellow('sox is required for recording. Exiting.'))
      process.exit(1)
    }
  } else {
    console.log(chalk.green(`✓ sox installed at ${status.soxPath}`))
  }

  // Step 2: Ensure config directory
  ensureConfigDir()

  // Step 3: Select and download model
  const modelChoices = Object.entries(MODELS).map(([name, info]) => ({
    name: `${name} (${info.size}) - ${info.description}`,
    value: name,
    short: name,
  }))

  const { selectedModel } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selectedModel',
      message: 'Select a model to download:',
      choices: modelChoices,
      default: DEFAULT_MODEL,
    },
  ])

  const modelToDownload = selectedModel as ModelName

  // Download model if not already installed
  if (!isModelInstalled(modelToDownload)) {
    const success = await downloadModel(modelToDownload)
    if (!success) process.exit(1)
  } else {
    console.log(chalk.green(`✓ Model ${modelToDownload} already installed`))
  }

  // Step 4: Save configuration
  const updatedStatus = checkDependencies()
  saveConfig({
    defaultModel: modelToDownload,
    whisperPath: updatedStatus.whisperPath,
    soxPath: updatedStatus.soxPath,
    metalEnabled: true,
  })

  // Step 5: Show completion message
  console.log('\n' + chalk.green.bold('✓ Installation complete!'))
  console.log('\n' + chalk.bold('Usage:'))
  console.log(chalk.cyan('  voice              ') + '# Record, transcribe, copy to clipboard')
  console.log(chalk.cyan('  voice -m small.en  ') + '# Use a specific model')
  console.log(chalk.cyan('  voice -t           ') + '# Type result at cursor position')

  console.log(
    '\n' +
      chalk.gray(
        'Tip: Run `pnpm link --global` in this directory to make `voice` available everywhere.',
      ),
  )
}

main().catch((error) => {
  console.error(chalk.red('Installation failed:'), error.message)
  process.exit(1)
})
