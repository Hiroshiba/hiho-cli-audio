import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mock, test } from 'node:test'
import type { execFileText } from './execFileText'

const execute = mock.fn<typeof execFileText>(async () =>
  JSON.stringify({ result: { pane: { pane_id: 'w1:p1' } } })
)
mock.module('./execFileText', { namedExports: { execFileText: execute } })

const require = createRequire(import.meta.url)
const { WslHerdrTransport }: typeof import('./herdrTransport') = require('./herdrTransport')

test('WSLのシェルを介さずにHerdrへ認識結果を1つの引数で渡す', async () => {
  const transport = new WslHerdrTransport({
    wslDistribution: 'Ubuntu',
    wslUser: 'user',
    binaryPath: '/opt/Herdr CLI/herdr'
  })
  const signal = new AbortController().signal
  const pane = await transport.getCurrentPane(signal)
  await transport.run(pane, 'Q&A', signal)
  await transport.run(pane, "don't | 価格$100", signal)

  const args = ['-d', 'Ubuntu', '-u', 'user', '--exec', '/opt/Herdr CLI/herdr', 'pane']
  assert.deepEqual(
    execute.mock.calls.map((call) => call.arguments),
    [
      ['wsl.exe', [...args, 'current'], signal],
      ['wsl.exe', [...args, 'run', 'w1:p1', 'Q&A'], signal],
      ['wsl.exe', [...args, 'run', 'w1:p1', "don't | 価格$100"], signal]
    ]
  )
})
