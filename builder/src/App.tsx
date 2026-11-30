import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, DATA_BANK, DATA_BY_ID } from './dataBank'
import { generateView, requiredPermissions } from './codegen'
import { Face } from './Face'
import { Inspector } from './Inspector'
import { fmtMinute, inWindow, makeElement, PRESETS, SIZE, uid, WINDOW_PRESETS, type Design, type El, type ElType } from './model'
import './App.css'

const STORAGE_KEY = 'runface-design-v1'

const SHAPES: { type: ElType; label: string; hint: string }[] = [
  { type: 'text', label: 'Text label', hint: 'Static text' },
  { type: 'arc', label: 'Ring gauge', hint: 'Arc, optionally driven by data' },
  { type: 'bar', label: 'Progress bar', hint: 'Horizontal bar, driven by data' },
  { type: 'hands', label: 'Analog hands', hint: 'Hour / minute / second hands' },
  { type: 'ticks', label: 'Tick marks', hint: '12 or 60 dial marks' },
  { type: 'circle', label: 'Circle', hint: 'Outline or filled' },
  { type: 'rect', label: 'Rectangle', hint: 'Rounded box' },
  { type: 'line', label: 'Line', hint: 'Divider' },
]

function loadInitial(): Design {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Design
  } catch {
    /* ignore */
  }
  return PRESETS.find((p) => p.id === 'runface')!.build()
}

// Percentage of screen pixels lit in the always-on view (AMOLED guideline: < 10%).
async function litPercent(svg: SVGSVGElement): Promise<number> {
  const xml = new XMLSerializer().serializeToString(svg)
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, SIZE, SIZE)
  const data = ctx.getImageData(0, 0, SIZE, SIZE).data
  let lit = 0
  let total = 0
  const r2 = (SIZE / 2) ** 2
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      if ((x - SIZE / 2) ** 2 + (y - SIZE / 2) ** 2 > r2) continue
      total++
      const i = (y * SIZE + x) * 4
      if (data[i] + data[i + 1] + data[i + 2] > 60) lit++
    }
  return (lit / total) * 100
}

