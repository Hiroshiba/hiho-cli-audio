import { z } from 'zod'
import type { HerdrMacosConfig, HerdrPane, HerdrTransport, HerdrWindowsConfig } from './types'
import { execFileText } from './execFileText'

const CurrentPaneResponseSchema = z
  .object({
    result: z
      .object({
        pane: z
          .object({
            pane_id: z.string().trim().min(1, 'HerdrのペインIDが空です')
          })
          .passthrough()
      })
      .passthrough()
  })
  .passthrough()

async function parseCurrentPane(stdout: string): Promise<HerdrPane> {
  const response = CurrentPaneResponseSchema.parse(JSON.parse(stdout))
  return { paneId: response.result.pane.pane_id }
}

function createRunArguments(pane: HerdrPane, text: string): string[] {
  // Herdrはpane runの本文でも起動オプションを解釈し、区切りの -- は本文に含める。
  if (/^--(?:session|remote|remote-keybindings)(?:=|$)/.test(text)) {
    const keys = Array.from(text, (character) => (character === ' ' ? 'Space' : character))
    return ['pane', 'send-keys', pane.paneId, ...keys, 'Enter']
  }

  return ['pane', 'run', pane.paneId, text]
}

/** ローカルのHerdr CLIへ接続するtransport */
export class LocalHerdrTransport implements HerdrTransport {
  private readonly config: HerdrMacosConfig

  constructor(config: HerdrMacosConfig) {
    this.config = config
  }

  /** 現在のHerdrペインを取得 */
  async getCurrentPane(signal: AbortSignal): Promise<HerdrPane> {
    const stdout = await execFileText(this.config.binaryPath, ['pane', 'current'], signal)
    return parseCurrentPane(stdout)
  }

  /** 指定したHerdrペインで文字列を実行 */
  async run(pane: HerdrPane, text: string, signal: AbortSignal): Promise<void> {
    await execFileText(this.config.binaryPath, createRunArguments(pane, text), signal)
  }
}

/** WSL経由でHerdr CLIへ接続するtransport */
export class WslHerdrTransport implements HerdrTransport {
  private readonly config: HerdrWindowsConfig

  constructor(config: HerdrWindowsConfig) {
    this.config = config
  }

  /** 現在のHerdrペインを取得 */
  async getCurrentPane(signal: AbortSignal): Promise<HerdrPane> {
    const stdout = await execFileText('wsl.exe', this.createArguments(['pane', 'current']), signal)
    return parseCurrentPane(stdout)
  }

  /** 指定したHerdrペインで文字列を実行 */
  async run(pane: HerdrPane, text: string, signal: AbortSignal): Promise<void> {
    await execFileText('wsl.exe', this.createArguments(createRunArguments(pane, text)), signal)
  }

  private createArguments(commandArguments: readonly string[]): string[] {
    return [
      '-d',
      this.config.wslDistribution,
      '-u',
      this.config.wslUser,
      '--exec',
      this.config.binaryPath,
      ...commandArguments
    ]
  }
}
