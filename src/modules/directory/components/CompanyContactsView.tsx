"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  MagnifyingGlass as Search,
  Phone,
  DeviceMobile as Mobile,
  EnvelopeSimple as Mail,
  Buildings,
  Printer,
  CaretLeft,
  CaretRight,
  X,
} from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getAuthToken } from "@/lib/auth/token-storage";
import { useLocale } from "next-intl";

export interface CompanyContactItem {
  id: string;
  row_no?: number | null;
  company_autoid?: string | null;
  customer_id?: string | null;
  company_name_en?: string | null;
  company_name_fa?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  job_title?: string | null;
  phone?: string | null;
  extension?: string | null;
  email?: string | null;
  mobile?: string | null;
  fax?: string | null;
  notes?: string | null;
}

const PAGE_SIZE = 50;

export function CompanyContactsView() {
  const locale = useLocale();
  const isFa = locale === "fa";

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<CompanyContactItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
      });
      if (debouncedQuery) {
        params.set("search", debouncedQuery);
      }
      const token = getAuthToken();
      const res = await fetch(`/api/directory/contacts?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
        setTotal(Number(data.total || 0));
      }
    } catch (err) {
      console.error("Failed to fetch company contacts:", err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, page]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Header & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-foreground">
            {isFa ? "مخاطبین شرکت‌ها و مشتریان" : "Company & Customer Contacts"}
          </h2>
          <Badge variant="secondary" className="font-mono text-xs">
            {total.toLocaleString()}
          </Badge>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isFa
                ? "جستجو نام، شرکت، سمت، تلفن، موبایل یا ایمیل..."
                : "Search name, company, title, phone, mobile, email..."
            }
            className="ps-9 pe-8"
          />
          {query && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setQuery("")}
              className="absolute end-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
              aria-label={isFa ? "پاک کردن جستجو" : "Clear search"}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Contacts Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "نام و نام خانوادگی" : "Full Name"}</th>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "شرکت" : "Company"}</th>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "سمت" : "Position"}</th>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "تلفن / داخلی" : "Phone / Ext"}</th>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "موبایل" : "Mobile"}</th>
                <th className="px-3 py-2.5 text-start font-medium">{isFa ? "ایمیل" : "Email"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
                    {Array.from({ length: 6 }).map((__, cIdx) => (
                      <td key={cIdx} className="px-3 py-3">
                        <Skeleton className="h-4 w-full max-w-[160px]" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    {isFa ? "مخاطبی یافت نشد." : "No contacts found."}
                  </td>
                </tr>
              ) : (
                items.map((c) => {
                  const companyLabel = isFa
                    ? c.company_name_fa || c.company_name_en || "-"
                    : c.company_name_en || c.company_name_fa || "-";
                  const secondaryCompany = isFa ? c.company_name_en : c.company_name_fa;
                  return (
                    <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-3 py-2.5 font-medium text-foreground">
                        {c.full_name || `${c.first_name || ""} ${c.last_name || ""}`.trim() || "-"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-start gap-1.5">
                          <Buildings className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-foreground max-w-[240px]">
                              {companyLabel}
                            </div>
                            {secondaryCompany && secondaryCompany !== companyLabel && (
                              <div className="truncate text-xs text-muted-foreground max-w-[240px]">
                                {secondaryCompany}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {c.job_title || "-"}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs" dir="ltr">
                        {c.phone || c.fax ? (
                          <div className="space-y-0.5">
                            {c.phone && (
                              <div className="flex items-center gap-1">
                                <Phone className="h-3 w-3 text-muted-foreground" />
                                <span>{c.phone}</span>
                                {c.extension && (
                                  <Badge variant="outline" className="px-1 py-0 text-[10px]">
                                    #{c.extension}
                                  </Badge>
                                )}
                              </div>
                            )}
                            {c.fax && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Printer className="h-3 w-3" />
                                <span>{c.fax}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs" dir="ltr">
                        {c.mobile ? (
                          <a
                            href={`tel:${c.mobile}`}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Mobile className="h-3 w-3" />
                            {c.mobile}
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs" dir="ltr">
                        {c.email ? (
                          <a
                            href={`mailto:${c.email}`}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Mail className="h-3 w-3" />
                            {c.email}
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span>
            {isFa
              ? `صفحه ${page + 1} از ${totalPages} (${total.toLocaleString()} مخاطب)`
              : `Page ${page + 1} of ${totalPages} (${total.toLocaleString()} contacts)`}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 0 || loading}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              {isFa ? <CaretRight className="h-4 w-4" /> : <CaretLeft className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              {isFa ? <CaretLeft className="h-4 w-4" /> : <CaretRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
