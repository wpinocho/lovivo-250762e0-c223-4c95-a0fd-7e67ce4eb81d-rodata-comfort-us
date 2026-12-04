import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSettings } from '@/contexts/SettingsContext'
import { formatPhoneForDisplay, isFakeOrMissingPhone, normalizePhoneDigits } from '@/lib/phoneQuality'
import {
  confirmedKey,
  stripPhone,
  updateOrderContact,
  type ContactOrder,
  type ContactSource,
} from '@/lib/order-contact'

interface ConfirmDeliveryCardProps {
  checkoutToken: string
  shippingAddress: any
  phone?: string | null
  source: ContactSource
  contactConfirmedAt?: string | null
  onSaved?: (order: ContactOrder) => void
}

type AddressForm = {
  name: string
  line1: string
  line2: string
  postal_code: string
  city: string
  state: string
  references: string
}

const FIELDS: { key: keyof AddressForm; label: string; autoComplete: string; required?: boolean; half?: boolean }[] = [
  { key: 'name', label: 'Full name', autoComplete: 'name', required: true },
  { key: 'line1', label: 'Street address', autoComplete: 'address-line1', required: true },
  { key: 'line2', label: 'Apt, suite, unit (optional)', autoComplete: 'address-line2' },
  { key: 'postal_code', label: 'ZIP code', autoComplete: 'postal-code', required: true, half: true },
  { key: 'city', label: 'City', autoComplete: 'address-level2', required: true, half: true },
  { key: 'state', label: 'State', autoComplete: 'address-level1', required: true },
  { key: 'references', label: 'Delivery notes (optional)', autoComplete: 'off' },
]

const readConfirmed = (token: string) => {
  try { return localStorage.getItem(confirmedKey(token)) === '1' } catch { return false }
}

const toForm = (a: any): AddressForm => ({
  name: a?.name || `${a?.first_name || ''} ${a?.last_name || ''}`.trim(),
  line1: a?.line1 || a?.address1 || '',
  line2: a?.line2 || a?.address2 || '',
  postal_code: a?.postal_code || a?.zip || '',
  city: a?.city || '',
  state: a?.state || a?.province || '',
  references: a?.references || '',
})

/** Store's texting number, taken from a WhatsApp social link if one exists (US riders text, they don't WhatsApp). */
function useTextNumber(): string | null {
  const { socialLinks } = useSettings()
  const links = (Array.isArray(socialLinks) ? socialLinks : []) as { platform?: string; url?: string }[]
  const wa = links.find(l => /^(whatsapp|wa)$/i.test(l?.platform || ''))
  const digits = (wa?.url || '').replace(/\D/g, '')
  return digits.length >= 10 ? digits : null
}

