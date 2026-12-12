import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  MailCheck,
  Menu,
  MessageSquareQuote,
  Palette,
  Plus,
  Settings as SettingsIcon,
  Share2,
  Star,
  X,
} from 'lucide-react';
import {
  adminApi,
  fetchAuthStatus,
  loginAdmin,
  logoutAdmin,
  verifyAdminSession,
  type AuthStatus,
} from '../lib/api';
import { isSupabaseConfiguredInBrowser } from '../lib/supabase';
import type {
  AdminStats,
  Category,
  CustomerInvitation,
  DemoTemplate,
  EnquiryOrder,
  FAQItem,
  MediaAsset,
  Testimonial,
  WebsiteSettings,
} from '../types';
import { BrandLogo } from '../components/BrandLogo';
import { SeoHead } from '../components/SeoHead';
import { syncFavicon } from '../lib/utils';
import {
  AdminCategoriesSection,
  AdminDemosSection,
  AdminFeaturedSection,
} from '../components/admin/AdminSectionsCatalog';
import {
  AdminEnquiriesSection,
  AdminInvitationsSection,
} from '../components/admin/AdminSectionsOperations';
import {
  AdminFaqsSection,
  AdminMediaLibrarySection,
  AdminSettingsSection,
  AdminTestimonialsSection,
} from '../components/admin/AdminSectionsContent';

type AdminTab =
  | 'dashboard'
  | 'demos'
  | 'categories'
  | 'featured'
  | 'invitations'
  | 'enquiries'
  | 'testimonials'
  | 'faqs'
  | 'media'
  | 'content'
  | 'social'
  | 'seo'
  | 'general';

