import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ImagePlus,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import type { Language } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';
import {
  renderWoodworkCanvasConcept,
  type FreeDesignPlan,
} from '../utils/studioCanvasRenderer.ts';

interface AIDesignStudioSectionProps {
  lang: Language;
  initialReferenceImage?: string | null;
  initialPromptHint?: string | null;
  onAttachConceptToBooking: (imageUrl: string) => void;
}

type StudioMode = 'free-design' | 'pro-generate';
type ImageResolution = '1K' | '2K' | '4K';
type AspectRatio = '16:9' | '4:3' | '1:1' | '3:4';

const WORKSHOP_REFERENCES = [
  {
    path: '/assets/aistudio/image_4_68df105f.jpeg',
    label: { en: 'Modular Kitchen', hi: 'मॉड्यूलर किचन' },
  },
  {
    path: '/assets/aistudio/image_0_acb7b1d2.jpeg',
    label: { en: 'Marble Wardrobe', hi: 'मार्बल अलमारी' },
  },
  {
    path: '/assets/aistudio/image_1_62c9ad25.jpeg',
    label: { en: 'Walnut Storage Bed', hi: 'वॉलनट बेड' },
  },
  {
    path: '/assets/aistudio/image_3_2e79b5bb.jpeg',
    label: { en: 'Commercial Racks', hi: 'दुकान रैक' },
  },
  {
    path: '/assets/aistudio/image_07_238ed686.jpeg',
    label: { en: 'Walnut Flush Door', hi: 'फ्लश डोर' },
  },
];

const QUICK_PROMPTS = [
  {
    en: 'Restyle the cabinets in warm matte walnut wood with brushed brass handles and under-cabinet lighting',
    hi: 'कैबिनेट को मैट वॉलनट वुड, ब्रास हैंडल और वार्म लाइटिंग में बदलें',
  },
  {
    en: 'Modern Indian bedroom wardrobe in sage green and teak wood trim with floor-to-ceiling loft storage',
    hi: 'सेज ग्रीन और टीक वुड बॉर्डर के साथ आधुनिक फुल-हाइट बेडरूम अलमारी',
  },
  {
    en: 'Luxury L-shaped modular kitchen with waterproof fluted oak shutters and white quartz countertop',
    hi: 'फ्लूटेड ओक शटर और सफेद क्वार्ट्ज़ काउंटरटॉप वाला आधुनिक L-शेप मॉड्यूलर किचन',
  },
];

