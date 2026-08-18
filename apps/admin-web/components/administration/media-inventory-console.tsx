"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Database, ExternalLink, FileImage, Search, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  AdministrationDenied,
  AdministrationLoading,
  AdministrationUnavailable,
  DataBadge,
  EmptyAdministrationState,
  formatAdminDate,
  formatBytes,
  roleLabel,
} from "@/components/administration/administration-shared";
import { Button, PageHeading, Panel, SourcePill } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import {
  adminSystemApi,
  fetchAuthorizedMediaAsset,
  type AdminMediaAsset,
  type MediaClaimState,
} from "@/lib/admin-system-api";
import { ApiError } from "@/lib/api";
import type { DataSource, PaginationMeta } from "@/lib/types";

const purposes = [
  "QUOTE",
  "SERVICE_BEFORE",
  "SERVICE_DURING",
  "SERVICE_AFTER",
  "CATEGORY",
  "SERVICE",
  "DOCUMENT",
  "EMPLOYEE",
];

const initialMeta: PaginationMeta = { page: 1, pageSize: 20, total: 0, totalPages: 1 };

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

function claimTone(state: MediaClaimState): "success" | "neutral" | "danger" {
  if (state === "CLAIMED") return "success";
  if (state === "INCOMPLETE") return "danger";
  return "neutral";
}

export function MediaInventoryConsole() {
  const { session, ready } = useAuth();
  const { showToast } = useToast();
  const [assets, setAssets] = useState<AdminMediaAsset[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);
  const [source, setSource] = useState<DataSource>("checking");
  const [error, setError] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState("");
  const [mediaType, setMediaType] = useState("");
  const [claimState, setClaimState] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    if (!session || session.user.role !== "SUPER_ADMIN") return;
    const controller = new AbortController();
    setSource("checking");
    setError("");
    adminSystemApi
      .mediaAssets(session.accessToken, {
        page,
        pageSize: 20,
        search,
        filters: { purpose, mediaType, claimState },
        signal: controller.signal,
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setAssets(result.rows);
        setMeta(result.meta);
        setSource("api");
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setSource("unavailable");
        setError(errorMessage(requestError, "Media inventory could not be loaded from the live API."));
      });
    return () => controller.abort();
  }, [claimState, mediaType, page, purpose, revision, search, session]);

  if (!ready) return <AdministrationLoading />;
  if (!session || session.user.role !== "SUPER_ADMIN") return <AdministrationDenied />;

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  }

  async function openAsset(asset: AdminMediaAsset) {
    if (!session) return;
    setOpeningId(asset.id);
    try {
      const blob = await fetchAuthorizedMediaAsset(asset, session.accessToken);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (openError) {
      showToast({
        title: "Media not opened",
        description: errorMessage(openError, "The private media content could not be opened."),
        tone: "error",
      });
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Administration / System inventory"
        title="Media inventory"
        description="Inspect safe provider-neutral metadata and claim state. Storage keys and checksums are never returned; claimed private content opens only through the existing authorized media endpoint."
        actions={<SourcePill source={source} />}
      />

      <div className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Metadata only.</strong> Unclaimed and incomplete records cannot be opened from this console. A claimed record still receives a fresh server authorization check before any bytes are returned.
        </p>
      </div>

      <Panel className="p-4 sm:p-5">
        <form onSubmit={applySearch} className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_12rem_11rem_11rem_auto]">
          <div>
            <label htmlFor="media-search" className="sr-only">Search media metadata</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="media-search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Asset, uploader, claim, or MIME"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>
          <FilterSelect label="Purpose" value={purpose} onChange={(value) => { setPage(1); setPurpose(value); }}>
            <option value="">All purposes</option>
            {purposes.map((value) => <option key={value} value={value}>{roleLabel(value)}</option>)}
          </FilterSelect>
          <FilterSelect label="Media type" value={mediaType} onChange={(value) => { setPage(1); setMediaType(value); }}>
            <option value="">All media</option>
            <option value="IMAGE">Image</option>
            <option value="DOCUMENT">Document</option>
          </FilterSelect>
          <FilterSelect label="Claim state" value={claimState} onChange={(value) => { setPage(1); setClaimState(value); }}>
            <option value="">All claims</option>
            <option value="CLAIMED">Claimed</option>
            <option value="UNCLAIMED">Unclaimed</option>
            <option value="INCOMPLETE">Incomplete</option>
          </FilterSelect>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Panel>

      {source === "checking" ? <AdministrationLoading label="Loading media inventory…" /> : null}
      {source === "unavailable" ? (
        <AdministrationUnavailable message={error} onRetry={() => setRevision((value) => value + 1)} />
      ) : null}
      {source === "api" ? (
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
            <p className="text-xs font-semibold text-slate-600">{meta.total} indexed media records</p>
            <p className="text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</p>
          </div>
          <div className="p-4 sm:p-5">
            {assets.length === 0 ? (
              <EmptyAdministrationState
                icon={<Database className="h-5 w-5" aria-hidden="true" />}
                title="No media records found"
                description="No live metadata matches the current search and filters."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-[70rem] w-full border-collapse text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      <th scope="col" className="px-4 py-3 font-bold">Asset</th>
                      <th scope="col" className="px-4 py-3 font-bold">Purpose & type</th>
                      <th scope="col" className="px-4 py-3 font-bold">Size</th>
                      <th scope="col" className="px-4 py-3 font-bold">Uploader</th>
                      <th scope="col" className="px-4 py-3 font-bold">Claim</th>
                      <th scope="col" className="px-4 py-3 font-bold">Created</th>
                      <th scope="col" className="px-4 py-3 text-right font-bold">Private content</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {assets.map((asset) => (
                      <tr key={asset.id} className="align-top transition hover:bg-slate-50/80">
                        <td className="px-4 py-3.5">
                          <div className="flex items-start gap-2.5">
                            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                              <FileImage className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-bold text-ink">{asset.id}</p>
                              <p className="mt-1 text-xs text-slate-500">{asset.mimeType}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-xs font-bold text-ink">{roleLabel(asset.purpose)}</p>
                          <p className="mt-1 text-xs text-slate-500">{roleLabel(asset.mediaType)} · .{asset.extension}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-700">{formatBytes(asset.sizeBytes)}</td>
                        <td className="px-4 py-3.5">
                          <p className="text-xs font-bold text-slate-700">{roleLabel(asset.uploaderType)}</p>
                          <p className="mt-1 font-mono text-[11px] text-slate-500">{asset.uploaderId}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <DataBadge tone={claimTone(asset.claimState)}>{roleLabel(asset.claimState)}</DataBadge>
                          {asset.claimedByType && asset.claimedById ? (
                            <div className="mt-2">
                              <p className="text-[11px] font-bold text-slate-600">{roleLabel(asset.claimedByType)}</p>
                              <p className="mt-0.5 font-mono text-[11px] text-slate-500">{asset.claimedById}</p>
                            </div>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">{formatAdminDate(asset.createdAt)}</td>
                        <td className="px-4 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<ExternalLink className="h-3.5 w-3.5" />}
                            disabled={asset.claimState !== "CLAIMED"}
                            loading={openingId === asset.id}
                            onClick={() => void openAsset(asset)}
                          >
                            Open
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {meta.totalPages > 1 ? (
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
              <Button size="sm" variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const id = `media-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
      >
        {children}
      </select>
    </div>
  );
}
