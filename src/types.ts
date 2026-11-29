export type Language = 'en' | 'hi';

export type ProductCategory =
  | 'all'
  | 'plywood'
  | 'doors-veneers'
  | 'kitchens'
  | 'furniture';

export interface BilingualText {
  en: string;
  hi: string;
}

export interface ProductItem {
  id: string;
  category: Exclude<ProductCategory, 'all'>;
  name: BilingualText;
  grade: BilingualText;
  dimensions: string;
  priceLabel: BilingualText;
  unitPriceInr: number;
  unitLabel: BilingualText;
  warranty: BilingualText;
  description: BilingualText;
  features: { en: string[]; hi: string[] };
  image: string;
  availability: BilingualText;
}

export interface InquiryCartItem {
  productId: string;
  name: BilingualText;
  unitPriceInr: number;
  unitLabel: BilingualText;
  quantity: number;
  selectedOption: string;
  image: string;
}

export interface CraftsmanProfile {
  id: string;
  name: string;
  role: BilingualText;
  specialty: BilingualText;
  experienceYears: number;
  completedProjects: number;
  location: BilingualText;
  bio: BilingualText;
  skills: { en: string[]; hi: string[] };
  featuredWorkImage: string;
  avatarImage: string;
  availableNextSlot: BilingualText;
}

export type WorkCategory =
  | 'all'
  | 'kitchen'
  | 'wardrobe'
  | 'shelving'
  | 'doors-windows'
  | 'bed';

export interface ProjectShowcaseItem {
  id: string;
  category: Exclude<WorkCategory, 'all'>;
  title: BilingualText;
  location: BilingualText;
  craftsmanName: string;
  materialsUsed: BilingualText;
  durationDays: number;
  description: BilingualText;
  image: string;
}

export type BookingServiceType =
  | 'Modular Kitchen'
  | 'Custom Wardrobe'
  | 'Storage Bed & Furniture'
  | 'Plywood & Laminate Supply'
  | 'Commercial Shelving'
  | 'Doors & Window Framing';

export interface NotificationChannelResult {
  channel: 'email' | 'sms';
  status: 'sent' | 'not_configured' | 'failed' | 'skipped';
  recipient?: string;
  detail: string;
}

export interface BookingRecord {
  id: string;
  refCode: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  locality: string;
  serviceType: BookingServiceType;
  preferredCraftsmanId: string;
  preferredCraftsmanName: string;
  preferredDate: string;
  timeSlot: string;
  projectNotes: string;
  inquiryItems: InquiryCartItem[];
  attachedConceptUrl?: string;
  status: 'Confirmed' | 'Site Visit Scheduled' | 'Measurement Done' | 'In Production';
  notificationStatus?: string;
  notificationChannels?: string[];
  createdAt: string;
}

export interface ClientContactInfo {
  fullName: string;
  phone: string;
  email: string;
}
