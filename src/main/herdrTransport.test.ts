import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { beforeEach, mock, test } from 'node:test'
import type { execFileText } from './execFileText'

const execute = mock.fn<typeof execFileText>(async () =>
  JSON.stringify({ result: { pane: { pane_id: 'w1:p1' } } })
)
mock.module('./execFileText', { namedExports: { execFileText: execute } })

const require = createRequire(import.meta.url)
const {
  LocalHerdrTransport,
  WslHerdrTransport
}: typeof import('./herdrTransport') = require('./herdrTransport')

beforeEach(() => execute.mock.resetCalls())

test('WSLのシェルを介さずにHerdrのペインを取得して認識結果を送る', async () => {
  const transport = new WslHerdrTransport({
    wslDistribution: 'Ubuntu',
    wslUser: 'user',
    binaryPath: '/opt/Herdr CLI/herdr'
  })
  const signal = new AbortController().signal
  const pane = await transport.getCurrentPane(signal)
  await transport.run(pane, 'Q&A', signal)
  await transport.run(pane, "don't | 価格$100", signal)
  await transport.run(pane, '--session', signal)

  const args = ['-d', 'Ubuntu', '-u', 'user', '--exec', '/opt/Herdr CLI/herdr', 'pane']
  assert.deepEqual(
    execute.mock.calls.map((call) => call.arguments),
    [
      ['wsl.exe', [...args, 'current'], signal],
      ['wsl.exe', [...args, 'run', 'w1:p1', 'Q&A'], signal],
      ['wsl.exe', [...args, 'run', 'w1:p1', "don't | 価格$100"], signal],
      ['wsl.exe', [...args, 'send-keys', 'w1:p1', ...'--session', 'Enter'], signal]
    ]
  )
})

test('Herdrの起動オプションとして解釈される認識結果だけをキー入力で送る', async () => {
  const binaryPath = '/usr/local/bin/herdr'
  const transport = new LocalHerdrTransport({ binaryPath })
  const pane = { paneId: 'w1:p1' }
  const signal = new AbortController().signal
  await transport.run(pane, '--remote', signal)
  await transport.run(pane, '--remote-keybindings=local', signal)
  await transport.run(pane, '--session=Q&A です', signal)
  await transport.run(pane, '--remote というオプション', signal)

  const args = ['pane', 'send-keys', 'w1:p1']
  assert.deepEqual(
    execute.mock.calls.map((call) => call.arguments),
    [
      [binaryPath, [...args, ...'--remote', 'Enter'], signal],
      [binaryPath, [...args, ...'--remote-keybindings=local', 'Enter'], signal],
      [binaryPath, [...args, ...'--session=Q&A', 'Space', 'で', 'す', 'Enter'], signal],
      [binaryPath, ['pane', 'run', 'w1:p1', '--remote というオプション'], signal]
    ]
  )
})
