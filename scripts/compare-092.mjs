import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const REPEATS = 3
const cases = [12, 60]
const metrics = ['fps', 'frameP50', 'frameP95', 'frameP99', 'updateP95', 'renderP95', 'readyMs', 'heapActiveMiB', 'heapAfterDestroyMiB', 'rgbaMiB']
const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length/2)]
const round = value => Math.round(value * 100) / 100

// Keep the raw JSONL in the report. An incomplete or different workload cannot pass.
export function parseArena(log) {
  const rows = log.split(/\r?\n/).flatMap(line => {
    try { return [JSON.parse(line)] } catch { return [] }
  })
  const headers = rows.filter(row => row?.chromium && Array.isArray(row.cases))
  if (headers.length !== 1) throw Error('Cabecera del benchmark ausente o duplicada')
  const header = headers[0]
  if (header.renderer !== 'canvas' || header.audioMode || JSON.stringify(header.cases) !== '[12,60]' ||
      JSON.stringify(header.modes) !== '["final"]' || header.warmupMs !== 3000 || header.sampleMs !== 15000) {
    throw Error('Carga, renderer o tiempos no comparables')
  }
  const samples = rows.filter(row => row?.mode === 'final' && Number.isFinite(row.actors))
  if (samples.length !== cases.length || new Set(samples.map(row => row.actors)).size !== cases.length) throw Error('Muestras ausentes o duplicadas')
  for (const count of cases) {
    const row = samples.find(item => item.actors === count + 3)
    if (!row || typeof row.hardware !== 'string' || row.hardware.length === 0 || !Number.isInteger(row.frames) || row.frames < 60 ||
        !Number.isFinite(row.activity) || row.activity < 10 || !['projectiles','areas','companions'].every(key => row.peaks?.[key] >= 1) ||
        metrics.some(key => !Number.isFinite(row[key]) || row[key] < 0) || row.fps <= 0 || row.frameP95 <= 0) {
      throw Error('Muestra incompleta o inválida: ' + count)
    }
  }
  return { header, samples }
}

export function compareArena(base, candidate) {
  if (base.length !== REPEATS || candidate.length !== REPEATS) throw Error('Se requieren tres repeticiones por revisión')
  const all = [...base,...candidate]
  const version = all[0].header.chromium
  if (all.some(run => run.header.chromium !== version || run.header.renderer !== 'canvas')) throw Error('Chromium o renderer distinto')
  const results = cases.map(enemies => {
    const get = runs => runs.map(run => run.samples.find(row => row.actors === enemies+3))
    const b = get(base), c = get(candidate)
    if ([...b,...c].some(row => !row || row.hardware !== b[0].hardware)) throw Error('Hardware distinto o caso ausente')
    const summary = rows => Object.fromEntries(metrics.map(key => [key, round(median(rows.map(row => row[key])))]))
    const before = summary(b), after = summary(c)
    const changes = Object.fromEntries(metrics.filter(key => before[key] !== 0).map(key => [key, round((after[key]/before[key]-1)*100)]))
    const flags = []
    // A cloud runner is noisy. These are review thresholds, not proof of hardware performance.
    if (after.frameP95 > before.frameP95 * 1.10) flags.push('p95 de fotograma > +10 %')
    if (after.fps < before.fps * .90) flags.push('FPS < -10 %')
    if (after.heapAfterDestroyMiB > Math.max(before.heapAfterDestroyMiB * 1.10, before.heapAfterDestroyMiB + 1)) flags.push('heap tras destrucción: revisar retención')
    return { enemies, players:3, hardware:b[0].hardware, before, after, changes, flags }
  })
  return { chromium: version, renderer:'canvas', repetitions: REPEATS, results,
    status: results.some(row => row.flags.length) ? 'review-required' : 'within-thresholds',
    scope: 'Arena común, sin audio, Canvas software/runner; no acredita el nuevo mundo, GPU física, audio, mandos ni calidad artística.' }
}

function git(cwd) { return execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim() }
async function run(baseDir, candidateDir, output) {
  const dirs = {baseline:resolve(baseDir),candidate:resolve(candidateDir)}
  const out = resolve(output)
  await mkdir(out,{recursive:true})
  const env = {...process.env,WILDVERSE_BENCHMARK_RENDERER:'canvas'}
  delete env.WILDVERSE_BENCHMARK_ALL
  delete env.WILDVERSE_BENCHMARK_AUDIO
  const runs = {baseline:[],candidate:[]}
  const commits = Object.fromEntries(Object.entries(dirs).map(([key,dir]) => [key,git(dir)]))
  // Alternate ordering and execute sequentially on the same runner, not parallel jobs.
  for (let i=0;i<REPEATS;i++) for (const key of i%2 ? ['candidate','baseline'] : ['baseline','candidate']) {
    const log = execFileSync(process.execPath,['scripts/arena-benchmark.mjs'],{cwd:dirs[key],env,encoding:'utf8',timeout:150000,maxBuffer:8*1024*1024})
    await writeFile(join(out,key+'-'+(i+1)+'.jsonl'),log)
    runs[key].push(parseArena(log))
    console.log(key+' '+(i+1)+'/'+REPEATS+' '+commits[key])
  }
  const report={commits,...compareArena(runs.baseline,runs.candidate),runs}
  await writeFile(join(out,'performance.json'),JSON.stringify(report,null,2)+'\n')
  const md=['# Wildverse · comparación de arena','', 'Estado: **'+report.status+'**','',
    'Base: `'+commits.baseline+'` · Candidato: `'+commits.candidate+'`','',
    report.scope,'','| Enemigos | FPS base → candidato | p95 ms base → candidato | p99 ms base → candidato | Heap tras destruir MiB | Alertas |',
    '|---:|---:|---:|---:|---:|---|',...report.results.map(r=>'| '+r.enemies+' | '+r.before.fps+' → '+r.after.fps+' | '+r.before.frameP95+' → '+r.after.frameP95+' | '+r.before.frameP99+' → '+r.after.frameP99+' | '+r.before.heapAfterDestroyMiB+' → '+r.after.heapAfterDestroyMiB+' | '+(r.flags.join('; ')||'Ninguna')+' |'),
    '', 'Medianas de tres ejecuciones por revisión; muestras crudas adjuntas. Una alerta exige investigación y repetición, no prueba causal.'].join('\n')+'\n'
  await writeFile(join(out,'performance.md'),md)
  console.log(md)
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [base,candidate,output,...extra]=process.argv.slice(2)
  if (!base || !candidate || !output || extra.length) throw Error('Uso: node scripts/compare-092.mjs <base> <candidato> <informe>')
  await run(base,candidate,output)
}
