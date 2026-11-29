import { useMemo, useState } from 'react';
import { Calendar, MapPin, Sparkles, UserCheck, X } from 'lucide-react';
import type {
  CraftsmanProfile,
  Language,
  ProjectShowcaseItem,
  WorkCategory,
} from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CraftsmenAndWorkSectionProps {
  lang: Language;
  craftsmen: CraftsmanProfile[];
  projects: ProjectShowcaseItem[];
  onBookCraftsman: (craftsmanId: string) => void;
  onRestyleProject: (imagePath: string, title: string) => void;
}

const WORK_TABS: Array<{ key: WorkCategory; en: string; hi: string }> = [
  { key: 'all', en: 'All Site Work', hi: 'सभी कार्य' },
  { key: 'kitchen', en: 'Modular Kitchens', hi: 'मॉड्यूलर किचन' },
  { key: 'wardrobe', en: 'Wardrobes', hi: 'अलमारी' },
  { key: 'shelving', en: 'Commercial Racks', hi: 'कमर्शियल रैक' },
  { key: 'bed', en: 'Storage Beds', hi: 'स्टोरेज बेड' },
  { key: 'doors-windows', en: 'Doors & Windows', hi: 'दरवाजे और खिड़की' },
];

export function CraftsmenAndWorkSection({
  lang,
  craftsmen,
  projects,
  onBookCraftsman,
  onRestyleProject,
}: CraftsmenAndWorkSectionProps) {
  const [workFilter, setWorkFilter] = useState<WorkCategory>('all');
  const [activeProject, setActiveProject] =
    useState<ProjectShowcaseItem | null>(null);

  const filteredProjects = useMemo(() => {
    if (workFilter === 'all') return projects;
    return projects.filter((p) => p.category === workFilter);
  }, [projects, workFilter]);

  return (
    <>
      {/* Team & Helpers Section */}
      <section
        id="team"
        className="py-20 sm:py-24 max-w-[1440px] mx-auto px-4 sm:px-8 border-b border-[#E4DFD6]"
      >
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            {lang === 'en'
              ? 'Master Carpenters & Helper Crew'
              : 'मास्टर कारपेंटर और कुशल हेल्पर टीम'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1713] tracking-tight text-balance">
            {lang === 'en'
              ? 'Meet the Craftsmen Behind Every Joint & Finish'
              : 'हर कारीगरी और फिनिशिंग के पीछे हमारे अनुभवी कारीगर'}
          </h2>
          <p className="mt-3 text-base text-stone-600 leading-relaxed">
            {lang === 'en'
              ? 'Select a master carpenter or commercial fitting crew directly for home measurements, kitchen fitting, or shop shelving.'
              : 'घर की नाप, मॉड्यूलर किचन फिटिंग या दुकान के रैक के लिए अपनी पसंद के कारीगर या हेल्पर टीम को सीधे बुक करें।'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {craftsmen.map((person) => (
            <article
              key={person.id}
              className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="aspect-[4/3] bg-[#F3F1EC] overflow-hidden relative">
                  <ResilientImage
                    src={person.featuredWorkImage}
                    alt={`${person.name} — ${person.specialty[lang]}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-4">
                    <p className="text-xs font-medium text-white/95">
                      {person.availableNextSlot[lang]}
                    </p>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-stone-500 mb-1">
                    <span className="font-mono-num font-semibold text-amber-800">
                      {person.experienceYears}+ {lang === 'en' ? 'Yrs Exp' : 'साल अनुभव'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {person.completedProjects}+ {lang === 'en' ? 'Projects' : 'प्रोजेक्ट'}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-[#1C1713]">
                    {person.name}
                  </h3>
                  <p className="text-sm font-medium text-stone-700 mt-0.5">
                    {person.role[lang]}
                  </p>

                  <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                    {person.bio[lang]}
                  </p>

                  <p className="mt-4 text-xs text-stone-500">
                    {person.skills[lang].join(' · ')}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-[#E4DFD6] flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-stone-600 truncate">
                  <MapPin className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                  <span className="truncate">{person.location[lang]}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onBookCraftsman(person.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F1610] hover:bg-amber-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Book Carpenter' : 'बुक करें'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Completed & In-Progress Site Work Gallery */}
      <section
        id="work-gallery"
        className="py-20 sm:py-24 bg-[#F3F1EC] border-b border-[#E4DFD6]"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
                {lang === 'en'
                  ? 'Verified On-Site Execution'
                  : 'असली साइट कार्य पोर्टफोलियो'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1713] tracking-tight text-balance">
                {lang === 'en'
                  ? 'Recent Site Installations & Custom Woodwork'
                  : 'हाल के साइट प्रोजेक्ट्स और कारीगरी'}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label={lang === 'en' ? 'Filter work gallery' : 'कार्य फ़िल्टर'}
              className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white rounded-xl border border-[#E4DFD6]"
            >
              {WORK_TABS.map((tab) => {
                const active = workFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setWorkFilter(tab.key)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1F1610] text-white'
                        : 'text-stone-600 hover:text-[#1C1713]'
                    }`}
                  >
                    {lang === 'en' ? tab.en : tab.hi}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group bg-white border border-[#E4DFD6] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setActiveProject(project)}
                  className="aspect-[4/3] w-full overflow-hidden bg-stone-200 text-left focus-visible:outline-2 focus-visible:outline-amber-700"
                >
                  <ResilientImage
                    src={project.image}
                    alt={project.title[lang]}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
                      <span>{project.location[lang]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {project.durationDays} {lang === 'en' ? 'days' : 'दिन'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#1C1713]">
                      {project.title[lang]}
                    </h3>
                    <p className="mt-2 text-sm text-stone-600 line-clamp-2">
                      {project.description[lang]}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E4DFD6] flex items-center justify-between gap-2 text-xs">
                    <span className="text-stone-600 font-medium truncate">
                      {lang === 'en' ? 'By ' : 'कारीगर: '}
                      {project.craftsmanName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="font-semibold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0"
                    >
                      {lang === 'en' ? 'Inspect Work →' : 'फोटो देखें →'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Completed Work */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="work-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProject(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-[#E4DFD6] grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-7 bg-stone-900 max-h-[75vh]">
              <ResilientImage
                src={activeProject.image}
                alt={activeProject.title[lang]}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-stone-500">
                    {activeProject.location[lang]} ·{' '}
                    <span className="font-mono-num">
                      {activeProject.durationDays}{' '}
                      {lang === 'en' ? 'days execution' : 'दिन कार्य'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveProject(null)}
                    aria-label="Close project lightbox"
                    className="w-10 h-10 rounded-lg border border-[#E4DFD6] flex items-center justify-center text-stone-700 hover:bg-stone-100 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3
                  id="work-modal-title"
                  className="font-display text-2xl font-semibold text-[#1C1713] mt-2"
                >
                  {activeProject.title[lang]}
                </h3>

                <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                  {activeProject.description[lang]}
                </p>

                <div className="mt-5 pt-4 border-t border-[#E4DFD6] space-y-2 text-xs text-stone-600">
                  <p>
                    <strong className="text-[#1C1713]">
                      {lang === 'en' ? 'Craftsman:' : 'मुख्य कारीगर:'}
                    </strong>{' '}
                    {activeProject.craftsmanName}
                  </p>
                  <p>
                    <strong className="text-[#1C1713]">
                      {lang === 'en' ? 'Materials:' : 'सामग्री:'}
                    </strong>{' '}
                    {activeProject.materialsUsed[lang]}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const matched = craftsmen.find(
                      (c) => c.name === activeProject.craftsmanName
                    );
                    setActiveProject(null);
                    onBookCraftsman(matched ? matched.id : 'any');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 rounded-lg transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>
                    {lang === 'en'
                      ? 'Book Similar Work'
                      : 'ऐसा ही काम बुक करें'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const proj = activeProject;
                    setActiveProject(null);
                    onRestyleProject(proj.image, proj.title[lang]);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-stone-800 bg-[#F3F1EC] hover:bg-stone-200 rounded-lg border border-[#E4DFD6] transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-amber-800" />
                  <span>
                    {lang === 'en'
                      ? 'Preview Custom Finish in AI Studio'
                      : 'AI स्टूडियो में नया रंग देखें'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