export function AIDesignStudioSection({
  lang,
  initialReferenceImage,
  initialPromptHint,
  onAttachConceptToBooking,
}: AIDesignStudioSectionProps) {
  const [mode, setMode] = useState<StudioMode>('free-design');
  const [prompt, setPrompt] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<string>(
    WORKSHOP_REFERENCES[0].path
  );
  const [uploadedFileBase64, setUploadedFileBase64] = useState<string | null>(
    null
  );
  const [uploadedFileMime, setUploadedFileMime] = useState<string | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(
    null
  );
  const [useReferenceImage, setUseReferenceImage] = useState(true);

  const [imageSize, setImageSize] = useState<ImageResolution>('1K');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('4:3');

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [resultMeta, setResultMeta] = useState<string | null>(null);
  const [designPlan, setDesignPlan] = useState<FreeDesignPlan | null>(null);
  const [attachedSuccess, setAttachedSuccess] = useState(false);

  useEffect(() => {
    if (initialReferenceImage) {
      setMode('free-design');
      setSelectedAsset(initialReferenceImage);
      setUploadedFileBase64(null);
      setUploadedPreviewUrl(null);
      setUseReferenceImage(true);
    }
    if (initialPromptHint) {
      setPrompt(
        lang === 'en'
          ? `Redesign this ${initialPromptHint} with a rich Burma teak wood laminate finish and warm recessed lighting`
          : `${initialPromptHint} को बर्मा टीक वुड लैमिनेट फिनिश और वार्म लाइटिंग में डिज़ाइन करें`
      );
    }
  }, [initialReferenceImage, initialPromptHint, lang]);

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg(
        lang === 'en'
          ? 'Please upload a JPG, PNG, or WebP photo.'
          : 'कृपया JPG, PNG या WebP फोटो अपलोड करें।'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(
        lang === 'en'
          ? 'Please select an image smaller than 5 MB.'
          : 'कृपया 5 MB से छोटी फोटो चुनें।'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setUploadedFileBase64(base64);
      setUploadedFileMime(file.type);
      setUploadedPreviewUrl(dataUrl);
      setUseReferenceImage(true);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  }

  async function handleGenerate() {
    if (prompt.trim().length < 4) {
      setErrorMsg(
        lang === 'en'
          ? 'Please enter a short description of the wood finish or design you want.'
          : 'कृपया आप जैसा डिज़ाइन या वुड फिनिश चाहते हैं, उसका संक्षिप्त विवरण लिखें।'
      );
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setErrorHint(null);
    setAttachedSuccess(false);

    try {
      if (mode === 'free-design') {
        const refImageUrl = useReferenceImage
          ? uploadedPreviewUrl || selectedAsset
          : null;

        const res = await fetch('/api/studio/free-design', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt.trim(),
            aspectRatio,
            ...(useReferenceImage && uploadedFileBase64
              ? {
                  imageBase64: uploadedFileBase64,
                  imageMimeType: uploadedFileMime,
                }
              : useReferenceImage && selectedAsset
              ? { sourceAssetPath: selectedAsset }
              : {}),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Could not generate woodwork concept.');
          setErrorHint(data.hint || null);
          return;
        }

        const plan = data.plan as FreeDesignPlan;
        const renderedDataUrl = await renderWoodworkCanvasConcept(
          plan,
          aspectRatio,
          refImageUrl
        );

        setDesignPlan(plan);
        setResultImageUrl(renderedDataUrl);
        setResultMeta(`${data.model} · Free Studio · ${aspectRatio}`);
        return;
      }

      const res = await fetch('/api/studio/pro-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          imageSize,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate image.');
        setErrorHint(data.hint || null);
        return;
      }

      setDesignPlan(null);
      setResultImageUrl(data.imageUrl);
      setResultMeta(
        data.imageSize
          ? `${data.model} · ${data.imageSize} · ${aspectRatio}`
          : `${data.model} · ${aspectRatio}`
      );
    } catch {
      setErrorMsg(
        lang === 'en'
          ? 'Network error connecting to the Design Studio server.'
          : 'डिज़ाइन स्टूडियो सर्वर से कनेक्ट करने में समस्या आई।'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <section
      id="studio"
      className="py-20 sm:py-24 max-w-[1440px] mx-auto px-4 sm:px-8 border-b border-[#E4DFD6]"
    >
      <div className="max-w-3xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
          {lang === 'en'
            ? 'Client Woodwork Visualization Studio'
            : 'ग्राहक वुडवर्क विज़ुअलाइज़ेशन स्टूडियो'}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1713] tracking-tight text-balance">
          {lang === 'en'
            ? 'Preview Laminates, Colors & Bespoke Concepts Before We Cut'
            : 'लकड़ी कटने से पहले अपने किचन और अलमारी का नया डिज़ाइन देखें'}
        </h2>
        <p className="mt-3 text-base text-stone-600 leading-relaxed">
          {lang === 'en'
            ? 'Analyze your room photo or create a custom carpentry blueprint with wood finish, laminate palette, and budget estimate — free using Gemini AI.'
            : 'अपनी कमरे की फोटो या हमारे सैंपल फोटो पर नया माइका, रंग और अनुमानित खर्च तुरंत देखें — मुफ्त Gemini AI के साथ।'}
        </p>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label={lang === 'en' ? 'Studio modes' : 'स्टूडियो मोड'}
        className="inline-flex flex-wrap gap-1.5 p-1.5 bg-[#F3F1EC] rounded-xl border border-[#E4DFD6] mb-8"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'free-design'}
          onClick={() => setMode('free-design')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            mode === 'free-design'
              ? 'bg-white text-[#1C1713] shadow-xs'
              : 'text-stone-600 hover:text-[#1C1713]'
          }`}
        >
          <Wand2 className="w-4 h-4 text-amber-800" />
          <span>
            {lang === 'en'
              ? 'Create & Edit Design (Free AI)'
              : 'डिज़ाइन और फोटो एडिट (मुफ्त AI)'}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'pro-generate'}
          onClick={() => setMode('pro-generate')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            mode === 'pro-generate'
              ? 'bg-white text-[#1C1713] shadow-xs'
              : 'text-stone-600 hover:text-[#1C1713]'
          }`}
        >
          <ImagePlus className="w-4 h-4 text-amber-800" />
          <span>
            {lang === 'en'
              ? 'Pro Render (1K / 2K / 4K Paid Key)'
              : 'प्रो रेंडर (1K / 2K / 4K Paid Key)'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Controls */}
        <div className="lg:col-span-5 bg-white border border-[#E4DFD6] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {mode === 'free-design' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                    {lang === 'en'
                      ? 'Reference Photo (Optional)'
                      : 'रेफरेंस फोटो (वैकल्पिक)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseReferenceImage((prev) => !prev)}
                    className="text-xs font-semibold text-amber-800 hover:underline"
                  >
                    {useReferenceImage
                      ? lang === 'en'
                        ? 'Switch to Text-Only'
                        : 'केवल टेक्स्ट से बनाएं'
                      : lang === 'en'
                      ? 'Use Reference Photo'
                      : 'फोटो का उपयोग करें'}
                  </button>
                </div>

                {useReferenceImage && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-5 gap-2">
                      {WORKSHOP_REFERENCES.map((ref) => {
                        const active =
                          !uploadedPreviewUrl && selectedAsset === ref.path;
                        return (
                          <button
                            key={ref.path}
                            type="button"
                            onClick={() => {
                              setSelectedAsset(ref.path);
                              setUploadedFileBase64(null);
                              setUploadedPreviewUrl(null);
                            }}
                            title={ref.label[lang]}
                            className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                              active
                                ? 'border-amber-700 ring-2 ring-amber-700/20'
                                : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                          >
                            <ResilientImage
                              src={ref.path}
                              alt={ref.label[lang]}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>

                    <label className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-stone-700 bg-[#FAFAF8] hover:bg-stone-100 border border-dashed border-stone-300 rounded-lg cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-amber-800" />
                      <span>
                        {uploadedPreviewUrl
                          ? lang === 'en'
                            ? 'Uploaded Room Photo Selected (Change)'
                            : 'आपकी फोटो चुनी गई (बदलें)'
                          : lang === 'en'
                          ? 'Or Upload Your Room / Site Photo'
                          : 'या अपने कमरे की फोटो अपलोड करें'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="studio-prompt"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-2"
              >
                {lang === 'en'
                  ? 'Describe Your Finish or Furniture Idea'
                  : 'अपने डिज़ाइन या रंग का विवरण लिखें'}
              </label>
              <textarea
                id="studio-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  mode === 'free-design'
                    ? lang === 'en'
                      ? 'e.g., Change orange cabinets to matte teak laminate with black handles and warm LED lighting...'
                      : 'जैसे: नारंगी कैबिनेट को मैट टीक लैमिनेट और ब्लैक हैंडल में बदलें...'
                    : lang === 'en'
                    ? 'e.g., Spacious Indian bedroom with floor-to-ceiling walnut wardrobe and built-in dressing mirror...'
                    : 'जैसे: भारतीय बेडरूम जिसमें फर्श से छत तक वॉलनट अलमारी और ड्रेसिंग मिरर हो...'
                }
                className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-[#E4DFD6] rounded-lg focus:outline-none focus:border-amber-700"
              />

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(qp[lang])}
                    className="text-left text-xs px-2.5 py-1.5 rounded-md bg-[#F3F1EC] hover:bg-stone-200 text-stone-700 transition-colors line-clamp-1 max-w-full"
                  >
                    + {qp[lang]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-2">
                  {lang === 'en' ? 'Aspect Ratio' : 'फोटो अनुपात'}
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#F3F1EC] rounded-lg border border-[#E4DFD6]">
                  {(['4:3', '16:9', '1:1', '3:4'] as AspectRatio[]).map(
                    (ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAspectRatio(ratio)}
                        className={`py-1.5 text-xs font-mono-num font-medium rounded-md transition-colors ${
                          aspectRatio === ratio
                            ? 'bg-white text-[#1C1713] shadow-xs'
                            : 'text-stone-600 hover:text-[#1C1713]'
                        }`}
                      >
                        {ratio}
                      </button>
                    )
                  )}
                </div>
              </div>

              {mode === 'pro-generate' && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-2">
                    {lang === 'en'
                      ? 'Output Resolution'
                      : 'इमेज क्वालिटी (Size)'}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={
                      lang === 'en' ? 'Select image size' : 'इमेज साइज चुनें'
                    }
                    className="grid grid-cols-3 gap-1 p-1 bg-[#F3F1EC] rounded-lg border border-[#E4DFD6]"
                  >
                    {(['1K', '2K', '4K'] as ImageResolution[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        role="radio"
                        aria-checked={imageSize === size}
                        onClick={() => setImageSize(size)}
                        className={`py-1.5 text-xs font-mono-num font-semibold rounded-md transition-colors ${
                          imageSize === size
                            ? 'bg-[#1F1610] text-white shadow-xs'
                            : 'text-stone-600 hover:text-[#1C1713]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 disabled:opacity-60 rounded-lg transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {lang === 'en'
                    ? 'Rendering Woodwork Preview...'
                    : 'डिज़ाइन तैयार हो रहा है...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {mode === 'free-design'
                    ? lang === 'en'
                      ? 'Generate / Edit Design'
                      : 'डिज़ाइन तैयार करें'
                    : lang === 'en'
                    ? `Generate ${imageSize} Architectural Render`
                    : `${imageSize} में हाई-रेज़ डिज़ाइन बनाएं`}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Right Output Canvas */}
        <div className="lg:col-span-7 bg-[#F3F1EC] border border-[#E4DFD6] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div className="flex-1 flex flex-col items-center justify-center min-h-[360px] bg-white border border-[#E4DFD6] rounded-xl overflow-hidden relative">
            {isGenerating ? (
              <div className="p-8 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-amber-800 animate-spin mx-auto" />
                <p className="text-sm font-medium text-stone-800">
                  {mode === 'pro-generate'
                    ? `Rendering ${imageSize} studio concept...`
                    : 'Applying finish & layout edits...'}
                </p>
                <p className="text-xs text-stone-500">
                  {lang === 'en'
                    ? 'Usually takes 8–18 seconds depending on resolution.'
                    : 'कृपया 8–18 सेकंड प्रतीक्षा करें।'}
                </p>
              </div>
            ) : errorMsg ? (
              <div className="p-8 max-w-md text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-amber-800 mx-auto" />
                <p className="text-sm font-semibold text-[#1C1713]">
                  {errorMsg}
                </p>
                {errorHint && (
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {errorHint}
                  </p>
                )}
              </div>
            ) : resultImageUrl ? (
              <img
                src={resultImageUrl}
                alt="Generated woodwork design concept"
                className="w-full h-full max-h-[520px] object-contain bg-stone-950"
              />
            ) : useReferenceImage && mode === 'free-design' ? (
              <div className="w-full h-full relative">
                <ResilientImage
                  src={uploadedPreviewUrl || selectedAsset}
                  alt="Selected workshop reference"
                  className="w-full h-full max-h-[520px] object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-black/75 backdrop-blur-xs text-white px-4 py-2.5 rounded-lg text-xs">
                  {lang === 'en'
                    ? 'Reference photo loaded. Write your edit instruction on the left and click Generate.'
                    : 'रेफरेंस फोटो तैयार है। बाईं ओर बदलाव लिखें और डिज़ाइन तैयार करें पर क्लिक करें।'}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center max-w-sm space-y-2">
                <ImagePlus className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-sm font-semibold text-stone-800">
                  {lang === 'en'
                    ? 'Your Design Preview Appears Here'
                    : 'आपका डिज़ाइन प्रीव्यू यहां दिखेगा'}
                </p>
                <p className="text-xs text-stone-500">
                  {lang === 'en'
                    ? 'Write your kitchen, wardrobe, or plywood finish idea on the left and click Generate.'
                    : 'बाईं ओर अपने किचन, अलमारी या प्लाई फिनिश का विवरण लिखें और Generate दबाएं।'}
                </p>
              </div>
            )}
          </div>

          {designPlan && resultImageUrl && (
            <div className="bg-white border border-[#E4DFD6] rounded-xl p-4 sm:p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-5 h-5 rounded border border-stone-300 shrink-0"
                    style={{ backgroundColor: designPlan.primaryHex }}
                  />
                  <span
                    className="w-5 h-5 rounded border border-stone-300 shrink-0"
                    style={{ backgroundColor: designPlan.secondaryHex }}
                  />
                  <span className="font-semibold text-sm text-[#1C1713]">
                    {designPlan.title}
                  </span>
                </div>
                <span className="font-mono-num font-semibold text-amber-900">
                  {designPlan.estimatedRangeInr}
                </span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                {designPlan.designSummary}
              </p>
              {designPlan.carpenterNotes?.length > 0 && (
                <ul className="space-y-1 text-stone-700 pt-1 border-t border-[#E4DFD6]">
                  {designPlan.carpenterNotes.slice(0, 3).map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {resultImageUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs font-mono-num text-stone-600">
                {resultMeta}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={resultImageUrl}
                  download="vishwakarma-woodwork-concept.png"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-800 bg-white hover:bg-stone-100 border border-[#E4DFD6] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Download' : 'डाउनलोड'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onAttachConceptToBooking(resultImageUrl);
                    setAttachedSuccess(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                    attachedSuccess
                      ? 'bg-emerald-700'
                      : 'bg-[#1F1610] hover:bg-amber-800'
                  }`}
                >
                  {attachedSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'en'
                          ? 'Attached to Booking'
                          : 'बुकिंग में जुड़ गया'}
                      </span>
                    </>
                  ) : (
                    <span>
                      {lang === 'en'
                        ? 'Attach to My Site Booking'
                        : 'मेरी बुकिंग में जोड़ें'}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