export function ConfirmDeliveryCard({
  checkoutToken,
  shippingAddress,
  phone,
  source,
  contactConfirmedAt,
  onSaved,
}: ConfirmDeliveryCardProps) {
  const [address, setAddress] = useState<any>(shippingAddress || {})
  const [currentPhone, setCurrentPhone] = useState<string>(phone || '')
  const [confirmed, setConfirmed] = useState<boolean>(() => !!contactConfirmedAt || readConfirmed(checkoutToken))
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneSaved, setPhoneSaved] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<AddressForm>(() => toForm(shippingAddress))
  const [saving, setSaving] = useState<null | 'phone' | 'confirm' | 'address'>(null)
  const [error, setError] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const textNumber = useTextNumber()

  const phoneMissing = isFakeOrMissingPhone(currentPhone)
  const validPhone = phoneMissing ? undefined : normalizePhoneDigits(currentPhone)

  const submit = async (
    kind: 'phone' | 'confirm' | 'address',
    payload: { phone?: string; shipping_address?: Record<string, any>; confirm: boolean },
  ) => {
    setSaving(kind)
    setError(null)
    const res = await updateOrderContact({ checkout_token: checkoutToken, source, ...payload })
    setSaving(null)

    if (res.kind === 'locked') { setLocked(true); return }
    if (res.kind === 'error') { setError(res.message); return }

    const saved = res.order
    if (saved.contact_phone) setCurrentPhone(saved.contact_phone)
    else if (payload.phone) setCurrentPhone(payload.phone)
    if (saved.shipping_address) setAddress(saved.shipping_address)
    else if (payload.shipping_address) setAddress(payload.shipping_address)

    if (payload.confirm) {
      try { localStorage.setItem(confirmedKey(checkoutToken), '1') } catch {}
      setConfirmed(true)
      setEditing(false)
    } else {
      setPhoneSaved(true)
    }
    onSaved?.(saved)
  }

  const savePhone = () => {
    if (isFakeOrMissingPhone(phoneInput)) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }
    submit('phone', { phone: normalizePhoneDigits(phoneInput), confirm: false })
  }

  const saveAddress = () => {
    const missing = FIELDS.filter(f => f.required && !form[f.key].trim())
    if (missing.length) {
      setError(`Please fill in: ${missing.map(f => f.label.toLowerCase()).join(', ')}.`)
      return
    }
    const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
    submit('address', {
      shipping_address: { ...stripPhone(address), ...trimmed },
      phone: validPhone,
      confirm: true,
    })
  }

  const addressLines = [
    address?.name || `${address?.first_name || ''} ${address?.last_name || ''}`.trim(),
    [address?.line1 || address?.address1, address?.line2 || address?.address2].filter(Boolean).join(', '),
    [address?.city, [address?.state || address?.province, address?.postal_code || address?.zip].filter(Boolean).join(' ')]
      .filter(Boolean).join(', '),
    address?.references ? `Notes: ${address.references}` : '',
  ].filter(Boolean)

  const addressBlock = (
    <div className="text-sm text-muted-foreground space-y-0.5 break-words">
      {addressLines.map((l, i) => <p key={i}>{l}</p>)}
      {validPhone && <p>Mobile: {formatPhoneForDisplay(validPhone)}</p>}
    </div>
  )

  if (locked) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground">
        Your order has already shipped.{' '}
        {textNumber ? (
          <>Text us at <a className="font-medium underline" href={`sms:+${textNumber}`}>+{textNumber}</a> for any changes.</>
        ) : (
          <>Reply to your order confirmation email for any changes.</>
        )}
      </div>
    )
  }

  if (confirmed) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          ✓ Delivery details confirmed
        </p>
        {addressBlock}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {phoneMissing && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 space-y-3">
          <p className="flex items-start gap-2 text-sm font-medium text-destructive">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>We're missing your mobile number. The carrier needs it to deliver your order — without it, your package may be returned.</span>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-digit mobile number"
              aria-label="Mobile number"
              value={phoneInput}
              onChange={e => {
                let d = e.target.value.replace(/\D/g, '')
                if (d.length === 11 && d.startsWith('1')) d = d.slice(1)
                setPhoneInput(d.slice(0, 10))
              }}
              className="bg-background"
            />
            <Button onClick={savePhone} disabled={saving !== null} className="sm:w-auto w-full">
              {saving === 'phone' && <Loader2 className="h-4 w-4 animate-spin" />}
              Save mobile number
            </Button>
          </div>
        </div>
      )}

      {phoneSaved && !phoneMissing && (
        <p className="flex items-center gap-2 text-sm text-foreground">
          <CheckCircle2 className="h-4 w-4 text-primary" /> Mobile number saved. Now confirm your address below.
        </p>
      )}

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <MapPin className="h-4 w-4 text-primary" />
          Is your shipping address correct?
        </p>

        {!editing ? (
          <>
            {addressBlock}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                onClick={() => submit('confirm', { phone: validPhone, confirm: true })}
                disabled={phoneMissing || saving !== null}
              >
                {saving === 'confirm' && <Loader2 className="h-4 w-4 animate-spin" />}
                Yes, it's correct
              </Button>
              <Button variant="outline" onClick={() => { setError(null); setEditing(true) }} disabled={saving !== null}>
                Edit address
              </Button>
            </div>
            {phoneMissing && (
              <p className="text-xs text-muted-foreground">Add your mobile number above to confirm.</p>
            )}
          </>
        ) : (
          <form
            className="grid grid-cols-2 gap-3"
            onSubmit={e => { e.preventDefault(); saveAddress() }}
          >
            {FIELDS.map(f => (
              <div key={f.key} className={f.half ? 'col-span-1 space-y-1' : 'col-span-2 space-y-1'}>
                <Label htmlFor={`cdc-${f.key}`} className="text-xs">{f.label}</Label>
                <Input
                  id={`cdc-${f.key}`}
                  autoComplete={f.autoComplete}
                  inputMode={f.key === 'postal_code' ? 'numeric' : undefined}
                  value={form[f.key]}
                  onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="col-span-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button type="submit" disabled={phoneMissing || saving !== null}>
                {saving === 'address' && <Loader2 className="h-4 w-4 animate-spin" />}
                Save address
              </Button>
              <Button type="button" variant="outline" onClick={() => { setError(null); setEditing(false) }} disabled={saving !== null}>
                Cancel
              </Button>
            </div>
            {phoneMissing && (
              <p className="col-span-2 text-xs text-muted-foreground">Add your mobile number above to save.</p>
            )}
          </form>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

export default ConfirmDeliveryCard