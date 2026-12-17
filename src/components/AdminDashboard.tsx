"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  Camera,
  Check,
  Clock,
  Copy,
  Edit3,
  FileSpreadsheet,
  FileText,
  ImageOff,
  Loader2,
  LogOut,
  MessageCircle,
  Printer,
  Search,
  Shield,
  Trash2,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ABROAD_REGION_OPTIONS,
  BLOOD_GROUPS,
  formatPermanentAddress,
  GENERAL_EDUCATION_OPTIONS,
  HOUSE_STATUS_OPTIONS,
  ISLAMIC_QUALIFICATION_OPTIONS,
  KERALA_DISTRICTS,
  MARITAL_STATUS_OPTIONS,
  PROFESSION_OPTIONS,
  SHAIKHUNA_CONNECTION_OPTIONS,
} from "@/lib/constants";
import {
  exportConfidentialPdf,
  exportMembersToExcel,
  exportMembersToPdf,
} from "@/lib/export-utils";
import type {
  ChildDetail,
  Member,
  MemberStatus,
  VarisDetail,
} from "@/types/member";
import PhotoCropperModal from "./PhotoCropperModal";
import { TrustLogo } from "./TrustBrand";

interface AdminDashboardProps {
  initialMembers: Member[];
  adminEmail: string;
}

