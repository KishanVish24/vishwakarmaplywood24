import type {
  CraftsmanProfile,
  ProductItem,
  ProjectShowcaseItem,
} from '../src/types.ts';

export const PRODUCTS_DATA: ProductItem[] = [
  {
    id: 'bwp-marine-ply',
    category: 'plywood',
    name: {
      en: 'Waterproof Marine Ply (BWP IS:710)',
      hi: 'वाटरप्रूफ मरीन प्लाई (BWP IS:710)',
    },
    grade: {
      en: 'BWP Marine Grade · Gurjan Core',
      hi: 'BWP मरीन ग्रेड · गुरजन कोर',
    },
    dimensions: '8ft × 4ft · 19mm / 12mm / 6mm',
    priceLabel: {
      en: '₹118 / sq.ft',
      hi: '₹118 / वर्ग फुट',
    },
    unitPriceInr: 118,
    unitLabel: { en: 'sq.ft', hi: 'वर्ग फुट' },
    warranty: {
      en: '25-Year Termite & Borer Proof',
      hi: '25 साल दीमक और बोरर प्रूफ वारंटी',
    },
    description: {
      en: 'Boiling water proof structural plywood engineered for modular kitchens, washroom vanities, and moisture-prone zones.',
      hi: 'मॉड्यूलर किचन, बाथरूम वैनिटी और नमी वाले स्थानों के लिए उबलते पानी-प्रतिरोधी मजबूत प्लाईवुड।',
    },
    features: {
      en: [
        '100% Hardwood Gurjan core layers',
        '72-hour boiling water test certified',
        'Zero gap calibration for smooth lamination',
      ],
      hi: [
        '100% हार्डवुड गुरजन कोर परतें',
        '72 घंटे उबलते पानी परीक्षण प्रमाणित',
        'स्मूथ लैमिनेशन के लिए जीरो-गैप कैलिब्रेशन',
      ],
    },
    image: '/assets/aistudio/image_06_3b025ad7.jpeg',
    availability: { en: 'In Stock · Wholesale & Retail', hi: 'स्टॉक में उपलब्ध · थोक और खुदरा' },
  },
  {
    id: 'commercial-mr-ply',
    category: 'plywood',
    name: {
      en: 'Commercial MR Hardwood Ply',
      hi: 'कमर्शियल MR हार्डवुड प्लाई',
    },
    grade: {
      en: 'MR Interior Grade · High Density',
      hi: 'MR इंटीरियर ग्रेड · हाई डेंसिटी',
    },
    dimensions: '8ft × 4ft · 18mm / 12mm / 9mm',
    priceLabel: {
      en: '₹84 / sq.ft',
      hi: '₹84 / वर्ग फुट',
    },
    unitPriceInr: 84,
    unitLabel: { en: 'sq.ft', hi: 'वर्ग फुट' },
    warranty: {
      en: '15-Year Structural Warranty',
      hi: '15 साल संरचनात्मक वारंटी',
    },
    description: {
      en: 'Cost-effective moisture-resistant plywood ideal for dry bedroom wardrobes, storage racks, office partitions, and ceiling paneling.',
      hi: 'बेडरूम अलमारी, स्टोरेज रैक, ऑफिस पार्टिशन और सीलिंग पैनलिंग के लिए किफायती और नमी-प्रतिरोधी प्लाईवुड।',
    },
    features: {
      en: [
        'High screw-holding strength',
        'Anti-warp seasoned timber core',
        'Ready for mica & veneer pressing',
      ],
      hi: [
        'मजबूत स्क्रू पकड़ क्षमता',
        'सीजन्ड लकड़ी कोर जो मुड़ता नहीं',
        'माइका और वेनियर चिपकाने के लिए उपयुक्त',
      ],
    },
    image: '/assets/aistudio/image_09_fbe7554b.jpeg',
    availability: { en: 'In Stock · Bulk Rates Available', hi: 'स्टॉक में उपलब्ध · थोक रेट उपलब्ध' },
  },
  {
    id: 'decorative-veneers-laminates',
    category: 'doors-veneers',
    name: {
      en: 'Natural Veneers & Acrylic Laminates',
      hi: 'नेचुरल वेनियर और एक्रिलिक लैमिनेट',
    },
    grade: {
      en: '1.0mm High-Pressure & Natural Teak',
      hi: '1.0mm हाई-प्रेशर और नेचुरल टीक',
    },
    dimensions: '8ft × 4ft Sheet · 40+ Shades',
    priceLabel: {
      en: '₹1,650 / sheet',
      hi: '₹1,650 / शीट',
    },
    unitPriceInr: 1650,
    unitLabel: { en: 'sheet', hi: 'शीट' },
    warranty: {
      en: 'Scratch & UV Fade Resistant',
      hi: 'खरोंच और रंग न उड़ने की गारंटी',
    },
    description: {
      en: 'Curated walnut, Burma teak, fluted oak, and marble-textured laminates that deliver timeless richness to doors, walls, and cabinets.',
      hi: 'वॉलनट, बर्मा टीक, फ्लूटेड ओक और मार्बल टेक्सचर वाले लैमिनेट्स जो दरवाजों और अलमारियों को प्रीमियम लुक देते हैं।',
    },
    features: {
      en: [
        'Matte suede, high-gloss acrylic & woodgrain finishes',
        'Bubble-free hydraulic press bonding',
        'Matching PVC edge-banding tape stocked',
      ],
      hi: [
        'मैट, हाई-ग्लॉस एक्रिलिक और वुडग्रेन फिनिश',
        'बिना बुलबुले के हाइड्रोलिक प्रेस बॉन्डिंग',
        'मैचिंग PVC एज-बैंडिंग टेप उपलब्ध',
      ],
    },
    image: '/assets/aistudio/images_08_a534f770.jpeg',
    availability: { en: '40+ Shades in Showroom', hi: 'शोरूम में 40+ शेड्स उपलब्ध' },
  },
  {
    id: 'walnut-flush-door',
    category: 'doors-veneers',
    name: {
      en: 'Walnut Laminated Flush Door',
      hi: 'वॉलनट लैमिनेटेड फ्लश डोर',
    },
    grade: {
      en: 'Solid Pine Core · 32mm / 35mm',
      hi: 'सॉलिड पाइन कोर · 32mm / 35mm',
    },
    dimensions: '81" × 36" (Custom Cut Available)',
    priceLabel: {
      en: '₹7,800 / door',
      hi: '₹7,800 / दरवाजा',
    },
    unitPriceInr: 7800,
    unitLabel: { en: 'door', hi: 'दरवाजा' },
    warranty: {
      en: '15-Year Warp & Borer Free',
      hi: '15 साल बोरर और टेढ़ा न होने की वारंटी',
    },
    description: {
      en: 'Heavy-duty solid-core main & bedroom flush door finished in rich horizontal walnut laminate, ready for mortise locks and brass fittings.',
      hi: 'मजबूत सॉलिड-कोर मेन और बेडरूम फ्लश डोर, सुंदर वॉलनट लैमिनेट फिनिश और मॉर्टाइज लॉक फिटिंग के साथ।',
    },
    features: {
      en: [
        'Seasoned pine blockboard core',
        'Double-side waterproof resin seal',
        'Includes on-site hinge & lock fitting option',
      ],
      hi: [
        'सीजन्ड पाइन ब्लॉकबोर्ड कोर',
        'दोनों तरफ वाटरप्रूफ रेजिन सील',
        'ऑन-साइट कब्जा और लॉक फिटिंग की सुविधा',
      ],
    },
    image: '/assets/aistudio/image_07_238ed686.jpeg',
    availability: { en: 'Made to Size in 4 Days', hi: '4 दिनों में साइज अनुसार तैयार' },
  },
  {
    id: 'acrylic-modular-kitchen',
    category: 'kitchens',
    name: {
      en: 'Custom Acrylic L-Shape Modular Kitchen',
      hi: 'कस्टम एक्रिलिक L-शेप मॉड्यूलर किचन',
    },
    grade: {
      en: 'BWP Marine Box · Soft-Close Channels',
      hi: 'BWP मरीन बॉक्स · सॉफ्ट-क्लोज चैनल',
    },
    dimensions: 'Custom Per Running Foot',
    priceLabel: {
      en: '₹1,450 / sq.ft',
      hi: '₹1,450 / वर्ग फुट',
    },
    unitPriceInr: 1450,
    unitLabel: { en: 'sq.ft', hi: 'वर्ग फुट' },
    warranty: {
      en: '10-Year Hardware & Workmanship',
      hi: '10 साल हार्डवेयर और कारीगरी वारंटी',
    },
    description: {
      en: 'Complete turnkey modular kitchen crafted on-site using BWP waterproof plywood, high-gloss acrylic shutters, SS304 baskets, and soft-close drawers.',
      hi: 'BWP वाटरप्रूफ प्लाई, हाई-ग्लॉस एक्रिलिक शटर, SS304 बास्केट और सॉफ्ट-क्लोज दराज के साथ तैयार पूरा मॉड्यूलर किचन।',
    },
    features: {
      en: [
        'Hydraulic soft-close hinges & tandem drawers',
        'Overhead loft storage & chimney boxing',
        'Custom color matching (Orange/Red, Teak, Pastel)',
      ],
      hi: [
        'हाइड्रोलिक सॉफ्ट-क्लोज कब्जे और टैंडेम दराज',
        'ओवरहेड लॉफ्ट स्टोरेज और चिमनी बॉक्सिंग',
        'पसंद अनुसार रंग विकल्प (ऑरेंज/रेड, टीक, पेस्टल)',
      ],
    },
    image: '/assets/aistudio/image_4_68df105f.jpeg',
    availability: { en: 'Book Free Site Measurement', hi: 'फ्री साइट नाप के लिए बुक करें' },
  },
  {
    id: 'marble-wardrobe-custom',
    category: 'furniture',
    name: {
      en: 'Floor-to-Ceiling Marble Laminate Wardrobe',
      hi: 'फर्श से छत तक मार्बल लैमिनेट अलमारी',
    },
    grade: {
      en: '19mm Commercial / BWP · Loft Included',
      hi: '19mm कमर्शियल / BWP · लॉफ्ट सहित',
    },
    dimensions: 'Custom Width × 9ft Height',
    priceLabel: {
      en: '₹1,250 / sq.ft',
      hi: '₹1,250 / वर्ग फुट',
    },
    unitPriceInr: 1250,
    unitLabel: { en: 'sq.ft', hi: 'वर्ग फुट' },
    warranty: {
      en: '10-Year Anti-Sag Frame Guarantee',
      hi: '10 साल फ्रेम न झुकने की गारंटी',
    },
    description: {
      en: 'Full-height bedroom wardrobe with marble-finish laminate, deep bottom drawers, hidden locker compartment, and precision brushed steel handles.',
      hi: 'मार्बल-फिनिश लैमिनेट, गहरे निचले दराज, गुप्त लॉकर और ब्रश्ड स्टील हैंडल के साथ फुल-हाइट बेडरूम अलमारी।',
    },
    features: {
      en: [
        'Full overhead loft for suitcase storage',
        'Anti-bend 19mm carcass + heavy hinges',
        'Custom hanger rods, saree trays & locker',
      ],
      hi: [
        'सूटकेस रखने के लिए पूरा ऊपरी लॉफ्ट',
        '19mm मजबूत बॉडी और हैवी कब्जे',
        'कस्टम हैंगर रॉड, साड़ी ट्रे और लॉकर',
      ],
    },
    image: '/assets/aistudio/image_0_acb7b1d2.jpeg',
    availability: { en: 'Custom Built in 10–14 Days', hi: '10–14 दिनों में तैयार' },
  },
  {
    id: 'walnut-storage-bed',
    category: 'furniture',
    name: {
      en: 'King-Size Walnut Box Storage Bed',
      hi: 'किंग-साइज वॉलनट बॉक्स स्टोरेज बेड',
    },
    grade: {
      en: '19mm Heavy Ply · Hydraulic / Lift Top',
      hi: '19mm हैवी प्लाई · हाइड्रोलिक / लिफ्ट टॉप',
    },
    dimensions: '6ft × 6.5ft (King) / 5ft × 6.5ft (Queen)',
    priceLabel: {
      en: '₹26,500 / unit',
      hi: '₹26,500 / बेड',
    },
    unitPriceInr: 26500,
    unitLabel: { en: 'unit', hi: 'बेड' },
    warranty: {
      en: '15-Year Structural Strength',
      hi: '15 साल मजबूती की गारंटी',
    },
    description: {
      en: 'Solid box-storage double bed engineered with reinforced cross-supports, contrasting cream mica top deck, and dual-tone walnut headboard.',
      hi: 'मजबूत क्रॉस-सपोर्ट, क्रीम माइका टॉप और ड्यूल-टोन वॉलनट हेडबोर्ड के साथ बनाया गया टिकाऊ बॉक्स-स्टोरेज डबल बेड।',
    },
    features: {
      en: [
        'Split-lid storage with heavy-duty hinges',
        'Cross-braced load-bearing ply ribs',
        'Custom headboard & side-table options',
      ],
      hi: [
        'हैवी कब्जों के साथ दो-भाग वाला स्टोरेज ढक्कन',
        'ज्यादा वजन सहने वाला क्रॉस-ब्रेस सपोर्ट',
        'कस्टम हेडबोर्ड और साइड-टेबल विकल्प',
      ],
    },
    image: '/assets/aistudio/image_1_62c9ad25.jpeg',
    availability: { en: 'Made to Order · 7 Days', hi: 'ऑर्डर पर 7 दिनों में तैयार' },
  },
  {
    id: 'commercial-shelving-system',
    category: 'furniture',
    name: {
      en: 'Custom Commercial & Walk-In Shelving',
      hi: 'कस्टम कमर्शियल और शॉप शेल्विंग रैक',
    },
    grade: {
      en: '18mm MR Ply · White Matte Laminate',
      hi: '18mm MR प्लाई · व्हाइट मैट लैमिनेट',
    },
    dimensions: 'Custom Floor-to-Ceiling Grid',
    priceLabel: {
      en: '₹920 / sq.ft',
      hi: '₹920 / वर्ग फुट',
    },
    unitPriceInr: 920,
    unitLabel: { en: 'sq.ft', hi: 'वर्ग फुट' },
    warranty: {
      en: 'High Load-Bearing Grid Guarantee',
      hi: 'अधिक भार क्षमता की गारंटी',
    },
    description: {
      en: 'Precision-leveled multi-tier display racks, pharmacy/retail counters, and walk-in closet shelving built to exact room measurements.',
      hi: 'दुकान, मेडिकल स्टोर, ऑफिस और वॉक-इन क्लोजेट के लिए सटीक नाप पर बने बहु-स्तरीय डिस्प्ले रैक।',
    },
    features: {
      en: [
        'Laser-leveled corner L-joints',
        '18mm thick shelves prevent sagging',
        'Clean PVC edge-finished cubbies',
      ],
      hi: [
        'सटीक लेवल किए गए कॉर्नर L-जॉइंट्स',
        '18mm मोटे शेल्फ जो भार से झुकते नहीं',
        'साफ PVC एज-फिनिश्ड खानें',
      ],
    },
    image: '/assets/aistudio/image_3_2e79b5bb.jpeg',
    availability: { en: 'Site Survey Within 24 Hours', hi: '24 घंटे में साइट सर्वे' },
  },
];

