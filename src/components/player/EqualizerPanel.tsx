import { useEqStore, EQ_PRESETS } from '@/stores/eq-store'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export function EqualizerPanel() {
  const bands = useEqStore((s) => s.bands)
  const activePreset = useEqStore((s) => s.activePreset)
  const enabled = useEqStore((s) => s.enabled)
  const setBandGain = useEqStore((s) => s.setBandGain)
  const applyPreset = useEqStore((s) => s.applyPreset)
  const setEnabled = useEqStore((s) => s.setEnabled)

  return (
    <div className="space-y-3 p-4 w-80">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Equalizer</h3>
        <Button
          variant={enabled ? 'default' : 'outline'}
          size="sm"
          className="h-6 text-xs"
          onClick={() => setEnabled(!enabled)}
        >
          {enabled ? 'On' : 'Off'}
        </Button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1">
        {EQ_PRESETS.map((preset) => (
          <Badge
            key={preset.name}
            variant={activePreset === preset.name ? 'default' : 'outline'}
            className="cursor-pointer select-none text-xs"
            onClick={() => applyPreset(preset)}
          >
            {preset.name}
          </Badge>
        ))}
      </div>

      {/* Band sliders - horizontal layout */}
      <div className="space-y-2">
        {bands.map((band, i) => (
          <div key={band.frequency} className="flex items-center gap-3">
            <span className="text-[11px] text-muted-foreground w-12 text-right shrink-0">
              {band.frequency >= 1000 ? `${band.frequency / 1000}kHz` : `${band.frequency}Hz`}
            </span>
            <Slider
              value={[band.gain]}
              min={-12}
              max={12}
              step={1}
              onValueChange={(v) => setBandGain(i, v[0])}
              disabled={!enabled}
              className="flex-1"
            />
            <span className="text-[11px] text-muted-foreground w-9 tabular-nums shrink-0">
              {band.gain > 0 ? '+' : ''}{band.gain}dB
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