export default function AdminDashboard({
  initialMembers,
  adminEmail,
}: AdminDashboardProps) {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MemberStatus>("all");
  const [residenceFilter, setResidenceFilter] = useState<"all" | "Naatil" | "Abroad">("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [photoFilter, setPhotoFilter] = useState<
    "all" | "uploaded" | "missing"
  >("all");
  const [duplicateFilter, setDuplicateFilter] = useState<"all" | "duplicates">(
    "all"
  );
  const [sortConfig, setSortConfig] = useState<{
    field: "membership_id" | "subscription_amount" | "full_name" | "status";
    dir: "asc" | "desc";
  } | null>(null);

  const toggleSort = (
    field: "membership_id" | "subscription_amount" | "full_name" | "status"
  ) => {
    setSortConfig((prev) => {
      if (!prev || prev.field !== field) return { field, dir: "asc" };
      if (prev.dir === "asc") return { field, dir: "desc" };
      return null;
    });
  };

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Edit modal
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Photo replacement
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoTargetMember, setPhotoTargetMember] = useState<Member | null>(null);
  const [rawCropImage, setRawCropImage] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingConfidential, setExportingConfidential] = useState(false);
  const [copiedEditLink, setCopiedEditLink] = useState(false);

  // Duplicate detection: Name+DOB (ignoring spaces & case), Phone+DOB, and Phone
  const duplicateReasonsMap = useMemo(() => {
    const normPhone = (p: string) => {
      const digits = (p ?? "").replace(/\D/g, "");
      return digits.length >= 10 ? digits.slice(-10) : digits;
    };
    const normName = (n: string) => (n ?? "").toLowerCase().replace(/\s+/g, "");

    const nameDobCounts = new Map<string, number>();
    const phoneDobCounts = new Map<string, number>();
    const phoneCounts = new Map<string, number>();

    for (const m of members) {
      const nKey = `${normName(m.full_name)}|${m.dob}`;
      const p = normPhone(m.phone);
      const pdKey = `${p}|${m.dob}`;

      if (normName(m.full_name) && m.dob) {
        nameDobCounts.set(nKey, (nameDobCounts.get(nKey) ?? 0) + 1);
      }
      if (p && m.dob) {
        phoneDobCounts.set(pdKey, (phoneDobCounts.get(pdKey) ?? 0) + 1);
      }
      if (p) {
        phoneCounts.set(p, (phoneCounts.get(p) ?? 0) + 1);
      }
    }

    const map = new Map<string, string[]>();
    for (const m of members) {
      const reasons: string[] = [];
      const nKey = `${normName(m.full_name)}|${m.dob}`;
      const p = normPhone(m.phone);
      const pdKey = `${p}|${m.dob}`;

      if ((nameDobCounts.get(nKey) ?? 0) > 1) reasons.push("Name+DOB");
      if ((phoneDobCounts.get(pdKey) ?? 0) > 1) reasons.push("Phone+DOB");
      if (p && (phoneCounts.get(p) ?? 0) > 1) reasons.push("Phone");

      if (reasons.length > 0) {
        map.set(m.id, reasons);
      }
    }
    return map;
  }, [members]);

  // Stats
  const stats = useMemo(() => {
    const total = members.length;
    const pending = members.filter((m) => m.status === "pending").length;
    const approved = members.filter((m) => m.status === "approved").length;
    const missingPhotos = members.filter((m) => !m.photo_url).length;
    const duplicates = duplicateReasonsMap.size;
    return { total, pending, approved, missingPhotos, duplicates };
  }, [members, duplicateReasonsMap]);

  // Filtered & sorted list
  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (residenceFilter !== "all" && m.residence_type !== residenceFilter)
        return false;
      if (districtFilter !== "all" && m.district !== districtFilter)
        return false;
      if (photoFilter === "uploaded" && !m.photo_url) return false;
      if (photoFilter === "missing" && m.photo_url) return false;
      if (duplicateFilter === "duplicates" && !duplicateReasonsMap.has(m.id))
        return false;

      if (q) {
        const matchesName = m.full_name.toLowerCase().includes(q);
        const matchesPhone = m.phone.toLowerCase().includes(q);
        const matchesId = (m.membership_id ?? "").toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesId) return false;
      }
      return true;
    });

    if (!sortConfig) return list;

    const parseIdNum = (id: string | null) => {
      if (!id) return null;
      const digits = id.replace(/\D/g, "");
      return digits ? parseInt(digits, 10) : null;
    };

    const parseAmount = (amt: string | null | undefined) => {
      if (!amt) return 0;
      const num = parseFloat(String(amt).replace(/[^\d.]/g, ""));
      return Number.isNaN(num) ? 0 : num;
    };

    return [...list].sort((a, b) => {
      const mul = sortConfig.dir === "asc" ? 1 : -1;

      if (sortConfig.field === "membership_id") {
        const numA = parseIdNum(a.membership_id);
        const numB = parseIdNum(b.membership_id);
        if (numA === null && numB === null) return 0;
        if (numA === null) return 1; // Keep unassigned IDs at bottom
        if (numB === null) return -1;
        return (numA - numB) * mul;
      }

      if (sortConfig.field === "subscription_amount") {
        return (
          (parseAmount(a.subscription_amount) -
            parseAmount(b.subscription_amount)) *
          mul
        );
      }

      if (sortConfig.field === "full_name") {
        return a.full_name.localeCompare(b.full_name) * mul;
      }

      if (sortConfig.field === "status") {
        return a.status.localeCompare(b.status) * mul;
      }

      return 0;
    });
  }, [
    members,
    search,
    statusFilter,
    residenceFilter,
    districtFilter,
    photoFilter,
    duplicateFilter,
    duplicateReasonsMap,
    sortConfig,
  ]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleApprove = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch("/api/admin/members/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to approve");
      setMembers((prev) =>
        prev.map((m) => (m.id === id ? (json.member as Member) : m))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch("/api/admin/members/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to reject");
      setMembers((prev) =>
        prev.map((m) => (m.id === id ? (json.member as Member) : m))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Rejection failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (member: Member) => {
    const label = member.membership_id
      ? `${member.full_name} (${member.membership_id})`
      : member.full_name;
    if (
      !window.confirm(
        `Are you sure you want to permanently delete ${label}? This will also free their Membership ID for reuse.`
      )
    ) {
      return;
    }

    setActionLoadingId(member.id);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete");
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/members/${editingMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingMember),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      setMembers((prev) =>
        prev.map((m) => (m.id === editingMember.id ? (json.member as Member) : m))
      );
      setEditingMember(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSavingEdit(false);
    }
  };

  const triggerPhotoUpload = (member: Member) => {
    setPhotoTargetMember(member);
    photoInputRef.current?.click();
  };

  const handlePhotoFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawCropImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCroppedAdminPhoto = async (blob: Blob) => {
    if (!photoTargetMember) return;
    setUploadingPhoto(true);
    setRawCropImage(null);
    try {
      const supabase = createClient();
      const fileName = `member-${photoTargetMember.id}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("member-photos")
        .upload(fileName, blob, { contentType: "image/jpeg", upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("member-photos")
        .getPublicUrl(fileName);

      const res = await fetch(`/api/admin/members/${photoTargetMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo_url: urlData.publicUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update photo URL");

      const updated = json.member as Member;
      setMembers((prev) =>
        prev.map((m) => (m.id === photoTargetMember.id ? updated : m))
      );
      setEditingMember((prev) =>
        prev && prev.id === photoTargetMember.id
          ? { ...prev, photo_url: updated.photo_url }
          : prev
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setUploadingPhoto(false);
      setPhotoTargetMember(null);
    }
  };

  const handleEditChildrenCount = (count: number) => {
    if (!editingMember) return;
    const current = editingMember.children_details ?? [];
    const next: ChildDetail[] = [];
    for (let i = 0; i < count; i++) {
      next.push(current[i] ?? { relation: "Son", name: "", dob: "" });
    }
    setEditingMember({
      ...editingMember,
      children_count: count,
      children_details: next,
    });
  };

  const handleEditVarisCount = (count: number) => {
    if (!editingMember) return;
    const current = editingMember.varis_details ?? [];
    const next: VarisDetail[] = [];
    for (let i = 0; i < count; i++) {
      next.push(current[i] ?? { name: "", relation: "", qualification: "" });
    }
    setEditingMember({
      ...editingMember,
      varis_count: count,
      varis_details: next,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handlePhotoFileSelected}
        className="hidden"
      />

      {rawCropImage && (
        <PhotoCropperModal
          imageSrc={rawCropImage}
          onCancel={() => {
            setRawCropImage(null);
            setPhotoTargetMember(null);
          }}
          onCropComplete={(blob) => handleCroppedAdminPhoto(blob)}
        />
      )}

      {/* Top Bar */}
      <header className="bg-blue-950 text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TrustLogo className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="text-lg font-bold leading-tight">
                Hudaibiya Admin Portal
              </h1>
              <p className="text-xs text-blue-200">{adminEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/swap-ids"
              className="inline-flex items-center gap-2 rounded-xl border border-blue-700 bg-blue-900 px-3.5 py-2 text-sm font-semibold text-blue-100 hover:bg-blue-800 transition"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Swap IDs</span>
            </Link>
            <Link
              href="/admin/print"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>PVC Print Engine</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-700 bg-blue-900 px-3.5 py-2 text-sm font-medium text-blue-100 hover:bg-blue-800 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Members</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Pending Approvals</p>
              <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Approved (Print Ready)</p>
              <p className="text-2xl font-bold text-emerald-700">{stats.approved}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <ImageOff className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Missing Photos</p>
              <p className="text-2xl font-bold text-rose-700">{stats.missingPhotos}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setDuplicateFilter((prev) =>
                prev === "duplicates" ? "all" : "duplicates"
              )
            }
            className={`rounded-2xl p-4 sm:p-5 border shadow-sm flex items-center gap-4 text-left transition ${
              duplicateFilter === "duplicates"
                ? "bg-orange-50 border-orange-400 ring-2 ring-orange-300"
                : "bg-white border-slate-200 hover:border-orange-300"
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Duplicate Entry</p>
              <p className="text-2xl font-bold text-orange-700">
                {stats.duplicates}
              </p>
            </div>
          </button>
        </div>

        {/* Toolbar: Search, Filters, CSV */}
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Name, Phone, or HICT-001..."
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const editUrl = `${window.location.origin}/edit`;
                  await navigator.clipboard.writeText(editUrl);
                  setCopiedEditLink(true);
                  setTimeout(() => setCopiedEditLink(false), 2500);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                {copiedEditLink ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedEditLink ? "Edit Link Copied!" : "Copy Edit Link"}</span>
              </button>
              <button
                type="button"
                onClick={() => exportMembersToExcel(filteredMembers)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={async () => {
                  setExportingPdf(true);
                  try {
                    await exportMembersToPdf(filteredMembers);
                  } finally {
                    setExportingPdf(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-300 bg-blue-50 px-3.5 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60 transition"
              >
                {exportingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>{exportingPdf ? "Generating PDF..." : "Export PDF"}</span>
              </button>
              <button
                type="button"
                disabled={exportingConfidential}
                onClick={async () => {
                  setExportingConfidential(true);
                  try {
                    await exportConfidentialPdf(filteredMembers);
                  } finally {
                    setExportingConfidential(false);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 transition"
              >
                {exportingConfidential ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Shield className="w-4 h-4" />
                )}
                <span>
                  {exportingConfidential
                    ? "Generating..."
                    : "Confidential Export"}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | MemberStatus)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={residenceFilter}
              onChange={(e) =>
                setResidenceFilter(e.target.value as "all" | "Naatil" | "Abroad")
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">In India &amp; Abroad</option>
              <option value="Naatil">In India Only</option>
              <option value="Abroad">Abroad Only</option>
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Districts</option>
              {KERALA_DISTRICTS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.value}
                </option>
              ))}
            </select>

            <select
              value={photoFilter}
              onChange={(e) =>
                setPhotoFilter(e.target.value as "all" | "uploaded" | "missing")
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Photos</option>
              <option value="uploaded">Photo Uploaded</option>
              <option value="missing">Missing Photo</option>
            </select>

            <select
              value={duplicateFilter}
              onChange={(e) =>
                setDuplicateFilter(e.target.value as "all" | "duplicates")
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="all">All Entries</option>
              <option value="duplicates">
                Duplicates Only ({stats.duplicates})
              </option>
            </select>
          </div>
        </div>

        {/* Members Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => setSortConfig(null)}
                      title={sortConfig ? "Reset to default order" : "Serial Number"}
                      className="inline-flex items-center gap-1 hover:text-blue-700 transition"
                    >
                      <span>Sl No</span>
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Photo</th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("membership_id")}
                      className={`inline-flex items-center gap-1.5 uppercase transition ${
                        sortConfig?.field === "membership_id"
                          ? "text-blue-700 font-bold"
                          : "hover:text-blue-700"
                      }`}
                    >
                      <span>Member ID</span>
                      {sortConfig?.field === "membership_id" ? (
                        sortConfig.dir === "asc" ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("full_name")}
                      className={`inline-flex items-center gap-1.5 uppercase transition ${
                        sortConfig?.field === "full_name"
                          ? "text-blue-700 font-bold"
                          : "hover:text-blue-700"
                      }`}
                    >
                      <span>Name &amp; Father</span>
                      {sortConfig?.field === "full_name" ? (
                        sortConfig.dir === "asc" ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("subscription_amount")}
                      className={`inline-flex items-center gap-1.5 uppercase transition ${
                        sortConfig?.field === "subscription_amount"
                          ? "text-blue-700 font-bold"
                          : "hover:text-blue-700"
                      }`}
                    >
                      <span>Subscription</span>
                      {sortConfig?.field === "subscription_amount" ? (
                        sortConfig.dir === "asc" ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className={`inline-flex items-center gap-1.5 uppercase transition ${
                        sortConfig?.field === "status"
                          ? "text-blue-700 font-bold"
                          : "hover:text-blue-700"
                      }`}
                    >
                      <span>Status</span>
                      {sortConfig?.field === "status" ? (
                        sortConfig.dir === "asc" ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-10 text-center text-slate-500"
                    >
                      No members found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m, idx) => (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="h-11 w-11 rounded-full bg-slate-200 overflow-hidden border border-slate-300 flex items-center justify-center shrink-0">
                            {m.photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={m.photo_url}
                                alt={m.full_name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <User className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={uploadingPhoto}
                            onClick={() => triggerPhotoUpload(m)}
                            title="Upload / Replace Photo"
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-xs font-bold">
                        {m.membership_id ? (
                          <span className="rounded-md bg-blue-50 text-blue-800 border border-blue-200 px-2 py-1">
                            {m.membership_id}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{m.full_name}</p>
                        <p className="text-xs text-slate-500">S/o {m.fathers_name}</p>
                        {duplicateReasonsMap.has(m.id) && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-orange-100 border border-orange-300 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">
                            <AlertTriangle className="w-3 h-3" />
                            Dup: {duplicateReasonsMap.get(m.id)?.join(", ")}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{m.phone}</p>
                        <p className="text-xs text-slate-500">WA: {m.whatsapp}</p>
                      </td>

                      <td className="py-3 px-4 max-w-[260px]">
                        <p className="font-medium text-slate-800 text-xs leading-relaxed">
                          {formatPermanentAddress(m)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {m.residence_type === "Naatil" ? "In India" : "Abroad"} • {m.current_region}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">
                          {m.subscription_type}
                        </p>
                        <p className="text-xs text-slate-500">
                          ₹{m.subscription_amount}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            m.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : m.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {m.status !== "approved" && (
                            <button
                              type="button"
                              disabled={actionLoadingId === m.id}
                              onClick={() => handleApprove(m.id)}
                              title="Approve & Assign HUD ID"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                            >
                              {actionLoadingId === m.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              <span>Approve</span>
                            </button>
                          )}

                          {m.status !== "rejected" && (
                            <button
                              type="button"
                              disabled={actionLoadingId === m.id}
                              onClick={() => handleReject(m.id)}
                              title="Reject"
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const waDigits = (m.whatsapp || m.phone).replace(
                                /\D/g,
                                ""
                              );
                              const editUrl = `${window.location.origin}/edit`;
                              const msg = `Assalamu Alaikum ${m.full_name}, please review and update your Jamia Hudaibiya Islamic Charitable Trust membership details here: ${editUrl}\n\nഅസ്സലാമു അലൈക്കും, നിങ്ങളുടെ ഹുദൈബിയ്യ അംഗത്വ വിവരങ്ങൾ പരിശോധിക്കാനും തിരുത്താനും ഈ ലിങ്ക് ഉപയോഗിക്കുക: ${editUrl}`;
                              window.open(
                                `https://wa.me/${waDigits}?text=${encodeURIComponent(
                                  msg
                                )}`,
                                "_blank"
                              );
                            }}
                            title="Send Edit Link via WhatsApp"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA Link</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingMember({ ...m })}
                            title="Edit Details"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={actionLoadingId === m.id}
                            onClick={() => handleDelete(m)}
                            title="Delete Member"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Edit Member Modal (All Form Fields) */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between bg-blue-950 text-white px-5 py-4 sticky top-0 z-10">
              <h3 className="font-bold">
                Edit Member {editingMember.membership_id ?? "(Pending)"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded-lg hover:bg-blue-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-6">
              {/* Member Photo */}
              <div className="flex items-center gap-4 rounded-xl bg-blue-50/60 border border-blue-200 p-3.5">
                <div className="h-16 w-16 rounded-full border-2 border-white bg-slate-200 shadow overflow-hidden flex items-center justify-center shrink-0">
                  {editingMember.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={editingMember.photo_url}
                      alt={editingMember.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-800">Member Photo</p>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Upload or replace the member&apos;s cropped passport photo.
                  </p>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => triggerPhotoUpload(editingMember)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition"
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploadingPhoto
                        ? "Uploading..."
                        : editingMember.photo_url
                        ? "Change Photo"
                        : "Upload Photo"}
                    </span>
                  </button>
                </div>
              </div>

              {/* 1. Personal & Family */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Personal &amp; Family Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.full_name}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, full_name: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Father&apos;s Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.fathers_name}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          fathers_name: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      required
                      value={editingMember.dob}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, dob: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={editingMember.blood_group ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          blood_group: e.target.value || null,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Marital Status
                    </label>
                    <select
                      value={editingMember.marital_status ?? ""}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setEditingMember({
                          ...editingMember,
                          marital_status: val,
                          ...(val !== "Married"
                            ? { wife_name: null, children_count: 0, children_details: [] }
                            : {}),
                        });
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select</option>
                      {MARITAL_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  {editingMember.marital_status === "Married" && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Wife&apos;s Name
                        </label>
                        <input
                          type="text"
                          value={editingMember.wife_name ?? ""}
                          onChange={(e) =>
                            setEditingMember({
                              ...editingMember,
                              wife_name: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Number of Children
                        </label>
                        <select
                          value={editingMember.children_count ?? 0}
                          onChange={(e) =>
                            handleEditChildrenCount(Number(e.target.value))
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          {Array.from({ length: 11 }, (_, i) => (
                            <option key={i} value={i}>
                              {i}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>

                {editingMember.marital_status === "Married" &&
                  (editingMember.children_details?.length ?? 0) > 0 && (
                    <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <p className="text-xs font-semibold text-slate-700">
                        Children Details
                      </p>
                      {(editingMember.children_details ?? []).map((child, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                        >
                          <select
                            value={child.relation}
                            onChange={(e) => {
                              const next = [...(editingMember.children_details ?? [])];
                              next[idx] = {
                                ...next[idx],
                                relation: e.target.value as "Son" | "Daughter",
                              };
                              setEditingMember({
                                ...editingMember,
                                children_details: next,
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                          >
                            <option value="Son">Son</option>
                            <option value="Daughter">Daughter</option>
                          </select>
                          <input
                            type="text"
                            value={child.name}
                            placeholder="Name"
                            onChange={(e) => {
                              const next = [...(editingMember.children_details ?? [])];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setEditingMember({
                                ...editingMember,
                                children_details: next,
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="date"
                            value={child.dob}
                            onChange={(e) => {
                              const next = [...(editingMember.children_details ?? [])];
                              next[idx] = { ...next[idx], dob: e.target.value };
                              setEditingMember({
                                ...editingMember,
                                children_details: next,
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              {/* 2. Nominee & Varis */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Nominee &amp; Varis (Legal Heirs)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nominee Name
                    </label>
                    <input
                      type="text"
                      value={editingMember.nominee_name ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          nominee_name: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nominee Relation
                    </label>
                    <input
                      type="text"
                      value={editingMember.nominee_relation ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          nominee_relation: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nominee Phone
                    </label>
                    <input
                      type="text"
                      value={editingMember.nominee_phone ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          nominee_phone: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Number of Varis
                    </label>
                    <select
                      value={editingMember.varis_count ?? 0}
                      onChange={(e) => handleEditVarisCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {Array.from({ length: 11 }, (_, i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(editingMember.varis_details?.length ?? 0) > 0 && (
                  <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xs font-semibold text-slate-700">
                      Varis Details
                    </p>
                    {(editingMember.varis_details ?? []).map((v, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                      >
                        <input
                          type="text"
                          value={v.name}
                          placeholder="Name"
                          onChange={(e) => {
                            const next = [...(editingMember.varis_details ?? [])];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setEditingMember({
                              ...editingMember,
                              varis_details: next,
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={v.relation}
                          placeholder="Relation"
                          onChange={(e) => {
                            const next = [...(editingMember.varis_details ?? [])];
                            next[idx] = { ...next[idx], relation: e.target.value };
                            setEditingMember({
                              ...editingMember,
                              varis_details: next,
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <textarea
                          rows={1}
                          value={v.qualification}
                          placeholder="Qualification"
                          onChange={(e) => {
                            const next = [...(editingMember.varis_details ?? [])];
                            next[idx] = {
                              ...next[idx],
                              qualification: e.target.value,
                            };
                            setEditingMember({
                              ...editingMember,
                              varis_details: next,
                            });
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Contact */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Contact Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.phone}
                      onChange={(e) =>
                        setEditingMember({ ...editingMember, phone: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.whatsapp}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          whatsapp: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={editingMember.email ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          email: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Education & Profession */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Education &amp; Profession
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Islamic Qualifications
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ISLAMIC_QUALIFICATION_OPTIONS.map((opt) => {
                      const list = editingMember.islamic_qualification ?? [];
                      const checked = list.includes(opt.value);
                      return (
                        <label
                          key={opt.value}
                          className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? list.filter((i) => i !== opt.value)
                                : [...list, opt.value];
                              setEditingMember({
                                ...editingMember,
                                islamic_qualification: next,
                              });
                            }}
                            className="rounded border-slate-300 text-blue-700"
                          />
                          <span>{opt.value}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      General Education
                    </label>
                    <select
                      value={editingMember.general_education}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          general_education: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {GENERAL_EDUCATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Profession
                    </label>
                    <select
                      value={editingMember.profession}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          profession: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {PROFESSION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 5. Address & Residence */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Address &amp; Residence
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Home Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.house_name}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          house_name: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Correct Place
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.place_po}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          place_po: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Post Office
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.post_office ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          post_office: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      District
                    </label>
                    <select
                      value={editingMember.district}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          district: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {KERALA_DISTRICTS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      PIN
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.pincode}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          pincode: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      House Status
                    </label>
                    <select
                      value={editingMember.house_status ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          house_status: e.target.value || null,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select</option>
                      {HOUSE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Residence Type
                    </label>
                    <select
                      value={editingMember.residence_type}
                      onChange={(e) => {
                        const val = e.target.value as "Naatil" | "Abroad";
                        setEditingMember({
                          ...editingMember,
                          residence_type: val,
                          current_region: val === "Naatil" ? "Kerala" : "UAE",
                        });
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="Naatil">In India</option>
                      <option value="Abroad">Abroad</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Current Region
                    </label>
                    {editingMember.residence_type === "Abroad" ? (
                      <select
                        value={editingMember.current_region}
                        onChange={(e) =>
                          setEditingMember({
                            ...editingMember,
                            current_region: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        {ABROAD_REGION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={editingMember.current_region}
                        onChange={(e) =>
                          setEditingMember({
                            ...editingMember,
                            current_region: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Current Address
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={editingMember.current_address}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          current_address: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Connection with Shaikhuna & Subscription */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-1.5">
                  Connection with Shaikhuna &amp; Subscription
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Connection with Shaikhuna
                    </label>
                    <select
                      value={editingMember.shaikhuna_connection ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          shaikhuna_connection: e.target.value || null,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select</option>
                      {SHAIKHUNA_CONNECTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Study From Year
                    </label>
                    <input
                      type="number"
                      min={1900}
                      max={new Date().getFullYear()}
                      value={editingMember.study_from_year ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          study_from_year: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Study To Year
                    </label>
                    <input
                      type="number"
                      min={1900}
                      max={new Date().getFullYear()}
                      value={editingMember.study_to_year ?? ""}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          study_to_year: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  {editingMember.shaikhuna_connection ===
                    "Shaikhunayude Shishya Parambara" && (
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Shishya Parambara Details
                      </label>
                      <textarea
                        rows={2}
                        value={editingMember.shaikhuna_lineage ?? ""}
                        onChange={(e) =>
                          setEditingMember({
                            ...editingMember,
                            shaikhuna_lineage: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Maasavari Amount (INR)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMember.subscription_amount}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          subscription_amount: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Validity Date
                    </label>
                    <input
                      type="date"
                      required
                      value={editingMember.validity_date}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          validity_date: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 sticky bottom-0 bg-white">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
