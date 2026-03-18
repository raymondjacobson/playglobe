const RPC_URL = '/rpc'

async function rpcCall(method, params = {}) {
  const query = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    query.set(k, v)
  }
  const qs = query.toString()
  const url = `${RPC_URL}/${method}${qs ? '?' + qs : ''}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`RPC ${method} failed: ${res.status}`)
  return res.json()
}

export async function getStatus() {
  return rpcCall('GetStatus')
}

export async function getBlock(height) {
  return rpcCall('GetBlock', { height: String(height) })
}

// Extract play transactions from a block
export function extractPlays(block) {
  if (!block?.transactions) return []
  const plays = []
  for (const tx of block.transactions) {
    const inner = tx?.transaction
    if (inner?.plays?.plays) {
      for (const play of inner.plays.plays) {
        plays.push({
          userId: play.userId,
          trackId: play.trackId,
          timestamp: play.timestamp,
          city: play.city || '',
          region: play.region || '',
          country: play.country || '',
        })
      }
    }
  }
  return plays
}

// Poll for new blocks and yield plays
export function createPlayStream(onPlays, onStatus) {
  let running = true
  let lastHeight = 0

  async function poll() {
    while (running) {
      try {
        const status = await getStatus()
        const currentHeight = parseInt(status.chainInfo.currentHeight, 10)

        if (onStatus) {
          onStatus({
            height: currentHeight,
            chainId: status.chainInfo.chainId,
            totalTx: parseInt(status.chainInfo.totalTxCount, 10),
          })
        }

        if (lastHeight === 0) {
          lastHeight = currentHeight - 30
        }

        // Catch up to current height, scanning for plays
        const batchSize = Math.min(currentHeight - lastHeight, 10)
        if (batchSize > 0) {
          const allPlays = []
          const promises = []
          for (let i = 1; i <= batchSize; i++) {
            const h = lastHeight + i
            promises.push(
              getBlock(h).then(data => {
                const plays = extractPlays(data.block)
                if (plays.length > 0) allPlays.push(...plays)
              }).catch(() => {})
            )
          }
          await Promise.all(promises)
          lastHeight += batchSize

          if (allPlays.length > 0) {
            onPlays(allPlays)
          }
        }
      } catch (err) {
        console.warn('RPC poll error:', err.message)
      }
      await new Promise(r => setTimeout(r, 1500))
    }
  }

  poll()
  return () => { running = false }
}
