import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import { WS_ENDPOINTS } from '@/config'
import type { BeaconRecord, CommandType, TaskResult } from './types'
import { parseServerMessage } from './types'

export function getWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}${WS_ENDPOINTS.OPERATOR}`
}

interface C2State {
  beacons: Record<string, BeaconRecord>
  taskResults: TaskResult[]
  taskIdMap: Record<string, string>
  connected: boolean
}

interface C2Actions {
  setBeacons: (list: BeaconRecord[]) => void
  upsertBeacon: (
    beacon: Omit<BeaconRecord, 'active' | 'first_seen' | 'last_seen'>
  ) => void
  markDisconnected: (id: string) => void
  markHeartbeat: (id: string) => void
  addTaskResult: (result: TaskResult) => void
  mapTaskId: (localId: string, taskId: string) => void
  setConnected: (connected: boolean) => void
  clearResults: () => void
}

export const useBeacons = (): BeaconRecord[] =>
  useC2Store(useShallow((s) => Object.values(s.beacons)))

export const useBeacon = (id: string): BeaconRecord | undefined =>
  useC2Store((s) => s.beacons[id])

export const useTaskResults = (): TaskResult[] => useC2Store((s) => s.taskResults)

export const useTaskIdMap = (): Record<string, string> =>
  useC2Store((s) => s.taskIdMap)

export const useIsConnected = (): boolean => useC2Store((s) => s.connected)


export function useOperatorSocket(): {
  sendTask: (
    beaconId: string,
    command: CommandType,
    args?: string,
    localId?: string
  ) => void
} {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const {
      setBeacons,
      upsertBeacon,
      markDisconnected,
      markHeartbeat,
      addTaskResult,
      mapTaskId,
      setConnected,
    } = useC2Store.getState()

    let attempt = 0

    function connect(): void {
      const ws = new WebSocket(getWsUrl())
      wsRef.current = ws

      ws.onopen = () => {
        attempt = 0
        setConnected(true)
      }

      ws.onmessage = (event) => {
        const message = parseServerMessage(event.data as string)
        if (message === null) return

        switch (message.type) {
          case 'beacon_list':
            setBeacons(message.payload)
            break
          case 'beacon_connected':
            upsertBeacon(message.payload)
            toast.success(`Beacon connected: ${message.payload.hostname}`)
            break
          case 'beacon_disconnected':
            markDisconnected(message.payload.id)
            break
          case 'heartbeat':
            markHeartbeat(message.payload.id)
            break
          case 'task_result':
            addTaskResult(message.payload)
            break
          case 'task_submitted':
            if (message.payload.local_id !== null) {
              mapTaskId(message.payload.local_id, message.payload.task_id)
            }
            break
        }
      }

      ws.onclose = () => {
        setConnected(false)
        const delay = Math.min(1000 * 2 ** attempt, 30000)
        attempt += 1
        reconnectTimer.current = setTimeout(connect, delay)
      }

      ws.onerror = () => {
        ws.close()
      }
    }

    connect()

    return () => {
      if (reconnectTimer.current !== null) {
        clearTimeout(reconnectTimer.current)
      }
      wsRef.current?.close()
    }
  }, [])

  function sendTask(
    beaconId: string,
    command: CommandType,
    args?: string,
    localId?: string
  ): void {
    const ws = wsRef.current
    if (ws === null || ws.readyState !== WebSocket.OPEN) return

    ws.send(
      JSON.stringify({
        type: 'submit_task',
        payload: {
          beacon_id: beaconId,
          command,
          args: args ?? null,
          local_id: localId ?? null,
        },
      })
    )
  }

  return { sendTask }
}

export const useC2Store = create<C2State & C2Actions>()(
  devtools((set) => ({
    beacons: {},
    taskResults: [],
    taskIdMap: {},
    connected: false,
    setBeacons: (list) =>
      set({
        beacons: Object.fromEntries(list.map((beacon) => [beacon.id, beacon]),
        ),
      }),
    upsertBeacon: (beacon) =>
      set((state) => {
        const existing = state.beacons[beacon.id]
        return {
          beacons: {
            ...state.beacons,
            [beacon.id]: {
              ...beacon,
              active: true,
              first_seen: existing?.first_seen ?? new Date().toISOString(),
              last_seen: existing?.last_seen ?? new Date().toISOString(),
            },
          },
        }
      }),
    markDisconnected: (id) =>
      set((state) => ({
        beacons: {
          ...state.beacons,
          [id]: state.beacons[id]
            ? { ...state.beacons[id], active: false }
            : state.beacons[id],
        },
      })),
    markHeartbeat: (id) =>
      set((state) => ({
        beacons: {
          ...state.beacons,
          [id]: state.beacons[id]
            ? { ...state.beacons[id], last_seen: new Date().toISOString(), active: true }
            : state.beacons[id],
        },
      })),
    addTaskResult: (result) =>
      set((state) => ({ taskResults: [...state.taskResults, result] })),
    mapTaskId: (localId, taskId) =>
      set((state) => ({
        taskIdMap: { ...state.taskIdMap, [localId]: taskId },
      })),
    setConnected: (connected) => set({ connected }),
    clearResults: () => set({ taskResults: [] }),
  }))
)