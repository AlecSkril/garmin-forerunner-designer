import {
  ChevronDown,
  ChevronUp,
  Circle,
  CircleGauge,
  Clock,
  Code,
  Copy,
  Download,
  FileDown,
  FileUp,
  Grid3x3,
  Hammer,
  Layers as LayersIcon,
  Minus,
  Moon,
  MoreHorizontal,
  MousePointerClick,
  Play,
  RectangleHorizontal,
  Redo2,
  Save,
  Search,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  Trash2,
  TriangleAlert,
  Type,
  Undo2,
  Watch,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Kbd } from '@/components/ui/kbd'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { CATEGORIES, DATA_BANK, DATA_BY_ID } from './dataBank'
import { generateView, requiredPermissions } from './codegen'
import { Face } from './Face'
import { BlockList, InspirationDialog } from './Inspiration'
import type { Block, GalleryFace } from './gallery'
import { ColorSwatch, Inspector } from './Inspector'
import { fmtMinute, inWindow, makeElement, PRESETS, SIZE, uid, WINDOW_PRESETS, type Design, type El, type ElType } from './model'

const STORAGE_KEY = 'runface-design-v1'

const SHAPES: { type: ElType; label: string; icon: LucideIcon }[] = [
  { type: 'text', label: 'Text', icon: Type },
  { type: 'arc', label: 'Ring gauge', icon: CircleGauge },
  { type: 'bar', label: 'Progress bar', icon: RectangleHorizontal },
  { type: 'hands', label: 'Analog hands', icon: Clock },
  { type: 'ticks', label: 'Tick marks', icon: Sunrise },
  { type: 'circle', label: 'Circle', icon: Circle },
  { type: 'rect', label: 'Rectangle', icon: Square },
  { type: 'line', label: 'Line', icon: Minus },
]

const TYPE_LABEL = Object.fromEntries(SHAPES.map((s) => [s.type, s.label])) as Record<ElType, string>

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

const elLabel = (el: El) =>
  el.type === 'text' ? (el.dataId ? DATA_BY_ID[el.dataId]?.label ?? el.dataId : `“${el.text}”`) : TYPE_LABEL[el.type]

function IconTip({ tip, children }: { tip: React.ReactNode; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  )
}

