import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Face } from './Face'
import { BLOCKS, GALLERY, STYLES, type Block, type GalleryFace } from './gallery'
import { design, type Design } from './model'

// Previews are built once; picking a face or block builds a fresh copy with new ids.
const FACE_PREVIEWS = GALLERY.map((f) => ({ face: f, preview: f.build() }))
const BLOCK_PREVIEWS = BLOCKS.map((b) => ({ block: b, preview: design(b.name, b.build()) }))
const PREVIEW_MINUTE = 10 * 60 + 8 // 10:08, the classic watch-ad time

function Thumb({ preview, className = 'size-36' }: { preview: Design; className?: string }) {
  return (
    <div className={`pointer-events-none overflow-hidden rounded-full ring-1 ring-border ${className}`}>
      <Face design={preview} low={false} selectedId={null} guides="none" minute={PREVIEW_MINUTE} />
    </div>
  )
}

export function BlockList({ onAdd }: { onAdd: (b: Block) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {BLOCK_PREVIEWS.map(({ block, preview }) => (
        <button
          key={block.id}
          type="button"
          onClick={() => onAdd(block)}
          title={block.blurb}
          className="group flex flex-col items-center gap-2 rounded-lg border bg-card p-3 text-center text-xs transition-colors hover:border-primary/60 hover:bg-accent"
        >
          <Thumb preview={preview} className="size-20" />
          <span className="font-medium leading-tight">{block.name}</span>
        </button>
      ))}
    </div>
  )
}

export function InspirationDialog({
  open,
  onOpenChange,
  onPickFace,
  onAddBlock,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPickFace: (f: GalleryFace) => void
  onAddBlock: (b: Block) => void
}) {
  const [style, setStyle] = useState('All')
  const faces = FACE_PREVIEWS.filter(({ face }) => style === 'All' || face.style === style)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Inspiration</DialogTitle>
          <DialogDescription>Start from a ready-made face, or add a block to the face you’re editing. Everything stays editable.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="faces">
          <TabsList>
            <TabsTrigger value="faces">Faces</TabsTrigger>
            <TabsTrigger value="blocks">Blocks</TabsTrigger>
          </TabsList>
          <TabsContent value="faces" className="flex flex-col gap-3">
            <ToggleGroup type="single" variant="outline" size="sm" value={style} onValueChange={(v) => v && setStyle(v)} className="flex-wrap">
              {['All', ...STYLES].map((s) => (
                <ToggleGroupItem key={s} value={s}>
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ScrollArea className="h-[60vh]">
              <div className="grid grid-cols-2 gap-3 pr-3 sm:grid-cols-3">
                {faces.map(({ face, preview }) => (
                  <button
                    key={face.id}
                    type="button"
                    onClick={() => onPickFace(face)}
                    className="group flex flex-col items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/60 hover:bg-accent"
                  >
                    <Thumb preview={preview} />
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{face.name}</span>
                        <Badge variant="secondary">{face.style}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{face.blurb}</p>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
          <TabsContent value="blocks">
            <ScrollArea className="h-[60vh]">
              <div className="grid grid-cols-2 gap-3 pr-3 sm:grid-cols-4">
                {BLOCK_PREVIEWS.map(({ block, preview }) => (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => onAddBlock(block)}
                    className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center transition-colors hover:border-primary/60 hover:bg-accent"
                  >
                    <Thumb preview={preview} className="size-24" />
                    <span className="flex items-center gap-1 text-sm font-medium">
                      <Plus className="size-3.5" />
                      {block.name}
                    </span>
                    <span className="text-xs text-muted-foreground">{block.blurb}</span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