export const CRAFTSMEN_DATA: CraftsmanProfile[] = [
  {
    id: 'rajesh-vishwakarma',
    name: 'Rajesh Vishwakarma',
    role: {
      en: 'Senior Master Carpenter',
      hi: 'वरिष्ठ मास्टर कारपेंटर',
    },
    specialty: {
      en: 'Modular Kitchens & Architectural Woodwork',
      hi: 'मॉड्यूलर किचन और संपूर्ण वुडवर्क',
    },
    experienceYears: 22,
    completedProjects: 210,
    location: {
      en: 'Saghunaha, Babatpur · Varanasi',
      hi: 'सघुनहा, बबतपुर · वाराणसी',
    },
    bio: {
      en: 'Leads kitchen layout engineering, waterproof BWP carcass joinery, and hardware calibration across Varanasi and airport road residences.',
      hi: 'वाराणसी और एयरपोर्ट रोड क्षेत्र में मॉड्यूलर किचन लेआउट, वाटरप्रूफ प्लाई जॉइनरी और हार्डवेयर फिटिंग का नेतृत्व करते हैं।',
    },
    skills: {
      en: ['Modular Kitchens', 'Hydraulic Hardware', 'Plywood Grading'],
      hi: ['मॉड्यूलर किचन', 'हाइड्रोलिक हार्डवेयर', 'प्लाईवुड चयन'],
    },
    featuredWorkImage: '/assets/aistudio/image_4_68df105f.jpeg',
    avatarImage: '/assets/aistudio/image_4_68df105f.jpeg',
    availableNextSlot: {
      en: 'Available Tomorrow · 10:00 AM',
      hi: 'कल उपलब्ध · सुबह 10:00 बजे',
    },
  },
  {
    id: 'ajay-kumar',
    name: 'Ajay Kumar',
    role: {
      en: 'Business Owner & Master Woodwork Specialist',
      hi: 'व्यवसाय के मालिक और मुख्य कारीगर',
    },
    specialty: {
      en: 'Floor-to-Ceiling Wardrobes & Beds',
      hi: 'फुल-हाइट अलमारी और स्टोरेज बेड',
    },
    experienceYears: 14,
    completedProjects: 145,
    location: {
      en: 'Babatpur & Shivpur · Varanasi',
      hi: 'बबतपुर और शिवपुर · वाराणसी',
    },
    bio: {
      en: 'Owner of Vishwakarma Carpenter & Plywood; specialist in zero-bubble marble & veneer laminate pressing, precision hand-planing, and full-height bedroom storage systems.',
      hi: 'विश्वकर्मा कारपेंटर और प्लाईवुड के मालिक; बिना बुलबुले के मार्बल व वेनियर लैमिनेट प्रेसिंग, सटीक रंदा फिनिशिंग और फुल-हाइट अलमारी निर्माण के विशेषज्ञ।',
    },
    skills: {
      en: ['Business Owner', 'Marble Laminate', 'Wardrobe & Beds'],
      hi: ['बिज़नेस ओनर', 'मार्बल लैमिनेट', 'अलमारी और बेड'],
    },
    featuredWorkImage: '/assets/aistudio/image_0_acb7b1d2.jpeg',
    avatarImage: '/assets/aistudio/image_0_acb7b1d2.jpeg',
    availableNextSlot: {
      en: 'Available Today · 04:00 PM',
      hi: 'आज उपलब्ध · शाम 4:00 बजे',
    },
  },
  {
    id: 'vijay-ashish-team',
    name: 'Vijay, Ashish & Helper Team',
    role: {
      en: 'Commercial Shelving & Helper Crew',
      hi: 'कमर्शियल शेल्विंग और हेल्पर टीम (विजय व आशीष)',
    },
    specialty: {
      en: 'Showroom Racks, Doors & Window Fitting',
      hi: 'दुकान रैक, दरवाजे और खिड़की फिटिंग',
    },
    experienceYears: 11,
    completedProjects: 120,
    location: {
      en: 'Varanasi & Pindra Region',
      hi: 'वाराणसी और पिंडरा क्षेत्र',
    },
    bio: {
      en: 'Dedicated rapid-execution helper team led by Vijay and Ashish, handling multi-tier commercial shop racks, wooden window shutters, and heavy site assembly.',
      hi: 'विजय और आशीष के नेतृत्व में कुशल हेल्पर टीम, जो दुकानों के लिए मल्टी-टियर रैक, लकड़ी की खिड़की व दरवाजे की फिटिंग और तेज साइट असेंबली करती है।',
    },
    skills: {
      en: ['Shop Shelving', 'Door & Window Frames', 'Site Assembly'],
      hi: ['दुकान शेल्विंग', 'दरवाजा-खिड़की फ्रेम', 'साइट असेंबली'],
    },
    featuredWorkImage: '/assets/aistudio/image_3_2e79b5bb.jpeg',
    avatarImage: '/assets/aistudio/image_3_2e79b5bb.jpeg',
    availableNextSlot: {
      en: 'Available Tomorrow · 09:30 AM',
      hi: 'कल उपलब्ध · सुबह 9:30 बजे',
    },
  },
];

