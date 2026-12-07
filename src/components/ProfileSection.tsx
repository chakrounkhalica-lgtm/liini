import { useState } from "react";
import { FileText, ChevronDown, ChevronUp, ArrowUpRight } from "lucide-react";

const CV_PDF_PATH = "/assets/aistudio/CV_Khalica_Chakroun_actualise_6f3dd281.pdf";

export function ProfileSection() {
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  return (
    <section
      id="profile"
      className="w-full max-w-4xl mx-auto px-6 sm:px-10 py-16 border-t border-[#E3DCD0]"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#7A7267] mb-2">
            Reference Context
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#1C1917] text-balance">
            Khaliça Chakroun — Background
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowPdfPreview((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1917] border border-[#D8CFC0] rounded-lg hover:bg-[#F3EEE5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
          >
            <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{showPdfPreview ? "Hide CV Document" : "Preview CV PDF"}</span>
            {showPdfPreview ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
          </button>

          <a
            href={CV_PDF_PATH}
            download="CV_Khalica_Chakroun.pdf"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FAF7F2] bg-[#1C1917] rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]"
          >
            <span>Download PDF</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </a>
        </div>
      </div>

      {showPdfPreview && (
        <div className="mb-12 border border-[#E3DCD0] bg-[#F3EEE5] rounded-xl overflow-hidden">
          <iframe
            src={CV_PDF_PATH}
            title="Khaliça Chakroun CV"
            className="w-full h-[540px] bg-white"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Summary & Capabilities */}
        <div className="md:col-span-5 space-y-8">
          <div>
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#7A7267] mb-3">
              Overview
            </h3>
            <p className="text-sm leading-relaxed text-[#3F3A34]">
              Cheffe de projet marketing en alternance, preparing a Master in
              Ingénierie d’affaires at ESCE. Focused on end-to-end project
              coordination, stakeholder alignment, and tailored marketing
              campaigns.
            </p>
            <p className="mt-3 text-xs text-[#665F57] tabular-nums">
              Paris 75009 · 06 61 03 45 44 · Chakroun.khalica@gmail.com
            </p>
          </div>

          <div className="pt-6 border-t border-[#E3DCD0]">
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#7A7267] mb-3">
              Education
            </h3>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-medium text-[#1C1917]">
                  Master — Ingénierie d’affaires
                </dt>
                <dd className="text-xs text-[#665F57] mt-0.5 tabular-nums">
                  ESCE · 2025–2027 (In progress)
                </dd>
              </div>
              <div>
                <dt className="font-medium text-[#1C1917]">
                  Bachelor Marketing Digital
                </dt>
                <dd className="text-xs text-[#665F57] mt-0.5 tabular-nums">
                  ITIC Paris · Major de promotion · 2023–2024
                </dd>
              </div>
              <div>
                <dt className="font-medium text-[#1C1917]">
                  BTS Négociation et Digitalisation de la Relation Client
                </dt>
                <dd className="text-xs text-[#665F57] mt-0.5 tabular-nums">
                  Lycée Jean-Lurçat, Paris 13 · Mention bien · 2021–2023
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-6 border-t border-[#E3DCD0]">
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#7A7267] mb-3">
              Core Capabilities
            </h3>
            <p className="text-sm leading-relaxed text-[#3F3A34]">
              Gestion de projet · Planification stratégique · Création de
              contenu · SEO · Analyse des données · Analyse SWOT / PESTEL ·
              Reporting · Travail d’équipe
            </p>
          </div>
        </div>

        {/* Professional Experience */}
        <div className="md:col-span-7 md:pl-8 md:border-l md:border-[#E3DCD0]">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[#7A7267] mb-5">
            Experience
          </h3>
          <div className="divide-y divide-[#E3DCD0]">
            <article className="pb-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-serif text-xl text-[#1C1917]">
                  Hellio — Filiale du Crédit Mutuel
                </h4>
                <span className="text-xs text-[#665F57] tabular-nums">
                  2025–2027
                </span>
              </div>
              <p className="text-xs text-[#665F57] mt-0.5 mb-2.5">
                Cheffe de projet marketing (Alternance)
              </p>
              <p className="text-sm leading-relaxed text-[#3F3A34]">
                Project management from planning to execution, digital content
                and communication assets, campaign and event coordination, and
                performance tracking.
              </p>
            </article>

            <article className="py-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-serif text-xl text-[#1C1917]">
                  Renovethique — Asnières-sur-Seine
                </h4>
                <span className="text-xs text-[#665F57] tabular-nums">
                  2023–2024
                </span>
              </div>
              <p className="text-xs text-[#665F57] mt-0.5 mb-2.5">
                Cheffe de projet marketing (Alternance)
              </p>
              <p className="text-sm leading-relaxed text-[#3F3A34]">
                Website audits and market research, visual mockups and brand
                guidelines, project milestone planning, and traffic & conversion
                analytics via Google Analytics.
              </p>
            </article>

            <article className="py-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-serif text-xl text-[#1C1917]">
                  Suzuki Paris 15
                </h4>
                <span className="text-xs text-[#665F57] tabular-nums">
                  2023 · 3 months
                </span>
              </div>
              <p className="text-xs text-[#665F57] mt-0.5 mb-2.5">
                Assistante commerciale (Internship)
              </p>
              <p className="text-sm leading-relaxed text-[#3F3A34]">
                Multichannel client communication, event organization, marketing
                collateral, and campaign performance reporting.
              </p>
            </article>

            <article className="pt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-serif text-xl text-[#1C1917]">
                  Agence Immobilière — Paris 75009
                </h4>
                <span className="text-xs text-[#665F57] tabular-nums">
                  2022–2023 · 5 months
                </span>
              </div>
              <p className="text-xs text-[#665F57] mt-0.5 mb-2.5">
                Assistante commerciale (Internship)
              </p>
              <p className="text-sm leading-relaxed text-[#3F3A34]">
                Client relationship follow-up, phone prospecting with adapted
                scripts, and negotiation support for lasting agreements.
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
