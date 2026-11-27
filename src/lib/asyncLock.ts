/**
 * Serializes async work so only one task runs at a time (FIFO).
 * Used for single-flight model inference across loop, snapshot, and challenge.
 */
export function createAsyncLock() {
  let tail: Promise<void> = Promise.resolve()

  function run<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task, task)
    tail = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }

  return { run }
}
