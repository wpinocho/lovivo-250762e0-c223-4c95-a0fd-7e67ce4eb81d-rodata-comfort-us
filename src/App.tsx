import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect, useRef, lazy, Suspense } from "react";
import { trackPageView } from "@/lib/tracking-utils";
import { useURLCartLoader } from "@/hooks/useURLCartLoader";
import { CartProvider } from "@/contexts/CartContext";
import { CartUIProvider } from "@/components/CartProvider";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { PixelProvider } from "@/contexts/PixelContext";
import { PostHogProvider } from "@/contexts/PostHogContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const Product = lazy(() => import('./pages/Product'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Checkout = lazy(() => import('./pages/Checkout'));
const ThankYou = lazy(() => import('./pages/ThankYou'));
const Cart = lazy(() => import('./pages/Cart'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const Bundle = lazy(() => import('./pages/Bundle'));
const MySubscriptions = lazy(() => import('./pages/MySubscriptions'));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const PendingPayment = lazy(() => import('./pages/PendingPayment'));
const OrderTrack = lazy(() => import('./pages/OrderTrack'));
const ConfirmDelivery = lazy(() => import('./pages/ConfirmDelivery'));

const queryClient = new QueryClient();

// Component to track page views on route changes AND scroll to top
function PageViewTracker() {
  const location = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    // The INITIAL pageview is fired once by the providers (PostHog `loaded`
    // callback + Pixel init) where load timing is guaranteed. Skipping it here
    // avoids a double PageView on first load. PageViewTracker owns SPA navigations.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    trackPageView();
  }, [location.pathname]);

  return null;
}

/** Loads cart from URL params (?items=...) on any page */
function URLCartLoader() {
  useURLCartLoader();
  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <SettingsProvider>
      <PixelProvider>
        <PostHogProvider>
          <AuthProvider>
            <CartProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <CartUIProvider>
                    <PageViewTracker />
                    <URLCartLoader />
                    <Suspense fallback={<div className="min-h-screen" />}>
                      <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/products/:slug" element={<Product />} />
                        <Route path="/productos/:slug" element={<Product />} />
                        <Route path="/bundle/:slug" element={<Bundle />} />
                        <Route path="/cart" element={<Cart />} />
                        <Route path="/checkout" element={<Checkout />} />
                        <Route path="/pagar" element={<Checkout />} />
                        <Route path="/thank-you" element={<ThankYou />} />
                        <Route path="/thank-you/:orderId" element={<ThankYou />} />
                        <Route path="/gracias" element={<ThankYou />} />
                        <Route path="/gracias/:orderId" element={<ThankYou />} />
                        <Route path="/order/confirm" element={<ConfirmDelivery />} />
                        <Route path="/pedido/confirmar" element={<ConfirmDelivery />} />
                        <Route path="/my-orders" element={<MyOrders />} />
                        <Route path="/orders/track" element={<OrderTrack />} />
                        <Route path="/orders/track/:token" element={<OrderTrack />} />
                        <Route path="/my-subscriptions" element={<MySubscriptions />} />
                        <Route path="/blog" element={<Blog />} />
                        <Route path="/blog/:slug" element={<BlogPost />} />
                        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                        <Route path="/pending-payment/:orderId" element={<PendingPayment />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </CartUIProvider>
                </BrowserRouter>
              </TooltipProvider>
            </CartProvider>
          </AuthProvider>
        </PostHogProvider>
      </PixelProvider>
    </SettingsProvider>
  </QueryClientProvider>
);

export default App;