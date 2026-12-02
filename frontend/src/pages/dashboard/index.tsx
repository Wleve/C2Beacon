import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './index.css'
import {
  useBeacons,
  useIsConnected,
  useOperatorSocket,
} from '../../core/ws'

function formatRelativeTime(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 5) return 'just now'
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function isOnline(lastSeen: string): boolean {
  return Date.now() - new Date(lastSeen).getTime() < 30_000
}

export function Component(): React.ReactElement {
  useOperatorSocket()
  const beacons = useBeacons()
  const connected = useIsConnected()
  const navigate = useNavigate()
  const [, setTick] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <main style={{ margin: '0 auto', maxWidth: 960, padding: 24 }}>
      <header style={{ alignItems: 'center', display: 'flex', justifyContent: 'space-between' }}>
        <h1>C2 Beacon</h1>
        <span>{connected ? 'Connected' : 'Disconnected'}</span>
      </header>

      {beacons.length === 0 ? (
        <p>No beacons connected.</p>
      ) : (
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Hostname</th>
              <th style={{ textAlign: 'left' }}>User</th>
              <th style={{ textAlign: 'left' }}>OS</th>
              <th style={{ textAlign: 'left' }}>IP</th>
              <th style={{ textAlign: 'left' }}>Last seen</th>
            </tr>
          </thead>
          <tbody>
            {beacons.map((beacon) => (
              <tr
                key={beacon.id}
                onClick={() => navigate(`/session/${beacon.id}`)}
                style={{ cursor: 'pointer' }}
              >
                <td>{beacon.hostname}</td>
                <td>{beacon.username}</td>
                <td>{beacon.os}</td>
                <td>{beacon.internal_ip}</td>
                <td>
                  {isOnline(beacon.last_seen) ? 'Online' : formatRelativeTime(beacon.last_seen)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}

  