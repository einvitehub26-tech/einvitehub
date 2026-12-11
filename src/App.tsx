import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { LogOut, ShieldAlert } from 'lucide-react';
import { fetchBootstrap, logoutAdmin, verifyAdminSession, type BootstrapPayload } from './lib/api';
import { getBrowserSupabase } from './lib/supabase';
import { buildGeneralWhatsAppMessage, syncFavicon } from './lib/utils';
import type { DemoTemplate } from './types';
import { BrandLogo } from './components/BrandLogo';
import { PublicHeader } from './components/PublicHeader';
import { PublicFooter } from './components/PublicFooter';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { BackToTop } from './components/BackToTop';
import { ScrollProgressBar } from './components/MotionPrimitives';
import { SeoHead } from './components/SeoHead';
import { WhatsAppContactModal } from './components/WhatsAppContactModal';
import { PersonalizeModal } from './components/PersonalizeModal';
import { HomePage } from './pages/HomePage';
import { DesignsPage } from './pages/DesignsPage';
import { DemoPreviewPage } from './pages/DemoPreviewPage';
import { LiveDemoExperiencePage } from './pages/LiveDemoExperiencePage';
import { CustomerInvitationPage } from './pages/CustomerInvitationPage';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contactModalMsg, setContactModalMsg] = useState<string | null>(null);
  const [personalizingDemo, setPersonalizingDemo] = useState<DemoTemplate | null>(null);
  const [isAdminSignedIn, setIsAdminSignedIn] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [signingOutGate, setSigningOutGate] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await fetchBootstrap();
      setBootstrap(data);
      setError('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    let active = true;
    const sb = getBrowserSupabase();
    if (!sb) {
      setAdminCheckDone(true);
      return;
    }

    async function checkSession() {
      try {
        const { data } = await sb!.auth.getSession();
        if (!data.session?.access_token) {
          if (active) setIsAdminSignedIn(false);
          return;
        }
        try {
          const me = await verifyAdminSession();
          if (active) setIsAdminSignedIn(Boolean(me.user));
        } catch {
          await logoutAdmin();
          if (active) setIsAdminSignedIn(false);
        }
      } finally {
        if (active) setAdminCheckDone(true);
      }
    }

    checkSession();

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session?.access_token) {
        setIsAdminSignedIn(false);
      } else {
        setIsAdminSignedIn(true);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    syncFavicon(bootstrap?.settings?.logo_url);
  }, [bootstrap?.settings?.logo_url]);

  const isOnAdminRoute =
    location.pathname === '/admnrfq' || location.pathname.startsWith('/admnrfq/');

  if (loading || !adminCheckDone) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0]">
        <div className="text-center space-y-2">
          <div className="font-display text-2xl font-semibold text-[#2A2421] tracking-tight">
            E-Invite Hub
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9E7B47]">Preparing Studio</p>
        </div>
      </div>
    );
  }

  if (error || !bootstrap) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F0] px-4 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#2A2421]">E-Invite Hub</h1>
        <p className="mt-2 text-sm text-[#5C5852]">{error || 'Unable to load storefront data.'}</p>
        <button
          type="button"
          onClick={loadBootstrap}
          className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#5C1E2E] rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  const { settings, categories, featuredDemos, testimonials, faqs } = bootstrap;

  if (isAdminSignedIn && !isOnAdminRoute) {
    const handleSignOutAndContinue = async () => {
      setSigningOutGate(true);
      try {
        await logoutAdmin();
        setIsAdminSignedIn(false);
      } finally {
        setSigningOutGate(false);
      }
    };

    return (
      <>
        <SeoHead
          title={`Sign Out Required | ${settings.business_name}`}
          description="Sign out from the administrator session before visiting public pages."
          canonicalPath={location.pathname}
          noindex
        />
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-[#E5E1DA] rounded-xl p-7 sm:p-8 shadow-sm text-center">
            <div className="flex justify-center mb-5">
              <BrandLogo logoUrl={settings.logo_url} businessName={settings.business_name} />
            </div>
            <div className="w-11 h-11 rounded-full bg-[#F3F1ED] border border-[#E5E1DA] flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-5 h-5 text-[#5C1E2E]" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#2A2421]">
              Admin Session Active
            </h1>
            <p className="mt-2.5 text-sm text-[#5C5852] leading-relaxed">
              You are currently signed in to the admin panel. Please sign out first before opening the home page or any other public page.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                to="/admnrfq"
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#5C1E2E] hover:bg-[#471522] rounded-lg transition-colors"
              >
                Return to Admin Panel
              </Link>
              <button
                type="button"
                disabled={signingOutGate}
                onClick={handleSignOutAndContinue}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-[#2A2421] bg-white border border-[#E5E1DA] hover:bg-[#F3F1ED] rounded-lg transition-colors disabled:opacity-60"
              >
                <LogOut className="w-4 h-4 text-[#5C1E2E]" />
                <span>{signingOutGate ? 'Signing Out...' : 'Sign Out & Open Page'}</span>
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  const PublicLayout = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0]">
      <ScrollProgressBar />
      <PublicHeader
        settings={settings}
        onContactFallback={() => setContactModalMsg(buildGeneralWhatsAppMessage())}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter
        settings={settings}
        categories={categories}
        onContactFallback={() => setContactModalMsg(buildGeneralWhatsAppMessage())}
      />
      <BackToTop />
      <FloatingWhatsApp
        settings={settings}
        onFallbackClick={() => setContactModalMsg(buildGeneralWhatsAppMessage())}
      />
      <WhatsAppContactModal
        open={Boolean(contactModalMsg)}
        onClose={() => setContactModalMsg(null)}
        message={contactModalMsg || ''}
        settings={settings}
      />
      <PersonalizeModal
        demo={personalizingDemo}
        onClose={() => setPersonalizingDemo(null)}
        settings={settings}
      />
    </div>
  );

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route
          path="/"
          element={
            <PublicLayout>
              <HomePage
                settings={settings}
                categories={categories}
                featuredDemos={featuredDemos}
                testimonials={testimonials}
                faqs={faqs}
                onOpenContactModal={(msg) => setContactModalMsg(msg)}
                onPersonalizeDemo={(demo) => setPersonalizingDemo(demo)}
              />
            </PublicLayout>
          }
        />
        <Route
          path="/designs"
          element={
            <PublicLayout>
              <DesignsPage
                settings={settings}
                categories={categories}
                onOpenContactModal={(msg) => setContactModalMsg(msg)}
                onPersonalizeDemo={(demo) => setPersonalizingDemo(demo)}
              />
            </PublicLayout>
          }
        />
        <Route
          path="/category/:slug"
          element={
            <PublicLayout>
              <DesignsPage
                settings={settings}
                categories={categories}
                onOpenContactModal={(msg) => setContactModalMsg(msg)}
                onPersonalizeDemo={(demo) => setPersonalizingDemo(demo)}
              />
            </PublicLayout>
          }
        />
        <Route
          path="/demo/:slug"
          element={
            <PublicLayout>
              <DemoPreviewPage
                settings={settings}
                onPersonalizeDemo={(demo) => setPersonalizingDemo(demo)}
              />
            </PublicLayout>
          }
        />
        <Route
          path="/live-demo/:slug"
          element={<LiveDemoExperiencePage settings={settings} />}
        />
        <Route
          path="/invite/:slug/:demoId"
          element={<CustomerInvitationPage settings={settings} />}
        />
        <Route
          path="/invite/:slug"
          element={<CustomerInvitationPage settings={settings} />}
        />
        <Route
          path="/admnrfq/*"
          element={<AdminPage publicSettings={settings} onPublicRefresh={loadBootstrap} />}
        />
        <Route
          path="*"
          element={
            <PublicLayout>
              <NotFoundPage settings={settings} />
            </PublicLayout>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </MotionConfig>
  );
}
