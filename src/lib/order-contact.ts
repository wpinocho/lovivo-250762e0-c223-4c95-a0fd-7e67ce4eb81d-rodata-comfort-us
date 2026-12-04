import { callEdgeOnce } from './edge'

export type ContactSource = 'thank_you' | 'email_link'

export interface ContactOrder {
  contact_phone?: string | null
  shipping_address?: any
  contact_confirmed_at?: string | null
}

export type UpdateContactResult =
  | { kind: 'ok'; order: ContactOrder }
  | { kind: 'locked' }
  | { kind: 'error'; message: string }

export interface UpdateContactInput {
  checkout_token: string
  phone?: string
  shipping_address?: Record<string, any>
  confirm: boolean
  source: ContactSource
}

const GENERIC_ERROR = "We couldn't save your details. Please try again."

export const confirmedKey = (checkoutToken: string) => `contact_confirmed:${checkoutToken}`

/** The address must never carry the phone — the server stores it separately. */
export function stripPhone(address: Record<string, any> | null | undefined): Record<string, any> {
  if (!address) return {}
  const { phone: _phone, ...rest } = address
  return rest
}

/**
 * Single POST (no retry) that keeps the body on 4xx: a 409 carries
 * `{ locked: true }` and a 400 carries a user-facing `message`.
 */
export async function updateOrderContact(input: UpdateContactInput): Promise<UpdateContactResult> {
  const body: UpdateContactInput = {
    ...input,
    shipping_address: input.shipping_address ? stripPhone(input.shipping_address) : undefined,
  }
  try {
    const { ok, status, data } = await callEdgeOnce('order-update-contact', body)
    if (status === 409 || data?.locked) return { kind: 'locked' }
    if (ok && data?.ok) return { kind: 'ok', order: data.order || {} }
    return { kind: 'error', message: data?.message || GENERIC_ERROR }
  } catch {
    return { kind: 'error', message: GENERIC_ERROR }
  }
}