export function AdminPage({
  publicSettings,
  onPublicRefresh,
}: {
  publicSettings?: WebsiteSettings;
  onPublicRefresh?: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [adminUser, setAdminUser] = useState<{ email: string; role: string } | null>(null);
  const [storageMode, setStorageMode] = useState('supabase');
  const [authLoading, setAuthLoading] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [demos, setDemos] = useState<DemoTemplate[]>([]);
  const [invitations, setInvitations] = useState<CustomerInvitation[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryOrder[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [sRes, cRes, dRes, iRes, eRes, tRes, fRes, mRes, cfgRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getCategories(),
        adminApi.getDemos(),
        adminApi.getInvitations(),
        adminApi.getEnquiries(),
        adminApi.getTestimonials(),
        adminApi.getFaqs(),
        adminApi.getMedia(),
        adminApi.getSettings(),
      ]);
      setStats(sRes.stats);
      setCategories(cRes.categories);
      setDemos(dRes.demos);
      setInvitations(iRes.invitations);
      setEnquiries(eRes.enquiries);
      setTestimonials(tRes.testimonials);
      setFaqs(fRes.faqs);
      setMediaAssets(mRes.assets);
      setSettings(cfgRes.settings);
      if (onPublicRefresh) await onPublicRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setDataLoading(false);
    }
  }, [notify, onPublicRefresh]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const status = await fetchAuthStatus();
        if (!active) return;
        setAuthStatus(status);
        try {
          const me = await verifyAdminSession();
          if (active && me.user) {
            setAdminUser(me.user);
            setStorageMode(me.mode || 'supabase');
          }
        } catch {
          // Not authenticated yet
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (adminUser) {
      loadAllAdminData();
    }
  }, [adminUser, loadAllAdminData]);

  const effectiveLogoUrl = settings?.logo_url ?? publicSettings?.logo_url ?? '';
  const effectiveBusinessName =
    settings?.business_name || publicSettings?.business_name || 'E-Invite Hub';

  useEffect(() => {
    syncFavicon(effectiveLogoUrl);
  }, [effectiveLogoUrl]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError('');
    try {
      const res = await loginAdmin(authEmail, authPassword);
      setAdminUser(res.user);
      setStorageMode(res.mode || 'supabase');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAdminUser(null);
    setAuthPassword('');
  };

  const handleLogoutAndOpenSite = async () => {
    await logoutAdmin();
    setAdminUser(null);
    setAuthPassword('');
    navigate('/');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0] text-sm text-[#5C5852]">
        Verifying administrator access...
      </div>
    );
  }

  if (!adminUser) {
    const supabaseMissing =
      !isSupabaseConfiguredInBrowser || (authStatus && !authStatus.supabaseServerConfigured);

    return (
      <>
        <SeoHead
          title="Admin Sign In | E-Invite Hub"
          description="Authorized administrator access for E-Invite Hub."
          canonicalPath="/admnrfq"
          noindex
        />
        <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-[#E5E1DA] rounded-xl p-7 sm:p-8 shadow-sm">
            <div className="flex justify-center mb-6">
              <BrandLogo logoUrl={effectiveLogoUrl} businessName={effectiveBusinessName} />
            </div>

            <div className="text-center mb-6">
              <div className="w-10 h-10 rounded-full bg-[#F3F1ED] border border-[#E5E1DA] flex items-center justify-center mx-auto mb-3">
                <Lock className="w-4 h-4 text-[#8C6D32]" />
              </div>
              <h1 className="font-display text-3xl font-semibold text-[#191816]">
                Administrator Sign In
              </h1>
              <p className="mt-1.5 text-xs text-[#5C5852]">
                Sign in with your Supabase Auth administrator account. Public customer accounts are disabled.
              </p>
            </div>

            {supabaseMissing && (
              <div className="mb-4 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                Configure <code className="font-mono-tabular">VITE_SUPABASE_URL</code>,{' '}
                <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code>,{' '}
                <code className="font-mono-tabular">SUPABASE_URL</code>, and{' '}
                <code className="font-mono-tabular">SUPABASE_SERVICE_ROLE_KEY</code> in Cloudflare Pages environment variables, then create an admin user in Supabase Auth and add them to{' '}
                <code className="font-mono-tabular">public.admin_users</code>.
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5852] mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@einvitehub.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5852] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
                />
              </div>

              {authError && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 text-sm font-medium text-white bg-[#191816] hover:bg-[#2F2D29] rounded-lg transition-colors disabled:opacity-60"
              >
                {authSubmitting ? 'Authenticating...' : 'Sign In to Admin Panel'}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#E5E1DA] text-center">
              <Link to="/" className="text-xs text-[#5C5852] hover:text-[#191816]">
                Return to Public Website
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'demos', label: 'Demo Management', icon: Palette },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'featured', label: 'Featured Demos', icon: Star },
    { id: 'invitations', label: 'Customer Invitations', icon: MailCheck },
    { id: 'enquiries', label: 'Enquiries & Orders', icon: ClipboardList },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
    { id: 'faqs', label: 'FAQs', icon: HelpCircle },
    { id: 'media', label: 'Media Library', icon: ImageIcon },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'social', label: 'Social Media Settings', icon: Share2 },
    { id: 'seo', label: 'SEO Settings', icon: Globe },
    { id: 'general', label: 'General Settings', icon: SettingsIcon },
  ];

  const activeNavLabel = navItems.find((n) => n.id === tab)?.label || 'Dashboard';

  const selectTab = (next: AdminTab) => {
    setTab(next);
    setMobileNavOpen(false);
  };

  return (
    <>
      <SeoHead
        title={`${activeNavLabel} | E-Invite Hub Admin`}
        description="E-Invite Hub administration panel."
        canonicalPath="/admnrfq"
        noindex
      />

      <div className="min-h-screen bg-[#FAF9F7] flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-[#E5E1DA] shrink-0">
          <div className="h-16 px-5 border-b border-[#E5E1DA] flex items-center">
            <BrandLogo logoUrl={effectiveLogoUrl} businessName={effectiveBusinessName} size="sm" />
          </div>

          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                    isActive
                      ? 'bg-[#5C1E2E] text-white'
                      : 'text-[#5C5852] hover:bg-[#F3F1ED] hover:text-[#191816]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C8A96A]' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#E5E1DA] space-y-2 text-xs">
            <div className="text-[#5C5852] truncate">{adminUser.email}</div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleLogoutAndOpenSite}
                className="inline-flex items-center gap-1 text-[#8C6D32] hover:underline"
              >
                <span>Sign Out &amp; View Site</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-[#5C5852] hover:text-red-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-xl">
              <div className="h-16 px-4 border-b border-[#E5E1DA] flex items-center justify-between">
                <BrandLogo logoUrl={effectiveLogoUrl} businessName={effectiveBusinessName} size="sm" />
                <button type="button" onClick={() => setMobileNavOpen(false)} className="p-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-left ${
                        isActive ? 'bg-[#5C1E2E] text-white' : 'text-[#5C5852] hover:bg-[#F3F1ED]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-[#E5E1DA] flex items-center justify-between text-xs">
                <span className="truncate text-[#5C5852]">{adminUser.email}</span>
                <button type="button" onClick={handleLogout} className="text-red-700 font-medium">
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-white border-b border-[#E5E1DA] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden p-2 rounded-lg border border-[#E5E1DA] text-[#191816]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-xs text-[#5C5852] hidden sm:inline">Admin /</span>
              <span className="text-sm font-semibold text-[#191816] truncate">{activeNavLabel}</span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1DA] rounded-lg hover:bg-[#F3F1ED] whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 text-[#5C1E2E]" />
                <span>Sign Out</span>
              </button>
            </div>
          </header>

          {toast && (
            <div
              className={`mx-4 sm:mx-6 lg:mx-8 mt-4 px-4 py-3 rounded-lg text-sm border ${
                toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {toast.message}
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1200px] w-full">
            {dataLoading && !stats ? (
              <div className="text-sm text-[#5C5852]">Loading workspace data...</div>
            ) : (
              <>
                {tab === 'dashboard' && (
                  <div className="space-y-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#191816]">
                          Studio Overview
                        </h1>
                        <p className="text-sm text-[#5C5852] mt-1">
                          Manage invitation demos, categories, personalized client URLs, and enquiries.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => selectTab('demos')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#5C1E2E] rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Demo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectTab('invitations')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E5E1DA] bg-white rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Customer Invite</span>
                        </button>
                      </div>
                    </div>

                    {/* KPI Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {[
                        { label: 'Total Demos', value: stats?.total_demos ?? 0 },
                        { label: 'Active Demos', value: stats?.active_demos ?? 0 },
                        { label: 'Draft Demos', value: stats?.draft_demos ?? 0 },
                        { label: 'Featured Demos', value: stats?.featured_demos ?? 0 },
                        { label: 'Active Categories', value: stats?.active_categories ?? 0 },
                        { label: 'Published Invitations', value: stats?.published_invitations ?? 0 },
                        { label: 'Total Sales (Invitations)', value: stats?.total_invitations ?? 0 },
                        { label: 'Pending Enquiries', value: stats?.pending_enquiries ?? 0 },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="bg-white border border-[#E5E1DA] rounded-xl p-5"
                        >
                          <div className="text-xs text-[#5C5852]">{kpi.label}</div>
                          <div className="mt-2 font-display text-3xl font-semibold text-[#191816] tabular-nums">
                            {kpi.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Recent Activity */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="bg-white border border-[#E5E1DA] rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-sans text-sm font-semibold text-[#191816]">
                            Template Sales
                          </h2>
                          <button
                            type="button"
                            onClick={() => selectTab('demos')}
                            className="text-xs text-[#8C6D32]"
                          >
                            Manage
                          </button>
                        </div>
                        {demos.length === 0 ? (
                          <p className="text-xs text-[#5C5852] py-4">No demos uploaded yet.</p>
                        ) : (
                          <div className="divide-y divide-[#E5E1DA]">
                            {demos
                              .slice()
                              .sort(
                                (a, b) =>
                                  (b.sales_count ?? 0) - (a.sales_count ?? 0) ||
                                  a.display_order - b.display_order
                              )
                              .slice(0, 5)
                              .map((d) => {
                                const sc = d.sales_count ?? 0;
                                return (
                                  <div key={d.id} className="py-2.5 flex justify-between gap-2 text-xs">
                                    <span className="font-medium text-[#191816] truncate">
                                      {d.name}{' '}
                                      <span className="font-mono-tabular text-[#5C5852]">
                                        ({d.demo_code})
                                      </span>
                                    </span>
                                    <span className="font-mono-tabular text-[#5C5852] shrink-0">
                                      {sc} {sc === 1 ? 'sale' : 'sales'}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>

                      <div className="bg-white border border-[#E5E1DA] rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-sans text-sm font-semibold text-[#191816]">
                            Recent Customer Invitations
                          </h2>
                          <button
                            type="button"
                            onClick={() => selectTab('invitations')}
                            className="text-xs text-[#8C6D32]"
                          >
                            Manage
                          </button>
                        </div>
                        {invitations.length === 0 ? (
                          <p className="text-xs text-[#5C5852] py-4">
                            No customer invitations created yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-[#E5E1DA]">
                            {invitations.slice(0, 5).map((inv) => (
                              <div key={inv.id} className="py-2.5 flex justify-between gap-2 text-xs">
                                <span className="font-medium text-[#191816] truncate">
                                  {inv.couple_or_person_names}
                                </span>
                                <span className="capitalize text-[#5C5852] shrink-0">
                                  {inv.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="bg-white border border-[#E5E1DA] rounded-xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-sans text-sm font-semibold text-[#191816]">
                            Recent Enquiries
                          </h2>
                          <button
                            type="button"
                            onClick={() => selectTab('enquiries')}
                            className="text-xs text-[#8C6D32]"
                          >
                            Manage
                          </button>
                        </div>
                        {enquiries.length === 0 ? (
                          <p className="text-xs text-[#5C5852] py-4">No enquiries logged yet.</p>
                        ) : (
                          <div className="divide-y divide-[#E5E1DA]">
                            {enquiries.slice(0, 5).map((e) => (
                              <div key={e.id} className="py-2.5 flex justify-between gap-2 text-xs">
                                <span className="font-medium text-[#191816] truncate">
                                  {e.customer_name}
                                </span>
                                <span className="text-[#5C5852] shrink-0">{e.order_status}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'demos' && (
                  <AdminDemosSection
                    demos={demos}
                    categories={categories}
                    mediaAssets={mediaAssets}
                    onRefresh={loadAllAdminData}
                    onMediaUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    notify={notify}
                  />
                )}

                {tab === 'categories' && (
                  <AdminCategoriesSection
                    categories={categories}
                    mediaAssets={mediaAssets}
                    onRefresh={loadAllAdminData}
                    onMediaUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    notify={notify}
                  />
                )}

                {tab === 'featured' && (
                  <AdminFeaturedSection
                    demos={demos}
                    onRefresh={loadAllAdminData}
                    notify={notify}
                  />
                )}

                {tab === 'invitations' && settings && (
                  <AdminInvitationsSection
                    invitations={invitations}
                    demos={demos}
                    settings={settings}
                    mediaAssets={mediaAssets}
                    onRefresh={loadAllAdminData}
                    onMediaUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                    notify={notify}
                  />
                )}

                {tab === 'enquiries' && (
                  <AdminEnquiriesSection
                    enquiries={enquiries}
                    demos={demos}
                    categories={categories}
                    invitations={invitations}
                    onRefresh={loadAllAdminData}
                    notify={notify}
                  />
                )}

                {tab === 'testimonials' && (
                  <AdminTestimonialsSection
                    testimonials={testimonials}
                    onRefresh={loadAllAdminData}
                    notify={notify}
                  />
                )}

                {tab === 'faqs' && (
                  <AdminFaqsSection
                    faqs={faqs}
                    onRefresh={loadAllAdminData}
                    notify={notify}
                  />
                )}

                {tab === 'media' && (
                  <AdminMediaLibrarySection
                    mediaAssets={mediaAssets}
                    onRefresh={loadAllAdminData}
                    notify={notify}
                  />
                )}

                {(tab === 'content' || tab === 'social' || tab === 'seo' || tab === 'general') &&
                  settings && (
                    <AdminSettingsSection
                      key={tab}
                      section={tab}
                      settings={settings}
                      mediaAssets={mediaAssets}
                      onRefresh={loadAllAdminData}
                      onMediaUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                      notify={notify}
                      storageMode={storageMode}
                    />
                  )}
              </>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
