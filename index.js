import { hostname } from 'node:os'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'

export const inject = ['webServer', 'connection']

const execute = promisify(execFile)
const ROUTE = '/ext/gpu-monitor/snapshot'
const QUERY = 'index,name,uuid,driver_version,pstate,temperature.gpu,utilization.gpu,utilization.memory,memory.used,memory.total,power.draw,power.limit'
const PROCESS_QUERY = 'gpu_uuid,pid,process_name,used_memory'
const TIMEOUT_MS = 4000
const MAX_OUTPUT_BYTES = 1024 * 1024

function text(value) {
  const trimmed = value.trim()
  return trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed.slice(1, -1).replaceAll('""', '"') : trimmed
}

function number(value) {
  const cleaned = text(value)
  if (!cleaned || /N\/?A/i.test(cleaned)) return null
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : null
}

async function run(command, args) {
  return execute(command, args, {
    timeout: TIMEOUT_MS,
    maxBuffer: MAX_OUTPUT_BYTES,
    windowsHide: true,
  })
}

function parseGpus(csv) {
  return csv.split(/\r?\n/).filter((line) => line.trim()).map((line, position) => {
    const fields = line.split(',').map(text)
    if (fields.length !== 12) throw new Error(`Unexpected nvidia-smi row: ${line.slice(0, 200)}`)
    return {
      index: number(fields[0]) ?? position,
      name: fields[1],
      uuid: fields[2],
      driverVersion: fields[3],
      performanceState: fields[4],
      temperatureC: number(fields[5]),
      utilizationPercent: number(fields[6]),
      memoryControllerPercent: number(fields[7]),
      memoryUsedMiB: number(fields[8]),
      memoryTotalMiB: number(fields[9]),
      powerDrawW: number(fields[10]),
      powerLimitW: number(fields[11]),
    }
  })
}

function parseProcesses(csv) {
  return csv.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
    const fields = line.split(',').map(text)
    if (fields.length < 4) throw new Error(`Unexpected nvidia-smi process row: ${line.slice(0, 200)}`)
    const pid = number(fields[1])
    if (!Number.isSafeInteger(pid)) throw new Error(`Unexpected process PID: ${fields[1]}`)
    return {
      gpuUuid: fields[0],
      pid,
      processName: fields.slice(2, -1).join(','),
      memoryUsedMiB: number(fields.at(-1)),
    }
  })
}

function parsePmon(output) {
  const usage = new Map()
  for (const line of output.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const fields = trimmed.split(/\s+/)
    const gpuIndex = number(fields[0])
    const pid = number(fields[1])
    if (!Number.isSafeInteger(gpuIndex) || !Number.isSafeInteger(pid)) continue
    usage.set(`${gpuIndex}:${pid}`, {
      smUtilizationPercent: number(fields[3]),
      memoryControllerPercent: number(fields[4]),
    })
  }
  return usage
}

function parseUsers(output) {
  const users = new Map()
  for (const line of output.split(/\r?\n/)) {
    const match = line.trim().match(/^(\d+)\s+(\S+)/)
    if (match) users.set(Number(match[1]), match[2])
  }
  return users
}

function aggregateUsers(processes) {
  const users = new Map()
  for (const process of processes) {
    const name = process.user ?? 'unknown'
    if (!users.has(name)) users.set(name, { name, memoryUsedMiB: 0, smUtilizationPercent: null, processes: [] })
    const user = users.get(name)
    user.memoryUsedMiB += process.memoryUsedMiB ?? 0
    if (typeof process.smUtilizationPercent === 'number') user.smUtilizationPercent = (user.smUtilizationPercent ?? 0) + process.smUtilizationPercent
    user.processes.push({
      pid: process.pid,
      processName: process.processName,
      memoryUsedMiB: process.memoryUsedMiB,
      smUtilizationPercent: process.smUtilizationPercent,
    })
  }
  return [...users.values()].map((user) => ({
    ...user,
    processes: user.processes.sort((a, b) => (b.memoryUsedMiB ?? -1) - (a.memoryUsedMiB ?? -1)),
  })).sort((a, b) => b.memoryUsedMiB - a.memoryUsedMiB || (b.smUtilizationPercent ?? -1) - (a.smUtilizationPercent ?? -1) || a.name.localeCompare(b.name))
}

async function sampleGpus() {
  const [gpuOutput, processOutput, pmonOutput, userOutput] = await Promise.all([
    run('nvidia-smi', [`--query-gpu=${QUERY}`, '--format=csv,noheader,nounits']),
    run('nvidia-smi', [`--query-compute-apps=${PROCESS_QUERY}`, '--format=csv,noheader,nounits']),
    run('nvidia-smi', ['pmon', '-c', '1']),
    run('ps', ['-eo', 'pid=,user:32=']),
  ])
  const gpus = parseGpus(gpuOutput.stdout)
  const usersByPid = parseUsers(userOutput.stdout)
  const usageByProcess = parsePmon(pmonOutput.stdout)
  const gpuIndexByUuid = new Map(gpus.map((gpu) => [gpu.uuid, gpu.index]))
  const processes = parseProcesses(processOutput.stdout).map((process) => {
    const gpuIndex = gpuIndexByUuid.get(process.gpuUuid)
    const usage = usageByProcess.get(`${gpuIndex}:${process.pid}`)
    return {
      ...process,
      user: usersByPid.get(process.pid) ?? null,
      smUtilizationPercent: usage?.smUtilizationPercent ?? null,
    }
  })
  return {
    contractVersion: 2,
    sampledAt: new Date().toISOString(),
    hostname: hostname(),
    driverVersion: gpus[0]?.driverVersion ?? null,
    gpus: gpus.map((gpu) => ({ ...gpu, users: aggregateUsers(processes.filter((process) => process.gpuUuid === gpu.uuid)) })),
  }
}

function errorMessage(error) {
  const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : ''
  return (stderr || (error instanceof Error ? error.message : String(error))).slice(0, 600)
}

function respond(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  })
  res.end(body)
}

export function apply(ctx) {
  return ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    handler: async (req, res) => {
      const rejection = ctx.connection.requestRejection({ headers: req.headers })
      if (rejection !== undefined) return respond(res, rejection, { ok: false, error: 'Request rejected' })
      if (req.method !== 'GET') {
        res.setHeader('allow', 'GET')
        return respond(res, 405, { ok: false, error: 'GET required' })
      }
      try {
        return respond(res, 200, { ok: true, value: await sampleGpus() })
      } catch (error) {
        return respond(res, 503, { ok: false, error: errorMessage(error) })
      }
    },
  }), 'gpu-monitor: snapshot route')
}

export const __testing = { aggregateUsers, parseGpus, parseProcesses, parsePmon, parseUsers, sampleGpus }
