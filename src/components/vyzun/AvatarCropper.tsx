import { useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { compressAvatar } from "@/lib/avatar";
import { toast } from "sonner";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/vyzun-store";

const FRAME = 280; // on-screen circle size in px
const OUT = 512;   // exported square size in px
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

/** Keeps the photo covering the whole circle so no empty edges show. */
export function clampOffset(x: number, y: number, zoom: number, w: number, h: number) {
  const base = FRAME / Math.min(w, h);
  const maxX = Math.max(0, (w * base * zoom - FRAME) / 2);
  const maxY = Math.max(0, (h * base * zoom - FRAME) / 2);
  return { x: maxX === 0 ? 0 : Math.min(maxX, Math.max(-maxX, x)), y: maxY === 0 ? 0 : Math.min(maxY, Math.max(-maxY, y)) };
}

/** Circular DP framing: drag to move, pinch or slider to zoom 1x–3x, then export a square photo. */
export function AvatarCropper({ file, onCancel, onSave }: { file: File; onCancel: () => void; onSave: (cropped: File) => void }) {
  const t = useT();
  const [url] = useState(() => URL.createObjectURL(file));
  const [zoom, setZoom] = useState(1);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const setZoomClamped = (z: number) => setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)));

  async function save() {
    if (!area || saving) return;
    setSaving(true);
    try {
      const image = await createImageBitmap(file);
      const canvas = document.createElement("canvas"); canvas.width = OUT; canvas.height = OUT;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Your browser couldn't save the photo.");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, OUT, OUT);
      image.close();
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, "image/jpeg", 0.9));
      if (!blob) throw new Error("Your browser couldn't save the photo.");
      const compressed = await compressAvatar(new File([blob], "dp.jpg", { type: blob.type }));
      onSave(new File([compressed], "dp", { type: compressed.type }));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Choose another photo."); }
    finally { setSaving(false); }
  }

  return (
    <div className="vz-fullscreen fixed inset-0 z-[70] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={t("photo.title")}>
      <header className="flex items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <Button variant="outline" size="icon" onClick={onCancel} aria-label="Back" className="h-10 w-10 rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
        <h2 className="font-display text-lg font-semibold">{t("photo.title")}</h2>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <div className="vz-crop-host relative aspect-square w-full max-w-80 touch-none select-none overflow-hidden">
          <Cropper image={url} crop={crop} zoom={zoom} minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM} aspect={1} cropShape="round" showGrid={false} onCropChange={setCrop} onZoomChange={setZoomClamped} onCropComplete={(_percent, pixels) => setArea(pixels)} />
        </div>
        <div className="flex w-full max-w-xs items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Zoom out" title="Zoom out" onClick={() => setZoomClamped(zoom - 0.2)}><Minus className="h-4 w-4" /></Button>
          <Slider aria-label="Zoom" min={MIN_ZOOM} max={MAX_ZOOM} step={0.01} value={[zoom]} onValueChange={v => setZoomClamped(v[0] ?? 1)} />
          <Button variant="ghost" size="icon" aria-label="Zoom in" title="Zoom in" onClick={() => setZoomClamped(zoom + 0.2)}><Plus className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Button className="bg-gradient-brand h-12 w-full rounded-full text-base" disabled={!area || saving} onClick={() => void save()}>{saving ? <span className="vz-shimmer h-4 w-20 rounded" /> : t("photo.save")}</Button>
      </div>
    </div>
  );
}
