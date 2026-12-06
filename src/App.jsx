import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import api from './services/api';
import {
  School,
  Sparkles,
  CheckCircle2,
  MapPin,
  CreditCard,
  ShieldCheck,
  Users,
  BookOpen,
  Smartphone,
  Download,
  Phone,
  MessageCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  X,
  GraduationCap,
  Send,
  AlertCircle,
  Menu,
  ChevronDown,
  ArrowUp,
} from 'lucide-react';

const SUPPORT_CONTACTS = [
  { label: 'Sales & Support Desk 1', number: '9569403372', raw: '919569403372' },
  { label: 'Sales & Support Desk 2', number: '9793833451', raw: '919793833451' },
];

const ENV_SCHOOL_APP_URL = (import.meta.env.VITE_SCHOOL_APP_URL || '').replace(/\/+$/, '');
const ENV_APP_DOWNLOAD_URL = (import.meta.env.VITE_APP_DOWNLOAD_URL || '').trim();

const FEATURES = [
  {
    icon: MapPin,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'Geo-Fenced GPS Attendance',
    desc: 'Teachers & Principal check in via live GPS within campus radius with single-device phone lock, working hours & audit trail.',
  },
  {
    icon: CreditCard,
    color: 'bg-teal-50 text-teal-700 border-teal-200',
    title: 'Prorated Fees & Auto UPI QR',
    desc: 'Admission-month fee ledger with carry-forward dues, Cash collector tracking, Bank details & scannable UPI QR receipts.',
  },
  {
    icon: ShieldCheck,
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Principal & 8-Module RBAC',
    desc: 'Role-based access for Owner, Principal, Permitted Staff (None/Read/Write per module) & Class Teachers.',
  },
  {
    icon: GraduationCap,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
    title: 'Student 360° & Digital ID Cards',
    desc: 'Auto admission & roll numbers, optional Aadhaar, guardian records, monthly fee ledger & instant ID cards.',
  },
  {
    icon: Users,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Online Admission & Staff Links',
    desc: 'Branded /:slug/admission and /:slug/join-staff portals with pending approval queues before enrollment.',
  },
  {
    icon: BookOpen,
    color: 'bg-purple-50 text-purple-700 border-purple-200',
    title: 'Classes, Subjects & Teacher Portal',
    desc: 'Map subjects to teachers or Principal, manage sessions & let Class Teachers check dues and update student records.',
  },
];

const FAQS = [
  {
    q: '7-Day Free Trial kaise start hoga aur kya turant login milega?',
    a: 'Free Trial form me apne school ka naam, apna naam, mobile aur email bharte hi aapka live School ERP workspace, Admin login, Online Admission link aur Staff Application link 5 second me activate ho jaata hai.',
  },
  {
    q: 'Kya Teacher & Principal attendance ke liye biometric machine ki zaroorat hai?',
    a: 'Nahi. Teachers aur Principal apne phone se GPS location allow karke campus radius ke andar Check-In aur Check-Out mark kar sakte hain. Single-device lock se koi doosre phone se proxy attendance nahi laga sakta.',
  },
  {
    q: 'Mid-session admission aur monthly fee due kaise calculate hota hai?',
    a: 'Naye student ka monthly fee admission month se start hota hai — pehle ke months charge nahi hote. Agar kisi month ki fee pending reh jaaye, to agle month me dono months ka due automatically ledger me add ho jaata hai.',
  },
  {
    q: 'UPI QR aur Cash collection kaise manage hota hai?',
    a: 'Admin Payment Methods setup me apna UPI ID, Bank Account aur Cash configure kar sakte hain. UPI ID dalte hi QR code automatically generate ho jaata hai, aur Cash receipt par kisne cash liya wo bhi record hota hai.',
  },
  {
    q: 'Demo ya custom plan enquiry ke liye kab call ya WhatsApp kar sakte hain?',
    a: 'Aap rozana subah 9:00 AM se shaam 7:00 PM tak (9 AM – 7 PM Everyday) 9569403372 ya 9793833451 par Call ya WhatsApp kar sakte hain.',
  },
];

