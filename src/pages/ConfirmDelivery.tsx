import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EcommerceTemplate } from '@/templates/EcommerceTemplate'
import { ConfirmDeliveryCard } from '@/components/ConfirmDeliveryCard'
import { callEdge } from '@/lib/edge'

interface LoadedOrder {
  order_number?: string
  shipping_address?: any
  contact_phone?: string | null
  contact_confirmed_at?: string | null
}

const SHIPPED = new Set(['shipped', 'delivered', 'fulfilled', 'cancelled', 'canceled', 'refunded'])

/** /order/confirm?token=… — opened from the "confirm your delivery details" email. */
const ConfirmDelivery = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [order, setOrder] = useState<LoadedOrder | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'invalid'>('loading')

  useEffect(() => {
    if (!token) { setState('invalid'); return }
    let cancelled = false
    ;(async () => {
      try {
        const res = await callEdge('order-get', { checkout_token: token })
        const o = res?.order || res
        const status = String(o?.status || res?.status || '').toLowerCase()
        const hasTracking = !!(o?.tracking_number || res?.tracking_number)
        if (cancelled) return
        if (!res || res.error || !o || SHIPPED.has(status) || hasTracking) { setState('invalid'); return }
        setOrder({
          order_number: o.order_number || res.order_number,
          shipping_address: o.shipping_address || res.shipping_address,
          contact_phone: res.contact_phone ?? o.contact_phone,
          contact_confirmed_at: res.contact_confirmed_at ?? o.contact_confirmed_at,
        })
        setState('ready')
      } catch {
        if (!cancelled) setState('invalid')
      }
    })()
    return () => { cancelled = true }
  }, [token])

  return (
    <EcommerceTemplate pageTitle="Confirm Delivery Details" showCart={true}>
      <div className="container mx-auto px-4 py-8 max-w-xl">
        {state === 'loading' && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        )}

        {state === 'invalid' && (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center space-y-4">
              <Package className="h-10 w-10 text-muted-foreground mx-auto" />
              <h1 className="text-xl font-semibold text-foreground">Invalid link or order already shipped</h1>
              <Button asChild variant="outline">
                <Link to="/orders/track">Track my order</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {state === 'ready' && order && (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold text-foreground">Confirm your delivery details</h1>
              {order.order_number && (
                <Badge variant="secondary" className="text-sm">Order #{order.order_number}</Badge>
              )}
            </div>
            <ConfirmDeliveryCard
              checkoutToken={token}
              shippingAddress={order.shipping_address}
              phone={order.contact_phone || order.shipping_address?.phone}
              contactConfirmedAt={order.contact_confirmed_at}
              source="email_link"
              onSaved={saved => setOrder(prev => prev ? { ...prev, ...saved } : prev)}
            />
          </div>
        )}
      </div>
    </EcommerceTemplate>
  )
}

export default ConfirmDelivery