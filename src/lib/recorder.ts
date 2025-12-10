import { spawn } from 'node:child_process'
import { existsSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import chalk from 'chalk'

type RecorderResult = {
  audioPath: string
  cleanup: () => void
}

export async function recordAudio(): Promise<RecorderResult> {
  const audioPath = join(tmpdir(), `local-whisper-${Date.now()}.wav`)

  return new Promise((resolve, reject) => {
    console.log(chalk.cyan('Recording... Press Ctrl+C to stop'))

    // Record 16-bit WAV at 16kHz mono (required by whisper-cpp)
    const recProcess = spawn(
      'rec',
      [
        '-q', // Quiet mode
        '-c',
        '1', // Mono
        '-r',
        '16000', // 16kHz sample rate
        '-b',
        '16', // 16-bit
        audioPath,
      ],
      {
        stdio: ['inherit', 'pipe', 'pipe'],
      },
    )

    let stopped = false

    function stopRecording() {
      if (stopped) return
      stopped = true

      // Send SIGINT to stop gracefully
      recProcess.kill('SIGINT')
    }

    // Handle Ctrl+C
    process.on('SIGINT', stopRecording)

    recProcess.on('close', () => {
      process.removeListener('SIGINT', stopRecording)

      if (!existsSync(audioPath)) {
        reject(new Error('Recording failed: no audio file created'))
        return
      }

      resolve({
        audioPath,
        cleanup: () => {
          if (existsSync(audioPath)) {
            unlinkSync(audioPath)
          }
        },
      })
    })

    recProcess.on('error', (error) => {
      process.removeListener('SIGINT', stopRecording)
      reject(new Error(`Recording failed: ${error.message}`))
    })
  })
}
