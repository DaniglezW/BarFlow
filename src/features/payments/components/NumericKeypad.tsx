import { Delete } from 'lucide-react'
import { TouchButton } from '@/components/ui/TouchButton'

interface NumericKeypadProps {
  disabled?: boolean
  onDigit: (digit: string) => void
  onBackspace: () => void
  onSeparator?: () => void
  onClear?: () => void
}

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

export function NumericKeypad({
  disabled = false,
  onDigit,
  onSeparator,
  onBackspace,
  onClear,
}: NumericKeypadProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {digits.map((digit) => (
        <TouchButton
          key={digit}
          size="xl"
          fullWidth
          disabled={disabled}
          onClick={() => onDigit(digit)}
        >
          {digit}
        </TouchButton>
      ))}

      {onSeparator ? (
        <TouchButton size="xl" fullWidth disabled={disabled} onClick={onSeparator}>
          ,
        </TouchButton>
      ) : (
        <TouchButton size="xl" fullWidth disabled={disabled} onClick={onClear}>
          C
        </TouchButton>
      )}
      <TouchButton size="xl" fullWidth disabled={disabled} onClick={() => onDigit('0')}>
        0
      </TouchButton>
      <TouchButton
        size="xl"
        fullWidth
        disabled={disabled}
        aria-label="Borrar"
        onClick={onBackspace}
      >
        <Delete className="h-6 w-6" aria-hidden />
      </TouchButton>
    </div>
  )
}
