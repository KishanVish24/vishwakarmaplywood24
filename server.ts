import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  CRAFTSMEN_DATA,
  PRODUCTS_DATA,
  PROJECTS_DATA,
} from './server/catalogData.ts';
import { getSupabaseServerClient } from './server/supabaseClient.ts';
import {
  dispatchBookingConfirmations,
  dispatchShortlistOrInquiryConfirmations,
} from './server/notifications.ts';
import type {
  BookingRecord,
  BookingServiceType,
  CraftsmanProfile,
  ProductItem,
  ProjectShowcaseItem,
} from './src/types.ts';

dotenv.config({ path: ['.env.local', '.env'] });

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
let activeDataDir = path.resolve(ROOT_DIR, 'data');
let BOOKINGS_FILE = path.resolve(activeDataDir, 'bookings.json');
const ASSETS_DIR = path.resolve(ROOT_DIR, 'public', 'assets', 'aistudio');

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
    if (!fs.existsSync(BOOKINGS_FILE)) {
      fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf-8');
    }
  } catch {
    activeDataDir = path.resolve(os.tmpdir(), 'vkp-data');
    BOOKINGS_FILE = path.resolve(activeDataDir, 'bookings.json');
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
    if (!fs.existsSync(BOOKINGS_FILE)) {
      fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf-8');
    }
  }
}