export const PROJECTS_DATA: ProjectShowcaseItem[] = [
  {
    id: 'proj-orange-kitchen',
    category: 'kitchen',
    title: {
      en: 'Dual-Tone Acrylic L-Shape Kitchen',
      hi: 'ड्यूल-टोन एक्रिलिक L-शेप किचन',
    },
    location: { en: 'Babatpur, Varanasi', hi: 'बबतपुर, वाराणसी' },
    craftsmanName: 'Rajesh Vishwakarma',
    materialsUsed: {
      en: '19mm BWP Marine Ply · Gloss Acrylic Mica',
      hi: '19mm BWP मरीन प्लाई · ग्लॉस एक्रिलिक माइका',
    },
    durationDays: 12,
    description: {
      en: 'Full upper and lower cabinet installation with deep stainless steel drawer channels and water-resistant sink framing.',
      hi: 'गहरे स्टेनलेस स्टील दराज चैनल और वाटरप्रूफ सिंक फ्रेमिंग के साथ पूरा ऊपरी और निचला किचन कैबिनेट कार्य।',
    },
    image: '/assets/aistudio/image_4_68df105f.jpeg',
  },
  {
    id: 'proj-marble-wardrobe',
    category: 'wardrobe',
    title: {
      en: '9ft Marble-Finish Floor-to-Ceiling Wardrobe',
      hi: '9 फीट मार्बल-फिनिश फुल-हाइट अलमारी',
    },
    location: { en: 'Saghunaha, Airport Road', hi: 'सघुनहा, एयरपोर्ट रोड' },
    craftsmanName: 'Ajay Kumar',
    materialsUsed: {
      en: '19mm Hardwood Ply · White Marble Laminate',
      hi: '19mm हार्डवुड प्लाई · व्हाइट मार्बल लैमिनेट',
    },
    durationDays: 9,
    description: {
      en: 'Seamless 4-door wardrobe with integrated overhead loft storage, bottom utility drawers, and precision hand-planed edges.',
      hi: 'ऊपरी लॉफ्ट स्टोरेज, निचले दराज और सटीक रंदा-फिनिश किनारों के साथ 4-डोर आधुनिक अलमारी।',
    },
    image: '/assets/aistudio/image_0_acb7b1d2.jpeg',
  },
  {
    id: 'proj-walnut-bed',
    category: 'bed',
    title: {
      en: 'Walnut Veneer King Box-Storage Bed',
      hi: 'वॉलनट वेनियर किंग बॉक्स-स्टोरेज बेड',
    },
    location: { en: 'Shivpur, Varanasi', hi: 'शिवपुर, वाराणसी' },
    craftsmanName: 'Ajay Kumar',
    materialsUsed: {
      en: '19mm Gurjan Ply · Matte Walnut Laminate',
      hi: '19mm गुरजन प्लाई · मैट वॉलनट लैमिनेट',
    },
    durationDays: 6,
    description: {
      en: 'Reinforced heavy-load box bed featuring dual lift compartments and clean cream laminated inner deck.',
      hi: 'दोहरे लिफ्ट स्टोरेज कम्पार्टमेंट और मजबूत अंदरूनी सपोर्ट के साथ तैयार किंग साइज बॉक्स बेड।',
    },
    image: '/assets/aistudio/image_1_62c9ad25.jpeg',
  },
  {
    id: 'proj-commercial-racks',
    category: 'shelving',
    title: {
      en: 'Full-Wall Commercial Display Racks',
      hi: 'फुल-वॉल कमर्शियल डिस्प्ले रैक',
    },
    location: { en: 'Main Market, Babatpur', hi: 'मुख्य बाजार, बबतपुर' },
    craftsmanName: 'Vijay, Ashish & Helper Team',
    materialsUsed: {
      en: '18mm MR Ply · White Matte Mica · PVC Edge',
      hi: '18mm MR प्लाई · व्हाइट मैट माइका · PVC एज',
    },
    durationDays: 7,
    description: {
      en: 'Three-wall commercial storage cubby setup built for high daily inventory load with clean corner alignment.',
      hi: 'दुकान के भारी सामान के लिए तीन दीवारों पर सटीक कॉर्नर अलाइनमेंट के साथ तैयार स्टोरेज रैक।',
    },
    image: '/assets/aistudio/image_3_2e79b5bb.jpeg',
  },
  {
    id: 'proj-corner-joinery',
    category: 'shelving',
    title: {
      en: 'Precision Corner L-Joint Shelving',
      hi: 'सटीक कॉर्नर L-जॉइंट शेल्विंग',
    },
    location: { en: 'Pindra, Varanasi', hi: 'पिंडरा, वाराणसी' },
    craftsmanName: 'Vijay, Ashish & Helper Team',
    materialsUsed: {
      en: '18mm Commercial Ply · Corner Support Battens',
      hi: '18mm कमर्शियल प्लाई · कॉर्नर सपोर्ट बैटन',
    },
    durationDays: 5,
    description: {
      en: 'Close-up structural alignment showing flush shelf leveling and vertical plumb accuracy across multi-tier bays.',
      hi: 'मंजिल से छत तक सभी खानों का सटीक समतल लेवल और मजबूत कॉर्नर जॉइनरी कार्य।',
    },
    image: '/assets/aistudio/image_2_2c42ef62.jpeg',
  },
  {
    id: 'proj-window-fitting',
    category: 'doors-windows',
    title: {
      en: 'Solid Timber Window & Shutter Fitting',
      hi: 'मजबूत लकड़ी की खिड़की और पल्ला फिटिंग',
    },
    location: { en: 'Harhua, Varanasi', hi: 'हरहुआ, वाराणसी' },
    craftsmanName: 'Rajesh Vishwakarma',
    materialsUsed: {
      en: 'Seasoned Teak & Sal Wood Frame · Grill Alignment',
      hi: 'सीजन्ड सागौन व साल लकड़ी फ्रेम · ग्रिल फिटिंग',
    },
    durationDays: 4,
    description: {
      en: 'Four-panel custom wooden window shutters fitted cleanly behind MS safety grill with smooth latch action.',
      hi: 'सुरक्षा ग्रिल के पीछे चार पल्लों वाली मजबूत लकड़ी की खिड़की की सटीक फिटिंग और कब्जा कार्य।',
    },
    image: '/assets/aistudio/image_5_1a51b768.jpeg',
  },
];
