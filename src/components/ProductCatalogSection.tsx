import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ClientContactInfo,
  InquiryCartItem,
  Language,
  NotificationChannelResult,
  ProductCategory,
  ProductItem,
} from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ShortlistResultInfo {
  refCode: string;
  notifications?: {
    email: NotificationChannelResult;
    sms: NotificationChannelResult;
  };
  storageError?: string;
}

interface ProductCatalogSectionProps {
  lang: Language;
  products: ProductItem[];
  loading: boolean;
  inquiryCart: InquiryCartItem[];
  clientContact: ClientContactInfo;
  onUpdateClientContact: (patch: Partial<ClientContactInfo>) => void;
  autoShortlistResult: ShortlistResultInfo | null;
  onShortlistConfirmed: (result: ShortlistResultInfo | null) => void;
  onAddToCart: (product: ProductItem, quantity: number, option: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onRestyleInStudio: (imagePath: string, productTitle: string) => void;
  onProceedToBooking: () => void;
}

const CATEGORIES: Array<{
  key: ProductCategory;
  en: string;
  hi: string;
}> = [
  { key: 'all', en: 'All Products', hi: 'सभी उत्पाद' },
  { key: 'plywood', en: 'Plywood & Sheets', hi: 'प्लाईवुड और शीट' },
  { key: 'doors-veneers', en: 'Doors & Veneers', hi: 'दरवाजे और वेनियर' },
  { key: 'kitchens', en: 'Modular Kitchens', hi: 'मॉड्यूलर किचन' },
  { key: 'furniture', en: 'Beds, Wardrobes & Racks', hi: 'बेड, अलमारी और रैक' },
];

export function ProductCatalogSection({
  lang,
  products,
  loading,
  inquiryCart,
  clientContact,
  onUpdateClientContact,
  autoShortlistResult,
  onShortlistConfirmed,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  onRestyleInStudio,
  onProceedToBooking,
}: ProductCatalogSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [modalQty, setModalQty] = useState(10);
  const [modalThickness, setModalThickness] = useState('19mm Standard');
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmingShortlist, setConfirmingShortlist] = useState(false);
  const [shortlistError, setShortlistError] = useState<string | null>(null);