function readBookings(): BookingRecord[] {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookings(bookings: BookingRecord[]): void {
  ensureDataDir();
  const tmpFile = `${BOOKINGS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(bookings, null, 2), 'utf-8');
  fs.renameSync(tmpFile, BOOKINGS_FILE);
}

function mapBookingRow(row: Record<string, unknown>): BookingRecord {
  return {
    id: String(row.id ?? ''),
    refCode: String(row.ref_code ?? ''),
    customerName: String(row.customer_name ?? ''),
    phone: String(row.phone ?? ''),
    customerEmail:
      typeof row.customer_email === 'string' && row.customer_email
        ? row.customer_email
        : undefined,
    locality: String(row.locality ?? ''),
    serviceType: String(row.service_type ?? 'Modular Kitchen') as BookingServiceType,
    preferredCraftsmanId: String(row.preferred_craftsman_id ?? 'any'),
    preferredCraftsmanName: String(
      row.preferred_craftsman_name ?? 'Ajay Kumar & Assigned Team'
    ),
    preferredDate: String(row.preferred_date ?? ''),
    timeSlot: String(row.time_slot ?? ''),
    projectNotes: String(row.project_notes ?? ''),
    inquiryItems: Array.isArray(row.inquiry_items) ? row.inquiry_items : [],
    attachedConceptUrl:
      typeof row.attached_concept_url === 'string'
        ? row.attached_concept_url
        : undefined,
    status: (String(row.status ?? 'Confirmed') as BookingRecord['status']),
    notificationStatus:
      typeof row.notification_status === 'string'
        ? row.notification_status
        : undefined,
    notificationChannels: Array.isArray(row.notification_channels)
      ? row.notification_channels.map(String)
      : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(error: unknown): {
  status: number;
  error: string;
  hint: string;
} {
  const message =
    error instanceof Error ? error.message : 'Unexpected AI service error';
  const lower = message.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota')
  ) {
    return {
      status: 429,
      error: 'Quota reached or billing-enabled API key required for this image model.',
      hint: 'Open Settings > Secrets in AI Studio and attach a billing-enabled Gemini API key.',
    };
  }

  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('400')
  ) {
    return {
      status: 403,
      error: 'Gemini API key was rejected or lacks permission for this model.',
      hint: 'Verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      error: `Requested image model is currently unavailable: ${message}`,
      hint: 'Verify model availability or try again shortly.',
    };
  }

  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      error: 'AI service is temporarily busy due to high demand.',
      hint: 'Please click Generate again in a few seconds.',
    };
  }

  return {
    status: 500,
    error: message,
    hint: 'Please try a clearer woodwork prompt or check your server logs.',
  };
}

const ALLOWED_SERVICE_TYPES: BookingServiceType[] = [
  'Modular Kitchen',
  'Custom Wardrobe',
  'Storage Bed & Furniture',
  'Plywood & Laminate Supply',
  'Commercial Shelving',
  'Doors & Window Framing',
];

const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '4:3', '16:9', '3:4', '9:16']);
const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);
const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function createApp(options: { serveFrontend?: boolean } = {}) {
  ensureDataDir();
  const app = express();

  app.use(express.json({ limit: '12mb' }));

  // Health check with live Supabase table readiness diagnostics
  app.get('/api/health', async (_req, res) => {
    const { client, configError } = getSupabaseServerClient();
    if (!client) {
      return res.json({
        ok: true,
        database: 'local-fallback',
        supabaseConfigured: false,
        detail: configError,
      });
    }

    try {
      const [bookingsCheck, inquiriesCheck] = await Promise.all([
        client.from('bookings').select('id', { head: true, count: 'exact' }),
        client.from('inquiries').select('id', { head: true, count: 'exact' }),
      ]);

      const bookingsMissing =
        bookingsCheck.error?.message?.includes('schema cache') ||
        bookingsCheck.error?.message?.includes('does not exist');
      const inquiriesMissing =
        inquiriesCheck.error?.message?.includes('schema cache') ||
        inquiriesCheck.error?.message?.includes('does not exist');

      return res.json({
        ok: true,
        database:
          !bookingsMissing && !inquiriesMissing
            ? 'supabase-connected'
            : 'supabase-tables-missing',
        supabaseConfigured: true,
        tables: {
          bookings: !bookingsMissing,
          inquiries: !inquiriesMissing,
        },
        detail:
          bookingsMissing || inquiriesMissing
            ? 'Run supabase/schema.sql in Supabase Dashboard > SQL Editor to create tables.'
            : undefined,
      });
    } catch (err) {
      return res.json({
        ok: true,
        database: 'supabase-error',
        supabaseConfigured: true,
        detail: err instanceof Error ? err.message : 'Supabase connection error',
      });
    }
  });

  // Catalog, team & projects endpoints (Supabase with graceful seed fallback)
  app.get('/api/catalog', async (_req, res) => {
    let products: ProductItem[] = PRODUCTS_DATA;
    let craftsmen: CraftsmanProfile[] = CRAFTSMEN_DATA;
    let projects: ProjectShowcaseItem[] = PROJECTS_DATA;

    const { client } = getSupabaseServerClient();
    if (client) {
      try {
        const [prodRes, craftRes, projRes] = await Promise.all([
          client.from('products').select('*').order('sort_order', { ascending: true }),
          client.from('craftsmen').select('*').order('sort_order', { ascending: true }),
          client.from('projects').select('*').order('sort_order', { ascending: true }),
        ]);

        if (!prodRes.error && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
          products = prodRes.data.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            category: r.category as ProductItem['category'],
            name: { en: String(r.name_en), hi: String(r.name_hi) },
            grade: { en: String(r.grade_en), hi: String(r.grade_hi) },
            dimensions: String(r.dimensions),
            priceLabel: { en: String(r.price_label_en), hi: String(r.price_label_hi) },
            unitPriceInr: Number(r.unit_price_inr) || 0,
            unitLabel: { en: String(r.unit_label_en), hi: String(r.unit_label_hi) },
            warranty: { en: String(r.warranty_en), hi: String(r.warranty_hi) },
            description: { en: String(r.description_en), hi: String(r.description_hi) },
            features: {
              en: Array.isArray(r.features_en) ? r.features_en.map(String) : [],
              hi: Array.isArray(r.features_hi) ? r.features_hi.map(String) : [],
            },
            image: String(r.image),
            availability: { en: String(r.availability_en), hi: String(r.availability_hi) },
          }));
        }

        if (!craftRes.error && Array.isArray(craftRes.data) && craftRes.data.length > 0) {
          craftsmen = craftRes.data.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            name: String(r.name),
            role: { en: String(r.role_en), hi: String(r.role_hi) },
            specialty: { en: String(r.specialty_en), hi: String(r.specialty_hi) },
            experienceYears: Number(r.experience_years) || 10,
            completedProjects: Number(r.completed_projects) || 50,
            location: { en: String(r.location_en), hi: String(r.location_hi) },
            bio: { en: String(r.bio_en), hi: String(r.bio_hi) },
            skills: {
              en: Array.isArray(r.skills_en) ? r.skills_en.map(String) : [],
              hi: Array.isArray(r.skills_hi) ? r.skills_hi.map(String) : [],
            },
            featuredWorkImage: String(r.featured_work_image),
            avatarImage: String(r.avatar_image),
            availableNextSlot: {
              en: String(r.available_next_slot_en),
              hi: String(r.available_next_slot_hi),
            },
          }));
        }

        if (!projRes.error && Array.isArray(projRes.data) && projRes.data.length > 0) {
          projects = projRes.data.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            category: r.category as ProjectShowcaseItem['category'],
            title: { en: String(r.title_en), hi: String(r.title_hi) },
            location: { en: String(r.location_en), hi: String(r.location_hi) },
            craftsmanName: String(r.craftsman_name),
            materialsUsed: {
              en: String(r.materials_used_en),
              hi: String(r.materials_used_hi),
            },
            durationDays: Number(r.duration_days) || 5,
            description: { en: String(r.description_en), hi: String(r.description_hi) },
            image: String(r.image),
          }));
        }
      } catch (err) {
        console.warn('Supabase catalog query fallback:', err);
      }
    }

    res.json({ products, craftsmen, projects });
  });

  // Create direct client booking
  app.post('/api/bookings', async (req, res) => {
    const body = req.body ?? {};
    const customerName =
      typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const phone =
      typeof body.phone === 'string'
        ? body.phone.replace(/[^\d+]/g, '').trim()
        : '';
    const customerEmailRaw =
      typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
    const customerEmail = customerEmailRaw || undefined;

    if (
      customerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
    ) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }

    const locality =
      typeof body.locality === 'string' ? body.locality.trim() : '';
    const serviceType = body.serviceType as BookingServiceType;
    const preferredCraftsmanId =
      typeof body.preferredCraftsmanId === 'string'
        ? body.preferredCraftsmanId.trim()
        : 'any';
    const preferredDate =
      typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
    const timeSlot =
      typeof body.timeSlot === 'string' ? body.timeSlot.trim() : '';
    const projectNotes =
      typeof body.projectNotes === 'string'
        ? body.projectNotes.trim().slice(0, 1000)
        : '';

    if (customerName.length < 2 || customerName.length > 80) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid customer name (2–80 characters).' });
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 13) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    if (locality.length < 2 || locality.length > 120) {
      return res
        .status(400)
        .json({ error: 'Please enter your area or address in Varanasi.' });
    }

    if (!ALLOWED_SERVICE_TYPES.includes(serviceType)) {
      return res.status(400).json({ error: 'Please select a valid service type.' });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      return res
        .status(400)
        .json({ error: 'Please select a valid preferred visit date.' });
    }

    if (!timeSlot || timeSlot.length > 50) {
      return res
        .status(400)
        .json({ error: 'Please select a preferred time slot.' });
    }

    const matchedCraftsman = CRAFTSMEN_DATA.find(
      (c) => c.id === preferredCraftsmanId
    );

    const inquiryItems = Array.isArray(body.inquiryItems)
      ? body.inquiryItems.slice(0, 20).map((item: Record<string, unknown>) => ({
          productId: String(item?.productId ?? ''),
          name:
            item?.name && typeof item.name === 'object'
              ? {
                  en: String((item.name as Record<string, unknown>).en ?? ''),
                  hi: String((item.name as Record<string, unknown>).hi ?? ''),
                }
              : { en: 'Custom Item', hi: 'कस्टम आइटम' },
          unitPriceInr: Number(item?.unitPriceInr) || 0,
          unitLabel:
            item?.unitLabel && typeof item.unitLabel === 'object'
              ? {
                  en: String(
                    (item.unitLabel as Record<string, unknown>).en ?? 'unit'
                  ),
                  hi: String(
                    (item.unitLabel as Record<string, unknown>).hi ?? 'इकाई'
                  ),
                }
              : { en: 'unit', hi: 'इकाई' },
          quantity: Math.max(1, Math.min(500, Number(item?.quantity) || 1)),
          selectedOption: String(item?.selectedOption ?? '').slice(0, 80),
          image: String(item?.image ?? '').startsWith('/assets/aistudio/')
            ? String(item.image)
            : '/assets/aistudio/image_06_3b025ad7.jpeg',
        }))
      : [];

    const attachedConceptUrl =
      typeof body.attachedConceptUrl === 'string' &&
      body.attachedConceptUrl.startsWith('data:image/') &&
      body.attachedConceptUrl.length < 6_000_000
        ? body.attachedConceptUrl
        : undefined;

    const randomSuffix = crypto.randomInt(1000, 9999);
    const refCode = `VKP-${new Date().getFullYear()}-${randomSuffix}`;
    const bookingId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const newBooking: BookingRecord = {
      id: bookingId,
      refCode,
      customerName,
      phone: digitsOnly,
      customerEmail,
      locality,
      serviceType,
      preferredCraftsmanId: matchedCraftsman ? matchedCraftsman.id : 'any',
      preferredCraftsmanName: matchedCraftsman
        ? matchedCraftsman.name
        : 'Ajay Kumar & Assigned Team',
      preferredDate,
      timeSlot,
      projectNotes,
      inquiryItems,
      attachedConceptUrl,
      status: 'Confirmed',
      createdAt,
    };

    const notifications = await dispatchBookingConfirmations(newBooking);
    const sentChannels: string[] = [];
    if (notifications.email.status === 'sent') sentChannels.push('email');
    if (notifications.sms.status === 'sent') sentChannels.push('sms');

    const notificationStatus =
      sentChannels.length > 0
        ? 'sent'
        : notifications.email.status === 'failed' ||
          notifications.sms.status === 'failed'
        ? 'failed'
        : 'awaiting_provider_config';

    newBooking.notificationStatus = notificationStatus;
    newBooking.notificationChannels = sentChannels;

    const { client, configError } = getSupabaseServerClient();
    let storageError: string | undefined = configError;

    if (client) {
      const fullPayload = {
        id: bookingId,
        ref_code: refCode,
        customer_name: customerName,
        phone: digitsOnly,
        customer_email: customerEmail ?? null,
        locality,
        service_type: serviceType,
        preferred_craftsman_id: newBooking.preferredCraftsmanId,
        preferred_craftsman_name: newBooking.preferredCraftsmanName,
        preferred_date: preferredDate,
        time_slot: timeSlot,
        project_notes: projectNotes,
        inquiry_items: inquiryItems,
        attached_concept_url: attachedConceptUrl ?? null,
        status: newBooking.status,
        notification_status: notificationStatus,
        notification_channels: sentChannels,
        notification_sent_at:
          sentChannels.length > 0 ? new Date().toISOString() : null,
      };

      let { error: sbError } = await client.from('bookings').insert(fullPayload);

      // Retry with base columns if table exists without newer notification/email columns
      if (
        sbError &&
        (sbError.message.includes('customer_email') ||
          sbError.message.includes('notification_'))
      ) {
        const retryRes = await client.from('bookings').insert({
          id: bookingId,
          ref_code: refCode,
          customer_name: customerName,
          phone: digitsOnly,
          locality,
          service_type: serviceType,
          preferred_craftsman_id: newBooking.preferredCraftsmanId,
          preferred_craftsman_name: newBooking.preferredCraftsmanName,
          preferred_date: preferredDate,
          time_slot: timeSlot,
          project_notes: projectNotes,
          inquiry_items: inquiryItems,
          attached_concept_url: attachedConceptUrl ?? null,
          status: newBooking.status,
        });
        sbError = retryRes.error;
      }

      if (!sbError) {
        return res.status(201).json({
          booking: newBooking,
          notifications,
          storage: 'supabase',
        });
      }

      storageError = sbError.message;
      console.warn('Supabase booking insert fallback:', sbError.message);
    }

    const bookings = readBookings();
    bookings.unshift(newBooking);
    writeBookings(bookings.slice(0, 500));

    return res.status(201).json({
      booking: newBooking,
      notifications,
      storage: 'local-fallback',
      storageError,
    });
  });

  // Lookup booking status using refCode + registered phone verification
  app.get('/api/bookings/lookup', async (req, res) => {
    const refCode =
      typeof req.query.refCode === 'string'
        ? req.query.refCode.trim().toUpperCase()
        : '';
    const phone =
      typeof req.query.phone === 'string'
        ? req.query.phone.replace(/\D/g, '').trim()
        : '';

    if (!refCode || phone.length < 4) {
      return res.status(400).json({
        error: 'Enter both your Booking Reference ID and registered phone number.',
      });
    }

    const { client, usingServiceRole } = getSupabaseServerClient();
    if (client) {
      try {
        if (usingServiceRole) {
          const { data, error } = await client
            .from('bookings')
            .select('*')
            .ilike('ref_code', refCode)
            .limit(1)
            .maybeSingle();

          if (!error && data) {
            const dbPhone = String(data.phone ?? '');
            if (dbPhone === phone || dbPhone.endsWith(phone.slice(-10))) {
              return res.json({ booking: mapBookingRow(data) });
            }
          }
        } else {
          const { data, error } = await client.rpc('lookup_booking', {
            p_ref_code: refCode,
            p_phone: phone,
          });
          if (!error && Array.isArray(data) && data.length > 0) {
            return res.json({ booking: mapBookingRow(data[0]) });
          }
        }
      } catch (err) {
        console.warn('Supabase booking lookup fallback:', err);
      }
    }

    const bookings = readBookings();
    const found = bookings.find(
      (b) =>
        b.refCode.toUpperCase() === refCode &&
        (b.phone === phone || b.phone.endsWith(phone.slice(-10)))
    );

    if (!found) {
      return res.status(404).json({
        error: 'No matching booking found. Check your Reference ID and phone number.',
      });
    }

    return res.json({ booking: found });
  });

  // Aggregate booking stats (non-PII summary for social proof)
  app.get('/api/bookings/summary', async (_req, res) => {
    const { client, usingServiceRole } = getSupabaseServerClient();
    if (client) {
      try {
        if (usingServiceRole) {
          const { count, error } = await client
            .from('bookings')
            .select('*', { count: 'exact', head: true });
          if (!error && typeof count === 'number') {
            return res.json({ totalScheduledVisits: 450 + count });
          }
        } else {
          const { data, error } = await client.rpc('get_booking_count');
          if (!error && typeof data === 'number') {
            return res.json({ totalScheduledVisits: 450 + data });
          }
        }
      } catch {
        // Fall back cleanly
      }
    }

    const bookings = readBookings();
    res.json({
      totalScheduledVisits: 450 + bookings.length,
    });
  });

  // Save general quote / inquiry form submissions into Supabase `inquiries` table
  app.post('/api/inquiries', async (req, res) => {
    const body = req.body ?? {};
    const fullName =
      typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const phone =
      typeof body.phone === 'string'
        ? body.phone.replace(/[^\d+]/g, '').trim()
        : '';
    const emailRaw =
      typeof body.email === 'string' ? body.email.trim() : '';
    const email = emailRaw || undefined;
    const cityArea =
      typeof body.cityArea === 'string' ? body.cityArea.trim().slice(0, 120) : '';
    const inquiryType =
      typeof body.inquiryType === 'string' && body.inquiryType.trim()
        ? body.inquiryType.trim().slice(0, 60)
        : 'General Quote';
    const requirements =
      typeof body.requirements === 'string'
        ? body.requirements.trim().slice(0, 1500)
        : '';

    if (fullName.length < 2 || fullName.length > 80) {
      return res
        .status(400)
        .json({ error: 'Please enter your full name (2–80 characters).' });
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 13) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid 10-digit mobile number.' });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }

    if (requirements.length < 4) {
      return res.status(400).json({
        error: 'Please describe the plywood, furniture, or carpenter work needed.',
      });
    }

    const shortlistedItems = Array.isArray(body.shortlistedItems)
      ? body.shortlistedItems.slice(0, 20)
      : [];
    const estimatedTotalInr = shortlistedItems.reduce(
      (sum: number, item: Record<string, unknown>) =>
        sum +
        (Number(item?.unitPriceInr) || 0) *
          Math.max(1, Number(item?.quantity) || 1),
      0
    );

    const inquiryId = crypto.randomUUID();
    const refCode = `INQ-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const createdAt = new Date().toISOString();

    const record = {
      id: inquiryId,
      refCode,
      fullName,
      phone: digitsOnly,
      email,
      cityArea,
      inquiryType,
      requirements,
      shortlistedItems,
      estimatedTotalInr,
      status: 'New',
      createdAt,
    };

    const notifications = await dispatchShortlistOrInquiryConfirmations({
      mode: 'inquiry',
      refCode,
      fullName,
      phone: digitsOnly,
      email,
      inquiryType,
      requirements,
      shortlistedItems,
      estimatedTotalInr,
    });

    const { client, configError } = getSupabaseServerClient();
    let storageError: string | undefined = configError;

    if (client) {
      const { error: sbError } = await client.from('inquiries').insert({
        id: inquiryId,
        ref_code: refCode,
        full_name: fullName,
        phone: digitsOnly,
        email: email ?? null,
        city_area: cityArea || null,
        inquiry_type: inquiryType,
        requirements,
        shortlisted_items: shortlistedItems,
        estimated_total_inr: estimatedTotalInr,
        status: 'New',
      });

      if (!sbError) {
        return res
          .status(201)
          .json({ inquiry: record, notifications, storage: 'supabase' });
      }
      storageError = sbError.message;
      console.warn('Supabase inquiry insert fallback:', sbError.message);
    }

    ensureDataDir();
    const inquiriesFile = path.resolve(activeDataDir, 'inquiries.json');
    let existing: Array<Record<string, unknown>> = [];
    try {
      if (fs.existsSync(inquiriesFile)) {
        const parsed = JSON.parse(fs.readFileSync(inquiriesFile, 'utf-8'));
        if (Array.isArray(parsed)) existing = parsed;
      }
    } catch {
      existing = [];
    }
    existing.unshift(record);
    fs.writeFileSync(
      inquiriesFile,
      JSON.stringify(existing.slice(0, 500), null, 2),
      'utf-8'
    );

    return res.status(201).json({
      inquiry: record,
      notifications,
      storage: 'local-fallback',
      storageError,
    });
  });

  // Confirm shortlisted products and automatically notify customer's email/phone
  app.post('/api/shortlist/confirm', async (req, res) => {
    const body = req.body ?? {};
    const fullNameRaw =
      typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const fullName = fullNameRaw.length >= 2 ? fullNameRaw.slice(0, 80) : 'Valued Client';
    const phone =
      typeof body.phone === 'string'
        ? body.phone.replace(/[^\d+]/g, '').trim()
        : '';
    const digitsOnly = phone.replace(/\D/g, '');
    const emailRaw = typeof body.email === 'string' ? body.email.trim() : '';
    const email = emailRaw || undefined;

    if (digitsOnly && (digitsOnly.length < 10 || digitsOnly.length > 13)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid 10-digit mobile number.' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid email address.' });
    }
    if (!digitsOnly && !email) {
      return res.status(400).json({
        error:
          'Enter your mobile number or email address to receive shortlist confirmation.',
      });
    }

    const shortlistedItems = Array.isArray(body.shortlistedItems)
      ? body.shortlistedItems.slice(0, 20)
      : [];
    if (shortlistedItems.length === 0) {
      return res.status(400).json({
        error: 'Please shortlist at least one plywood or furniture item first.',
      });
    }

    const estimatedTotalInr = shortlistedItems.reduce(
      (sum: number, item: Record<string, unknown>) =>
        sum +
        (Number(item?.unitPriceInr) || 0) *
          Math.max(1, Number(item?.quantity) || 1),
      0
    );

    const summaryText = shortlistedItems
      .map(
        (item: Record<string, unknown>) =>
          `${
            item?.name && typeof item.name === 'object'
              ? String((item.name as Record<string, unknown>).en ?? 'Item')
              : 'Item'
          } x ${Math.max(1, Number(item?.quantity) || 1)}`
      )
      .join(', ')
      .slice(0, 1200);

    const shortlistId = crypto.randomUUID();
    const refCode = `SHL-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const createdAt = new Date().toISOString();

    const record = {
      id: shortlistId,
      refCode,
      fullName,
      phone: digitsOnly,
      email,
      inquiryType: 'Product Shortlist',
      requirements: `Shortlisted items: ${summaryText}`,
      shortlistedItems,
      estimatedTotalInr,
      status: 'Confirmed Shortlist',
      createdAt,
    };

    const notifications = await dispatchShortlistOrInquiryConfirmations({
      mode: 'shortlist',
      refCode,
      fullName,
      phone: digitsOnly || undefined,
      email,
      inquiryType: 'Product Shortlist',
      shortlistedItems,
      estimatedTotalInr,
    });

    const { client, configError } = getSupabaseServerClient();
    let storageError: string | undefined = configError;

    if (client) {
      const { error: sbError } = await client.from('inquiries').insert({
        id: shortlistId,
        ref_code: refCode,
        full_name: fullName,
        phone: digitsOnly || 'email-only',
        email: email ?? null,
        city_area: null,
        inquiry_type: 'Product Shortlist',
        requirements: record.requirements,
        shortlisted_items: shortlistedItems,
        estimated_total_inr: estimatedTotalInr,
        status: 'Confirmed Shortlist',
      });

      if (!sbError) {
        return res.status(201).json({
          shortlist: record,
          notifications,
          storage: 'supabase',
        });
      }
      storageError = sbError.message;
      console.warn('Supabase shortlist insert fallback:', sbError.message);
    }

    ensureDataDir();
    const inquiriesFile = path.resolve(activeDataDir, 'inquiries.json');
    let existing: Array<Record<string, unknown>> = [];
    try {
      if (fs.existsSync(inquiriesFile)) {
        const parsed = JSON.parse(fs.readFileSync(inquiriesFile, 'utf-8'));
        if (Array.isArray(parsed)) existing = parsed;
      }
    } catch {
      existing = [];
    }
    existing.unshift(record);
    fs.writeFileSync(
      inquiriesFile,
      JSON.stringify(existing.slice(0, 500), null, 2),
      'utf-8'
    );

    return res.status(201).json({
      shortlist: record,
      notifications,
      storage: 'local-fallback',
      storageError,
    });
  });

  // Free-Tier Gemini 4 Hydrogen: Multimodal Woodwork Design, Finish Palette & Photo Analysis
  app.post('/api/studio/free-design', async (req, res) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add your key in Settings > Secrets to use the AI Design Studio.',
        hint: 'Configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const body = req.body ?? {};
    const prompt =
      typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const aspectRatio =
      typeof body.aspectRatio === 'string' &&
      ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : '4:3';

    if (prompt.length < 4 || prompt.length > 1200) {
      return res.status(400).json({
        error: 'Please enter a descriptive woodwork prompt (4–1200 characters).',
      });
    }

    try {
      const parts: Array<
        | { text: string }
        | { inlineData: { data: string; mimeType: string } }
      > = [];
      let hasReferencePhoto = false;

      if (
        typeof body.imageBase64 === 'string' &&
        typeof body.imageMimeType === 'string' &&
        ALLOWED_UPLOAD_MIMES.has(body.imageMimeType)
      ) {
        if (body.imageBase64.length > 9_000_000) {
          return res.status(400).json({
            error: 'Uploaded reference image is too large (max ~6MB).',
          });
        }
        parts.push({
          inlineData: {
            data: body.imageBase64,
            mimeType: body.imageMimeType,
          },
        });
        hasReferencePhoto = true;
      } else if (
        typeof body.sourceAssetPath === 'string' &&
        body.sourceAssetPath.trim()
      ) {
        const requestedName = path.basename(body.sourceAssetPath.trim());
        const resolvedPath = path.resolve(ASSETS_DIR, requestedName);
        if (
          !resolvedPath.startsWith(ASSETS_DIR + path.sep) ||
          !fs.existsSync(resolvedPath)
        ) {
          return res.status(400).json({
            error: 'Selected reference workshop photo was not found.',
          });
        }
        const ext = path.extname(resolvedPath).toLowerCase();
        const assetMime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
            ? 'image/webp'
            : 'image/jpeg';
        const fileBuffer = fs.readFileSync(resolvedPath);
        parts.push({
          inlineData: {
            data: fileBuffer.toString('base64'),
            mimeType: assetMime,
          },
        });
        hasReferencePhoto = true;
      }

      parts.push({
        text: `You are an expert Indian interior carpenter & plywood architect at Vishwakarma Carpenter & Plywood (Varanasi).
