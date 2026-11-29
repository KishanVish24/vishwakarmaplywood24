import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  PhoneCall,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingServiceType,
  ClientContactInfo,
  CraftsmanProfile,
  InquiryCartItem,
  Language,
  NotificationChannelResult,
} from '../types.ts';

interface DirectBookingSectionProps {
  lang: Language;
  craftsmen: CraftsmanProfile[];
  selectedCraftsmanId: string;
  onSelectCraftsmanId: (id: string) => void;
  inquiryCart: InquiryCartItem[];
  clientContact: ClientContactInfo;
  onUpdateClientContact: (patch: Partial<ClientContactInfo>) => void;
  attachedConceptUrl: string | null;
  onClearAttachedConcept: () => void;
  onBookingCreated: () => void;
}

const SERVICE_OPTIONS: Array<{
  value: BookingServiceType;
  en: string;
  hi: string;
}> = [
  { value: 'Modular Kitchen', en: 'Modular Kitchen', hi: 'मॉड्यूलर किचन' },
  { value: 'Custom Wardrobe', en: 'Custom Wardrobe', hi: 'कस्टम अलमारी' },
  {
    value: 'Storage Bed & Furniture',
    en: 'Storage Bed & Furniture',
    hi: 'स्टोरेज बेड और फर्नीचर',
  },
  {
    value: 'Plywood & Laminate Supply',
    en: 'Plywood & Laminate Supply',
    hi: 'प्लाईवुड और लैमिनेट सप्लाई',
  },
  {
    value: 'Commercial Shelving',
    en: 'Commercial Shelving & Racks',
    hi: 'कमर्शियल शेल्विंग और रैक',
  },
  {
    value: 'Doors & Window Framing',
    en: 'Doors & Window Framing',
    hi: 'दरवाजे और खिड़की फिटिंग',
  },
];

const TIME_SLOTS = [
  '09:30 AM - 12:30 PM',
  '01:30 PM - 04:30 PM',
  '05:00 PM - 08:00 PM',
];