  const hasSavedContact =
    clientContact.phone.replace(/\D/g, '').length >= 10 ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientContact.email.trim());

  async function handleConfirmShortlist() {
    if (inquiryCart.length === 0) return;
    setConfirmingShortlist(true);
    setShortlistError(null);

    try {
      const res = await fetch('/api/shortlist/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: clientContact.fullName.trim() || 'Valued Client',
          phone: clientContact.phone.trim(),
          email: clientContact.email.trim(),
          shortlistedItems: inquiryCart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShortlistError(data.error || 'Could not confirm shortlist.');
        return;
      }
      onShortlistConfirmed({
        refCode: data.shortlist?.refCode ?? 'SHL',
        notifications: data.notifications,
        storageError: data.storageError,
      });
    } catch {
      setShortlistError(
        lang === 'en'
          ? 'Unable to connect to the server.'
          : 'सर्वर से कनेक्ट नहीं हो सका।'
      );
    } finally {
      setConfirmingShortlist(false);
    }
  }

  function buildShortlistWhatsAppUrl() {
    const digits = clientContact.phone.replace(/\D/g, '');
    const target = digits.length === 10 ? `91${digits}` : digits || '919996121705';
    const lines = inquiryCart
      .map(
        (i) =>
          `• ${i.name.en} (${i.quantity} ${i.unitLabel.en}) - Rs.${(
            i.unitPriceInr * i.quantity
          ).toLocaleString('en-IN')}`
      )
      .join('\n');
    const msg = `Namaste ${
      clientContact.fullName || 'Client'
    }! Aapki product shortlist Vishwakarma Carpenter & Plywood mein CONFIRM ho gayi hai.\n${
      autoShortlistResult ? `Ref: ${autoShortlistResult.refCode}\n` : ''
    }${lines}\nEstimated Total: Rs.${totalEstimateInr.toLocaleString(
      'en-IN'
    )}\nContact: +91 99961 21705`;
    return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
  }

  function buildShortlistMailtoUrl() {
    const lines = inquiryCart
      .map(
        (i) =>
          `- ${i.name.en} (${i.quantity} ${i.unitLabel.en}) : Rs.${(
            i.unitPriceInr * i.quantity
          ).toLocaleString('en-IN')}`
      )
      .join('\n');
    const subject = `Shortlist Confirmed${
      autoShortlistResult ? ` (${autoShortlistResult.refCode})` : ''
    } - Vishwakarma Carpenter & Plywood`;
    const body = `Namaste ${
      clientContact.fullName || 'Client'
    },\n\nAapke shortlisted items confirm ho gaye hain:\n${lines}\n\nEstimated Total: Rs.${totalEstimateInr.toLocaleString(
      'en-IN'
    )}\n\nVishwakarma Carpenter & Plywood\nPhone: +91 99961 21705`;
    return `mailto:${encodeURIComponent(
      clientContact.email.trim()
    )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch =
        activeCategory === 'all' || p.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.en.toLowerCase().includes(q) ||
        p.name.hi.toLowerCase().includes(q) ||
        p.grade.en.toLowerCase().includes(q) ||
        p.description.en.toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const totalEstimateInr = useMemo(
    () =>
      inquiryCart.reduce(
        (sum, item) => sum + item.unitPriceInr * item.quantity,
        0
      ),
    [inquiryCart]
  );

  function openProductModal(product: ProductItem) {
    setSelectedProduct(product);
    setModalQty(product.category === 'plywood' ? 32 : product.category === 'kitchens' ? 40 : 1);
    setModalThickness(
      product.category === 'plywood'
        ? '19mm BWP / Commercial'
        : product.category === 'doors-veneers'
        ? '32mm Standard'
        : 'Custom Site Finish'
    );
  }

  return (
    <section
      id="products"
      className="py-20 sm:py-24 max-w-[1440px] mx-auto px-4 sm:px-8 border-b border-[#E4DFD6]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            {lang === 'en'
              ? 'Timber Supply & Custom Fabrication'
              : 'टिम्बर सप्लाई और कस्टम निर्माण'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1713] tracking-tight text-balance">
            {lang === 'en'
              ? 'Plywood Grades, Flush Doors & Finished Furniture'
              : 'प्लाईवुड ग्रेड, फ्लश डोर और तैयार फर्नीचर'}
          </h2>
          <p className="mt-3 text-base text-stone-600 leading-relaxed">
            {lang === 'en'
              ? 'Browse transparent rates for wholesale sheets and turnkey carpentry. Shortlist items to get a tailored site estimate.'
              : 'थोक प्लाईवुड शीट और कारीगरी के पारदर्शी रेट देखें। तुरंत अनुमानित कोटेशन पाने के लिए आइटम जोड़ें।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Search plywood, door, bed...'
                  : 'प्लाई, दरवाजा, बेड खोजें...'
              }
              aria-label={
                lang === 'en' ? 'Search products' : 'उत्पाद खोजें'
              }
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#F3F1EC] hover:bg-stone-200 text-[#1C1713] border border-[#E4DFD6] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4 text-amber-800" />
            <span>
              {lang === 'en' ? 'Estimate List' : 'अनुमान सूची'}
            </span>
            <span className="font-mono-num text-xs font-semibold text-amber-900">
              ({inquiryCart.length})
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Category Segmented Filter */}
      <div
        role="tablist"
        aria-label={lang === 'en' ? 'Product categories' : 'उत्पाद श्रेणियां'}
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3F1EC] rounded-xl w-fit mb-10 border border-[#E4DFD6]"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-[#1C1713] shadow-xs'
                  : 'text-stone-600 hover:text-[#1C1713]'
              }`}
            >
              {lang === 'en' ? cat.en : cat.hi}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-stone-200" />
              <div className="p-6 space-y-3">
                <div className="h-3 w-1/2 bg-stone-200 rounded" />
                <div className="h-5 w-3/4 bg-stone-200 rounded" />
                <div className="h-4 w-1/3 bg-stone-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center">
          <p className="text-base font-medium text-stone-800">
            {lang === 'en'
              ? 'No matching products found for your filter.'
              : 'आपकी खोज से मेल खाने वाला कोई उत्पाद नहीं मिला।'}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setSearchQuery('');
            }}
            className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#1F1610] rounded-lg"
          >
            {lang === 'en' ? 'Reset Filters' : 'फ़िल्टर रीसेट करें'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const inCart = inquiryCart.some(
              (item) => item.productId === product.id
            );
            return (
              <article
                key={product.id}
                className="group bg-white border border-[#E4DFD6] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => openProductModal(product)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#F3F1EC] text-left focus-visible:outline-2 focus-visible:outline-amber-700"
                >
                  <ResilientImage
                    src={product.image}
                    alt={product.name[lang]}
                    fallbackTitle={product.name[lang]}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                      <span>{product.grade[lang]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.availability[lang]}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1C1713] leading-snug">
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="text-left hover:text-amber-800 transition-colors"
                      >
                        {product.name[lang]}
                      </button>
                    </h3>
                    <p className="mt-2 text-sm text-stone-600 line-clamp-2">
                      {product.description[lang]}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E4DFD6] flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono-num text-[15px] font-semibold text-[#1C1713]">
                        {product.priceLabel[lang]}
                      </span>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {product.dimensions}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E4DFD6] text-stone-800 hover:bg-stone-100 transition-colors whitespace-nowrap"
                      >
                        {lang === 'en' ? 'Specs' : 'विवरण'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const wasEmpty = inquiryCart.length === 0;
                          onAddToCart(
                            product,
                            product.category === 'plywood' ? 32 : 1,
                            product.dimensions
                          );
                          if (wasEmpty && !hasSavedContact) {
                            setCartOpen(true);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          inCart
                            ? 'bg-emerald-700 text-white'
                            : 'bg-[#1F1610] hover:bg-amber-800 text-white'
                        }`}
                      >
                        {inCart ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{lang === 'en' ? 'Added' : 'जोड़ा गया'}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'en' ? 'Shortlist' : 'चुनें'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProduct(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12 shadow-2xl border border-[#E4DFD6]">
            <div className="md:col-span-6 bg-[#F3F1EC] min-h-[280px] relative">
              <ResilientImage
                src={selectedProduct.image}
                alt={selectedProduct.name[lang]}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-stone-500">
                      {selectedProduct.grade[lang]} · {selectedProduct.warranty[lang]}
                    </p>
                    <h3
                      id="pdp-title"
                      className="font-display text-2xl font-semibold text-[#1C1713] mt-1"
                    >
                      {selectedProduct.name[lang]}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    aria-label="Close details"
                    className="w-10 h-10 rounded-lg border border-[#E4DFD6] flex items-center justify-center text-stone-600 hover:bg-stone-100 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="mt-3 font-mono-num text-xl font-semibold text-amber-800">
                  {selectedProduct.priceLabel[lang]}
                </p>
                <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                  {selectedProduct.description[lang]}
                </p>

                <ul className="mt-4 space-y-2 text-sm text-stone-700">
                  {selectedProduct.features[lang].map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      {lang === 'en' ? 'Variant / Thickness' : 'वेरिएंट / मोटाई'}
                    </label>
                    <select
                      value={modalThickness}
                      onChange={(e) => setModalThickness(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg"
                    >
                      <option value="19mm BWP / Commercial">19mm (Heavy)</option>
                      <option value="12mm Standard">12mm (Partition)</option>
                      <option value="32mm Flush Door">32mm (Door)</option>
                      <option value="Custom Site Finish">Custom Finish</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      {lang === 'en'
                        ? `Est. Qty (${selectedProduct.unitLabel.en})`
                        : `मात्रा (${selectedProduct.unitLabel.hi})`}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={modalQty}
                      onChange={(e) =>
                        setModalQty(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E4DFD6]">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">
                    {lang === 'en' ? 'Estimated Subtotal' : 'अनुमानित राशि'}
                  </span>
                  <span className="font-mono-num font-semibold text-[#1C1713]">
                    ₹{(selectedProduct.unitPriceInr * modalQty).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(selectedProduct, modalQty, modalThickness);
                      setSelectedProduct(null);
                      setCartOpen(true);
                    }}
                    className="flex-1 px-5 py-3 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 rounded-lg transition-colors"
                  >
                    {lang === 'en'
                      ? 'Add to Booking Inquiry'
                      : 'बुकिंग पूछताछ में जोड़ें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const prod = selectedProduct;
                      setSelectedProduct(null);
                      onRestyleInStudio(prod.image, prod.name[lang]);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-semibold text-stone-800 bg-[#F3F1EC] hover:bg-stone-200 rounded-lg border border-[#E4DFD6] transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-amber-800" />
                    <span>{lang === 'en' ? 'Edit in AI Studio' : 'AI में बदलें'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Estimate Drawer */}
      {cartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'en' ? 'Estimate list' : 'अनुमान सूची'}
          className="fixed inset-0 z-50 flex justify-end bg-black/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white h-full flex flex-col justify-between shadow-2xl border-l border-[#E4DFD6]">
            <div className="p-6 border-b border-[#E4DFD6] flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1713]">
                  {lang === 'en'
                    ? 'Your Project Estimate List'
                    : 'आपकी प्रोजेक्ट अनुमान सूची'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {lang === 'en'
                    ? 'Attach these items directly to your carpenter visit'
                    : 'इन्हें सीधे अपनी कारपेंटर बुकिंग के साथ भेजें'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close drawer"
                className="w-10 h-10 rounded-lg border border-[#E4DFD6] flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {inquiryCart.length === 0 ? (
                <p className="text-sm text-stone-500 text-center py-12">
                  {lang === 'en'
                    ? 'No products shortlisted yet. Select any plywood sheet, door, or furniture item.'
                    : 'अभी कोई उत्पाद नहीं चुना गया है। कृपया प्लाईवुड, दरवाजा या फर्नीचर चुनें।'}
                </p>
              ) : (
                inquiryCart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex gap-3 p-3 bg-[#FAFAF8] border border-[#E4DFD6] rounded-xl"
                  >
                    <ResilientImage
                      src={item.image}
                      alt={item.name[lang]}
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1C1713] truncate">
                        {item.name[lang]}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {item.selectedOption}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#E4DFD6] rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.productId, item.quantity - 1)
                            }
                            className="px-2.5 py-1 text-xs font-semibold hover:bg-stone-100"
                          >
                            -
                          </button>
                          <span className="px-2.5 py-1 text-xs font-mono-num">
                            {item.quantity} {item.unitLabel[lang]}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.productId, item.quantity + 1)
                            }
                            className="px-2.5 py-1 text-xs font-semibold hover:bg-stone-100"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono-num font-semibold text-[#1C1713]">
                            ₹{(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveFromCart(item.productId)}
                            className="text-xs text-stone-500 hover:text-red-700"
                          >
                            {lang === 'en' ? 'Remove' : 'हटाएं'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-6 border-t border-[#E4DFD6] bg-[#FAFAF8] space-y-4 overflow-y-auto max-h-[54vh]">
              <div className="flex items-center justify-between">
                <span className="text-sm text-stone-600">
                  {lang === 'en' ? 'Rough Material Estimate' : 'अनुमानित कुल राशि'}
                </span>
                <span className="font-mono-num text-lg font-semibold text-[#1C1713]">
                  ₹{totalEstimateInr.toLocaleString('en-IN')}
                </span>
              </div>

              {inquiryCart.length > 0 && (
                <div className="p-3.5 bg-white border border-[#E4DFD6] rounded-xl space-y-2.5">
                  <p className="text-xs font-semibold text-[#1C1713]">
                    {lang === 'en'
                      ? 'Auto-send shortlist confirmation to Phone / Email:'
                      : 'शॉर्टलिस्ट कन्फर्मेशन फोन / ईमेल पर भेजें:'}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      value={clientContact.fullName}
                      onChange={(e) =>
                        onUpdateClientContact({ fullName: e.target.value })
                      }
                      placeholder={lang === 'en' ? 'Your Name' : 'आपका नाम'}
                      className="w-full px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={clientContact.phone}
                        onChange={(e) =>
                          onUpdateClientContact({ phone: e.target.value })
                        }
                        placeholder={
                          lang === 'en' ? 'Mobile Number' : 'मोबाइल नंबर'
                        }
                        className="w-full px-3 py-2 text-xs font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                      />
                      <input
                        type="email"
                        value={clientContact.email}
                        onChange={(e) =>
                          onUpdateClientContact({ email: e.target.value })
                        }
                        placeholder="Email ID"
                        className="w-full px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                      />
                    </div>
                  </div>

                  {shortlistError && (
                    <p className="text-xs text-red-700">{shortlistError}</p>
                  )}

                  {autoShortlistResult && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
                      <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'en'
                            ? `Shortlist Confirmed (${autoShortlistResult.refCode})`
                            : `शॉर्टलिस्ट कन्फर्म (${autoShortlistResult.refCode})`}
                        </span>
                      </p>
                      {autoShortlistResult.notifications && (
                        <div className="space-y-1 text-stone-700">
                          <p className="flex items-start gap-1.5">
                            <Mail className="w-3.5 h-3.5 mt-0.5 text-amber-800 shrink-0" />
                            <span>
                              {autoShortlistResult.notifications.email.detail}
                            </span>
                          </p>
                          <p className="flex items-start gap-1.5">
                            <Smartphone className="w-3.5 h-3.5 mt-0.5 text-amber-800 shrink-0" />
                            <span>
                              {autoShortlistResult.notifications.sms.detail}
                            </span>
                          </p>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={buildShortlistWhatsAppUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        {clientContact.email.trim() && (
                          <a
                            href={buildShortlistMailtoUrl()}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-stone-300 text-stone-800 font-semibold"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email App</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={confirmingShortlist}
                    onClick={handleConfirmShortlist}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    {confirmingShortlist && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {lang === 'en'
                        ? 'Confirm Shortlist & Send to Phone / Email'
                        : 'शॉर्टलिस्ट कन्फर्म करें और फोन/ईमेल पर भेजें'}
                    </span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={inquiryCart.length === 0}
                onClick={() => {
                  setCartOpen(false);
                  onProceedToBooking();
                }}
                className="w-full py-3.5 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 disabled:opacity-40 rounded-lg transition-colors"
              >
                {lang === 'en'
                  ? 'Book Site Visit With This List'
                  : 'इस सूची के साथ साइट विजिट बुक करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