export default function App() {
  const [hist, setHist] = useState<{ past: Design[]; present: Design; future: Design[] }>(() => ({
    past: [],
    present: loadInitial(),
    future: [],
  }))
  const design = hist.present
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [rightTab, setRightTab] = useState('properties')
  const [low, setLow] = useState(false)
  const [guides, setGuides] = useState<'none' | 'grid' | 'rings'>('grid')
  const [search, setSearch] = useState('')
  const [openCats, setOpenCats] = useState<string[]>(['Time', 'Health'])
  const [codeOpen, setCodeOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [inspireOpen, setInspireOpen] = useState(false)
  const [device, setDevice] = useState<'fr57042mm' | 'fr57047mm'>('fr57042mm')
  const [log, setLog] = useState('')
  const [busy, setBusy] = useState(false)
  const [lit, setLit] = useState<number | null>(null)
  const nowMinute = () => new Date().getHours() * 60 + new Date().getMinutes()
  const [minute, setMinute] = useState(nowMinute)
  const svgRef = useRef<SVGSVGElement>(null)
  const aodRef = useRef<SVGSVGElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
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
  const select = (id: string | null) => {
    setSelectedId(id)
    if (id) setRightTab('properties')
  }

  const updateEl = useCallback(
    (id: string, patch: Partial<El>, merge = false) =>
      setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? ({ ...e, ...patch } as El) : e)) }), merge),
    [setDesign],
  )
  const replaceEl = (id: string, el: El) => setDesign((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? el : e)) }))
  const removeEl = (id: string) => {
    setDesign((d) => ({ ...d, elements: d.elements.filter((e) => e.id !== id) }))
    setSelectedId(null)
  }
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
    select(copy.id)
  }

  // Keyboard: delete, nudge, undo/redo, duplicate.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.getAttribute('role') === 'slider') return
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
    select(el.id)
    const p = toFace(e.clientX, e.clientY)
    drag.current = { id: el.id, dx: p.x - el.x, dy: p.y - el.y, moved: false }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = toFace(e.clientX, e.clientY)
    updateEl(d.id, { x: snap(p.x - d.dx, !e.altKey), y: snap(p.y - d.dy, !e.altKey) }, d.moved) // first move records undo
    d.moved = true
  }

  // ---------------------------------------------------------- add / drop

  const addAt = (kind: 'data' | 'shape', value: string, px: number, py: number) => {
    let el: El
    if (kind === 'data') {
      el = makeElement('text', px, py, value)
      if (value === 'time') (el as Extract<El, { type: 'text' }>).font = 'NUMBER_HOT'
    } else {
      el = makeElement(value as ElType, px, py)
    }
    setDesign((d) => ({ ...d, elements: [...d.elements, el] }))
    select(el.id)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const payload = e.dataTransfer.getData('application/x-runface')
    if (!payload) return
    const { kind, value } = JSON.parse(payload) as { kind: 'data' | 'shape'; value: string }
    const { x, y } = toFace(e.clientX, e.clientY)
    addAt(kind, value, snap(x, true), snap(y, true))
  }

  const dragProps = (kind: 'data' | 'shape', value: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData('application/x-runface', JSON.stringify({ kind, value }))
      e.dataTransfer.effectAllowed = 'copy'
    },
    onDoubleClick: () => addAt(kind, value, SIZE / 2, SIZE / 2),
  })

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

  const call = async (path: string, body: object, success: string) => {
    setBusy(true)
    const id = toast.loading(path === '/api/build' ? 'Building…' : 'Saving…')
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = (await res.json()) as { ok: boolean; log: string }
      setLog(j.log)
      const action = { label: 'View log', onClick: () => setLogOpen(true) }
      if (j.ok) toast.success(success, { id, action })
      else toast.error('Build failed', { id, description: j.log.split('\n').find((l) => l.includes('ERROR')) ?? j.log.slice(0, 140), action })
    } catch (err) {
      setLog(String(err))
      toast.error('Could not reach the dev server', { id, description: String(err) })
    } finally {
      setBusy(false)
    }
  }
  const save = () => call('/api/save', { design, view: code, permissions: perms }, 'Saved to project')
  const build = () => call('/api/build', { design, view: code, permissions: perms, device, run: true }, 'Running in the simulator')

  const importJson = (file: File) =>
    file.text().then((t) => {
      setDesign(JSON.parse(t) as Design)
      setSelectedId(null)
      toast.success(`Loaded ${file.name}`)
    })

  // ---------------------------------------------------------- derived

  const q = search.trim().toLowerCase()
  const filtered = DATA_BANK.filter(
    (d) => !q || d.label.toLowerCase().includes(q) || d.description.toLowerCase().includes(q) || d.category.toLowerCase().includes(q),
  )
  const visibleCats = CATEGORIES.filter((c) => filtered.some((d) => d.category === c))

  const warnings: string[] = []
  if (lit !== null && lit > 10) warnings.push(`The always-on view lights ${lit.toFixed(1)}% of the screen. Keep it under 10% or the watch may blank it.`)
  if (!design.elements.some((e) => e.aod)) warnings.push('Nothing is set to always-on, so the screen will be blank when your wrist is down.')
  for (const el of design.elements)
    if (
      el.type === 'text' &&
      el.font.startsWith('NUMBER') &&
      (!el.dataId || !DATA_BY_ID[el.dataId]?.numeric || el.text || el.suffix || (el.showUnit && DATA_BY_ID[el.dataId]?.unit))
    )
      warnings.push(`“${elLabel(el)}” uses a number font, which only has digits and “:”. Pick a text font or remove the unit/prefix.`)

  const pickFace = (f: GalleryFace) => {
    setDesign(f.build())
    setSelectedId(null)
    setInspireOpen(false)
    toast(`Loaded “${f.name}”`, { action: { label: 'Undo', onClick: undo } })
  }
  const addBlock = (b: Block) => {
    const els = b.build()
    setDesign((d) => ({ ...d, elements: [...d.elements, ...els] }))
    setSelectedId(els[els.length - 1]?.id ?? null)
    toast(`Added “${b.name}”`, { action: { label: 'Undo', onClick: undo } })
  }

  const activePart = WINDOW_PRESETS.find((p) => inWindow(p.window, minute))?.label ?? ''

  // ---------------------------------------------------------- render

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen flex-col bg-background text-foreground">
        {/* ------------------------------------------------ header */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <div className="flex items-center gap-2 font-semibold">
            <Watch className="size-5 text-primary" />
            Forerunner Designer
          </div>
          <Separator orientation="vertical" className="h-6!" />
          <Input
            className="h-8 w-40"
            value={design.name}
            aria-label="Design name"
            onChange={(e) => setDesign((d) => ({ ...d, name: e.target.value }), true)}
          />
          <Select
            value=""
            onValueChange={(v) => {
              const p = PRESETS.find((x) => x.id === v)
              if (!p) return
              setDesign(p.build())
              setSelectedId(null)
              toast(`Loaded “${p.name}”`, { action: { label: 'Undo', onClick: undo } })
            }}
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue placeholder="Start from a layout…" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => setInspireOpen(true)}>
            <Sparkles /> Inspiration
          </Button>
          <ButtonGroup>
            <IconTip
              tip={
                <>
                  Undo <Kbd>⌘Z</Kbd>
                </>
              }
            >
              <Button variant="outline" size="icon-sm" onClick={undo} disabled={!hist.past.length} aria-label="Undo">
                <Undo2 />
              </Button>
            </IconTip>
            <IconTip
              tip={
                <>
                  Redo <Kbd>⇧⌘Z</Kbd>
                </>
              }
            >
              <Button variant="outline" size="icon-sm" onClick={redo} disabled={!hist.future.length} aria-label="Redo">
                <Redo2 />
              </Button>
            </IconTip>
          </ButtonGroup>

          <div className="flex-1" />

          <Select value={device} onValueChange={(v) => setDevice(v as typeof device)}>
            <SelectTrigger size="sm" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fr57042mm">FR570 · 42mm</SelectItem>
              <SelectItem value="fr57047mm">FR570 · 47mm</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="More">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Design file</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => download(`${design.name || 'face'}.json`, JSON.stringify(design, null, 2), 'application/json')}>
                <FileDown /> Export design (.json)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => fileRef.current?.click()}>
                <FileUp /> Import design…
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Code</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setCodeOpen(true)}>
                <Code /> View generated code
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => download('RunFaceView.mc', code)}>
                <Download /> Download RunFaceView.mc
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLogOpen(true)} disabled={!log}>
                <Hammer /> Last build log
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) importJson(e.target.files[0])
              e.target.value = ''
            }}
          />
          <IconTip tip="Write the code into the Connect IQ project">
            <Button variant="outline" size="sm" onClick={save} disabled={busy}>
              <Save /> Save
            </Button>
          </IconTip>
          <IconTip tip="Save, compile and open in the Garmin simulator">
            <Button size="sm" onClick={build} disabled={busy}>
              <Play /> Build &amp; run
            </Button>
          </IconTip>
        </header>

        <div className="flex min-h-0 flex-1">
          {/* ------------------------------------------------ left: library */}
          <aside className="flex w-72 shrink-0 flex-col border-r">
            <Tabs defaultValue="data" className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="p-3 pb-2">
                <TabsList className="w-full">
                  <TabsTrigger value="data">Data</TabsTrigger>
                  <TabsTrigger value="shapes">Shapes</TabsTrigger>
                  <TabsTrigger value="blocks">Blocks</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="data" className="flex min-h-0 flex-1 flex-col">
                <div className="px-3 pb-2">
                  <InputGroup>
                    <InputGroupAddon>
                      <Search />
                    </InputGroupAddon>
                    <InputGroupInput placeholder={`Search ${DATA_BANK.length} fields`} value={search} onChange={(e) => setSearch(e.target.value)} />
                  </InputGroup>
                </div>
                <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
                  <Accordion type="multiple" value={q ? visibleCats : openCats} onValueChange={(v) => !q && setOpenCats(v)} className="px-3 pb-3">
                    {visibleCats.map((cat) => {
                      const items = filtered.filter((d) => d.category === cat)
                      return (
                        <AccordionItem key={cat} value={cat}>
                          <AccordionTrigger className="py-2.5">
                            <span className="flex items-center gap-2">
                              {cat}
                              <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                {items.length}
                              </Badge>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="flex flex-col gap-1 pb-2">
                            {items.map((d) => (
                              <div
                                key={d.id}
                                {...dragProps('data', d.id)}
                                title="Drag onto the face, or double-click to add"
                                className="flex cursor-grab items-center justify-between gap-2 rounded-md border bg-card px-2.5 py-2 text-sm transition-colors select-none hover:border-primary/60 hover:bg-accent active:cursor-grabbing"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-medium">{d.label}</div>
                                  <div className="truncate text-xs text-muted-foreground">{d.description}</div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-muted-foreground">
                                  {d.sample}
                                  {d.unit ?? ''}
                                  {d.progress && <CircleGauge className="size-3.5 text-primary" aria-label="Can be a ring or bar" />}
                                </div>
                              </div>
                            ))}
                          </AccordionContent>
                        </AccordionItem>
                      )
                    })}
                  </Accordion>
                  {!visibleCats.length && <p className="px-4 py-6 text-center text-sm text-muted-foreground">No fields match “{search}”.</p>}
                </ScrollArea>
              </TabsContent>
              <TabsContent value="shapes" className="px-3">
                <div className="grid grid-cols-2 gap-2">
                  {SHAPES.map((s) => (
                    <div
                      key={s.type}
                      {...dragProps('shape', s.type)}
                      title="Drag onto the face, or double-click to add"
                      className="flex cursor-grab flex-col items-center gap-2 rounded-lg border bg-card p-4 text-sm transition-colors select-none hover:border-primary/60 hover:bg-accent active:cursor-grabbing"
                    >
                      <s.icon className="size-5 text-muted-foreground" />
                      {s.label}
                    </div>
                  ))}
                </div>
              </TabsContent>
              <TabsContent value="blocks" className="flex min-h-0 flex-1 flex-col">
                <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
                  <div className="px-3 pb-3">
                    <p className="pb-2 text-xs text-muted-foreground">Ready-made groups. Click to add, then drag the pieces into place.</p>
                    <BlockList onAdd={addBlock} />
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
            <p className="flex items-center gap-1.5 border-t px-3 py-2 text-xs text-muted-foreground">
              <MousePointerClick className="size-3.5" /> Drag onto the face, or double-click
            </p>
          </aside>

          {/* ------------------------------------------------ center: canvas */}
          <main
            className="relative flex min-w-0 flex-1 flex-col items-center gap-5 overflow-auto bg-muted/30 p-6"
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'copy'
            }}
            onDrop={onDrop}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
          >
            <div className="flex items-center gap-2">
              <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={low ? 'aod' : 'awake'} onValueChange={(v) => v && setLow(v === 'aod')}>
                <ToggleGroupItem value="awake">
                  <Sun /> Awake
                </ToggleGroupItem>
                <ToggleGroupItem value="aod">
                  <Moon /> Always-on
                </ToggleGroupItem>
              </ToggleGroup>
              <Select value={guides} onValueChange={(v) => setGuides(v as typeof guides)}>
                <SelectTrigger size="sm" className="w-32" aria-label="Guides">
                  <Grid3x3 className="text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="grid">Grid</SelectItem>
                  <SelectItem value="rings">Rings</SelectItem>
                  <SelectItem value="none">No guides</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="my-auto flex flex-col items-center gap-5">
              <div className="aspect-square w-[min(58vh,500px)] rounded-full bg-[radial-gradient(circle_at_30%_25%,#3a3f48,#15171b_70%)] p-4 shadow-2xl ring-2 ring-neutral-700">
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
              <div className="absolute -left-[9999px] size-[390px]" aria-hidden>
                <Face ref={aodRef} design={design} low selectedId={null} guides="none" minute={minute} />
              </div>

              {/* time of day */}
              <div className="flex w-[min(58vh,500px)] flex-col gap-3 rounded-xl border bg-card p-3">
                <div className="flex items-center gap-3">
                  <Clock className="size-4 text-muted-foreground" />
                  <span className="w-12 text-sm font-medium tabular-nums">{fmtMinute(minute)}</span>
                  <Slider value={[minute]} min={0} max={1439} step={15} onValueChange={([v]) => setMinute(v)} className="flex-1" aria-label="Preview time" />
                  <Button variant="ghost" size="xs" onClick={() => setMinute(nowMinute())}>
                    Now
                  </Button>
                </div>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  size="sm"
                  spacing={0}
                  className="w-full"
                  value={activePart}
                  onValueChange={(v) => {
                    const p = WINDOW_PRESETS.find((x) => x.label === v)
                    if (p) setMinute(p.window.from + 60)
                  }}
                >
                  {WINDOW_PRESETS.map((p) => (
                    <ToggleGroupItem key={p.label} value={p.label} className="flex-1">
                      {p.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {lit !== null && (
                  <Badge variant={lit > 10 ? 'destructive' : 'secondary'}>
                    <Moon /> Always-on lights {lit.toFixed(1)}%
                  </Badge>
                )}
                <span>
                  Drag to move · <Kbd>←↑→↓</Kbd> nudge · hold <Kbd>⌥</Kbd> to skip snapping
                </span>
              </div>

              {warnings.length > 0 && (
                <div className="flex w-[min(58vh,500px)] flex-col gap-2">
                  {warnings.map((w, i) => (
                    <Alert key={i}>
                      <TriangleAlert />
                      <AlertDescription>{w}</AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </div>
          </main>

          {/* ------------------------------------------------ right: inspector */}
          <aside className="flex w-80 shrink-0 flex-col border-l">
            <Tabs value={rightTab} onValueChange={setRightTab} className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="p-3 pb-2">
                <TabsList className="w-full">
                  <TabsTrigger value="properties">Properties</TabsTrigger>
                  <TabsTrigger value="layers">
                    Layers
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {design.elements.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="face">Face</TabsTrigger>
                </TabsList>
              </div>
              <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
                <TabsContent value="properties" className="p-4 pt-2">
                  {selected ? (
                    <Inspector
                      el={selected}
                      onChange={(patch, merge) => updateEl(selected.id, patch, merge)}
                      onReplace={(el) => replaceEl(selected.id, el)}
                      onDuplicate={() => duplicate(selected.id)}
                      onDelete={() => removeEl(selected.id)}
                      onShowAt={setMinute}
                    />
                  ) : (
                    <Empty className="border border-dashed">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <MousePointerClick />
                        </EmptyMedia>
                        <EmptyTitle>Nothing selected</EmptyTitle>
                        <EmptyDescription>Click something on the face to edit it, or drag a data field in from the left.</EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  )}
                </TabsContent>

                <TabsContent value="layers" className="px-3 pt-1 pb-3">
                  {design.elements.length ? (
                    <div className="flex flex-col gap-1">
                      <p className="px-1 pb-1 text-xs text-muted-foreground">Higher in the list draws on top.</p>
                      {[...design.elements].reverse().map((el) => (
                        <div
                          key={el.id}
                          onClick={() => select(el.id)}
                          className={cn(
                            'group flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                            el.id === selectedId && 'bg-accent',
                            !inWindow(el.window, minute) && 'text-muted-foreground',
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {elLabel(el)}
                            {el.type !== 'text' && 'dataId' in el && el.dataId && <span className="text-muted-foreground"> · {DATA_BY_ID[el.dataId]?.label}</span>}
                          </span>
                          {el.aod && <Moon className="size-3.5 shrink-0 text-muted-foreground" aria-label="Always-on" />}
                          {el.window && (
                            <Badge variant="outline" className="shrink-0 text-[10px]">
                              {fmtMinute(el.window.from)}–{fmtMinute(el.window.until)}
                            </Badge>
                          )}
                          <span className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
                            <Button variant="ghost" size="icon-xs" aria-label="Bring forward" onClick={(e) => (e.stopPropagation(), moveLayer(el.id, 1))}>
                              <ChevronUp />
                            </Button>
                            <Button variant="ghost" size="icon-xs" aria-label="Send back" onClick={(e) => (e.stopPropagation(), moveLayer(el.id, -1))}>
                              <ChevronDown />
                            </Button>
                            <Button variant="ghost" size="icon-xs" aria-label="Delete" onClick={(e) => (e.stopPropagation(), removeEl(el.id))}>
                              <Trash2 />
                            </Button>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Empty className="border border-dashed">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <LayersIcon />
                        </EmptyMedia>
                        <EmptyTitle>Empty face</EmptyTitle>
                        <EmptyDescription>Drag data or shapes onto the watch, or start from a layout.</EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  )}
                </TabsContent>

                <TabsContent value="face" className="p-4 pt-2">
                  <FieldGroup className="gap-5">
                    <Field orientation="horizontal" className="items-center justify-between">
                      <div className="flex flex-col gap-0.5">
                        <FieldLabel>Background</FieldLabel>
                        <FieldDescription className="text-xs">Black saves the most battery on AMOLED</FieldDescription>
                      </div>
                      <ColorSwatch value={design.background} onChange={(background) => setDesign((d) => ({ ...d, background }), true)} />
                    </Field>
                    <Field orientation="horizontal" className="items-center justify-between">
                      <div className="flex flex-col gap-0.5">
                        <FieldLabel>Always-on colour</FieldLabel>
                        <FieldDescription className="text-xs">Used for everything when your wrist is down</FieldDescription>
                      </div>
                      <ColorSwatch value={design.aodColor} onChange={(aodColor) => setDesign((d) => ({ ...d, aodColor }), true)} />
                    </Field>
                    <Separator />
                    <Field className="gap-2">
                      <FieldLabel>Permissions</FieldLabel>
                      <FieldDescription className="text-xs">Added to the manifest automatically, based on the data you use.</FieldDescription>
                      <div className="flex flex-wrap gap-1.5">
                        {perms.length ? (
                          perms.map((p) => (
                            <Badge key={p} variant="secondary">
                              {p}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">None</span>
                        )}
                      </div>
                    </Field>
                  </FieldGroup>
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </aside>
        </div>

        {/* ------------------------------------------------ dialogs */}
        <Dialog open={codeOpen} onOpenChange={setCodeOpen}>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>Generated code</DialogTitle>
              <DialogDescription>
                This is <code>source/RunFaceView.mc</code>. <strong>Save</strong> writes it into the Connect IQ project.
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[60vh] rounded-md border bg-muted/40">
              <pre className="p-4 font-mono text-xs leading-relaxed">{code}</pre>
            </ScrollArea>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(code)
                  toast.success('Copied to clipboard')
                }}
              >
                <Copy /> Copy
              </Button>
              <Button onClick={() => download('RunFaceView.mc', code)}>
                <Download /> Download
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={logOpen} onOpenChange={setLogOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Build log</DialogTitle>
              <DialogDescription>Output from the last save or build.</DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-80 rounded-md border bg-muted/40">
              <pre className="p-4 font-mono text-xs whitespace-pre-wrap">{log || 'Nothing yet.'}</pre>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        <InspirationDialog
          open={inspireOpen}
          onOpenChange={setInspireOpen}
          onPickFace={pickFace}
          onAddBlock={(b) => {
            addBlock(b)
            setInspireOpen(false)
          }}
        />

        <Toaster theme="dark" position="bottom-right" richColors />
      </div>
    </TooltipProvider>
  )
}
