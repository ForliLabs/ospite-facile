"use client";

import Link from "next/link";
import { FormField, Modal } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { useMemo, useState } from "react";

const templateOptions = [
  { value: "modern", label: "Modern" },
  { value: "classic", label: "Classic" },
  { value: "minimal", label: "Minimal" },
] as const;

export type TemplateValue = (typeof templateOptions)[number]["value"];

export interface BookingSiteSummary {
  id: string;
  slug: string;
  template: TemplateValue;
  isPublished: boolean;
  heroTitle: string;
  heroSubtitle: string;
  primaryColor: string;
  contactEmail: string;
  contactPhone: string;
  seoTitle: string;
  seoDescription: string;
  galleryPhotos: string[];
  amenities: string[];
  houseRules: string;
  directBookingsCount: number;
}

export interface BookingSiteProperty {
  id: string;
  name: string;
  city: string;
  description: string;
  photos: string[];
  bookingSite: BookingSiteSummary | null;
}

interface BookingSitesManagerProps {
  initialProperties: BookingSiteProperty[];
  baseUrl: string;
}

interface BookingSiteFormState {
  slug: string;
  template: TemplateValue;
  isPublished: boolean;
  heroTitle: string;
  heroSubtitle: string;
  primaryColor: string;
  contactEmail: string;
  contactPhone: string;
  seoTitle: string;
  seoDescription: string;
  galleryPhotosText: string;
  amenitiesText: string;
  houseRules: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function defaultSlug(property: BookingSiteProperty) {
  return `${slugify(property.name || property.id)}-${property.id.slice(-6)}`;
}

function getPublicUrl(baseUrl: string, property: BookingSiteProperty) {
  const slug = property.bookingSite?.slug ?? defaultSlug(property);
  return `${baseUrl}/book/${slug}`;
}

function buildFormState(property: BookingSiteProperty): BookingSiteFormState {
  return {
    slug: property.bookingSite?.slug ?? defaultSlug(property),
    template: property.bookingSite?.template ?? "modern",
    isPublished: property.bookingSite?.isPublished ?? false,
    heroTitle: property.bookingSite?.heroTitle ?? property.name,
    heroSubtitle: property.bookingSite?.heroSubtitle ?? property.description,
    primaryColor: property.bookingSite?.primaryColor ?? "#4f46e5",
    contactEmail: property.bookingSite?.contactEmail ?? "",
    contactPhone: property.bookingSite?.contactPhone ?? "",
    seoTitle: property.bookingSite?.seoTitle ?? property.name,
    seoDescription: property.bookingSite?.seoDescription ?? property.description,
    galleryPhotosText: (property.bookingSite?.galleryPhotos?.length
      ? property.bookingSite.galleryPhotos
      : property.photos
    ).join("\n"),
    amenitiesText: property.bookingSite?.amenities.join("\n") ?? "",
    houseRules: property.bookingSite?.houseRules ?? "",
  };
}

function normalizeTextList(value: string) {
  return value
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeSiteResponse(
  site: Record<string, unknown>,
  fallback: BookingSiteProperty
): BookingSiteSummary {
  return {
    id: String(site.id ?? fallback.bookingSite?.id ?? `site-${fallback.id}`),
    slug: String(site.slug ?? defaultSlug(fallback)),
    template: ((site.template as TemplateValue | undefined) ?? fallback.bookingSite?.template ?? "modern"),
    isPublished: Boolean(site.isPublished ?? false),
    heroTitle: String(site.heroTitle ?? fallback.name),
    heroSubtitle: String(site.heroSubtitle ?? fallback.description),
    primaryColor: String(site.primaryColor ?? "#4f46e5"),
    contactEmail: String(site.contactEmail ?? ""),
    contactPhone: String(site.contactPhone ?? ""),
    seoTitle: String(site.seoTitle ?? fallback.name),
    seoDescription: String(site.seoDescription ?? fallback.description),
    galleryPhotos: Array.isArray(site.galleryPhotos)
      ? site.galleryPhotos.map(String)
      : normalizeTextList(String(site.galleryPhotos ?? "")),
    amenities: Array.isArray(site.amenities)
      ? site.amenities.map(String)
      : normalizeTextList(String(site.amenities ?? "")),
    houseRules: String(site.houseRules ?? ""),
    directBookingsCount: fallback.bookingSite?.directBookingsCount ?? 0,
  };
}

function getChecklist(property: BookingSiteProperty) {
  const site = property.bookingSite;
  const items = [
    site?.heroTitle || property.name,
    site?.heroSubtitle || property.description,
    site?.contactEmail,
    site?.seoTitle,
  ];

  return items.filter(Boolean).length;
}

export function BookingSitesManager({ initialProperties, baseUrl }: BookingSitesManagerProps) {
  const [properties, setProperties] = useState(initialProperties);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [formState, setFormState] = useState<BookingSiteFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [quickActionId, setQuickActionId] = useState<string | null>(null);
  const { pushToast } = useToast();

  const editingProperty = useMemo(
    () => properties.find((property) => property.id === editingPropertyId) ?? null,
    [editingPropertyId, properties]
  );

  function openEditor(property: BookingSiteProperty) {
    setEditingPropertyId(property.id);
    setFormState(buildFormState(property));
  }

  function closeEditor() {
    if (saving) {
      return;
    }

    setEditingPropertyId(null);
    setFormState(null);
  }

  async function saveSettings(propertyId: string, nextState: BookingSiteFormState) {
    setSaving(true);

    try {
      const response = await fetch("/api/booking-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          settings: {
            slug: nextState.slug,
            template: nextState.template,
            isPublished: nextState.isPublished,
            heroTitle: nextState.heroTitle,
            heroSubtitle: nextState.heroSubtitle,
            primaryColor: nextState.primaryColor,
            contactEmail: nextState.contactEmail,
            contactPhone: nextState.contactPhone,
            seoTitle: nextState.seoTitle,
            seoDescription: nextState.seoDescription,
            galleryPhotos: normalizeTextList(nextState.galleryPhotosText),
            amenities: normalizeTextList(nextState.amenitiesText),
            houseRules: nextState.houseRules,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        pushToast({
          title: "Salvataggio non riuscito",
          description: data.error || "Controlla i dati e riprova.",
          variant: "error",
        });
        return false;
      }

      setProperties((current) =>
        current.map((property) =>
          property.id === propertyId
            ? { ...property, bookingSite: normalizeSiteResponse(data, property) }
            : property
        )
      );

      pushToast({
        title: nextState.isPublished ? "Sito aggiornato e pubblicato" : "Bozza sito salvata",
        variant: "success",
      });
      return true;
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickPublish(property: BookingSiteProperty) {
    setQuickActionId(property.id);
    const nextState = {
      ...buildFormState(property),
      isPublished: !(property.bookingSite?.isPublished ?? false),
    };

    await saveSettings(property.id, nextState);
    setQuickActionId(null);
  }

  async function handleCopyUrl(property: BookingSiteProperty) {
    const url = getPublicUrl(baseUrl, property);
    await navigator.clipboard.writeText(url);
    pushToast({ title: "URL copiato", description: url, variant: "success" });
  }

  return (
    <>
      <section className="grid gap-6 xl:grid-cols-2">
        {properties.map((property) => {
          const site = property.bookingSite;
          const publicUrl = getPublicUrl(baseUrl, property);
          const previewPhotos = (site?.galleryPhotos.length ? site.galleryPhotos : property.photos).slice(0, 3);
          const checklistScore = getChecklist(property);
          const isQuickLoading = quickActionId === property.id;

          return (
            <article key={property.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">{property.city}</p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">{property.name}</h2>
                  <p className="mt-2 text-sm text-slate-500">{site?.heroSubtitle ?? property.description}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    site?.isPublished
                      ? "bg-emerald-50 text-emerald-700"
                      : site
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {site?.isPublished ? "Pubblicato" : site ? "Bozza" : "Da configurare"}
                </span>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-sm font-medium text-slate-900">Template selezionato</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {templateOptions.map((template) => {
                      const isActive = (site?.template ?? "modern") === template.value;
                      return (
                        <span
                          key={`${property.id}-${template.value}`}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            isActive ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {template.label}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">URL pubblico</p>
                    <p className="mt-2 break-all">{publicUrl}</p>
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Stato setup</p>
                    <p className="mt-2">{checklistScore}/4 elementi chiave pronti per il lancio</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Hero, contatto email e SEO aiutano a pubblicare senza buchi UX.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-sm font-medium text-slate-900">Preview impostazioni sito</p>
                  <div className="mt-4 rounded-2xl p-4 text-white" style={{ backgroundColor: site?.primaryColor ?? "#4f46e5" }}>
                    <p className="text-xs uppercase tracking-[0.2em] text-white/80">Hero</p>
                    <h3 className="mt-2 text-lg font-semibold">{site?.heroTitle ?? property.name}</h3>
                    <p className="mt-2 text-sm text-white/90">{site?.heroSubtitle ?? property.description}</p>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {previewPhotos.length ? (
                      previewPhotos.map((photo) => (
                        <div key={`${property.id}-${photo}`} className="rounded-2xl bg-slate-50 px-3 py-4 text-sm text-slate-600">
                          {photo}
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl bg-slate-50 px-3 py-4 text-sm text-slate-500 sm:col-span-3">
                        Nessuna foto descrittiva ancora configurata.
                      </div>
                    )}
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Contatti & SEO</p>
                    <p className="mt-2">Email: {site?.contactEmail || "Da impostare"}</p>
                    <p>Telefono: {site?.contactPhone || "Da impostare"}</p>
                    <p className="mt-2">SEO title: {site?.seoTitle || "Eredita il nome della proprietà"}</p>
                    <p className="mt-2">Lead ricevuti: {site?.directBookingsCount ?? 0}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => openEditor(property)}
                  className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  {site ? "Modifica sito" : "Configura sito"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl(property)}
                  className="rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Copia URL
                </button>
                <button
                  type="button"
                  onClick={() => void handleQuickPublish(property)}
                  disabled={isQuickLoading}
                  className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isQuickLoading
                    ? "Aggiornamento…"
                    : site?.isPublished
                      ? "Metti in bozza"
                      : "Pubblica ora"}
                </button>
                {site?.isPublished ? (
                  <Link
                    href={`/book/${site.slug}`}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Apri sito pubblico
                  </Link>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>

      <Modal
        open={Boolean(editingProperty && formState)}
        onClose={closeEditor}
        size="xl"
        title={editingProperty ? `Configura sito · ${editingProperty.name}` : "Configura sito"}
        description="Salva una bozza o pubblica il minisito diretto con hero, SEO, contatti e contenuti principali."
      >
        {editingProperty && formState ? (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                label="Slug pubblico"
                value={formState.slug}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, slug: slugify(event.target.value) } : current
                  )
                }
                hint="Usato nell'URL finale del sito."
              />
              <FormField
                label="Template"
                type="select"
                value={formState.template}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, template: event.target.value as TemplateValue } : current
                  )
                }
                options={templateOptions.map((option) => ({ value: option.value, label: option.label }))}
              />
              <FormField
                label="Titolo hero"
                value={formState.heroTitle}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, heroTitle: event.target.value } : current
                  )
                }
              />
              <FormField
                label="Colore principale"
                value={formState.primaryColor}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, primaryColor: event.target.value } : current
                  )
                }
                hint="Es. #4f46e5"
              />
              <FormField
                label="Email contatto"
                type="email"
                value={formState.contactEmail}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, contactEmail: event.target.value } : current
                  )
                }
              />
              <FormField
                label="Telefono contatto"
                type="tel"
                value={formState.contactPhone}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, contactPhone: event.target.value } : current
                  )
                }
              />
            </div>

            <FormField
              label="Sottotitolo hero"
              type="textarea"
              rows={3}
              value={formState.heroSubtitle}
              onChange={(event) =>
                setFormState((current) =>
                  current ? { ...current, heroSubtitle: event.target.value } : current
                )
              }
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                label="SEO title"
                value={formState.seoTitle}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, seoTitle: event.target.value } : current
                  )
                }
              />
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-slate-700">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={formState.isPublished}
                    onChange={(event) =>
                      setFormState((current) =>
                        current ? { ...current, isPublished: event.target.checked } : current
                      )
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <span className="block font-medium text-slate-900">Pubblica il sito dopo il salvataggio</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Se disattivato, il minisito resta in bozza mentre completi copy e contatti.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <FormField
              label="SEO description"
              type="textarea"
              rows={3}
              value={formState.seoDescription}
              onChange={(event) =>
                setFormState((current) =>
                  current ? { ...current, seoDescription: event.target.value } : current
                )
              }
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                label="Gallery foto (una per riga)"
                type="textarea"
                rows={5}
                value={formState.galleryPhotosText}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, galleryPhotosText: event.target.value } : current
                  )
                }
              />
              <FormField
                label="Amenità / punti forti (una per riga)"
                type="textarea"
                rows={5}
                value={formState.amenitiesText}
                onChange={(event) =>
                  setFormState((current) =>
                    current ? { ...current, amenitiesText: event.target.value } : current
                  )
                }
              />
            </div>

            <FormField
              label="Regole della casa"
              type="textarea"
              rows={5}
              value={formState.houseRules}
              onChange={(event) =>
                setFormState((current) =>
                  current ? { ...current, houseRules: event.target.value } : current
                )
              }
            />

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Annulla
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const saved = await saveSettings(editingProperty.id, formState);
                  if (saved) {
                    closeEditor();
                  }
                }}
                className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Salvataggio…" : "Salva impostazioni"}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