export default function App() {
  const [hist, setHist] = useState<{ past: Design[]; present: Design; future: Design[] }>(() => ({
    past: [],
    present: loadInitial(),
    future: [],
  }))
  const design = hist.present
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [low, setLow] = useState(false)
  const [guides, setGuides] = useState<'none' | 'grid' | 'rings'>('grid')
  const [search, setSearch] = useState('')
  const [openCats, setOpenCats] = useState<Set<string>>(new Set(['Time', 'Health']))
  const [showCode, setShowCode] = useState(false)
  const [device, setDevice] = useState<'fr57042mm' | 'fr57047mm'>('fr57042mm')
  const [log, setLog] = useState('')
  const [busy, setBusy] = useState(false)
  const [lit, setLit] = useState<number | null>(null)
  const nowMinute = () => new Date().getHours() * 60 + new Date().getMinutes()
  const [minute, setMinute] = useState(nowMinute)
  const svgRef = useRef<SVGSVGElement>(null)
  const aodRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null)

  // Every edit goes through here so undo works. `merge` folds the change into
  // the current undo step (used while dragging or typing).
  const setDesign = useCallback((next: Design | ((d: Design) => Design), merge = false) => {
    setHist((h) => {
      const n = typeof next === 'function' ? next(h.present) : next
      if (n === h.present) return h
      if (merge) return { ...h, present: n }
      return { past: [...h.past.slice(-80), h.present], present: n, future: [] }
    })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(design))
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => {
      if (aodRef.current) litPercent(aodRef.current).then(setLit).catch(() => setLit(null))
    }, 250)
    return () => clearTimeout(t)
  }, [design, minute])

  const undo = useCallback(
    () =>
      setHist((h) =>
        h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h,
      ),
    [],
  )
  const redo = useCallback(
    () => setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h)),
    [],
  )

  const selected = design.elements.find((e) => e.id === selectedId) ?? null

  const updateEl = useCallback(
    (id: string, patch: Partial<El>, merge = false) =>
      setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as El) : e)) }), merge),
    [setDesign],
  )
  const replaceEl = useCallback(
    (id: string, el: El) => setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? el : e)) })),
    [setDesign],
  )
  const removeEl = useCallback(
    (id: string) => {
      setDesign((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }))
      setSelectedId(null)
    },
    [setDesign],
  )
  const moveLayer = (id: string, dir: -1 | 1) =>
    setDesign((d) => {
      const i = d.elements.findIndex((e) => e.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= d.elements.length) return d
      const els = [...d.elements]
      ;[els[i], els[j]] = [els[j], els[i]]
      return { ...d, elements: els }
    })
  const duplicate = (id: string) => {
    const el = design.elements.find((e) => e.id === id)
    if (!el) return
    const copy = { ...el, id: uid(), x: el.x + 12, y: el.y + 12 } as El
    setDesign((d) => ({ ...d, elements: [...d.elements, copy] }))
    setSelectedId(copy.id)
  }

  // Keyboard: delete, nudge, undo/redo, duplicate.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (!selected) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        removeEl(selected.id)
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        duplicate(selected.id)
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        updateEl(selected.id, { x: selected.x + dx, y: selected.y + dy })
      } else if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ---------------------------------------------------------- coordinates

  const toFace = (clientX: number, clientY: number) => {
    const svg = svgRef.current!
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return { x: p.x, y: p.y }
  }
  const snap = (v: number, on: boolean) => (on ? Math.round(v / 5) * 5 : Math.round(v))

  // ---------------------------------------------------------- drag to move

  const onPointerDownEl = (e: React.PointerEvent, el: El) => {
    e.stopPropagation()
    setSelectedId(el.id)
    const p = toFace(e.clientX, e.clientY)
    drag.current = { id: el.id, dx: p.x - el.x, dy: p.y - el.y, moved: false }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = toFace(e.clientX, e.clientY)
    const x = snap(p.x - d.dx, !e.altKey)
    const y = snap(p.y - d.dy, !e.altKey)
    updateEl(d.id, { x, y }, d.moved) // first move records undo, rest merge
    d.moved = true
  }
  const onPointerUp = () => {
    drag.current = null
  }

  // ---------------------------------------------------------- drop from palette

  const addAt = (kind: 'data' | 'shape', value: string, px: number, py: number) => {
    let el: El
    if (kind === 'data') {
      el = makeElement('text', px, py, value)
      if (value === 'time') (el as Extract<El, { type: 'text' }>).font = 'NUMBER_HOT'
    } else {
      el = makeElement(value as ElType, px, py)
    }
    setDesign((d) => ({ ...d, elements: [...d.elements, el] }))
    setSelectedId(el.id)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const payload = e.dataTransfer.getData('application/x-runface')
    if (!payload) return
    const { kind, value } = JSON.parse(payload) as { kind: 'data' | 'shape'; value: string }
    const { x, y } = toFace(e.clientX, e.clientY)
    const px = snap(x, true)
    const py = snap(y, true)
    addAt(kind, value, px, py)
  }

  const startDrag = (e: React.DragEvent, kind: 'data' | 'shape', value: string) => {
    e.dataTransfer.setData('application/x-runface', JSON.stringify({ kind, value }))
    e.dataTransfer.effectAllowed = 'copy'
  }

  // ---------------------------------------------------------- export

  const code = useMemo(() => generateView(design), [design])
  const perms = useMemo(() => requiredPermissions(design), [design])

  const download = (name: string, text: string, type = 'text/plain') => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type }))
    a.download = name
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const call = async (path: string, body: object) => {
    setBusy(true)
    setLog(`${path} …`)
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = (await res.json()) as { ok: boolean; log: string }
      setLog((j.ok ? '✅ ' : '❌ ') + j.log)
    } catch (err) {
      setLog('❌ ' + String(err))
    } finally {
      setBusy(false)
    }
  }
  const save = () => call('/api/save', { design, view: code, permissions: perms })
  const build = (run: boolean) => call('/api/build', { design, view: code, permissions: perms, device, run })

  const importJson = (file: File) =>
    file.text().then((t) => {
      setDesign(JSON.parse(t) as Design)
      setSelectedId(null)
    })

  // ---------------------------------------------------------- palette

  const q = search.trim().toLowerCase()
  const filtered = DATA_BANK.filter(
    (d) => !q || d.label.toLowerCase().includes(q) || d.description.toLowerCase().includes(q) || d.category.toLowerCase().includes(q),
  )

  const warnings: string[] = []
  if (lit !== null && lit > 10) warnings.push(`Always-on view lights ${lit.toFixed(1)}% of pixels. Keep it under 10% or the watch may blank it.`)
  if (!design.elements.some((e) => e.aod)) warnings.push('Nothing is marked "always-on", so the screen will be blank when your wrist is down.')
  for (const el of design.elements)
    if (el.type === 'text' && el.font.startsWith('NUMBER') && (!el.dataId || !DATA_BY_ID[el.dataId]?.numeric || el.text || el.suffix || (el.showUnit && DATA_BY_ID[el.dataId]?.unit)))
      warnings.push(`"${el.dataId ? DATA_BY_ID[el.dataId]?.label : el.text}" uses a number font but contains letters/symbols; number fonts only have digits and ":".`)

  return (
    <div className="app">
      <header>
        <div className="brand">⌚ Forerunner Designer</div>
        <input className="name" value={design.name} onChange={(e) => setDesign((d) => ({ ...d, name: e.target.value }), true)} />
        <label>
          Layout{' '}
          <select
            value=""
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value)
              if (p) {
                // Replaces the design; ⌘Z brings the old one back.
                setDesign(p.build())
                setSelectedId(null)
              }
            }}
          >
            <option value="" disabled>
              Choose…
            </option>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="seg">
          <button className={!low ? 'on' : ''} onClick={() => setLow(false)}>
            Awake
          </button>
          <button className={low ? 'on' : ''} onClick={() => setLow(true)}>
            Always-on
          </button>
        </div>
        <select value={guides} onChange={(e) => setGuides(e.target.value as typeof guides)} title="Guides">
          <option value="grid">Grid</option>
          <option value="rings">Rings</option>
          <option value="none">No guides</option>
        </select>
        <button onClick={undo} disabled={!hist.past.length} title="Undo (⌘Z)">
          ↶
        </button>
        <button onClick={redo} disabled={!hist.future.length} title="Redo (⇧⌘Z)">
          ↷
        </button>
        <div className="spacer" />
        <select value={device} onChange={(e) => setDevice(e.target.value as typeof device)}>
          <option value="fr57042mm">FR570 42mm</option>
          <option value="fr57047mm">FR570 47mm</option>
        </select>
        <button onClick={save} disabled={busy}>
          Save to project
        </button>
        <button className="primary" onClick={() => build(true)} disabled={busy}>
          ▶ Build &amp; run in simulator
        </button>
      </header>

      <aside className="palette">
        <input className="search" placeholder={`Search ${DATA_BANK.length} data fields…`} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="section-title">Shapes</div>
        <div className="chips">
          {SHAPES.map((s) => (
            <div key={s.type} className="chip shape" draggable onDragStart={(e) => startDrag(e, 'shape', s.type)} onDoubleClick={() => addAt('shape', s.type, SIZE / 2, SIZE / 2)} title={`${s.hint}. Drag onto the face, or double-click to add.`}>
              {s.label}
            </div>
          ))}
        </div>
        <div className="section-title">Data ({filtered.length})</div>
        {CATEGORIES.map((cat) => {
          const items = filtered.filter((d) => d.category === cat)
          if (!items.length) return null
          const open = q !== '' || openCats.has(cat)
          return (
            <div key={cat} className="cat">
              <button
                className="cat-head"
                onClick={() =>
                  setOpenCats((s) => {
                    const n = new Set(s)
                    if (n.has(cat)) n.delete(cat)
                    else n.add(cat)
                    return n
                  })
                }
              >
                {open ? '▾' : '▸'} {cat} <span className="count">{items.length}</span>
              </button>
              {open &&
                items.map((d) => (
                  <div key={d.id} className="item" draggable onDragStart={(e) => startDrag(e, 'data', d.id)} onDoubleClick={() => addAt('data', d.id, SIZE / 2, SIZE / 2)} title={`${d.description}. Drag onto the face, or double-click to add.`}>
                    <div>
                      <div className="item-label">{d.label}</div>
                      <div className="item-desc">{d.description}</div>
                    </div>
                    <div className="item-sample">
                      {d.sample}
                      {d.unit ?? ''}
                      {d.progress && <span className="badge" title="Can drive a ring gauge or bar">◔</span>}
                    </div>
                  </div>
                ))}
            </div>
          )
        })}
      </aside>

      <main
        className="stage"
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
        }}
        onDrop={onDrop}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="watch">
          <Face
            ref={svgRef}
            design={design}
            low={low}
            selectedId={selectedId}
            guides={low ? 'none' : guides}
            minute={minute}
            onPointerDownEl={low ? undefined : onPointerDownEl}
            onBackgroundDown={() => setSelectedId(null)}
          />
        </div>
        <div className="hidden-aod" aria-hidden>
          <Face ref={aodRef} design={design} low selectedId={null} guides="none" minute={minute} />
        </div>
        <div className="timebar">
          <span className="time-label" title="Preview time of day">🕒 {fmtMinute(minute)}</span>
          <input type="range" min={0} max={1439} step={15} value={minute} onChange={(e) => setMinute(Number(e.target.value))} />
          <div className="seg small">
            {WINDOW_PRESETS.map((p) => (
              <button key={p.label} className={inWindow(p.window, minute) ? 'on' : ''} onClick={() => setMinute(p.window.from + 60)}>
                {p.label}
              </button>
            ))}
            <button onClick={() => setMinute(nowMinute())}>Now</button>
          </div>
        </div>
        <div className="stage-info">
          {low ? 'Always-on preview (shows a sample burn-in shift)' : 'Drag (or double-click) data and shapes onto the face. Drag to move, arrows to nudge. Hold ⌥ to skip snapping.'}
          {lit !== null && <span className={lit > 10 ? 'bad' : 'good'}> · AOD pixels lit at {fmtMinute(minute)}: {lit.toFixed(1)}%</span>}
        </div>
        {warnings.length > 0 && (
          <ul className="warnings">
            {warnings.map((w, i) => (
              <li key={i}>⚠ {w}</li>
            ))}
          </ul>
        )}
        {log && <pre className="log">{log}</pre>}
      </main>

      <aside className="side">
        <section>
          <div className="section-title">Face</div>
          <label className="row">
            Background <input type="color" value={design.background} onChange={(e) => setDesign((d) => ({ ...d, background: e.target.value }), true)} />
          </label>
          <label className="row">
            Always-on colour <input type="color" value={design.aodColor} onChange={(e) => setDesign((d) => ({ ...d, aodColor: e.target.value }), true)} />
          </label>
        </section>

        <section>
          <div className="section-title">Layers</div>
          <ul className="layers">
            {[...design.elements].reverse().map((el) => (
              <li key={el.id} className={el.id === selectedId ? 'sel' : ''} onClick={() => setSelectedId(el.id)}>
                <span style={{ opacity: inWindow(el.window, minute) ? 1 : 0.45 }}>
                  {el.aod ? '◐ ' : ''}
                  {el.type === 'text' ? (el.dataId ? DATA_BY_ID[el.dataId]?.label : `“${el.text}”`) : el.type}
                  {el.type !== 'text' && 'dataId' in el && el.dataId ? ` · ${DATA_BY_ID[el.dataId]?.label}` : ''}
                  {el.window && <span className="win-badge">{fmtMinute(el.window.from)}–{fmtMinute(el.window.until)}</span>}
                </span>
                <span className="layer-btns">
                  <button onClick={(e) => (e.stopPropagation(), moveLayer(el.id, 1))} title="Bring forward">
                    ↑
                  </button>
                  <button onClick={(e) => (e.stopPropagation(), moveLayer(el.id, -1))} title="Send back">
                    ↓
                  </button>
                  <button onClick={(e) => (e.stopPropagation(), removeEl(el.id))} title="Delete">
                    ✕
                  </button>
                </span>
              </li>
            ))}
            {!design.elements.length && <li className="empty">Empty. Drag something onto the face.</li>}
          </ul>
        </section>

        {selected && (
          <Inspector
            el={selected}
            onChange={(patch, merge) => updateEl(selected.id, patch, merge)}
            onReplace={(el) => replaceEl(selected.id, el)}
            onDuplicate={() => duplicate(selected.id)}
            onDelete={() => removeEl(selected.id)}
            onShowAt={setMinute}
          />
        )}

        <section>
          <div className="section-title">Export</div>
          <div className="perm">Permissions: {perms.length ? perms.join(', ') : 'none'}</div>
          <div className="btn-row">
            <button onClick={() => download('RunFaceView.mc', code)}>Download .mc</button>
            <button onClick={() => download(`${design.name || 'face'}.json`, JSON.stringify(design, null, 2), 'application/json')}>Save design</button>
            <label className="file-btn">
              Load design
              <input type="file" accept=".json" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
            </label>
            <button onClick={() => setShowCode((s) => !s)}>{showCode ? 'Hide code' : 'Show code'}</button>
          </div>
          {showCode && <pre className="code">{code}</pre>}
        </section>
      </aside>
    </div>
  )
}
