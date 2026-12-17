"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  Printer,
  Search,
  User,
} from "lucide-react";
import { TrustLogo } from "./TrustBrand";
import type { Member } from "@/types/member";

interface SwapMemberIdsClientProps {
  approvedMembers: Member[];
}

export default function SwapMemberIdsClient({
  approvedMembers,
}: SwapMemberIdsClientProps) {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>(approvedMembers);
  const [firstId, setFirstId] = useState<string>("");
  const [secondId, setSecondId] = useState<string>("");
  const [search1, setSearch1] = useState<string>("");
  const [search2, setSearch2] = useState<string>("");
  const [tableSearch, setTableSearch] = useState<string>("");
  const [swapping, setSwapping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) =>
      (a.membership_id ?? "").localeCompare(b.membership_id ?? "", undefined, {
        numeric: true,
      })
    );
  }, [members]);

  const firstMember = useMemo(
    () => sortedMembers.find((m) => m.id === firstId) ?? null,
    [sortedMembers, firstId]
  );

  const secondMember = useMemo(
    () => sortedMembers.find((m) => m.id === secondId) ?? null,
    [sortedMembers, secondId]
  );

  const filterList = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedMembers;
    return sortedMembers.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.membership_id ?? "").toLowerCase().includes(q)
    );
  };

  const options1 = useMemo(() => filterList(search1), [sortedMembers, search1]);
  const options2 = useMemo(() => filterList(search2), [sortedMembers, search2]);
  const tableRows = useMemo(
    () => filterList(tableSearch),
    [sortedMembers, tableSearch]
  );

  const handleSwap = async () => {
    if (!firstMember || !secondMember || firstMember.id === secondMember.id) {
      return;
    }

    setSwapping(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/members/swap-ids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstMemberId: firstMember.id,
          secondMemberId: secondMember.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to swap Membership IDs");
      }

      const oldFirstCode = firstMember.membership_id;
      const oldSecondCode = secondMember.membership_id;

      setMembers((prev) =>
        prev.map((m) => {
          if (m.id === firstMember.id) {
            return { ...m, membership_id: oldSecondCode };
          }
          if (m.id === secondMember.id) {
            return { ...m, membership_id: oldFirstCode };
          }
          return m;
        })
      );

      setSuccessMsg(
        `Swapped successfully: ${firstMember.full_name} is now ${oldSecondCode}, and ${secondMember.full_name} is now ${oldFirstCode}.`
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to swap Membership IDs"
      );
    } finally {
      setSwapping(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-blue-950 text-white shadow-md">
        <div className="mx-auto max-w-6xl px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TrustLogo className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="text-lg font-bold leading-tight">
                Swap Membership IDs
              </h1>
              <p className="text-xs text-blue-200">
                Exchange HICT ID numbers between any two approved members
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-blue-700 bg-blue-900 px-3.5 py-2 text-sm font-medium text-blue-100 hover:bg-blue-800 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Admin</span>
            </Link>
            <Link
              href="/admin/print"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>PVC Print Engine</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-800">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Two-Member Selector & Swap Panel */}
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-stretch">
            {/* Member 1 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  Member 1
                </span>
                {firstMember && (
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                    {firstMember.membership_id}
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search1}
                  onChange={(e) => setSearch1(e.target.value)}
                  placeholder="Search Member 1 (HICT-002, Name, Phone)..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <select
                value={firstId}
                onChange={(e) => setFirstId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="">-- Select Member 1 --</option>
                {options1.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.membership_id} — {m.full_name} ({m.phone})
                  </option>
                ))}
              </select>

              {firstMember && (
                <div className="flex items-center gap-3 rounded-lg bg-white p-3 border border-slate-200">
                  {firstMember.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={firstMember.photo_url}
                      alt={firstMember.full_name}
                      className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {firstMember.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {firstMember.phone} • {firstMember.district}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Center Swap Icon */}
            <div className="flex items-center justify-center py-1">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
            </div>

            {/* Member 2 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  Member 2
                </span>
                {secondMember && (
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                    {secondMember.membership_id}
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search2}
                  onChange={(e) => setSearch2(e.target.value)}
                  placeholder="Search Member 2 (HICT-010, Name, Phone)..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <select
                value={secondId}
                onChange={(e) => setSecondId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="">-- Select Member 2 --</option>
                {options2.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.membership_id} — {m.full_name} ({m.phone})
                  </option>
                ))}
              </select>

              {secondMember && (
                <div className="flex items-center gap-3 rounded-lg bg-white p-3 border border-slate-200">
                  {secondMember.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={secondMember.photo_url}
                      alt={secondMember.full_name}
                      className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {secondMember.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {secondMember.phone} • {secondMember.district}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preview & Confirm */}
          {firstMember && secondMember && firstMember.id === secondMember.id && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-medium text-amber-900">
              Please choose two different members to swap their IDs.
            </div>
          )}

          {firstMember && secondMember && firstMember.id !== secondMember.id && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-sm text-blue-950">
                <p className="font-bold">Preview of ID Swap:</p>
                <p>
                  • <span className="font-semibold">{firstMember.full_name}</span>:{" "}
                  <span className="line-through text-slate-500">
                    {firstMember.membership_id}
                  </span>{" "}
                  →{" "}
                  <span className="font-bold text-emerald-700">
                    {secondMember.membership_id}
                  </span>
                </p>
                <p>
                  • <span className="font-semibold">{secondMember.full_name}</span>:{" "}
                  <span className="line-through text-slate-500">
                    {secondMember.membership_id}
                  </span>{" "}
                  →{" "}
                  <span className="font-bold text-emerald-700">
                    {firstMember.membership_id}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={swapping}
                onClick={handleSwap}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60 transition shadow-sm shrink-0"
              >
                {swapping ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowLeftRight className="w-4 h-4" />
                )}
                <span>{swapping ? "Swapping IDs..." : "Swap Membership IDs"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Approved Members Quick-Select Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Approved Members ({sortedMembers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Quick-pick any two members directly from the list below
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter by ID, Name, Phone..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3 text-right">Select</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tableRows.map((m) => {
                  const isFirst = m.id === firstId;
                  const isSecond = m.id === secondId;
                  return (
                    <tr
                      key={m.id}
                      className={
                        isFirst || isSecond ? "bg-blue-50/70" : "hover:bg-slate-50"
                      }
                    >
                      <td className="px-4 py-2.5 font-bold text-blue-900 whitespace-nowrap">
                        {m.membership_id}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {m.full_name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {m.phone}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {m.district}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setFirstId(m.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                            isFirst
                              ? "bg-blue-700 text-white border-blue-700"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                          }`}
                        >
                          {isFirst ? "Member 1 ✓" : "Set Member 1"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSecondId(m.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                            isSecond
                              ? "bg-emerald-700 text-white border-emerald-700"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                          }`}
                        >
                          {isSecond ? "Member 2 ✓" : "Set Member 2"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
