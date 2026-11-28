import { z } from 'zod/v4'

export const CommandTypes = [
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
] as const

export type CommandType = (typeof CommandTypes)[number]

export const BeaconRecord = z.object({
  id: z.string(),
  hostname: z.string(),
  os: z.string(),
  username: z.string(),
  pid: z.number(),
  internal_ip: z.string(),
  arch: z.string(),
  first_seen: z.string(),
  last_seen: z.string(),
  active: z.boolean().optional(),
})
export type BeaconRecord = z.infer<typeof BeaconRecord>

export const TaskResult = z.object({
  id: z.string(),
  task_id: z.string(),
  output: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  created_at: z.string(),
})
export type TaskResult = z.infer<typeof TaskResult>

const WsBeaconList = z.object({
  type: z.literal('beacon_list'),
  payload: z.array(BeaconRecord),
})
const WsBeaconConnected = z.object({
  type: z.literal('beacon_connected'),
  payload: BeaconRecord,
})
const WsBeaconDisconnected = z.object({
  type: z.literal('beacon_disconnected'),
  payload: z.object({ id: z.string() }),
})
const WsHeartbeat = z.object({
  type: z.literal('heartbeat'),
  payload: z.object({ id: z.string() }),
})
const WsTaskResult = z.object({
  type: z.literal('task_result'),
  payload: TaskResult,
})
const WsTaskSubmitted = z.object({
  type: z.literal('task_submitted'),
  payload: z.object({
    local_id: z.string().nullable(),
    task_id: z.string(),
  }),
})

export const WsServerMessage = z.discriminatedUnion('type', [
  WsBeaconList,
  WsBeaconConnected,
  WsBeaconDisconnected,
  WsHeartbeat,
  WsTaskResult,
  WsTaskSubmitted,
])
export type WsServerMessage = z.infer<typeof WsServerMessage>

export function parseServerMessage(raw: string): WsServerMessage | null {
  try {
    const result = WsServerMessage.safeParse(JSON.parse(raw))
    return result.success ? result.data : null
  } catch {
    return null
  }
}