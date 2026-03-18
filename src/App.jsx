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

        // Update feed (keep last 30)
        const feedItems = geoPlays.map(p => ({
          id: p.id,
          city: p.city,
          region: p.region,
          country: p.country,
          trackId: p.trackId,
          timestamp: p.timestamp,
        }))
        feedRef.current = [...feedItems, ...feedRef.current].slice(0, 30)
        setFeed([...feedRef.current])
      },
      (s) => setStatus(s)
    )
    return stop
  }, [])

  return (
    <div className="app">
      <header>
        <h1>playglobe<sup className="tm">™</sup></h1>
        <p className="subtitle">
          live plays on the <a href="https://openaudio.org" target="_blank" rel="noopener">open audio protocol</a>
        </p>
      </header>

      <div className="main">
        <Globe plays={plays} />

        <div className="sidebar">
          <div className="stats">
            {status && (
              <>
                <div className="stat">
                  <span className="stat-value">{status.height.toLocaleString()}</span>
                  <span className="stat-label">block height</span>
                </div>
                <div className="stat">
                  <span className="stat-value">{status.totalTx.toLocaleString()}</span>
                  <span className="stat-label">total transactions</span>
                </div>
              </>
            )}
            <div className="stat">
              <span className="stat-value">
                <span className="live-dot" />
                {totalPlays.toLocaleString()}
              </span>
              <span className="stat-label">plays captured</span>
            </div>
          </div>

          <div className="feed">
            <h3>live feed</h3>
            <div className="feed-list">
              {feed.map((item) => (
                <div key={item.id} className="feed-item">
                  <span className="feed-location">
                    {[item.city, item.region, item.country].filter(Boolean).join(', ') || 'Unknown'}
                  </span>
                  <span className="feed-track">track {item.trackId}</span>
                </div>
              ))}
              {feed.length === 0 && (
                <div className="feed-empty">scanning blocks for plays...</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
