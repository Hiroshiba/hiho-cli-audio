/** 録音結果の表示用出力先 */
export type RecordingTargetSummary =
  | { kind: 'pending' }
  | { kind: 'clipboard' }
  | { kind: 'herdr'; paneId: string }

/** 処理段階ごとの文字起こしジョブ件数 */
export type ProcessingJobCounts = {
  transcribing: number
  sending: number
  saving: number
}

/** 状態ウィンドウ表示状態 */
export type StatusWindowState =
  | { kind: 'idle'; processingJobCount: number }
  | {
      kind: 'recording'
      recordingStartedAt: string
      processingJobCount: number
      target: RecordingTargetSummary
      inputWarning: boolean
    }
  | { kind: 'processing'; jobCounts: ProcessingJobCounts }
  | { kind: 'completed'; message: string; processingJobCount: number }
  | { kind: 'failed'; message: string; processingJobCount: number }
