import { useState, useEffect, useRef } from 'react'
import Globe from './Globe'
import { createPlayStream } from './rpc'
import { geocode } from './geo'
import './App.css'

function App() {
  const [plays, setPlays] = useState([])
  const [feed, setFeed] = useState([])
  const [status, setStatus] = useState(null)
  const [totalPlays, setTotalPlays] = useState(0)
  const feedRef = useRef([])

  useEffect(() => {
    const stop = createPlayStream(
      (newPlays) => {
        const geoPlays = newPlays.map(p => {
          const [lat, lng] = geocode(p.city, p.region, p.country)
          return { ...p, lat, lng, id: Math.random().toString(36).slice(2) }
        })
        setPlays(geoPlays)
        setTotalPlays(prev => prev + geoPlays.length)

        const feedItems = geoPlays.map(p => ({
          id: p.id,
          city: p.city,
          region: p.region,
          country: p.country,
          trackId: p.trackId,
          timestamp: p.timestamp,
        }))
        feedRef.current = [...feedItems, ...feedRef.current].slice(0, 40)
        setFeed([...feedRef.current])
      },
      (s) => setStatus(s)
    )
    return stop
  }, [])

  const formatTime = (ts) => {
    if (!ts) return ''
    const d = new Date(ts)
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  return (
    <div className="app">
      <header>
        <div className="title-row">
          <h1>playglobe<sup className="tm">™</sup></h1>
          <span className="status-badge">
            <span className="live-dot" />
            LIVE
          </span>
        </div>
        <p className="subtitle">
          <span className="prompt">$</span> streaming plays from <a href="https://openaudio.org" target="_blank" rel="noopener">open audio protocol</a> rpc
        </p>
      </header>

      <div className="main">
        <Globe plays={plays} />

        <div className="sidebar">
          <div className="stats">
            {status && (
              <>
                <div className="stat">
                  <span className="stat-label">BLOCK_HEIGHT</span>
                  <span className="stat-value">{status.height.toLocaleString()}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">TOTAL_TX</span>
                  <span className="stat-value">{status.totalTx.toLocaleString()}</span>
                </div>
              </>
            )}
            <div className="stat highlight">
              <span className="stat-label">PLAYS_CAPTURED</span>
              <span className="stat-value">{totalPlays.toLocaleString()}</span>
            </div>
          </div>

          <div className="feed">
            <h3><span className="prompt">{'>'}</span> live_feed</h3>
            <div className="feed-list">
              {feed.map((item) => (
                <div key={item.id} className="feed-item">
                  <span className="feed-time">{formatTime(item.timestamp)}</span>
                  <span className="feed-location">
                    {[item.city, item.country].filter(Boolean).join(', ') || '??'}
                  </span>
                  <span className="feed-track">#{item.trackId}</span>
                </div>
              ))}
              {feed.length === 0 && (
                <div className="feed-empty">
                  <span className="cursor-blink">_</span> scanning blocks...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
