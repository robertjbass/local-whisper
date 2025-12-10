import { execSync } from 'node:child_process'
import chalk from 'chalk'
import ora from 'ora'

export type DependencyStatus = {
  homebrew: boolean
  whisperCpp: boolean
  sox: boolean
  whisperPath: string | null
  soxPath: string | null
}

export function checkDependencies(): DependencyStatus {
  const status: DependencyStatus = {
    homebrew: false,
    whisperCpp: false,
    sox: false,
    whisperPath: null,
    soxPath: null,
  }

  // Check Homebrew
  try {
    execSync('which brew', { stdio: 'pipe' })
    status.homebrew = true
  } catch {
    status.homebrew = false
  }

  // Check whisper-cpp (binary is called whisper-cli)
  try {
    const result = execSync('which whisper-cli', {
      stdio: 'pipe',
      encoding: 'utf-8',
    }).trim()
    status.whisperCpp = true
    status.whisperPath = result
  } catch {
    status.whisperCpp = false
  }

  // Check sox (rec command)
  try {
    const result = execSync('which rec', {
      stdio: 'pipe',
      encoding: 'utf-8',
    }).trim()
    status.sox = true
    status.soxPath = result
  } catch {
    status.sox = false
  }

  return status
}

export async function installDependency(options: {
  name: string
  brewPackage: string
}): Promise<boolean> {
  const { name, brewPackage } = options
  const spinner = ora(`Installing ${name}...`).start()

  try {
    execSync(`brew install ${brewPackage}`, { stdio: 'pipe' })
    spinner.succeed(`${name} installed successfully`)
    return true
  } catch (error) {
    spinner.fail(`Failed to install ${name}`)
    console.error(chalk.red(`Run manually: brew install ${brewPackage}`))
    return false
  }
}

export function getWhisperMetalPath(): string | null {
  try {
    const prefix = execSync('brew --prefix whisper-cpp', {
      stdio: 'pipe',
      encoding: 'utf-8',
    }).trim()
    return `${prefix}/share/whisper-cpp`
  } catch {
    return null
  }
}
