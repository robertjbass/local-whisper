#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectRoot = join(__dirname, '..')
const tsxPath = join(projectRoot, 'node_modules', '.bin', 'tsx')
const scriptPath = join(projectRoot, 'src', 'voice.ts')

const result = spawnSync(tsxPath, [scriptPath, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: projectRoot,
})

process.exit(result.status ?? 0)