Analyze ${hasReferencePhoto ? 'this room/furniture photo and ' : ''}the client request: "${prompt}".
Return a practical woodwork restyle & build plan with exact realistic hex color codes for the laminate/veneer finish and frame accent.`,
      });

      const schemaConfig = {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description:
                'One of: kitchen, wardrobe, bed, shelving, door',
            },
            woodFinishName: { type: Type.STRING },
            primaryHex: {
              type: Type.STRING,
              description: 'Hex color like #7A4B2A',
            },
            secondaryHex: {
              type: Type.STRING,
              description: 'Contrast/frame hex color like #F2ECE1',
            },
            handleFinish: { type: Type.STRING },
            plywoodSpec: { type: Type.STRING },
            estimatedRangeInr: { type: Type.STRING },
            lightingMood: {
              type: Type.STRING,
              description: 'One of: warm, bright, natural',
            },
            designSummary: { type: Type.STRING },
            carpenterNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'title',
            'category',
            'woodFinishName',
            'primaryHex',
            'secondaryHex',
            'handleFinish',
            'plywoodSpec',
            'estimatedRangeInr',
            'lightingMood',
            'designSummary',
            'carpenterNotes',
          ],
        },
      };

      const candidateModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let usedModel: string = candidateModels[0];
      let lastError: unknown = null;

      for (const modelName of candidateModels) {
        try {
          usedModel = modelName;
          response = await ai.models.generateContent({
            model: modelName,
            contents: { parts },
            config: schemaConfig,
          });
          break;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          const transient =
            msg.includes('503') ||
            msg.includes('unavailable') ||
            msg.includes('high demand') ||
            msg.includes('500');
          if (!transient) throw err;
          await new Promise((r) => setTimeout(r, 750));
        }
      }

      if (!response) {
        throw lastError;
      }

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);

      return res.json({
        plan: parsed,
        aspectRatio,
        hasReferencePhoto,
        model: usedModel,
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      return res.status(mapped.status).json({
        error: mapped.error,
        hint: mapped.hint,
      });
    }
  });

  // Gemini Flash Image (Paid Key): Create or Edit Images from text prompts + optional photo
  app.post('/api/studio/nano-edit', async (req, res) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add your key in Settings > Secrets to use the AI Design Studio.',
        hint: 'Configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const body = req.body ?? {};
    const prompt =
      typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const aspectRatio =
      typeof body.aspectRatio === 'string' &&
      ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : '4:3';

    if (prompt.length < 4 || prompt.length > 1200) {
      return res.status(400).json({
        error: 'Please enter a descriptive woodwork prompt (4–1200 characters).',
      });
    }

    try {
      const parts: Array<
        | { text: string }
        | { inlineData: { data: string; mimeType: string } }
      > = [];

      // Optional uploaded base64 photo from user
      if (
        typeof body.imageBase64 === 'string' &&
        typeof body.imageMimeType === 'string' &&
        ALLOWED_UPLOAD_MIMES.has(body.imageMimeType)
      ) {
        if (body.imageBase64.length > 9_000_000) {
          return res.status(400).json({
            error: 'Uploaded reference image is too large (max ~6MB).',
          });
        }
        parts.push({
          inlineData: {
            data: body.imageBase64,
            mimeType: body.imageMimeType,
          },
        });
      } else if (typeof body.sourceAssetPath === 'string' && body.sourceAssetPath.trim()) {
        // Confine strictly inside public/assets/aistudio
        const requestedName = path.basename(body.sourceAssetPath.trim());
        const resolvedPath = path.resolve(ASSETS_DIR, requestedName);
        if (
          !resolvedPath.startsWith(ASSETS_DIR + path.sep) ||
          !fs.existsSync(resolvedPath)
        ) {
          return res.status(400).json({
            error: 'Selected reference workshop photo was not found.',
          });
        }
        const ext = path.extname(resolvedPath).toLowerCase();
        const assetMime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
            ? 'image/webp'
            : 'image/jpeg';
        const fileBuffer = fs.readFileSync(resolvedPath);
        parts.push({
          inlineData: {
            data: fileBuffer.toString('base64'),
            mimeType: assetMime,
          },
        });
      }

      const fullPrompt =
        parts.length > 0
          ? `Edit and redesign this real Indian carpentry / interior woodwork photograph according to the client request while keeping realistic lighting, proportions, and architectural joinery details: ${prompt}`
          : `Photorealistic interior carpentry and custom plywood woodwork render for an Indian home or showroom: ${prompt}`;

      parts.push({ text: fullPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio,
          },
        },
      });

      let imageUrl = '';
      let note = '';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data && !imageUrl) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          note += part.text;
        }
      }

      if (!imageUrl) {
        return res.status(502).json({
          error: 'The model did not return an image. Please refine your prompt.',
        });
      }

      return res.json({
        imageUrl,
        note: note.trim() || undefined,
        model: 'gemini-3.1-flash-lite-image',
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      return res.status(mapped.status).json({
        error: mapped.error,
        hint: mapped.hint,
      });
    }
  });

  // Gemini 3 Pro Image Preview: High-Quality Generation with 1K, 2K, 4K selector
  app.post('/api/studio/pro-generate', async (req, res) => {
    const ai = getGenAIClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add your key in Settings > Secrets to generate 1K/2K/4K woodwork renders.',
        hint: 'Configure GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const body = req.body ?? {};
    const prompt =
      typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const aspectRatio =
      typeof body.aspectRatio === 'string' &&
      ALLOWED_ASPECT_RATIOS.has(body.aspectRatio)
        ? body.aspectRatio
        : '16:9';
    const imageSize =
      typeof body.imageSize === 'string' &&
      ALLOWED_IMAGE_SIZES.has(body.imageSize)
        ? body.imageSize
        : '1K';

    if (prompt.length < 4 || prompt.length > 1200) {
      return res.status(400).json({
        error: 'Please enter a detailed woodwork design prompt (4–1200 characters).',
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image',
        contents: {
          parts: [
            {
              text: `Architectural digest quality interior carpentry photography for Vishwakarma Carpenter & Plywood: ${prompt}. Realistic wood grain, crisp laminate/veneer joinery, warm architectural lighting, no text overlays.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio,
            imageSize,
          },
        },
      });

      let imageUrl = '';
      let note = '';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data && !imageUrl) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          note += part.text;
        }
      }

      if (!imageUrl) {
        return res.status(502).json({
          error: 'No image returned by gemini-3-pro-image. Try another prompt.',
        });
      }

      return res.json({
        imageUrl,
        note: note.trim() || undefined,
        imageSize,
        model: 'gemini-3-pro-image',
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      return res.status(mapped.status).json({
        error: mapped.error,
        hint: mapped.hint,
      });
    }
  });

  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (options.serveFrontend !== false) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(ROOT_DIR, 'dist');
      const indexHtmlPath = path.resolve(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) {
        console.warn(
          '[server] Production dist/index.html missing — run "npm run build" before starting in production.'
        );
      }
      app.use(express.static(distDir, { maxAge: '7d' }));
      app.get('*', (_req, res) => {
        if (fs.existsSync(indexHtmlPath)) {
          return res.sendFile(indexHtmlPath);
        }
        return res
          .status(503)
          .send('Build output missing. Run "npm run build" and restart.');
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vishwakarma full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.NETLIFY !== 'true') {
  void startServer();
}
