window.__ModuleLoader__.load({
  id: '@local/dsh-gpu-monitor',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React
    const NS = 'gpu-monitor'
    const ROUTE = '/ext/gpu-monitor/snapshot'
    const POLL_MS = 5000
    const MEMORY_TIERS = [
      { level: 'low', label: 'memoryLow', range: '< 2 GiB' },
      { level: 'moderate', label: 'memoryModerate', range: '2–< 8 GiB' },
      { level: 'high', label: 'memoryHigh', range: '8–< 16 GiB' },
      { level: 'extreme', label: 'memoryExtreme', range: '≥ 16 GiB' },
    ]

    const dictionaries = {
      zh: {
        panel: 'GPU 监控',
        title: 'GPU 监控',
        description: '实时查看当前服务器的 NVIDIA GPU 利用率、显存、温度和功耗。',
        refresh: '刷新',
        refreshing: '刷新中…',
        autoRefresh: '每 5 秒自动刷新',
        server: '服务器',
        driver: '驱动',
        gpuCount: 'GPU 数量',
        gpuUnit: '张 GPU',
        averageUtilization: '平均利用率',
        totalMemory: '显存占用',
        totalPower: '总功耗',
        gpuUtilization: 'GPU 利用率',
        memory: '显存',
        temperature: '温度',
        power: '功耗',
        memoryController: '显存控制器',
        updatedAt: '更新于',
        loadError: 'GPU 数据读取失败',
        staleData: '当前显示上一次成功采集的数据。',
        noGpus: '未检测到 NVIDIA GPU。',
        loading: '正在读取 GPU 数据…',
        source: '数据来源：nvidia-smi · 仅监控运行 Harness 的当前服务器',
        availability: '可用度',
        availabilityFormula: '可用度 = 100% − max(GPU 利用率, 显存占用率)',
        available: '空闲',
        limited: '部分可用',
        busy: '繁忙',
        unavailable: '暂无数据',
        viewUsers: '查看用户',
        gpuDetails: 'GPU 详情',
        backToOverview: '返回总览',
        userUsage: '用户占用',
        userUnit: '个用户',
        processUnit: '个进程',
        sortByMemory: '按显存绝对占用（MiB）从高到低排序；SM 利用率为同一用户各进程之和。',
        memoryColor: '显存颜色',
        memoryLow: '低',
        memoryModerate: '中',
        memoryHigh: '高',
        memoryExtreme: '极高',
        smUtilization: 'SM 利用率',
        smAggregated: '同一用户所有进程的 SM 采样之和',
        absoluteMemory: '绝对显存',
        cardMemoryShare: '占此卡显存',
        processes: '进程',
        unknownUser: '未知用户',
        noUsers: '当前没有 nvidia-smi 报告的计算进程。',
        processSource: '用户显存来自 compute-apps；SM 利用率来自 pmon 的单次采样。',
        gpuUnavailable: '此 GPU 已不在最新采样中。',
      },
      en: {
        panel: 'GPU monitor',
        title: 'GPU monitor',
        description: 'Live NVIDIA GPU utilization, memory, temperature, and power for this server.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        autoRefresh: 'Refreshes every 5 seconds',
        server: 'Server',
        driver: 'Driver',
        gpuCount: 'GPU count',
        gpuUnit: 'GPUs',
        averageUtilization: 'Average utilization',
        totalMemory: 'Memory used',
        totalPower: 'Total power',
        gpuUtilization: 'GPU utilization',
        memory: 'Memory',
        temperature: 'Temperature',
        power: 'Power',
        memoryController: 'Memory controller',
        updatedAt: 'Updated at',
        loadError: 'Could not read GPU data',
        staleData: 'Showing the last successful sample.',
        noGpus: 'No NVIDIA GPU was detected.',
        loading: 'Reading GPU data…',
        source: 'Source: nvidia-smi · Monitors only the server running Harness',
        availability: 'Availability',
        availabilityFormula: 'Availability = 100% − max(GPU utilization, memory usage)',
        available: 'Available',
        limited: 'Limited',
        busy: 'Busy',
        unavailable: 'No data',
        viewUsers: 'View users',
        gpuDetails: 'GPU details',
        backToOverview: 'Back to overview',
        userUsage: 'User usage',
        userUnit: 'users',
        processUnit: 'processes',
        sortByMemory: 'Sorted by absolute memory usage (MiB), descending. SM utilization is summed across each user’s processes.',
        memoryColor: 'Memory colors',
        memoryLow: 'Low',
        memoryModerate: 'Moderate',
        memoryHigh: 'High',
        memoryExtreme: 'Extreme',
        smUtilization: 'SM utilization',
        smAggregated: 'Sum of SM samples across this user’s processes',
        absoluteMemory: 'Absolute memory',
        cardMemoryShare: 'Share of this GPU',
        processes: 'Processes',
        unknownUser: 'Unknown user',
        noUsers: 'No compute processes are currently reported by nvidia-smi.',
        processSource: 'User memory comes from compute-apps; SM utilization comes from one pmon sample.',
        gpuUnavailable: 'This GPU is not present in the latest sample.',
      },
    }

    const CSS = `
      .gpu-monitor{box-sizing:border-box;height:100%;overflow:auto;padding:28px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit}
      .gpu-monitor *{box-sizing:border-box}
      .gpu-monitor-inner{max-width:1280px;margin:0 auto;display:flex;flex-direction:column;gap:18px}
      .gpu-monitor-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
      .gpu-monitor-heading{min-width:0}
      .gpu-monitor-title{margin:0;font-size:24px;line-height:1.3;font-weight:650}
      .gpu-monitor-description{margin:7px 0 0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.6}
      .gpu-monitor-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}
      .gpu-monitor-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none}
      .gpu-monitor-refresh,.gpu-monitor-back{border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}
      .gpu-monitor-refresh{flex:none}
      .gpu-monitor-refresh:hover:not(:disabled),.gpu-monitor-back:hover{background:var(--dsw-alias-bg-layer-2)}
      .gpu-monitor-refresh:focus-visible,.gpu-monitor-back:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
      .gpu-monitor-refresh:disabled{opacity:.55;cursor:default}
      .gpu-monitor-error{padding:11px 13px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);font-size:13px;line-height:1.55;overflow-wrap:anywhere}
      .gpu-monitor-error-detail{margin-top:3px;color:var(--dsw-alias-label-secondary)}
      .gpu-monitor-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
      .gpu-monitor-summary-card,.gpu-monitor-card{min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
      .gpu-monitor-summary-card{padding:15px 16px}
      .gpu-monitor-summary-label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.4}
      .gpu-monitor-summary-value{margin-top:7px;font-size:22px;line-height:1.25;font-weight:650;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .gpu-monitor-guide{display:flex;flex-direction:column;gap:7px;padding:0 2px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}
      .gpu-monitor-legend{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
      .gpu-monitor-guide-label{color:var(--dsw-alias-label-primary);font-weight:600}
      .gpu-monitor-guide-item{display:inline-flex;align-items:center;gap:6px}
      .gpu-monitor-guide-item::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--gpu-availability-color)}
      .gpu-monitor-formula{font-size:11px}
      .gpu-monitor-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:14px}
      .gpu-monitor-card{padding:16px;border-color:color-mix(in oklab,var(--gpu-availability-color) 38%,var(--dsw-alias-border-l1));background:linear-gradient(to right,color-mix(in oklab,var(--gpu-availability-color) 30%,var(--dsw-alias-bg-layer-1)) 0%,color-mix(in oklab,var(--gpu-availability-color) 16%,var(--dsw-alias-bg-layer-1)) 52%,color-mix(in oklab,var(--gpu-availability-color) 7%,var(--dsw-alias-bg-layer-1)) 100%);cursor:pointer;transition:transform .18s ease,border-color .18s ease}
      .gpu-monitor-card:hover{transform:translateY(-2px);border-color:var(--gpu-availability-color)}
      .gpu-monitor-card:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px}
      .gpu-monitor-availability-high{--gpu-availability-color:var(--dsw-alias-state-success-primary)}
      .gpu-monitor-availability-medium{--gpu-availability-color:var(--dsw-alias-state-warn-primary)}
      .gpu-monitor-availability-low{--gpu-availability-color:var(--dsw-alias-state-error-primary)}
      .gpu-monitor-availability-unknown{--gpu-availability-color:var(--dsw-alias-label-secondary)}
      .gpu-monitor-card-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}
      .gpu-monitor-card-heading{min-width:0}
      .gpu-monitor-card-title{margin:0;font-size:15px;line-height:1.4;font-weight:650}
      .gpu-monitor-card-name{margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.45;overflow-wrap:anywhere}
      .gpu-monitor-card-status{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
      .gpu-monitor-availability{padding:3px 7px;border-radius:6px;background:color-mix(in oklab,var(--gpu-availability-color) 12%,var(--dsw-alias-bg-layer-1));color:var(--gpu-availability-color);font-size:11px;line-height:1.4;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpu-monitor-state{padding:2px 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:1.4}
      .gpu-monitor-card-open{display:flex;justify-content:flex-end;margin-top:13px;color:var(--dsw-alias-label-primary);font-size:12px;font-weight:600}
      .gpu-monitor-meter+.gpu-monitor-meter{margin-top:14px}
      .gpu-monitor-meter-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:7px;font-size:12px;line-height:1.4}
      .gpu-monitor-meter-label{color:var(--dsw-alias-label-secondary)}
      .gpu-monitor-meter-value{font-variant-numeric:tabular-nums;text-align:right}
      .gpu-monitor-track{height:7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
      .gpu-monitor-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .25s ease}
      .gpu-monitor-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1)}
      .gpu-monitor-metric-label{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.4}
      .gpu-monitor-metric-value{margin-top:4px;font-size:13px;line-height:1.45;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .gpu-monitor-empty,.gpu-monitor-loading{padding:36px 20px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);text-align:center;font-size:14px}
      .gpu-monitor-footer{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5}
      .gpu-monitor-detail-hero{min-height:240px;padding:22px;border:1px solid color-mix(in oklab,var(--gpu-availability-color) 42%,var(--dsw-alias-border-l1));border-radius:16px;background:linear-gradient(to bottom,color-mix(in oklab,var(--gpu-availability-color) 36%,var(--dsw-alias-bg-layer-1)) 0%,color-mix(in oklab,var(--gpu-availability-color) 20%,var(--dsw-alias-bg-layer-1)) 52%,color-mix(in oklab,var(--gpu-availability-color) 8%,var(--dsw-alias-bg-layer-1)) 100%);display:flex;flex-direction:column;gap:22px}
      .gpu-monitor-detail-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .gpu-monitor-detail-kicker{color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:600}
      .gpu-monitor-detail-title{margin:5px 0 0;font-size:30px;line-height:1.2;font-weight:650}
      .gpu-monitor-detail-name{margin-top:7px;color:var(--dsw-alias-label-secondary);font-size:14px;overflow-wrap:anywhere}
      .gpu-monitor-detail-availability{display:inline-flex;margin-top:12px}
      .gpu-monitor-detail-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:auto}
      .gpu-monitor-detail-stat{padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1)}
      .gpu-monitor-detail-stat-label{color:var(--dsw-alias-label-secondary);font-size:11px}
      .gpu-monitor-detail-stat-value{margin-top:5px;font-size:16px;font-weight:650;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .gpu-monitor-users{display:flex;flex-direction:column;gap:14px}
      .gpu-monitor-users-header{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .gpu-monitor-users-title{margin:0;font-size:20px;line-height:1.35;font-weight:650}
      .gpu-monitor-users-meta{color:var(--dsw-alias-label-secondary);font-size:12px}
      .gpu-monitor-sort{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55}
      .gpu-monitor-memory-legend{display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:11px}
      .gpu-monitor-memory-legend-item{display:inline-flex;align-items:center;gap:5px}
      .gpu-monitor-memory-legend-item::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--gpu-user-color)}
      .gpu-monitor-memory-low{--gpu-user-color:var(--dsw-alias-state-success-primary)}
      .gpu-monitor-memory-moderate{--gpu-user-color:var(--dsw-alias-brand-primary)}
      .gpu-monitor-memory-high{--gpu-user-color:var(--dsw-alias-state-warn-primary)}
      .gpu-monitor-memory-extreme{--gpu-user-color:var(--dsw-alias-state-error-primary)}
      .gpu-monitor-user-list{display:flex;flex-direction:column;gap:12px}
      .gpu-monitor-user{padding:16px;border:1px solid color-mix(in oklab,var(--gpu-user-color) 40%,var(--dsw-alias-border-l1));border-left:4px solid var(--gpu-user-color);border-radius:12px;background:linear-gradient(to right,color-mix(in oklab,var(--gpu-user-color) 20%,var(--dsw-alias-bg-layer-1)),color-mix(in oklab,var(--gpu-user-color) 6%,var(--dsw-alias-bg-layer-1)))}
      .gpu-monitor-user-header{display:flex;align-items:center;gap:11px}
      .gpu-monitor-rank{flex:none;width:30px;height:30px;display:flex;align-items:center;justify-content:center;border-radius:8px;background:color-mix(in oklab,var(--gpu-user-color) 24%,var(--dsw-alias-bg-layer-1));color:var(--gpu-user-color);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
      .gpu-monitor-user-heading{flex:1;min-width:0}
      .gpu-monitor-user-name{margin:0;font-size:16px;line-height:1.35;font-weight:650;overflow-wrap:anywhere}
      .gpu-monitor-user-process-count{margin-top:3px;color:var(--dsw-alias-label-secondary);font-size:11px}
      .gpu-monitor-user-tier{flex:none;padding:4px 8px;border-radius:6px;background:color-mix(in oklab,var(--gpu-user-color) 14%,var(--dsw-alias-bg-layer-1));color:var(--gpu-user-color);font-size:11px;font-weight:650;white-space:nowrap}
      .gpu-monitor-user-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:15px}
      .gpu-monitor-user-metric{padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
      .gpu-monitor-user-metric-label{color:var(--dsw-alias-label-secondary);font-size:11px}
      .gpu-monitor-user-metric-value{margin-top:4px;font-size:17px;font-weight:650;font-variant-numeric:tabular-nums}
      .gpu-monitor-user-metric-detail{margin-top:3px;color:var(--dsw-alias-label-secondary);font-size:10px;font-variant-numeric:tabular-nums}
      .gpu-monitor-processes{margin-top:14px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:10px}
      .gpu-monitor-processes-title{margin-bottom:7px;color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600}
      .gpu-monitor-process-row{display:grid;grid-template-columns:110px minmax(0,1fr) 100px 80px;gap:10px;align-items:center;padding:6px 0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.45}
      .gpu-monitor-process-row+.gpu-monitor-process-row{border-top:1px solid var(--dsw-alias-border-l1)}
      .gpu-monitor-process-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
      .gpu-monitor-process-number{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
      @media(max-width:900px){.gpu-monitor-summary,.gpu-monitor-detail-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:600px){.gpu-monitor{padding:16px 12px}.gpu-monitor-header{flex-direction:column}.gpu-monitor-refresh{align-self:flex-start}.gpu-monitor-metrics,.gpu-monitor-user-metrics{grid-template-columns:1fr}.gpu-monitor-summary-value{font-size:19px}.gpu-monitor-detail-hero{padding:16px;min-height:220px}.gpu-monitor-detail-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.gpu-monitor-user-header{align-items:flex-start;flex-wrap:wrap}.gpu-monitor-user-tier{margin-left:41px}.gpu-monitor-process-row{grid-template-columns:85px minmax(0,1fr);gap:5px 10px}.gpu-monitor-process-number{text-align:left}}
      @media(prefers-reduced-motion:reduce){.gpu-monitor-fill,.gpu-monitor-card{transition:none}.gpu-monitor-card:hover{transform:none}}
    `

    async function readSnapshot() {
      const response = await fetch(ROUTE, { cache: 'no-store', headers: { accept: 'application/json' } })
      const result = await response.json()
      if (!response.ok || !result.ok) throw new Error(result.error ?? `HTTP ${response.status}`)
      return result.value
    }

    function percent(value) {
      return value === null || value === undefined ? '—' : `${Math.round(value)}%`
    }

    function decimal(value) {
      return value === null || value === undefined ? '—' : value.toFixed(value >= 100 ? 0 : 1)
    }

    function memory(value) {
      return value === null || value === undefined ? '—' : (value / 1024).toFixed(1)
    }

    function memoryPercentOf(gpu) {
      return typeof gpu.memoryUsedMiB === 'number' && typeof gpu.memoryTotalMiB === 'number' && gpu.memoryTotalMiB > 0 ? gpu.memoryUsedMiB / gpu.memoryTotalMiB * 100 : null
    }

    function average(values) {
      const known = values.filter((value) => typeof value === 'number')
      return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null
    }

    function sum(values) {
      return values.reduce((total, value) => total + (typeof value === 'number' ? value : 0), 0)
    }

    function availabilityOf(gpu) {
      const loads = [gpu.utilizationPercent, memoryPercentOf(gpu)].filter((value) => typeof value === 'number')
      if (!loads.length) return { value: null, level: 'unknown', label: 'unavailable' }
      const value = Math.max(0, 100 - Math.max(...loads))
      if (value >= 50) return { value, level: 'high', label: 'available' }
      if (value >= 20) return { value, level: 'medium', label: 'limited' }
      return { value, level: 'low', label: 'busy' }
    }

    function memoryTierOf(memoryMiB) {
      if (memoryMiB < 2048) return MEMORY_TIERS[0]
      if (memoryMiB < 8192) return MEMORY_TIERS[1]
      if (memoryMiB < 16384) return MEMORY_TIERS[2]
      return MEMORY_TIERS[3]
    }

    function sortedUsers(users) {
      return [...(users ?? [])].sort((a, b) => b.memoryUsedMiB - a.memoryUsedMiB || (b.smUtilizationPercent ?? -1) - (a.smUtilizationPercent ?? -1) || a.name.localeCompare(b.name))
    }

    function processName(path) {
      return path.split('/').filter(Boolean).at(-1) || path
    }

    function GpuIcon({ size = 20 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 5, y: 5, width: 14, height: 14, rx: 2, stroke: 'currentColor', strokeWidth: 1.7 }),
        h('path', { d: 'M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3M8 15v-3m4 3V8m4 7v-5', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
      )
    }

    function Meter({ label, value, text }) {
      const normalized = typeof value === 'number' ? Math.max(0, Math.min(100, value)) : 0
      return h('div', { className: 'gpu-monitor-meter' },
        h('div', { className: 'gpu-monitor-meter-head' },
          h('span', { className: 'gpu-monitor-meter-label' }, label),
          h('span', { className: 'gpu-monitor-meter-value' }, text),
        ),
        h('div', {
          className: 'gpu-monitor-track', role: 'progressbar', 'aria-label': label,
          'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuetext': text,
          ...(typeof value === 'number' ? { 'aria-valuenow': Math.round(normalized) } : {}),
        }, h('div', { className: 'gpu-monitor-fill', style: { width: `${normalized}%` } })),
      )
    }

    function SummaryCard({ label, value }) {
      return h('div', { className: 'gpu-monitor-summary-card' },
        h('div', { className: 'gpu-monitor-summary-label' }, label),
        h('div', { className: 'gpu-monitor-summary-value' }, value),
      )
    }

    function AvailabilityGuide({ t }) {
      return h('div', { className: 'gpu-monitor-guide' },
        h('div', { className: 'gpu-monitor-legend' },
          h('span', { className: 'gpu-monitor-guide-label' }, t('availability')),
          h('span', { className: 'gpu-monitor-guide-item gpu-monitor-availability-high' }, `${t('available')} ≥ 50%`),
          h('span', { className: 'gpu-monitor-guide-item gpu-monitor-availability-medium' }, `${t('limited')} 20–49%`),
          h('span', { className: 'gpu-monitor-guide-item gpu-monitor-availability-low' }, `${t('busy')} < 20%`),
        ),
        h('div', { className: 'gpu-monitor-formula' }, t('availabilityFormula')),
      )
    }

    function ErrorNotice({ error, snapshot, t }) {
      if (!error) return null
      return h('div', { className: 'gpu-monitor-error', role: 'alert' },
        h('div', null, `${t('loadError')}: ${error}`),
        snapshot ? h('div', { className: 'gpu-monitor-error-detail' }, t('staleData')) : null,
      )
    }

    function GpuCard({ gpu, t, onSelect }) {
      const memoryPercent = memoryPercentOf(gpu)
      const availability = availabilityOf(gpu)
      const availabilityText = availability.value === null ? t('unavailable') : `${t(availability.label)} ${Math.round(availability.value)}%`
      const open = () => onSelect(gpu.uuid)
      return h('article', {
        className: `gpu-monitor-card gpu-monitor-availability-${availability.level}`,
        'data-gpu-index': gpu.index, 'data-availability': availability.level,
        role: 'button', tabIndex: 0, 'aria-label': `${t('viewUsers')}: GPU ${gpu.index}`, title: t('viewUsers'), onClick: open,
        onKeyDown: (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            open()
          }
        },
      },
      h('header', { className: 'gpu-monitor-card-header' },
        h('div', { className: 'gpu-monitor-card-heading' },
          h('h2', { className: 'gpu-monitor-card-title' }, `GPU ${gpu.index}`),
          h('div', { className: 'gpu-monitor-card-name', title: gpu.uuid }, gpu.name),
        ),
        h('div', { className: 'gpu-monitor-card-status' },
          h('span', { className: 'gpu-monitor-availability', title: t('availabilityFormula') }, availabilityText),
          h('span', { className: 'gpu-monitor-state' }, gpu.performanceState || '—'),
        ),
      ),
      h(Meter, { label: t('gpuUtilization'), value: gpu.utilizationPercent, text: percent(gpu.utilizationPercent) }),
      h(Meter, { label: t('memory'), value: memoryPercent, text: `${memory(gpu.memoryUsedMiB)} / ${memory(gpu.memoryTotalMiB)} GiB` }),
      h('div', { className: 'gpu-monitor-metrics' },
        h('div', null,
          h('div', { className: 'gpu-monitor-metric-label' }, t('temperature')),
          h('div', { className: 'gpu-monitor-metric-value' }, gpu.temperatureC === null ? '—' : `${gpu.temperatureC} °C`),
        ),
        h('div', null,
          h('div', { className: 'gpu-monitor-metric-label' }, t('power')),
          h('div', { className: 'gpu-monitor-metric-value' }, `${decimal(gpu.powerDrawW)} / ${decimal(gpu.powerLimitW)} W`),
        ),
        h('div', null,
          h('div', { className: 'gpu-monitor-metric-label' }, t('memoryController')),
          h('div', { className: 'gpu-monitor-metric-value' }, percent(gpu.memoryControllerPercent)),
        ),
      ),
      h('div', { className: 'gpu-monitor-card-open', 'aria-hidden': true }, `${t('viewUsers')} →`),
      )
    }

    function GpuOverview({ snapshot, error, loading, onRefresh, onSelect, t, updatedAt }) {
      const gpus = snapshot?.gpus ?? []
      const memoryUsed = sum(gpus.map((gpu) => gpu.memoryUsedMiB))
      const memoryTotal = sum(gpus.map((gpu) => gpu.memoryTotalMiB))
      return h('div', { className: 'gpu-monitor-inner' },
        h('header', { className: 'gpu-monitor-header' },
          h('div', { className: 'gpu-monitor-heading' },
            h('h1', { className: 'gpu-monitor-title' }, t('title')),
            h('p', { className: 'gpu-monitor-description' }, t('description')),
            h('div', { className: 'gpu-monitor-meta' },
              h('span', { className: 'gpu-monitor-dot', 'aria-hidden': true }),
              h('span', null, t('autoRefresh')),
              snapshot?.hostname ? h('span', null, `· ${t('server')}: ${snapshot.hostname}`) : null,
              snapshot?.driverVersion ? h('span', null, `· ${t('driver')}: ${snapshot.driverVersion}`) : null,
            ),
          ),
          h('button', { type: 'button', className: 'gpu-monitor-refresh', disabled: loading, onClick: onRefresh }, loading ? t('refreshing') : t('refresh')),
        ),
        h(ErrorNotice, { error, snapshot, t }),
        !snapshot && loading ? h('div', { className: 'gpu-monitor-loading', role: 'status' }, t('loading')) : null,
        snapshot && !gpus.length && !error ? h('div', { className: 'gpu-monitor-empty' }, t('noGpus')) : null,
        gpus.length ? h(React.Fragment, null,
          h('section', { className: 'gpu-monitor-summary', 'aria-label': t('title') },
            h(SummaryCard, { label: t('gpuCount'), value: `${gpus.length} ${t('gpuUnit')}` }),
            h(SummaryCard, { label: t('averageUtilization'), value: percent(average(gpus.map((gpu) => gpu.utilizationPercent))) }),
            h(SummaryCard, { label: t('totalMemory'), value: `${memory(memoryUsed)} / ${memory(memoryTotal)} GiB` }),
            h(SummaryCard, { label: t('totalPower'), value: `${Math.round(sum(gpus.map((gpu) => gpu.powerDrawW)))} W` }),
          ),
          h(AvailabilityGuide, { t }),
          h('section', { className: 'gpu-monitor-grid', 'aria-label': t('gpuCount') }, gpus.map((gpu) => h(GpuCard, { key: gpu.uuid || gpu.index, gpu, t, onSelect }))),
          h('footer', { className: 'gpu-monitor-footer' },
            h('span', null, t('source')),
            h('span', null, `${t('updatedAt')} ${updatedAt}`),
          ),
        ) : null,
      )
    }

    function DetailStat({ label, value }) {
      return h('div', { className: 'gpu-monitor-detail-stat' },
        h('div', { className: 'gpu-monitor-detail-stat-label' }, label),
        h('div', { className: 'gpu-monitor-detail-stat-value' }, value),
      )
    }

    function DetailHero({ gpu, loading, onBack, onRefresh, t }) {
      const availability = availabilityOf(gpu)
      const availabilityText = availability.value === null ? t('unavailable') : `${t(availability.label)} ${Math.round(availability.value)}%`
      return h('section', { className: `gpu-monitor-detail-hero gpu-monitor-availability-${availability.level}`, 'aria-label': `${t('gpuDetails')}: GPU ${gpu.index}` },
        h('div', { className: 'gpu-monitor-detail-toolbar' },
          h('button', { type: 'button', className: 'gpu-monitor-back', onClick: onBack }, `← ${t('backToOverview')}`),
          h('button', { type: 'button', className: 'gpu-monitor-refresh', disabled: loading, onClick: onRefresh }, loading ? t('refreshing') : t('refresh')),
        ),
        h('div', null,
          h('div', { className: 'gpu-monitor-detail-kicker' }, t('gpuDetails')),
          h('h1', { className: 'gpu-monitor-detail-title' }, `GPU ${gpu.index}`),
          h('div', { className: 'gpu-monitor-detail-name', title: gpu.uuid }, gpu.name),
          h('span', { className: 'gpu-monitor-availability gpu-monitor-detail-availability', title: t('availabilityFormula') }, availabilityText),
        ),
        h('div', { className: 'gpu-monitor-detail-stats' },
          h(DetailStat, { label: t('gpuUtilization'), value: percent(gpu.utilizationPercent) }),
          h(DetailStat, { label: t('memory'), value: `${memory(gpu.memoryUsedMiB)} / ${memory(gpu.memoryTotalMiB)} GiB` }),
          h(DetailStat, { label: t('temperature'), value: gpu.temperatureC === null ? '—' : `${gpu.temperatureC} °C` }),
          h(DetailStat, { label: t('power'), value: `${decimal(gpu.powerDrawW)} / ${decimal(gpu.powerLimitW)} W` }),
        ),
      )
    }

    function MemoryLegend({ t }) {
      return h('div', { className: 'gpu-monitor-memory-legend' },
        h('span', null, t('memoryColor')),
        MEMORY_TIERS.map((tier) => h('span', { key: tier.level, className: `gpu-monitor-memory-legend-item gpu-monitor-memory-${tier.level}` }, `${t(tier.label)} ${tier.range}`)),
      )
    }

    function UserMetric({ label, value, detail }) {
      return h('div', { className: 'gpu-monitor-user-metric' },
        h('div', { className: 'gpu-monitor-user-metric-label' }, label),
        h('div', { className: 'gpu-monitor-user-metric-value' }, value),
        detail ? h('div', { className: 'gpu-monitor-user-metric-detail' }, detail) : null,
      )
    }

    function UserRow({ user, rank, gpu, t }) {
      const tier = memoryTierOf(user.memoryUsedMiB)
      const name = user.name === 'unknown' ? t('unknownUser') : user.name
      const memoryShare = gpu.memoryTotalMiB > 0 ? user.memoryUsedMiB / gpu.memoryTotalMiB * 100 : null
      return h('article', { className: `gpu-monitor-user gpu-monitor-memory-${tier.level}`, 'data-user': user.name, 'data-memory-mib': user.memoryUsedMiB },
        h('header', { className: 'gpu-monitor-user-header' },
          h('span', { className: 'gpu-monitor-rank', 'aria-label': `#${rank}` }, rank),
          h('div', { className: 'gpu-monitor-user-heading' },
            h('h3', { className: 'gpu-monitor-user-name' }, name),
            h('div', { className: 'gpu-monitor-user-process-count' }, `${user.processes.length} ${t('processUnit')}`),
          ),
          h('span', { className: 'gpu-monitor-user-tier' }, `${t(tier.label)} · ${tier.range}`),
        ),
        h('div', { className: 'gpu-monitor-user-metrics' },
          h(UserMetric, { label: t('absoluteMemory'), value: `${memory(user.memoryUsedMiB)} GiB`, detail: `${Math.round(user.memoryUsedMiB).toLocaleString()} MiB` }),
          h(UserMetric, { label: t('smUtilization'), value: percent(user.smUtilizationPercent), detail: t('smAggregated') }),
          h(UserMetric, { label: t('cardMemoryShare'), value: percent(memoryShare), detail: `${memory(gpu.memoryTotalMiB)} GiB` }),
        ),
        h('div', { className: 'gpu-monitor-processes' },
          h('div', { className: 'gpu-monitor-processes-title' }, t('processes')),
          user.processes.map((process) => h('div', { className: 'gpu-monitor-process-row', key: process.pid, 'data-pid': process.pid },
            h('span', null, `PID ${process.pid}`),
            h('span', { className: 'gpu-monitor-process-name', title: process.processName }, processName(process.processName)),
            h('span', { className: 'gpu-monitor-process-number' }, `${memory(process.memoryUsedMiB)} GiB`),
            h('span', { className: 'gpu-monitor-process-number' }, `SM ${percent(process.smUtilizationPercent)}`),
          )),
        ),
      )
    }

    function GpuDetail({ gpu, snapshot, error, loading, onBack, onRefresh, t, updatedAt }) {
      const users = sortedUsers(gpu.users)
      const processCount = users.reduce((total, user) => total + user.processes.length, 0)
      return h('div', { className: 'gpu-monitor-inner' },
        h(DetailHero, { gpu, loading, onBack, onRefresh, t }),
        h(ErrorNotice, { error, snapshot, t }),
        h('section', { className: 'gpu-monitor-users', 'aria-label': t('userUsage') },
          h('header', { className: 'gpu-monitor-users-header' },
            h('h2', { className: 'gpu-monitor-users-title' }, t('userUsage')),
            h('span', { className: 'gpu-monitor-users-meta' }, `${users.length} ${t('userUnit')} · ${processCount} ${t('processUnit')}`),
          ),
          h('p', { className: 'gpu-monitor-sort' }, t('sortByMemory')),
          h(MemoryLegend, { t }),
          users.length ? h('div', { className: 'gpu-monitor-user-list' }, users.map((user, index) => h(UserRow, { key: user.name, user, rank: index + 1, gpu, t }))) : h('div', { className: 'gpu-monitor-empty' }, t('noUsers')),
        ),
        h('footer', { className: 'gpu-monitor-footer' },
          h('span', null, t('processSource')),
          h('span', null, `${t('updatedAt')} ${updatedAt}`),
        ),
      )
    }

    function GpuPanel({ t }) {
      const [snapshot, setSnapshot] = useState(null)
      const [error, setError] = useState('')
      const [loading, setLoading] = useState(true)
      const [selectedGpuUuid, setSelectedGpuUuid] = useState(null)
      const busy = useRef(false)
      const mounted = useRef(false)
      const load = useCallback(async () => {
        if (busy.current) return
        busy.current = true
        setLoading(true)
        try {
          const value = await readSnapshot()
          if (!mounted.current) return
          setSnapshot(value)
          setError('')
        } catch (cause) {
          if (mounted.current) setError(cause instanceof Error ? cause.message : String(cause))
        } finally {
          busy.current = false
          if (mounted.current) setLoading(false)
        }
      }, [])
      useEffect(() => {
        mounted.current = true
        void load()
        const timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') void load()
        }, POLL_MS)
        const onVisibility = () => {
          if (document.visibilityState === 'visible') void load()
        }
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          mounted.current = false
          busy.current = false
          window.clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [load])

      const gpus = snapshot?.gpus ?? []
      const selectedGpu = gpus.find((gpu) => gpu.uuid === selectedGpuUuid)
      const updatedAt = snapshot ? new Date(snapshot.sampledAt).toLocaleTimeString([], { hour12: false }) : ''
      const refresh = () => void load()
      const back = () => setSelectedGpuUuid(null)
      return h('main', { className: 'gpu-monitor' },
        h('style', null, CSS),
        selectedGpuUuid === null ? h(GpuOverview, { snapshot, error, loading, onRefresh: refresh, onSelect: setSelectedGpuUuid, t, updatedAt })
          : selectedGpu ? h(GpuDetail, { gpu: selectedGpu, snapshot, error, loading, onBack: back, onRefresh: refresh, t, updatedAt })
            : h('div', { className: 'gpu-monitor-inner' },
              h('button', { type: 'button', className: 'gpu-monitor-back', onClick: back }, `← ${t('backToOverview')}`),
              h('div', { className: 'gpu-monitor-empty', role: 'status' }, t('gpuUnavailable')),
            ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'gpu-monitor: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'gpu-monitor', order: 30, label: () => t('panel'),
        }, () => h(GpuIcon)))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'gpu-monitor',
        }, () => h(GpuPanel, { t })))
      },
    }
  },
})
