import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import type {
  ClientContactInfo,
  CraftsmanProfile,
  InquiryCartItem,
  Language,
  NotificationChannelResult,
  ProductItem,
  ProjectShowcaseItem,
} from './types.ts';
import { Navbar } from './components/Navbar.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ProductCatalogSection } from './components/ProductCatalogSection.tsx';
import { CraftsmenAndWorkSection } from './components/CraftsmenAndWorkSection.tsx';
import { AIDesignStudioSection } from './components/AIDesignStudioSection.tsx';
import { DirectBookingSection } from './components/DirectBookingSection.tsx';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('vkp_lang');
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [craftsmen, setCraftsmen] = useState<CraftsmanProfile[]>([]);
  const [projects, setProjects] = useState<ProjectShowcaseItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [totalVisits, setTotalVisits] = useState(450);

  const [inquiryCart, setInquiryCart] = useState<InquiryCartItem[]>([]);
  const [clientContact, setClientContact] = useState<ClientContactInfo>(() => {
    try {
      const saved = localStorage.getItem('vkp_client_contact');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          fullName: String(parsed?.fullName ?? ''),
          phone: String(parsed?.phone ?? ''),
          email: String(parsed?.email ?? ''),
        };
      }
    } catch {
      // Ignore storage read errors
    }
    return { fullName: '', phone: '', email: '' };
  });
  const [autoShortlistResult, setAutoShortlistResult] = useState<{
    refCode: string;
    notifications?: {
      email: NotificationChannelResult;
      sms: NotificationChannelResult;
    };
    storageError?: string;
  } | null>(null);
  const [selectedCraftsmanId, setSelectedCraftsmanId] = useState('any');
  const [studioRefImage, setStudioRefImage] = useState<string | null>(null);
  const [studioPromptHint, setStudioPromptHint] = useState<string | null>(null);
  const [attachedConceptUrl, setAttachedConceptUrl] = useState<string | null>(
    null
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('vkp_lang', lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const [catRes, sumRes] = await Promise.all([
          fetch('/api/catalog'),
          fetch('/api/bookings/summary'),
        ]);
        if (!active) return;

        if (catRes.ok) {
          const catData = await catRes.json();
          setProducts(catData.products || []);
          setCraftsmen(catData.craftsmen || []);
          setProjects(catData.projects || []);
        }
        if (sumRes.ok) {
          const sumData = await sumRes.json();
          if (typeof sumData.totalScheduledVisits === 'number') {
            setTotalVisits(sumData.totalScheduledVisits);
          }
        }
      } catch {
        // Handled cleanly via empty/loading fallback
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  function toggleLang() {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  }

  function updateClientContact(patch: Partial<ClientContactInfo>) {
    setClientContact((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('vkp_client_contact', JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  async function syncShortlistConfirmation(
    items: InquiryCartItem[],
    contact: ClientContactInfo
  ) {
    const digits = contact.phone.replace(/\D/g, '');
    const email = contact.email.trim();
    if (items.length === 0 || (digits.length < 10 && !email)) return;

    try {
      const res = await fetch('/api/shortlist/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: contact.fullName.trim() || 'Valued Client',
          phone: digits,
          email,
          shortlistedItems: items,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setAutoShortlistResult({
        refCode: data.shortlist?.refCode ?? 'SHL',
        notifications: data.notifications,
        storageError: data.storageError,
      });
    } catch {
      // Keep shortlist responsive offline
    }
  }

  function handleAddToCart(
    product: ProductItem,
    quantity: number,
    selectedOption: string
  ) {
    const existing = inquiryCart.find((item) => item.productId === product.id);
    const nextCart = existing
      ? inquiryCart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity, selectedOption }
            : item
        )
      : [
          ...inquiryCart,
          {
            productId: product.id,
            name: product.name,
            unitPriceInr: product.unitPriceInr,
            unitLabel: product.unitLabel,
            quantity,
            selectedOption,
            image: product.image,
          },
        ];

    setInquiryCart(nextCart);
    void syncShortlistConfirmation(nextCart, clientContact);
  }

  function handleUpdateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setInquiryCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  }

  function handleRemoveFromCart(productId: string) {
    setInquiryCart((prev) =>
      prev.filter((item) => item.productId !== productId)
    );
  }

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleBookCraftsman(craftsmanId: string) {
    setSelectedCraftsmanId(craftsmanId);
    scrollToSection('booking');
  }

  function handleOpenStudioWithRef(imagePath: string, title: string) {
    setStudioRefImage(imagePath);
    setStudioPromptHint(title);
    scrollToSection('studio');
  }

  function handleAttachConceptToBooking(imageUrl: string) {
    setAttachedConceptUrl(imageUrl);
    scrollToSection('booking');
  }

  return (
    <div id="top" className="min-h-screen bg-[#FAFAF8] text-[#1C1713]">
      <Navbar lang={lang} onToggleLang={toggleLang} />

      <main>
        {/* Architectural Hero Split */}
        <section className="bg-[#1F1610] text-stone-100 border-b border-stone-800">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  {/* Language Switch + Location Kicker */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs font-medium text-amber-300 tracking-wide">
                      {lang === 'en'
                        ? 'Saghunaha, Babatpur Airport Road · Varanasi 221006'
                        : 'सघुनहा, बबतपुर एयरपोर्ट रोड · वाराणसी 221006'}
                    </p>

                    <div
                      role="group"
                      aria-label="Language switch"
                      className="inline-flex items-center gap-1 p-1 bg-stone-900 border border-stone-700 rounded-lg"
                    >
                      <Globe className="w-3.5 h-3.5 text-amber-400 ml-2 mr-1" />
                      <button
                        type="button"
                        onClick={() => setLang('en')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                          lang === 'en'
                            ? 'bg-amber-500 text-stone-950'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('hi')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                          lang === 'hi'
                            ? 'bg-amber-500 text-stone-950'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        हिंदी
                      </button>
                    </div>
                  </div>

                  <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white text-balance">
                    {lang === 'en'
                      ? 'Marine-Grade Plywood & Master Carpentry Built to Endure.'
                      : 'मजबूत मरीन प्लाईवुड और विश्वसनीय कारीगरी — सीधे हमारे वर्कशॉप से।'}
                  </h1>

                  <p className="text-base sm:text-lg text-stone-300 leading-relaxed max-w-xl">
                    {lang === 'en'
                      ? 'Vishwakarma Carpenter & Plywood supplies BWP waterproof sheets, flush doors, and veneers alongside skilled carpenters and helper teams for modular kitchens, wardrobes, and shop racks.'
                      : 'विश्वकर्मा कारपेंटर एंड प्लाईवुड में पाएं BWP वाटरप्रूफ प्लाई, फ्लश डोर और मॉड्यूलर किचन, अलमारी व दुकान रैक के लिए अनुभवी कारीगर और हेल्पर टीम।'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="#booking"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>
                      {lang === 'en'
                        ? 'Book Carpenter Site Visit'
                        : 'कारपेंटर साइट विजिट बुक करें'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#products"
                    className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-white border border-stone-600 hover:border-stone-400 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {lang === 'en'
                      ? 'Browse Plywood & Rates'
                      : 'प्लाई और रेट देखें'}
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[320px] sm:min-h-[420px] rounded-2xl overflow-hidden border border-stone-800 relative bg-stone-900">
                  <ResilientImage
                    src="/assets/aistudio/image_4_68df105f.jpeg"
                    alt={
                      lang === 'en'
                        ? 'Master carpenter Rajesh Vishwakarma inside completed acrylic modular kitchen'
                        : 'मॉड्यूलर किचन प्रोजेक्ट में मास्टर कारीगर राजेश विश्वकर्मा'
                    }
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end justify-between p-6">
                    <div>
                      <p className="text-xs text-amber-300 font-medium">
                        {lang === 'en'
                          ? 'Recent Kitchen Handover · Babatpur'
                          : 'हाल का किचन प्रोजेक्ट · बबतपुर'}
                      </p>
                      <p className="text-sm font-semibold text-white mt-0.5">
                        {lang === 'en'
                          ? 'BWP Marine Carcass with Dual-Tone Acrylic Finish'
                          : 'BWP मरीन प्लाई और ड्यूल-टोन एक्रिलिक फिनिश'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Proof Strip */}
            <div className="mt-12 pt-8 border-t border-stone-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-amber-400">
                  22+
                </p>
                <p className="text-xs sm:text-sm text-stone-300 mt-1">
                  {lang === 'en'
                    ? 'Years of Workshop Craft'
                    : 'सालों का कारीगरी अनुभव'}
                </p>
              </div>
              <div>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-amber-400">
                  {totalVisits}+
                </p>
                <p className="text-xs sm:text-sm text-stone-300 mt-1">
                  {lang === 'en'
                    ? 'Kitchens, Wardrobes & Site Visits'
                    : 'पूर्ण प्रोजेक्ट्स व साइट विजिट'}
                </p>
              </div>
              <div>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-amber-400">
                  100%
                </p>
                <p className="text-xs sm:text-sm text-stone-300 mt-1">
                  {lang === 'en'
                    ? 'Termite-Proof Gurjan & BWP Ply'
                    : 'दीमक-रोधी गुरजन और BWP प्लाई'}
                </p>
              </div>
              <div>
                <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-amber-400">
                  24–48 hr
                </p>
                <p className="text-xs sm:text-sm text-stone-300 mt-1">
                  {lang === 'en'
                    ? 'On-Site Measurement Across Varanasi'
                    : 'वाराणसी में तुरंत साइट नाप सेवा'}
                </p>
              </div>
            </div>
          </div>
        </section>

        <ProductCatalogSection
          lang={lang}
          products={products}
          loading={loadingCatalog}
          inquiryCart={inquiryCart}
          clientContact={clientContact}
          onUpdateClientContact={updateClientContact}
          autoShortlistResult={autoShortlistResult}
          onShortlistConfirmed={setAutoShortlistResult}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveFromCart={handleRemoveFromCart}
          onRestyleInStudio={handleOpenStudioWithRef}
          onProceedToBooking={() => scrollToSection('booking')}
        />

        <CraftsmenAndWorkSection
          lang={lang}
          craftsmen={craftsmen}
          projects={projects}
          onBookCraftsman={handleBookCraftsman}
          onRestyleProject={handleOpenStudioWithRef}
        />

        <AIDesignStudioSection
          lang={lang}
          initialReferenceImage={studioRefImage}
          initialPromptHint={studioPromptHint}
          onAttachConceptToBooking={handleAttachConceptToBooking}
        />

        <DirectBookingSection
          lang={lang}
          craftsmen={craftsmen}
          selectedCraftsmanId={selectedCraftsmanId}
          onSelectCraftsmanId={setSelectedCraftsmanId}
          inquiryCart={inquiryCart}
          clientContact={clientContact}
          onUpdateClientContact={updateClientContact}
          attachedConceptUrl={attachedConceptUrl}
          onClearAttachedConcept={() => setAttachedConceptUrl(null)}
          onBookingCreated={() => setTotalVisits((n) => n + 1)}
        />
      </main>

      <footer className="bg-[#1F1610] text-stone-300 py-14 text-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-stone-800">
          <div>
            <h3 className="font-display text-lg font-semibold text-white mb-3">
              {lang === 'en'
                ? 'Vishwakarma Carpenter & Plywood'
                : 'विश्वकर्मा कारपेंटर और प्लाईवुड'}
            </h3>
            <p className="text-stone-400 leading-relaxed flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-amber-400 mt-1 shrink-0" />
              <span>
                {lang === 'en'
                  ? 'Saghunaha, Babatpur Airport Road, Main Market Commercial Zone, Varanasi, Uttar Pradesh - 221006'
                  : 'सघुनहा, बबतपुर एयरपोर्ट रोड, मुख्य बाजार वाणिज्यिक क्षेत्र, वाराणसी, उत्तर प्रदेश - 221006'}
              </span>
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              {lang === 'en' ? 'Workshop Hours' : 'दुकान और कार्य समय'}
            </h4>
            <ul className="space-y-2 text-stone-400">
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lang === 'en'
                    ? 'Mon – Sat: 09:30 AM – 08:30 PM'
                    : 'सोमवार – शनिवार: सुबह 09:30 – रात 08:30'}
                </span>
              </li>
              <li className="pl-6">
                {lang === 'en'
                  ? 'Sunday: Scheduled Site Visits Only'
                  : 'रविवार: केवल पूर्व-निर्धारित साइट विजिट'}
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              {lang === 'en' ? 'Direct Contact' : 'सीधा संपर्क'}
            </h4>
            <div className="space-y-2.5 text-stone-400">
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <a
                  href="tel:+919996121705"
                  className="font-mono-num hover:text-white transition-colors"
                >
                  +91 99961 21705
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <a
                  href="mailto:premvish249@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  premvish249@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            © 2026{' '}
            {lang === 'en'
              ? 'Vishwakarma Carpenter & Plywood. All rights reserved.'
              : 'विश्वकर्मा कारपेंटर और प्लाईवुड। सर्वाधिकार सुरक्षित।'}
          </p>
          <p>
            {lang === 'en'
              ? 'Wholesale Plywood · Custom Furniture · On-Site Carpentry'
              : 'थोक प्लाईवुड · कस्टम फर्नीचर · ऑन-साइट कारीगरी'}
          </p>
        </div>
      </footer>
    </div>
  );
}