// Reliable cross-browser easeInOut smooth scroller using requestAnimationFrame
const animateWindowScrollTo = (targetY, duration = 550, onDone) => {
  const startY = window.scrollY || window.pageYOffset || 0;
  const distance = targetY - startY;
  if (Math.abs(distance) < 4) {
    if (onDone) onDone();
    return;
  }
  const startTime = performance.now();
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);
    window.scrollTo({ top: Math.round(startY + distance * eased), behavior: 'auto' });
    if (progress < 1) {
      requestAnimationFrame(step);
    } else if (onDone) {
      onDone();
    }
  };
  requestAnimationFrame(step);
};

const App = () => {
  const [trialPlan, setTrialPlan] = useState(null);
  const [allPlans, setAllPlans] = useState([]);
  const [plans, setPlans] = useState([]);
  const [platformStats, setPlatformStats] = useState({
    activeSchools: 0,
    totalStudents: 0,
    totalStaff: 0,
  });
  const [supportInfo, setSupportInfo] = useState({
    hours: '9:00 AM – 7:00 PM Everyday',
    phones: ['9569403372', '9793833451'],
  });
  const [plansLoading, setPlansLoading] = useState(true);
  const [appConfig, setAppConfig] = useState({
    appDownloadUrl: ENV_APP_DOWNLOAD_URL,
    schoolAppUrl: ENV_SCHOOL_APP_URL,
    allowWebRedirect: false,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('features');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // App Download Modal
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [appQrDataUrl, setAppQrDataUrl] = useState('');

  // Free Trial Form State
  const trialInputRef = useRef(null);
  const [trialForm, setTrialForm] = useState({
    schoolName: '',
    ownerName: '',
    phone: '',
    email: '',
    city: '',
    password: '',
  });
  const [trialSubmitting, setTrialSubmitting] = useState(false);
  const [trialError, setTrialError] = useState('');
  const [trialResult, setTrialResult] = useState(null);

  // Enquiry Form State
  const enquiryInputRef = useRef(null);
  const [enquiryForm, setEnquiryForm] = useState({
    schoolName: '',
    contactName: '',
    phone: '',
    email: '',
    city: '',
    studentCount: '',
    selectedPlan: '',
    message: '',
  });
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');
  const [enquirySuccess, setEnquirySuccess] = useState(false);

  const scrollToSection = (sectionId, focusField = null) => {
    setMobileMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (!el) return;
      const headerOffset = 72;
      const targetY = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
      animateWindowScrollTo(targetY, 550, () => {
        if (focusField === 'trial') {
          trialInputRef.current?.focus({ preventScroll: true });
        } else if (focusField === 'enquiry') {
          enquiryInputRef.current?.focus({ preventScroll: true });
        }
      });
    }, 30);
  };

  const effectiveDownloadUrl = (appConfig.appDownloadUrl || ENV_APP_DOWNLOAD_URL || '').trim();
  const effectiveSchoolAppUrl = (appConfig.schoolAppUrl || ENV_SCHOOL_APP_URL || '').replace(/\/+$/, '');
  const canWebRedirect = Boolean(appConfig.allowWebRedirect && effectiveSchoolAppUrl);

  useEffect(() => {
    fetchLandingData();

    if (typeof window !== 'undefined') {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', window.location.origin + '/');
    }

    const sectionIds = ['features', 'plans', 'download', 'trial', 'enquiry', 'faq'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px' }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    const onScroll = () => setShowBackToTop(window.scrollY > 450);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const fetchLandingData = async () => {
    try {
      const res = await api.get('/public/landing-data');
      if (res.data.success && res.data.data) {
        const d = res.data.data;
        setTrialPlan(d.trialPlan || null);
        setAllPlans(d.allPlans || d.plans || []);
        setPlans(d.plans || []);
        if (d.stats) setPlatformStats(d.stats);
        if (d.support) setSupportInfo(d.support);
        if (d.appConfig) {
          const nextCfg = {
            appDownloadUrl: d.appConfig.appDownloadUrl || ENV_APP_DOWNLOAD_URL,
            schoolAppUrl: (d.appConfig.schoolAppUrl || ENV_SCHOOL_APP_URL || '').replace(/\/+$/, ''),
            allowWebRedirect: Boolean(d.appConfig.allowWebRedirect),
          };
          setAppConfig(nextCfg);
          const qrTarget = nextCfg.appDownloadUrl || (nextCfg.allowWebRedirect ? nextCfg.schoolAppUrl : '');
          if (qrTarget) {
            QRCode.toDataURL(qrTarget, { width: 180, margin: 1 })
              .then((url) => setAppQrDataUrl(url))
              .catch(() => {});
          }
        }
      }
    } catch (err) {
      try {
        const fallback = await api.get('/public/plans');
        if (fallback.data.success) {
          const all = fallback.data.data || [];
          const freePlan = all.find((p) => Number(p.price) === 0 || /free\s*trial/i.test(p.name)) || null;
          setTrialPlan(freePlan);
          setAllPlans(all);
          setPlans(all.filter((p) => Number(p.price) > 0));
        }
      } catch (innerErr) {
        console.error('Failed to load dynamic landing data:', innerErr);
      }
    } finally {
      setPlansLoading(false);
    }
  };

  const handlePlanEnquire = (plan) => {
    const summary = `Interested in ${plan.name} (₹${Number(plan.price).toLocaleString('en-IN')} / ${plan.durationDays} Days - ${plan.billingCycle})`;
    setEnquiryForm((prev) => ({
      ...prev,
      selectedPlan: plan.name,
      message: summary,
    }));
    scrollToSection('enquiry', 'enquiry');
  };

  const handleDownloadApp = () => {
    if (effectiveDownloadUrl) {
      window.open(effectiveDownloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      setDownloadModalOpen(true);
    }
  };

  const handleTrialSubmit = async (e) => {
    e.preventDefault();
    setTrialError('');
    setTrialSubmitting(true);
    try {
      const res = await api.post('/public/register-trial', trialForm);
      if (res.data.success) {
        setTrialResult(res.data.data);
        fetchLandingData();
      }
    } catch (err) {
      setTrialError(
        err.response?.data?.message || 'Unable to start trial right now. Please try again or call us.'
      );
    } finally {
      setTrialSubmitting(false);
    }
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setEnquiryError('');
    setEnquirySuccess(false);
    setEnquirySubmitting(true);
    try {
      const res = await api.post('/public/enquiry', enquiryForm);
      if (res.data.success) {
        setEnquirySuccess(true);
        setEnquiryForm({
          schoolName: '',
          contactName: '',
          phone: '',
          email: '',
          city: '',
          studentCount: '',
          selectedPlan: '',
          message: '',
        });
      }
    } catch (err) {
      setEnquiryError(
        err.response?.data?.message || 'Failed to submit enquiry. Please call or WhatsApp us.'
      );
    } finally {
      setEnquirySubmitting(false);
    }
  };

  const trialDays = Number(trialPlan?.durationDays) || 7;
  const navItems = [
    { id: 'features', label: 'Features' },
    { id: 'plans', label: 'Plans' },
    { id: 'download', label: 'Get App' },
    { id: 'faq', label: 'FAQ' },
    { id: 'enquiry', label: 'Enquiry' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 md:pb-0">
      {/* Top Announcement Strip */}
      <div className="bg-emerald-950 text-emerald-100 text-[11px] font-semibold py-2 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span className="truncate">
              Support: <strong>{supportInfo.hours}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <a href="tel:+919569403372" className="hover:text-white inline-flex items-center gap-1 font-mono">
              <Phone className="w-3 h-3 text-emerald-400" />
              <span>9569403372</span>
            </a>
            <a
              href="tel:+919793833451"
              className="hidden sm:inline-flex hover:text-white items-center gap-1 font-mono"
            >
              <Phone className="w-3 h-3 text-emerald-400" />
              <span>9793833451</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => animateWindowScrollTo(0, 500)}
            className="flex items-center gap-2 min-w-0 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm flex-shrink-0">
              <School className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-black text-slate-900 text-sm tracking-tight block leading-none">
                EduCloud ERP
              </span>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider truncate block mt-0.5">
                School Management App
              </span>
            </div>
          </button>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6 text-xs font-bold">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`transition-colors ${
                  activeSection === item.id
                    ? 'text-emerald-700 underline underline-offset-8 decoration-2'
                    : 'text-slate-600 hover:text-emerald-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Desktop + Mobile Action CTAs */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleDownloadApp}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download App</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('trial', 'trial')}
              className="inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-extrabold shadow-sm active:scale-95 transition-transform"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free Trial</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl border border-slate-300 bg-slate-100 text-slate-900 active:scale-95"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-2 text-xs font-bold shadow-lg"
          >
            <div className="grid grid-cols-2 gap-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`py-2.5 px-3 rounded-xl text-left transition-colors ${
                    activeSection === item.id
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleDownloadApp();
                }}
                className="py-2.5 px-3 rounded-xl text-left bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download App</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Call / WhatsApp (9 AM–7 PM):</span>
              <a href="tel:+919793833451" className="font-mono font-bold text-emerald-700">
                9793833451
              </a>
            </div>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 text-white">
          <div className="max-w-6xl mx-auto px-4 py-7 sm:py-14 md:py-20 grid md:grid-cols-12 gap-6 md:gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
                <span>Launch School ERP in 60s • {trialDays}-Day Free Trial</span>
              </div>

              <h1 className="text-[26px] leading-[1.2] sm:text-4xl md:text-5xl font-black tracking-tight">
                Smart School ERP with{' '}
                <span className="text-emerald-300">GPS Attendance</span> &amp;{' '}
                <span className="text-teal-200">Auto UPI QR Fees</span>
              </h1>

              <p className="text-[13px] sm:text-base text-emerald-100/90 leading-relaxed max-w-xl">
                Admissions, Prorated Monthly Fee Ledger, GPS Teacher &amp; Principal Attendance, Role Permissions aur Online Admission Portals ko ek fast mobile-first app par manage karein.
              </p>

              {/* Hero CTAs */}
              <div className="space-y-2.5 sm:space-y-0 sm:flex sm:flex-wrap sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('trial', 'trial')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg transition-transform active:scale-95"
                >
                  <span>Start {trialDays}-Day Free Trial</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-2 sm:flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadApp}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-extrabold text-xs sm:text-sm backdrop-blur-sm active:scale-95 transition-transform"
                  >
                    <Download className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                    <span>Download App</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('enquiry', 'enquiry')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white text-emerald-950 font-extrabold text-xs sm:text-sm hover:bg-emerald-50 active:scale-95 transition-transform"
                  >
                    <Phone className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                    <span>Book Demo</span>
                  </button>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> No Card Needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Instant School Link
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {supportInfo.hours}
                </span>
              </div>
            </div>

            {/* Direct Sales & Support Card (Zero line-wrap on numbers!) */}
            <aside aria-label="Direct Sales Contact" className="md:col-span-5">
              <div className="bg-white text-slate-900 rounded-3xl p-4 sm:p-5 shadow-2xl border border-emerald-100 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      Direct Sales &amp; Demo Desk
                    </span>
                    <h2 className="text-sm sm:text-base font-black text-slate-900 mt-1">
                      Call or WhatsApp Anytime
                    </h2>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] font-bold text-slate-400 block">Timings</span>
                    <span className="text-[11px] font-extrabold text-emerald-700 whitespace-nowrap">
                      9 AM – 7 PM Daily
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {SUPPORT_CONTACTS.map((c) => (
                    <div
                      key={c.number}
                      className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500">{c.label}</span>
                        <span className="text-sm font-black font-mono text-slate-900 whitespace-nowrap">
                          +91 {c.number}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`tel:+${c.raw}`}
                          className="py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Now</span>
                        </a>
                        <a
                          href={`https://wa.me/${c.raw}?text=${encodeURIComponent(
                            'Hello, I want to enquire about EduCloud School ERP & Free Trial.'
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-[10px]">
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <strong className="text-xs sm:text-sm font-black text-emerald-700 block font-mono">
                      {platformStats.activeSchools > 0 ? `${platformStats.activeSchools}+` : 'Cloud'}
                    </strong>
                    <span className="text-slate-500 font-semibold">
                      {platformStats.activeSchools > 0 ? 'Schools Live' : 'Multi-Tenant'}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <strong className="text-xs sm:text-sm font-black text-emerald-700 block font-mono">
                      {platformStats.totalStudents > 0 ? `${platformStats.totalStudents}+` : '100%'}
                    </strong>
                    <span className="text-slate-500 font-semibold">
                      {platformStats.totalStudents > 0 ? 'Students' : 'GPS Verified'}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                    <strong className="text-xs sm:text-sm font-black text-emerald-700 block font-mono">
                      {plans.length > 0 ? `${plans.length + 1}` : '5+'} Plans
                    </strong>
                    <span className="text-slate-500 font-semibold">UPI QR Ready</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" aria-labelledby="features-heading" className="max-w-6xl mx-auto px-4 py-10 sm:py-14 space-y-6 sm:space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Everything Your School Needs
            </span>
            <h2 id="features-heading" className="text-xl sm:text-3xl font-black text-slate-900">
              Complete School ERP Modules Built for Real Operations
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Geo-fenced staff attendance, UPI QR receipts, online admissions aur teacher dashboards.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article
                  key={f.title}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow flex sm:flex-col items-start gap-3.5 sm:gap-3"
                >
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${f.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-900">{f.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Dynamic Live Plans Section (Shows Trial card immediately, syncs live DB plans) */}
        <section id="plans" aria-labelledby="plans-heading" className="bg-white border-y border-slate-200 py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 space-y-6 sm:space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
                Flexible SaaS Subscriptions
              </span>
              <h2 id="plans-heading" className="text-xl sm:text-3xl font-black text-slate-900">
                Start Free, Upgrade on Any Cycle
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Live subscription plans synced from our server — start with a {trialDays}-Day Free Trial and upgrade anytime.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {plansLoading && allPlans.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 rounded-3xl border border-slate-200 bg-slate-50 p-8 flex flex-col items-center justify-center text-center space-y-2">
                  <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs font-semibold text-slate-500">Loading plans from Super Admin...</p>
                </div>
              ) : allPlans.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 rounded-3xl border border-slate-200 bg-slate-50 p-8 flex flex-col items-center justify-center text-center space-y-3">
                  <p className="text-xs font-semibold text-slate-600">
                    No active plans configured yet. Register for a Free Trial or call/WhatsApp for pricing.
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToSection('enquiry', 'enquiry')}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    Enquire Now
                  </button>
                </div>
              ) : (
                allPlans.map((p) => {
                  const isFree = Number(p.price) === 0;
                  return isFree ? (
                    <article
                      key={p.id || p._id}
                      className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-900 text-white p-5 sm:p-6 shadow-lg flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-400 text-slate-950 px-2.5 py-0.5 rounded-full inline-block">
                              {p.billingCycle} • Instant Trial
                            </span>
                            <h3 className="text-base sm:text-lg font-black mt-1.5">{p.name}</h3>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl sm:text-3xl font-black font-mono block leading-none">₹0</span>
                            <span className="text-[10px] text-emerald-200">{p.durationDays} days</span>
                          </div>
                        </div>
                        <p className="text-xs text-emerald-100/90 leading-relaxed">{p.description}</p>
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-emerald-200">
                          <span className="bg-white/10 px-2.5 py-1 rounded-lg">Up to {p.maxStudents} Students</span>
                          <span className="bg-white/10 px-2.5 py-1 rounded-lg">Up to {p.maxStaff} Staff</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToSection('trial', 'trial')}
                        className="w-full py-3 rounded-xl bg-white text-emerald-950 font-extrabold text-xs text-center hover:bg-emerald-50 active:scale-95 transition-transform"
                      >
                        Register Free Trial &rarr;
                      </button>
                    </article>
                  ) : (
                    <article
                      key={p.id || p._id}
                      className="rounded-3xl bg-slate-50 border border-slate-200 p-5 sm:p-6 flex flex-col justify-between space-y-4 hover:border-emerald-300 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full inline-block">
                              {p.billingCycle} • {p.durationDays} Days
                            </span>
                            <h3 className="text-base font-black text-slate-900 mt-1.5">{p.name}</h3>
                          </div>
                          <div className="text-right">
                            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-800 block leading-none">
                              ₹{Number(p.price).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-slate-400">/{p.durationDays}d</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-slate-600">
                          <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                            Up to {p.maxStudents} Students
                          </span>
                          <span className="bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                            Up to {p.maxStaff} Staff
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePlanEnquire(p)}
                        className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs text-center active:scale-95 transition-transform"
                      >
                        Enquire for {p.name}
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Download App Banner */}
        <section id="download" aria-labelledby="download-heading" className="max-w-6xl mx-auto px-4 pt-10 sm:pt-14">
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-emerald-900 text-white rounded-3xl p-5 sm:p-8 md:p-10 shadow-xl grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-emerald-200">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile-First School App</span>
              </span>
              <h2 id="download-heading" className="text-xl sm:text-3xl font-black">
                Download EduCloud School ERP App
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                Teachers, Principal aur School Admin directly phone se GPS Attendance, Fee Collection, UPI QR Receipts, Student Profiles aur Approvals manage kar sakte hain.
              </p>
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadApp}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm shadow-md active:scale-95 transition-transform"
                >
                  <Download className="w-4 h-4" />
                  <span>{effectiveDownloadUrl ? 'Download Android APK' : 'Download App'}</span>
                </button>
                {canWebRedirect && (
                  <a
                    href={effectiveSchoolAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open Web Portal</span>
                  </a>
                )}
              </div>
            </div>

            <div className="md:col-span-4 flex justify-center">
              {appQrDataUrl && (
                <div className="bg-white text-slate-900 p-3.5 rounded-2xl text-center space-y-1.5 shadow-lg">
                  <img
                    src={appQrDataUrl}
                    alt="Scan QR code to download EduCloud School ERP App"
                    className="w-28 h-28 sm:w-32 sm:h-32 mx-auto"
                  />
                  <span className="text-[10px] font-extrabold text-slate-700 block">
                    Scan to Get App on Phone
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Free Trial Registration + Sales Enquiry Grid */}
        <section className="max-w-6xl mx-auto px-4 py-10 sm:py-14 grid lg:grid-cols-2 gap-5 sm:gap-6 items-start">
          {/* LEFT: Instant Free Trial Registration */}
          <div id="trial" className="bg-white rounded-3xl border border-emerald-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  Free Trial Signup
                </span>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                  Register for {trialDays}-Day Free Trial
                </h2>
                <p className="text-xs text-slate-500">
                  Turant apna live School ERP workspace &amp; Admin login generate karein.
                </p>
              </div>
              <Sparkles className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            </div>

            {trialResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-black text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                    <span>{trialResult.school.name} — Trial Activated!</span>
                  </div>
                  <p className="text-xs text-emerald-700">
                    Plan: <strong>{trialResult.subscription.planName}</strong> • Valid till{' '}
                    <strong>{new Date(trialResult.subscription.endDate).toLocaleDateString('en-IN')}</strong>
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Admin Login Email:</span>
                    <strong className="font-mono text-slate-900 truncate">{trialResult.credentials.email}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Password:</span>
                    <strong className="font-mono text-emerald-700">{trialResult.credentials.password}</strong>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleDownloadApp}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download EduCloud School ERP App</span>
                  </button>

                  {canWebRedirect && (
                    <>
                      <a
                        href={`${effectiveSchoolAppUrl}${trialResult.links.loginPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <span>Open Web Admin Login</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <a
                          href={`${effectiveSchoolAppUrl}${trialResult.links.admissionPath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center"
                        >
                          Public Admission Link
                        </a>
                        <a
                          href={`${effectiveSchoolAppUrl}${trialResult.links.joinStaffPath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center"
                        >
                          Public Staff Join Link
                        </a>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleTrialSubmit} className="space-y-3 text-xs">
                {trialError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{trialError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="trial-school-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                    School Name *
                  </label>
                  <input
                    id="trial-school-name"
                    ref={trialInputRef}
                    type="text"
                    required
                    autoComplete="organization"
                    value={trialForm.schoolName}
                    onChange={(e) => setTrialForm({ ...trialForm, schoolName: e.target.value })}
                    placeholder="e.g. Sunshine Public School"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="trial-owner-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      id="trial-owner-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={trialForm.ownerName}
                      onChange={(e) => setTrialForm({ ...trialForm, ownerName: e.target.value })}
                      placeholder="e.g. Rajesh Verma"
                      className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="trial-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      id="trial-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      value={trialForm.phone}
                      onChange={(e) => setTrialForm({ ...trialForm, phone: e.target.value })}
                      placeholder="10-digit mobile"
                      className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="trial-email" className="block text-[11px] font-bold text-slate-700 mb-1">
                      Admin Email *
                    </label>
                    <input
                      id="trial-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={trialForm.email}
                      onChange={(e) => setTrialForm({ ...trialForm, email: e.target.value })}
                      placeholder="admin@yourschool.com"
                      className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="trial-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                      City
                    </label>
                    <input
                      id="trial-city"
                      type="text"
                      value={trialForm.city}
                      onChange={(e) => setTrialForm({ ...trialForm, city: e.target.value })}
                      placeholder="e.g. Varanasi"
                      className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="trial-password" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Create Login Password{' '}
                    <span className="font-normal text-slate-400">(Optional — defaults to mobile)</span>
                  </label>
                  <input
                    id="trial-password"
                    type="password"
                    autoComplete="new-password"
                    value={trialForm.password}
                    onChange={(e) => setTrialForm({ ...trialForm, password: e.target.value })}
                    placeholder="Min 4 characters"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={trialSubmitting}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm shadow-md shadow-emerald-600/20 active:scale-95 transition-transform"
                >
                  {trialSubmitting ? 'Creating Your School ERP...' : `Start My ${trialDays}-Day Free Trial`}
                </button>
              </form>
            )}
          </div>

          {/* RIGHT: Enquiry Form + Call & WhatsApp Desk */}
          <div id="enquiry" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                Sales Enquiry &amp; Live Demo
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                Talk to Our Team or Send Enquiry
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>
                  Call or WhatsApp on any number: <strong>{supportInfo.hours}</strong>
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORT_CONTACTS.map((c) => (
                <div key={c.number} className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-800">{c.label}</span>
                    <span className="text-sm font-black font-mono text-slate-900 whitespace-nowrap">
                      +91 {c.number}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <a
                      href={`tel:+${c.raw}`}
                      className="py-2 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center gap-1 active:scale-95"
                    >
                      <Phone className="w-3 h-3" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${c.raw}?text=${encodeURIComponent(
                        'Hello, I need details/demo of EduCloud School ERP.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center gap-1 active:scale-95"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {enquirySuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Enquiry saved! Aap chahein to direct 9569403372 ya 9793833451 par call/WhatsApp bhi kar sakte hain.
                </span>
              </div>
            )}

            {enquiryError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{enquiryError}</span>
              </div>
            )}

            <form onSubmit={handleEnquirySubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="enq-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    id="enq-name"
                    ref={enquiryInputRef}
                    type="text"
                    required
                    autoComplete="name"
                    value={enquiryForm.contactName}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, contactName: e.target.value })}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="enq-phone" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    value={enquiryForm.phone}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="enq-school" className="block text-[11px] font-bold text-slate-700 mb-1">
                    School Name
                  </label>
                  <input
                    id="enq-school"
                    type="text"
                    autoComplete="organization"
                    value={enquiryForm.schoolName}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, schoolName: e.target.value })}
                    placeholder="School name"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="enq-city" className="block text-[11px] font-bold text-slate-700 mb-1">
                    City &amp; Student Count
                  </label>
                  <input
                    id="enq-city"
                    type="text"
                    value={enquiryForm.city}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, city: e.target.value })}
                    placeholder="e.g. Lucknow • 500 students"
                    className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="enq-message" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Message / Selected Plan
                </label>
                <textarea
                  id="enq-message"
                  rows={3}
                  value={enquiryForm.message}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                  placeholder="Demo timing, custom pricing, or questions..."
                  className="w-full px-3.5 py-2.5 text-sm sm:text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={enquirySubmitting}
                className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <Send className="w-4 h-4" />
                <span>{enquirySubmitting ? 'Submitting...' : 'Submit Sales Enquiry'}</span>
              </button>
            </form>
          </div>
        </section>

        {/* SEO FAQ Section */}
        <section id="faq" aria-labelledby="faq-heading" className="bg-white border-t border-slate-200 py-10 sm:py-14">
          <div className="max-w-4xl mx-auto px-4 space-y-6">
            <div className="text-center space-y-2">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Frequently Asked Questions
              </span>
              <h2 id="faq-heading" className="text-xl sm:text-3xl font-black text-slate-900">
                Questions Schools Ask Before Starting
              </h2>
            </div>

            <div className="space-y-2.5">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 font-extrabold text-xs sm:text-sm text-slate-900"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 flex-shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-emerald-700' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-200/60 pt-2.5 bg-white">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300 py-8 px-4 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-center sm:text-left">
          <div>
            <strong className="text-white">EduCloud School ERP</strong> • Smart Cloud School Management &amp; GPS Attendance App
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span>Call / WhatsApp ({supportInfo.hours}):</span>
            {SUPPORT_CONTACTS.map((c) => (
              <a
                key={c.number}
                href={`tel:+${c.raw}`}
                className="text-emerald-400 font-mono font-bold hover:underline"
              >
                {c.number}
              </a>
            ))}
          </div>
        </div>
      </footer>

      {/* Smooth Back-To-Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => animateWindowScrollTo(0, 500)}
          aria-label="Scroll back to top"
          className="hidden md:flex fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg items-center justify-center transition-transform active:scale-95"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Mobile Sticky Bottom CTA Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2 shadow-xl">
        <a
          href="tel:+919569403372"
          className="py-2.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95"
        >
          <Phone className="w-3.5 h-3.5" /> Call Now
        </a>
        <a
          href="https://wa.me/919569403372?text=Hello%2C%20I%20want%20to%20enquire%20about%20EduCloud%20School%20ERP."
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95"
        >
          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
        </a>
        <button
          type="button"
          onClick={handleDownloadApp}
          className="py-2.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95"
        >
          <Download className="w-3.5 h-3.5" /> Get App
        </button>
      </div>

      {/* App Download / Install Modal */}
      {downloadModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDownloadModalOpen(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-900 to-teal-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-300" />
                <div>
                  <h3 className="text-sm font-black">Get EduCloud School ERP App</h3>
                  <span className="text-[10px] text-emerald-200 block">Android &amp; Mobile Web App</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {appQrDataUrl && (
                <div className="text-center space-y-1.5 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  <img
                    src={appQrDataUrl}
                    alt="Scan QR to open EduCloud School Mobile App"
                    className="w-32 h-32 mx-auto"
                  />
                  <span className="text-[11px] font-bold text-slate-700 block">
                    Scan QR from phone camera to open &amp; install
                  </span>
                </div>
              )}

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 space-y-1 text-emerald-950">
                <strong className="block text-xs">EduCloud School ERP App Download:</strong>
                <p className="text-[11px]">
                  {effectiveDownloadUrl
                    ? 'Tap Download Android App below to get the installer directly.'
                    : 'Direct Android APK link abhi WhatsApp / Call par instantly mil jayega, aur install karne ke baad apni email & password se login karein.'}
                </p>
              </div>

              <div className="space-y-2 pb-2 sm:pb-0">
                {effectiveDownloadUrl && (
                  <a
                    href={effectiveDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Android APK Now</span>
                  </a>
                )}
                {canWebRedirect && (
                  <a
                    href={effectiveSchoolAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open Web Portal</span>
                  </a>
                )}
                <a
                  href="https://wa.me/919569403372?text=Hello%2C%20please%20send%20the%20EduCloud%20School%20ERP%20Android%20APK%20link."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Get App APK on WhatsApp (9569403372)</span>
                </a>
                <a
                  href="tel:+919793833451"
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4 text-slate-700" />
                  <span>Call Support: 9793833451 (9 AM – 7 PM)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
