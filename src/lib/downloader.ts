import { createWriteStream, existsSync, renameSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import chalk from 'chalk'
import ora from 'ora'
import { HUGGINGFACE_BASE_URL, MODELS, type ModelName } from '../constants'
import { loadConfig } from './config'

export function isModelInstalled(modelName: ModelName): boolean {
  const config = loadConfig()
  const modelInfo = MODELS[modelName]
  const modelPath = join(config.modelsDir, modelInfo.file)
  return existsSync(modelPath)
}

export function getInstalledModels(): ModelName[] {
  return (Object.keys(MODELS) as ModelName[]).filter(isModelInstalled)
}

export async function downloadModel(modelName: ModelName): Promise<boolean> {
  const modelInfo = MODELS[modelName]

  const config = loadConfig()
  const modelPath = join(config.modelsDir, modelInfo.file)

  if (existsSync(modelPath)) {
    console.log(chalk.yellow(`Model ${modelName} already downloaded`))
    return true
  }

  const url = `${HUGGINGFACE_BASE_URL}/${modelInfo.file}`
  const spinner = ora(`Downloading ${modelName} (${modelInfo.size})...`).start()

  const tempPath = `${modelPath}.tmp`

  try {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const totalBytes = parseInt(response.headers.get('content-length') || '0', 10)
    let downloadedBytes = 0

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No response body')

    const writeStream = createWriteStream(tempPath)

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      writeStream.write(value)
      downloadedBytes += value.length

      if (totalBytes > 0) {
        const percent = ((downloadedBytes / totalBytes) * 100).toFixed(1)
        const downloaded = (downloadedBytes / 1024 / 1024).toFixed(1)
        const total = (totalBytes / 1024 / 1024).toFixed(1)
        spinner.text = `Downloading ${modelName}: ${percent}% (${downloaded}/${total} MB)`
      }
    }

    writeStream.end()

    // Wait for write to complete
    await new Promise<void>((resolve, reject) => {
      writeStream.on('finish', resolve)
      writeStream.on('error', reject)
    })

    // Rename temp file to final location
    renameSync(tempPath, modelPath)

    spinner.succeed(`Downloaded ${modelName} successfully`)
    return true
  } catch (error) {
    spinner.fail(`Failed to download ${modelName}`)

    // Clean up temp file if exists
    if (existsSync(tempPath)) {
      unlinkSync(tempPath)
    }

    if (error instanceof Error) {
      console.error(chalk.red(error.message))
    }
    return false
  }
}
