import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { fetchBootstrap, type BootstrapPayload } from './lib/api';
import { buildGeneralWhatsAppMessage, syncFavicon } from './lib/utils';
import type { DemoTemplate } from './types';
import { PublicHeader } from './components/PublicHeader';
import { PublicFooter } from './components/PublicFooter';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { BackToTop } from './components/BackToTop';
import { ScrollProgressBar } from './components/MotionPrimitives';
import { WhatsAppContactModal } from './components/WhatsAppContactModal';
import { PersonalizeModal } from './components/PersonalizeModal';
import { HomePage } from './pages/HomePage';
import { DesignsPage } from './pages/DesignsPage';
import { DemoPreviewPage } from './pages/DemoPreviewPage';
import { LiveDemoExperiencePage } from './pages/LiveDemoExperiencePage';
import { CustomerInvitationPage } from './pages/CustomerInvitationPage';
import { AdminPage } from './pages/AdminPage';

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
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contactModalMsg, setContactModalMsg] = useState<string | null>(null);
  const [personalizingDemo, setPersonalizingDemo] = useState<DemoTemplate | null>(null);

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
    syncFavicon(bootstrap?.settings?.logo_url);
  }, [bootstrap?.settings?.logo_url]);

  if (loading) {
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
