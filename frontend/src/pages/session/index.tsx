import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { CommandType, TaskResult } from '../../core/types'
import './index.css'
import {
  useBeacon,
  useOperatorSocket,
  useTaskIdMap,
  useTaskResults,
} from '../../core/ws'

interface SessionEntry {
  command: CommandType
  args?: string
  result: TaskResult | null
  taskId: string
}

const COMMANDS: CommandType[] = [
  'shell',
  'sysinfo',
  'proclist',
  'upload',
  'download',
  'screenshot',
  'keylog_start',
  'keylog_stop',
  'persist',
  'sleep',
]

function parseInput(raw: string): { command: CommandType; args?: string } | null {
  const trimmed = raw.trim()
  if (trimmed.length === 0) return null

  const spaceIdx = trimmed.indexOf(' ')
  const cmd = spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx)
  const args = spaceIdx === -1 ? undefined : trimmed.slice(spaceIdx + 1).trim()

  if (!COMMANDS.includes(cmd as CommandType)) return null
  return { command: cmd as CommandType, args: args || undefined }
}

export function Component(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const beacon = useBeacon(id ?? '')
  const { sendTask } = useOperatorSocket()
  const taskResults = useTaskResults()
  const taskIdMap = useTaskIdMap()
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<SessionEntry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [suggestions, setSuggestions] = useState<CommandType[]>([])

  const handleSend = useCallback(
    (command: CommandType, args?: string) => {
      if (!id) return
      const taskId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      setEntries((prev) => [...prev, { command, args, result: null, taskId }])
      sendTask(id, command, args, taskId)
    },
    [id, sendTask]
  )

  useEffect(() => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.result !== null) return entry
        const realId = taskIdMap[entry.taskId]
        if (!realId) return entry
        const match = taskResults.find((result) => result.task_id === realId)
        return match ? { ...entry, result: match } : entry
      })
    )
  }, [taskResults, taskIdMap])

  const handleSubmit = useCallback(() => {
    const parsed = parseInput(input)
    if (!parsed) return
    handleSend(parsed.command, parsed.args)
    setHistory((prev) => [...prev, input])
    setHistoryIdx(-1)
    setInput('')
    setSuggestions([])
  }, [handleSend, input])

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        handleSubmit()
        return
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        if (history.length === 0) return
        const next = Math.min(historyIdx + 1, history.length - 1)
        setHistoryIdx(next)
        setInput(history[history.length - 1 - next])
        return
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        if (historyIdx <= 0) {
          setHistoryIdx(-1)
          setInput('')
          return
        }
        const next = historyIdx - 1
        setHistoryIdx(next)
        setInput(history[history.length - 1 - next])
        return
      }

      if (event.key === 'Tab' && suggestions.length > 0) {
        event.preventDefault()
        setInput(suggestions[0])
        setSuggestions([])
      }
    },
    [handleSubmit, history, historyIdx, suggestions]
  )

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value
      setInput(value)
      setHistoryIdx(-1)

      const command = value.split(' ')[0].toLowerCase()
      if (command.length > 0 && !value.includes(' ')) {
        setSuggestions(COMMANDS.filter((item) => item.startsWith(command) && item !== command))
      } else {
        setSuggestions([])
      }
    },
    []
  )
  
  interface TaskResult {
  output?: string | null;
  error?: string | null;
}

function renderResult(result: TaskResult | null | undefined) {
  if (!result) return <div>Waiting for result...</div>;
  if (result.error) return <pre>{result.error}</pre>;

  const output = result.output || '';

  try {
    const parsed = JSON.parse(output);
    if (parsed.format === 'png' && parsed.content) {
      return (
        <img
          src={`data:image/png;base64,${parsed.content}`}
          width={parsed.width}
          height={parsed.height}
          style={{ maxWidth: '100%', height: 'auto' }}
          alt="Screenshot"
        />
      );
    }
  } catch {
    
  }
 return <pre>{output}</pre>;}

 
  return (
    <main style={{ margin: '0 auto', maxWidth: 960, padding: 24 }}>
      <h1>{beacon?.hostname ?? `Beacon ${id ?? ''}`}</h1>
      {beacon && (
        <p>
          {beacon.username} on {beacon.os} ({beacon.internal_ip})
        </p>
      )}

      <div>
  {entries.map((entry) => (
    <section key={entry.taskId}>
      <div>
        &gt; {entry.command}{entry.args ? ` ${entry.args}` : ''}
      </div>
      {renderResult(entry.result)}
    </section>
  ))}
</div>

      <input
        autoFocus
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder="Enter a command"
        style={{ width: '100%' }}
        value={input}
      />
      {suggestions.length > 0 && <div>Suggestion: {suggestions[0]}</div>}
    </main>
  )
}