export function DirectBookingSection({
  lang,
  craftsmen,
  selectedCraftsmanId,
  onSelectCraftsmanId,
  inquiryCart,
  clientContact,
  onUpdateClientContact,
  attachedConceptUrl,
  onClearAttachedConcept,
  onBookingCreated,
}: DirectBookingSectionProps) {
  const [activeTab, setActiveTab] = useState<'book' | 'inquiry' | 'track'>(
    'book'
  );

  // Quick Inquiry state
  const [inqName, setInqName] = useState(clientContact.fullName);
  const [inqPhone, setInqPhone] = useState(clientContact.phone);
  const [inqEmail, setInqEmail] = useState(clientContact.email);
  const [inqCity, setInqCity] = useState('');
  const [inqType, setInqType] = useState('Plywood & Timber Quote');
  const [inqRequirements, setInqRequirements] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqError, setInqError] = useState<string | null>(null);
  const [confirmedInquiry, setConfirmedInquiry] = useState<{
    refCode: string;
    fullName: string;
    phone: string;
    email?: string;
    inquiryType: string;
    notifications?: {
      email: NotificationChannelResult;
      sms: NotificationChannelResult;
    };
    storage?: 'supabase' | 'local-fallback';
    storageError?: string;
  } | null>(null);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [customerName, setCustomerName] = useState(clientContact.fullName);
  const [phone, setPhone] = useState(clientContact.phone);
  const [customerEmail, setCustomerEmail] = useState(clientContact.email);

  useEffect(() => {
    if (clientContact.fullName && !customerName) {
      setCustomerName(clientContact.fullName);
    }
    if (clientContact.phone && !phone) {
      setPhone(clientContact.phone);
    }
    if (clientContact.email && !customerEmail) {
      setCustomerEmail(clientContact.email);
    }
    if (clientContact.fullName && !inqName) {
      setInqName(clientContact.fullName);
    }
    if (clientContact.phone && !inqPhone) {
      setInqPhone(clientContact.phone);
    }
    if (clientContact.email && !inqEmail) {
      setInqEmail(clientContact.email);
    }
  }, [clientContact]);
  const [locality, setLocality] = useState('');
  const [serviceType, setServiceType] =
    useState<BookingServiceType>('Modular Kitchen');
  const [preferredDate, setPreferredDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [projectNotes, setProjectNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);
  const [bookingStorageInfo, setBookingStorageInfo] = useState<{
    storage: 'supabase' | 'local-fallback';
    storageError?: string;
  } | null>(null);
  const [notificationResult, setNotificationResult] = useState<{
    email: NotificationChannelResult;
    sms: NotificationChannelResult;
  } | null>(null);

  // Lookup state
  const [lookupRef, setLookupRef] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<BookingRecord | null>(null);

  async function handleSubmitInquiry(e: FormEvent) {
    e.preventDefault();
    setInqSubmitting(true);
    setInqError(null);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: inqName,
          phone: inqPhone,
          email: inqEmail,
          cityArea: inqCity,
          inquiryType: inqType,
          requirements: inqRequirements,
          shortlistedItems: inquiryCart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInqError(data.error || 'Could not save inquiry.');
        return;
      }
      setConfirmedInquiry({
        ...data.inquiry,
        notifications: data.notifications,
        storage: data.storage,
        storageError: data.storageError,
      });
      onUpdateClientContact({
        fullName: inqName.trim(),
        phone: inqPhone.trim(),
        email: inqEmail.trim(),
      });
    } catch {
      setInqError(
        lang === 'en'
          ? 'Unable to connect to the server.'
          : 'सर्वर से कनेक्ट नहीं हो सका।'
      );
    } finally {
      setInqSubmitting(false);
    }
  }

  async function handleSubmitBooking(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          customerEmail,
          locality,
          serviceType,
          preferredCraftsmanId: selectedCraftsmanId,
          preferredDate,
          timeSlot,
          projectNotes,
          inquiryItems: inquiryCart,
          attachedConceptUrl: attachedConceptUrl ?? undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not complete booking.');
        return;
      }

      setConfirmedBooking(data.booking);
      setBookingStorageInfo({
        storage: data.storage ?? 'local-fallback',
        storageError: data.storageError,
      });
      setNotificationResult(data.notifications ?? null);
      onUpdateClientContact({
        fullName: customerName.trim(),
        phone: phone.trim(),
        email: customerEmail.trim(),
      });
      onBookingCreated();
    } catch {
      setSubmitError(
        lang === 'en'
          ? 'Unable to connect to the booking server.'
          : 'बुकिंग सर्वर से कनेक्ट नहीं हो सका।'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);

    try {
      const params = new URLSearchParams({
        refCode: lookupRef.trim(),
        phone: lookupPhone.trim(),
      });
      const res = await fetch(`/api/bookings/lookup?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Booking not found.');
        return;
      }
      setLookupResult(data.booking);
    } catch {
      setLookupError(
        lang === 'en'
          ? 'Network error while checking booking status.'
          : 'बुकिंग स्थिति जांचने में समस्या आई।'
      );
    } finally {
      setLookupLoading(false);
    }
  }

  function buildWhatsAppUrl(booking: BookingRecord) {
    const itemsList =
      booking.inquiryItems.length > 0
        ? `\nShortlisted: ${booking.inquiryItems
            .map((i) => `${i.name.en} (${i.quantity} ${i.unitLabel.en})`)
            .join(', ')}`
        : '';
    const msg = `Namaste Vishwakarma Carpenter & Plywood!\nBooking Ref: ${booking.refCode}\nName: ${booking.customerName}\nPhone: ${booking.phone}\nService: ${booking.serviceType}\nCarpenter: ${booking.preferredCraftsmanName}\nVisit Date: ${booking.preferredDate} (${booking.timeSlot})\nLocation: ${booking.locality}${itemsList}`;
    return `https://wa.me/919996121705?text=${encodeURIComponent(msg)}`;
  }

  function buildCustomerWhatsAppUrl(booking: BookingRecord) {
    const digits = booking.phone.replace(/\D/g, '');
    const targetPhone =
      digits.length === 10 ? `91${digits}` : digits;
    const msg = `Namaste ${booking.customerName}! Aapki booking Vishwakarma Carpenter & Plywood mein CONFIRM ho gayi hai.\nRef ID: ${booking.refCode}\nService: ${booking.serviceType}\nCarpenter: ${booking.preferredCraftsmanName}\nDate: ${booking.preferredDate} (${booking.timeSlot})\nContact: +91 99961 21705`;
    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;
  }

  function buildBookingMailtoUrl(booking: BookingRecord) {
    const subject = `Booking Confirmed (${booking.refCode}) - Vishwakarma Carpenter & Plywood`;
    const body = `Namaste ${booking.customerName},\n\nAapki booking confirm ho gayi hai:\nRef ID: ${booking.refCode}\nService: ${booking.serviceType}\nCarpenter: ${booking.preferredCraftsmanName}\nVisit Date: ${booking.preferredDate} (${booking.timeSlot})\nAddress: ${booking.locality}\n\nVishwakarma Carpenter & Plywood\n+91 99961 21705`;
    return `mailto:${encodeURIComponent(
      booking.customerEmail || ''
    )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <section
      id="booking"
      className="py-20 sm:py-24 bg-[#F3F1EC] border-b border-[#E4DFD6]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            {lang === 'en'
              ? 'Direct Site Measurement & Consultation'
              : 'सीधी साइट नाप और कारपेंटर बुकिंग'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1713] tracking-tight text-balance">
            {lang === 'en'
              ? 'Book a Carpenter Visit or Track Your Request'
              : 'कारपेंटर विजिट बुक करें या अपनी बुकिंग जांचें'}
          </h2>
        </div>

        {/* Tab Switcher */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex flex-wrap justify-center p-1.5 bg-white rounded-xl border border-[#E4DFD6] gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'book'
                  ? 'bg-[#1F1610] text-white'
                  : 'text-stone-600 hover:text-[#1C1713]'
              }`}
            >
              {lang === 'en' ? 'New Site Booking' : 'नई बुकिंग करें'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiry')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'inquiry'
                  ? 'bg-[#1F1610] text-white'
                  : 'text-stone-600 hover:text-[#1C1713]'
              }`}
            >
              {lang === 'en' ? 'Quick Quote / Inquiry' : 'पूछताछ / कोटेशन'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('track')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'track'
                  ? 'bg-[#1F1610] text-white'
                  : 'text-stone-600 hover:text-[#1C1713]'
              }`}
            >
              {lang === 'en' ? 'Check Booking Status' : 'बुकिंग स्टेटस देखें'}
            </button>
          </div>
        </div>

        {activeTab === 'inquiry' ? (
          confirmedInquiry ? (
            <div className="bg-white border border-[#E4DFD6] rounded-2xl p-8 sm:p-10 shadow-sm space-y-5">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono-num font-semibold text-emerald-800 uppercase tracking-wider">
                    Inquiry Saved · {confirmedInquiry.refCode}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#1C1713] mt-1">
                    {lang === 'en'
                      ? 'Thank You! Your Quote Inquiry is Recorded'
                      : 'धन्यवाद! आपकी पूछताछ दर्ज कर ली गई है'}
                  </h3>
                  <p className="text-sm text-stone-600 mt-1">
                    {lang === 'en'
                      ? `Our team will call you shortly on ${confirmedInquiry.phone} regarding ${confirmedInquiry.inquiryType}.`
                      : `हमारी टीम ${confirmedInquiry.inquiryType} के बारे में जल्द ही ${confirmedInquiry.phone} पर संपर्क करेगी।`}
                  </p>
                </div>
              </div>
              {confirmedInquiry.notifications && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg border border-[#E4DFD6] bg-[#FAFAF8] flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[#1C1713]">
                        {lang === 'en'
                          ? `Email Confirmation (${confirmedInquiry.notifications.email.status})`
                          : `ईमेल कन्फर्मेशन (${confirmedInquiry.notifications.email.status})`}
                      </p>
                      <p className="text-stone-600 mt-0.5">
                        {confirmedInquiry.notifications.email.detail}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-[#E4DFD6] bg-[#FAFAF8] flex items-start gap-2.5">
                    <Smartphone className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[#1C1713]">
                        {lang === 'en'
                          ? `Phone SMS (${confirmedInquiry.notifications.sms.status})`
                          : `मोबाइल SMS (${confirmedInquiry.notifications.sms.status})`}
                      </p>
                      <p className="text-stone-600 mt-0.5">
                        {confirmedInquiry.notifications.sms.detail}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {confirmedInquiry.storage === 'local-fallback' &&
                confirmedInquiry.storageError && (
                  <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900">
                    <p className="font-semibold">
                      {lang === 'en'
                        ? 'Saved locally — Supabase sync pending'
                        : 'लोकल स्टोरेज में सेव हुआ — Supabase सेटअप बाकी है'}
                    </p>
                    <p className="mt-1">{confirmedInquiry.storageError}</p>
                  </div>
                )}
              <div className="flex flex-wrap gap-3">
                <a
                  href={`https://wa.me/919996121705?text=${encodeURIComponent(
                    `Namaste! Inquiry Ref: ${confirmedInquiry.refCode}\nName: ${confirmedInquiry.fullName}\nPhone: ${confirmedInquiry.phone}\nType: ${confirmedInquiry.inquiryType}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {lang === 'en'
                      ? 'Send on WhatsApp'
                      : 'WhatsApp पर भेजें'}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedInquiry(null);
                    setInqName('');
                    setInqPhone('');
                    setInqEmail('');
                    setInqRequirements('');
                  }}
                  className="px-4 py-3 text-sm font-semibold text-stone-600 hover:text-[#1C1713]"
                >
                  {lang === 'en' ? 'Send Another Inquiry' : 'नई पूछताछ भेजें'}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitInquiry}
              className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-10 shadow-sm space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="inq-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Full Name *' : 'पूरा नाम *'}
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g., Rohit Patel' : 'जैसे: रोहित पटेल'}
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    value={inqPhone}
                    onChange={(e) => setInqPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-4 py-3 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Email (Optional)' : 'ईमेल (वैकल्पिक)'}
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    value={inqEmail}
                    onChange={(e) => setInqEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-type"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Inquiry Category' : 'पूछताछ का विषय'}
                  </label>
                  <select
                    id="inq-type"
                    value={inqType}
                    onChange={(e) => setInqType(e.target.value)}
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  >
                    <option value="Plywood & Timber Quote">
                      Plywood &amp; Timber Quote
                    </option>
                    <option value="Modular Kitchen">Modular Kitchen</option>
                    <option value="Wardrobes & Beds">Wardrobes &amp; Beds</option>
                    <option value="Helper & Carpenter Rate">
                      Helper &amp; Carpenter Rate
                    </option>
                    <option value="General Quote">General Quote</option>
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="inq-city"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                >
                  {lang === 'en' ? 'Area / City' : 'शहर / क्षेत्र'}
                </label>
                <input
                  id="inq-city"
                  type="text"
                  value={inqCity}
                  onChange={(e) => setInqCity(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'e.g., Babatpur, Varanasi'
                      : 'जैसे: बबतपुर, वाराणसी'
                  }
                  className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>
              <div>
                <label
                  htmlFor="inq-req"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                >
                  {lang === 'en'
                    ? 'Project Requirements / Materials Needed *'
                    : 'आवश्यक सामग्री या काम का विवरण *'}
                </label>
                <textarea
                  id="inq-req"
                  rows={4}
                  required
                  value={inqRequirements}
                  onChange={(e) => setInqRequirements(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Describe plywood sheets, door sizes, or furniture work you need a quote for...'
                      : 'बताएं कि आपको कौन सा प्लाईवुड, दरवाजा या फर्नीचर बनवाना है...'
                  }
                  className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>
              {inqError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                  {inqError}
                </p>
              )}
              <button
                type="submit"
                disabled={inqSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 disabled:opacity-60 rounded-lg transition-colors"
              >
                {inqSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {lang === 'en'
                    ? 'Submit Online Inquiry'
                    : 'ऑनलाइन पूछताछ जमा करें'}
                </span>
              </button>
            </form>
          )
        ) : activeTab === 'book' ? (
          confirmedBooking ? (
            <div className="bg-white border border-[#E4DFD6] rounded-2xl p-8 sm:p-10 shadow-sm space-y-6">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono-num font-semibold text-emerald-800 uppercase tracking-wider">
                    {confirmedBooking.status} · {confirmedBooking.refCode}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#1C1713] mt-1">
                    {lang === 'en'
                      ? 'Your Site Visit is Scheduled'
                      : 'आपकी साइट विजिट बुक हो गई है'}
                  </h3>
                  <p className="text-sm text-stone-600 mt-1">
                    {lang === 'en'
                      ? 'Save your Reference ID below to track status anytime, or send this summary straight to our workshop WhatsApp.'
                      : 'अपनी बुकिंग की स्थिति देखने के लिए नीचे दिया गया Reference ID संभाल कर रखें या WhatsApp पर भेजें।'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 bg-[#FAFAF8] border border-[#E4DFD6] rounded-xl text-sm">
                <div>
                  <span className="text-xs text-stone-500">
                    {lang === 'en' ? 'Client Name' : 'ग्राहक का नाम'}
                  </span>
                  <p className="font-semibold text-[#1C1713]">
                    {confirmedBooking.customerName}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-stone-500">
                    {lang === 'en' ? 'Phone & Email' : 'फोन और ईमेल'}
                  </span>
                  <p className="font-mono-num font-semibold text-[#1C1713]">
                    {confirmedBooking.phone}
                    {confirmedBooking.customerEmail
                      ? ` · ${confirmedBooking.customerEmail}`
                      : ''}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-stone-500">
                    {lang === 'en' ? 'Service & Carpenter' : 'सेवा और कारीगर'}
                  </span>
                  <p className="font-semibold text-[#1C1713]">
                    {confirmedBooking.serviceType} ·{' '}
                    {confirmedBooking.preferredCraftsmanName}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-stone-500">
                    {lang === 'en' ? 'Visit Slot' : 'तारीख और समय'}
                  </span>
                  <p className="font-mono-num font-semibold text-[#1C1713]">
                    {confirmedBooking.preferredDate} · {confirmedBooking.timeSlot}
                  </p>
                </div>
              </div>

              {notificationResult && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg border border-[#E4DFD6] bg-[#FAFAF8] flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[#1C1713]">
                        {lang === 'en'
                          ? `Email Confirmation (${notificationResult.email.status})`
                          : `ईमेल कन्फर्मेशन (${notificationResult.email.status})`}
                      </p>
                      <p className="text-stone-600 mt-0.5">
                        {notificationResult.email.detail}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-[#E4DFD6] bg-[#FAFAF8] flex items-start gap-2.5">
                    <Smartphone className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[#1C1713]">
                        {lang === 'en'
                          ? `Phone SMS (${notificationResult.sms.status})`
                          : `मोबाइल SMS (${notificationResult.sms.status})`}
                      </p>
                      <p className="text-stone-600 mt-0.5">
                        {notificationResult.sms.detail}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {bookingStorageInfo?.storage === 'local-fallback' &&
                bookingStorageInfo.storageError && (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900 space-y-1">
                    <p className="font-semibold">
                      {lang === 'en'
                        ? 'Booking saved locally — Supabase sync needs setup'
                        : 'बुकिंग लोकल फाइल में सेव हुई — Supabase में सेव करने के लिए नीचे देखें'}
                    </p>
                    <p>{bookingStorageInfo.storageError}</p>
                  </div>
                )}

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={buildWhatsAppUrl(confirmedBooking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {lang === 'en'
                      ? 'Send to Workshop WhatsApp'
                      : 'दुकान WhatsApp पर भेजें'}
                  </span>
                </a>

                <a
                  href={buildCustomerWhatsAppUrl(confirmedBooking)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-stone-800 bg-[#F3F1EC] hover:bg-stone-200 rounded-lg border border-[#E4DFD6] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-700" />
                  <span>
                    {lang === 'en'
                      ? 'WhatsApp Receipt to Client Phone'
                      : 'ग्राहक के नंबर पर WhatsApp रसीद'}
                  </span>
                </a>

                {confirmedBooking.customerEmail && (
                  <a
                    href={buildBookingMailtoUrl(confirmedBooking)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-stone-800 bg-[#F3F1EC] hover:bg-stone-200 rounded-lg border border-[#E4DFD6] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-amber-800" />
                    <span>
                      {lang === 'en' ? 'Email Receipt' : 'ईमेल रसीद'}
                    </span>
                  </a>
                )}

                <a
                  href="tel:+919996121705"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-stone-800 bg-[#F3F1EC] hover:bg-stone-200 rounded-lg border border-[#E4DFD6] transition-colors"
                >
                  <PhoneCall className="w-4 h-4 text-amber-800" />
                  <span>{lang === 'en' ? 'Call Store' : 'कॉल करें'}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmedBooking(null);
                    setBookingStorageInfo(null);
                    setNotificationResult(null);
                    setCustomerName('');
                    setPhone('');
                    setCustomerEmail('');
                    setProjectNotes('');
                  }}
                  className="px-4 py-3 text-sm font-semibold text-stone-600 hover:text-[#1C1713]"
                >
                  {lang === 'en' ? 'Book Another Visit' : 'नई बुकिंग करें'}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitBooking}
              className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-10 shadow-sm space-y-6"
            >
              {(inquiryCart.length > 0 || attachedConceptUrl) && (
                <div className="p-4 bg-[#FAFAF8] border border-[#E4DFD6] rounded-xl space-y-3">
                  {inquiryCart.length > 0 && (
                    <div className="text-xs text-stone-700">
                      <strong className="text-[#1C1713]">
                        {lang === 'en'
                          ? `Attached Shortlist (${inquiryCart.length} items): `
                          : `चुने गए उत्पाद (${inquiryCart.length} आइटम): `}
                      </strong>
                      {inquiryCart
                        .map(
                          (item) =>
                            `${item.name[lang]} (${item.quantity} ${item.unitLabel[lang]})`
                        )
                        .join(' · ')}
                    </div>
                  )}

                  {attachedConceptUrl && (
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E4DFD6]">
                      <div className="flex items-center gap-3">
                        <img
                          src={attachedConceptUrl}
                          alt="Attached AI design"
                          className="w-12 h-12 rounded-lg object-cover border border-[#E4DFD6]"
                        />
                        <span className="text-xs font-medium text-stone-700">
                          {lang === 'en'
                            ? 'Custom AI Woodwork Preview Attached'
                            : 'आपका AI डिज़ाइन प्रीव्यू बुकिंग से जुड़ गया है'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onClearAttachedConcept}
                        aria-label="Remove attached concept"
                        className="text-xs text-stone-500 hover:text-red-700 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Remove' : 'हटाएं'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="bk-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Full Name *' : 'पूरा नाम *'}
                  </label>
                  <input
                    id="bk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g., Amit Singh' : 'जैसे: अमित सिंह'}
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bk-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Mobile Number *' : 'मोबाइल नंबर *'}
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-4 py-3 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="bk-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Email Address (For Confirmation Message)'
                      : 'ईमेल पता (बुकिंग कन्फर्मेशन मैसेज के लिए)'}
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bk-service"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en' ? 'Work / Product Type *' : 'काम का प्रकार *'}
                  </label>
                  <select
                    id="bk-service"
                    value={serviceType}
                    onChange={(e) =>
                      setServiceType(e.target.value as BookingServiceType)
                    }
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {lang === 'en' ? opt.en : opt.hi}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bk-craftsman"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Preferred Carpenter / Helper Team'
                      : 'पसंदीदा कारीगर / हेल्पर टीम'}
                  </label>
                  <select
                    id="bk-craftsman"
                    value={selectedCraftsmanId}
                    onChange={(e) => onSelectCraftsmanId(e.target.value)}
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  >
                    <option value="any">
                      {lang === 'en'
                        ? 'Any Available Master Team'
                        : 'कोई भी उपलब्ध मास्टर टीम'}
                    </option>
                    {craftsmen.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.role[lang]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bk-date"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Preferred Visit Date *'
                      : 'विजिट की तारीख *'}
                  </label>
                  <input
                    id="bk-date"
                    type="date"
                    required
                    min={tomorrow}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-4 py-3 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bk-locality"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                  >
                    {lang === 'en'
                      ? 'Area / Site Address *'
                      : 'पता / मोहल्ला *'}
                  </label>
                  <input
                    id="bk-locality"
                    type="text"
                    required
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'e.g., Babatpur Airport Road, Varanasi'
                        : 'जैसे: बबतपुर एयरपोर्ट रोड, वाराणसी'
                    }
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-2">
                  {lang === 'en' ? 'Preferred Time Slot' : 'समय चुनें'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2.5 px-3 text-xs font-mono-num font-medium rounded-lg border transition-colors ${
                        timeSlot === slot
                          ? 'bg-[#1F1610] text-white border-[#1F1610]'
                          : 'bg-[#FAFAF8] text-stone-700 border-[#E4DFD6] hover:bg-stone-100'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="bk-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                >
                  {lang === 'en'
                    ? 'Project Notes / Dimensions'
                    : 'काम का विवरण / नाप'}
                </label>
                <textarea
                  id="bk-notes"
                  rows={3}
                  value={projectNotes}
                  onChange={(e) => setProjectNotes(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Tell us approximate room size, plywood quantity, or helper work needed...'
                      : 'कमरे का अनुमानित आकार, प्लाई की संख्या या कारीगरी की जरूरत बताएं...'
                  }
                  className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              {submitError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                  {submitError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CalendarCheck className="w-4 h-4 text-amber-300" />
                  )}
                  <span>
                    {lang === 'en'
                      ? 'Confirm Direct Site Visit'
                      : 'साइट विजिट पक्का करें'}
                  </span>
                </button>

                <a
                  href="https://wa.me/919996121705?text=Namaste%20Vishwakarma%20Carpenter%20%26%20Plywood,%20I%20would%20like%20to%20book%20a%20carpenter%20site%20visit."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-700" />
                  <span>{lang === 'en' ? 'Quick WhatsApp' : 'WhatsApp चैट'}</span>
                </a>
              </div>
            </form>
          )
        ) : (
          <div className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
            <form
              onSubmit={handleLookup}
              className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor="track-ref"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                >
                  {lang === 'en' ? 'Booking Reference ID' : 'बुकिंग नंबर (Ref ID)'}
                </label>
                <input
                  id="track-ref"
                  type="text"
                  required
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="VKP-2026-1234"
                  className="w-full px-4 py-3 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="track-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5"
                >
                  {lang === 'en' ? 'Registered Phone' : 'पंजीकृत मोबाइल नंबर'}
                </label>
                <input
                  id="track-phone"
                  type="tel"
                  required
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-4 py-3 text-sm font-mono-num bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 rounded-lg transition-colors"
                >
                  {lookupLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>{lang === 'en' ? 'Find Visit' : 'खोजें'}</span>
                </button>
              </div>
            </form>

            {lookupError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="p-5 bg-[#FAFAF8] border border-[#E4DFD6] rounded-xl space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-num font-semibold text-[#1C1713]">
                    {lookupResult.refCode}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800">
                    {lookupResult.status}
                  </span>
                </div>
                <p className="text-stone-700">
                  <strong>{lookupResult.customerName}</strong> ·{' '}
                  {lookupResult.serviceType} ·{' '}
                  {lookupResult.preferredCraftsmanName}
                </p>
                <p className="text-xs font-mono-num text-stone-600">
                  {lookupResult.preferredDate} · {lookupResult.timeSlot} ·{' '}
                  {lookupResult.locality}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
