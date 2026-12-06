"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Info,
  Loader2,
  Save,
  Search,
  User,
  UserPlus,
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
import type { ChildDetail, Member, VarisDetail } from "@/types/member";
import PhotoCropperModal from "./PhotoCropperModal";

export default function MemberSelfEdit() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lookup state
  const [lookupKey, setLookupKey] = useState("");
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [matches, setMatches] = useState<Member[] | null>(null);

  // Edit state
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [rawCropImage, setRawCropImage] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupKey.trim()) return;
    setLookupError(null);
    setNotFound(false);
    setMatches(null);
    setSearching(true);

    try {
      const res = await fetch("/api/member-edit/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: lookupKey.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Lookup failed");
      }

      const found = (json.members ?? []) as Member[];
      if (found.length === 0) {
        setNotFound(true);
      } else if (found.length === 1) {
        setEditingMember(found[0]);
      } else {
        setMatches(found);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setSearching(false);
    }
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

  const handleCroppedPhoto = async (blob: Blob) => {
    if (!editingMember) return;
    setUploadingPhoto(true);
    setRawCropImage(null);
    try {
      const supabase = createClient();
      const fileName = `member-${editingMember.id}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("member-photos")
        .upload(fileName, blob, { contentType: "image/jpeg", upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("member-photos")
        .getPublicUrl(fileName);

      setEditingMember({ ...editingMember, photo_url: urlData.publicUrl });
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യാൻ സാധിച്ചില്ല (Photo upload failed)"
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleChildrenCount = (count: number) => {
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

  const handleVarisCount = (count: number) => {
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaveError(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/member-edit/${editingMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationKey: lookupKey.trim(),
          updates: editingMember,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update details");
      }
      setEditingMember(json.member as Member);
      setSavedSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save changes");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (savedSuccess && editingMember) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 sm:p-10 shadow-lg border border-emerald-200 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            വിവരങ്ങൾ വിജയകരമായി പുതുക്കി!
          </h2>
          <p className="text-base font-semibold text-blue-900">
            Details Updated Successfully!
          </p>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          പ്രിയ <strong>{editingMember.full_name}</strong>, നിങ്ങളുടെ അംഗത്വ വിവരങ്ങൾ
          വിജയകരമായി അപ്ഡേറ്റ് ചെയ്തിരിക്കുന്നു.
          <br />
          Your membership details have been saved.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSavedSuccess(false)}
            className="rounded-xl border border-blue-300 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition"
          >
            വീണ്ടും തിരുത്തുക (Edit Again)
          </button>
        </div>
      </div>
    );
  }

  /* Step 3: Full-Page Edit Mode */
  if (editingMember) {
    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePhotoFileSelected}
          className="hidden"
        />

        {rawCropImage && (
          <PhotoCropperModal
            imageSrc={rawCropImage}
            onCancel={() => setRawCropImage(null)}
            onCropComplete={(blob) => handleCroppedPhoto(blob)}
          />
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Formal Bilingual ID Card Notice */}
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-5 shadow-sm flex items-start gap-3">
            <Info className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="text-sm sm:text-base font-bold text-amber-950 leading-relaxed">
                ദയവായി ശ്രദ്ധിക്കുക: നിങ്ങളുടെ പേരും മേൽവിലാസവും ഇംഗ്ലീഷിൽ മാത്രം
                നൽകുക. കൂടാതെ മൊബൈൽ നമ്പർ കോളത്തിൽ ഒരു ഫോൺ നമ്പർ മാത്രം നൽകുക
                (ഒന്നിലധികം നമ്പറുകൾ നൽകരുത്), കാരണം ഈ വിവരങ്ങളാണ് നിങ്ങളുടെ
                ഔദ്യോഗിക ഐഡി കാർഡിൽ അച്ചടിക്കുന്നത്.
              </p>
              <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-relaxed">
                Important Notice: Please enter your Name and Address in English
                only, and provide only a single mobile number (do not enter
                multiple numbers), as these details will appear on your official
                ID card.
              </p>
            </div>
          </div>

          {saveError && (
            <div className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{saveError}</p>
            </div>
          )}

          {/* Photo Section */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-5">
            <div className="h-24 w-24 rounded-full border-4 border-blue-100 bg-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {editingMember.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={editingMember.photo_url}
                  alt={editingMember.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-slate-400" />
              )}
            </div>
            <div className="text-center sm:text-left space-y-2">
              <p className="text-sm font-bold text-slate-900">
                പാസ്‌പോർട്ട് സൈസ് ഫോട്ടോ (Member Photo)
              </p>
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                <span>
                  {uploadingPhoto
                    ? "അപ്‌ലോഡ് ചെയ്യുന്നു..."
                    : editingMember.photo_url
                    ? "ഫോട്ടോ മാറ്റുക (Change Photo)"
                    : "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക (Upload Photo)"}
                </span>
              </button>
            </div>
          </div>

          {/* 1. Personal & Family */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-blue-900 border-b border-slate-100 pb-2">
              1. വ്യക്തിഗത വിവരങ്ങൾ (Personal &amp; Family Details)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  മുഴുവൻ പേര് (Full Name — in English) *
                </label>
                <input
                  type="text"
                  required
                  value={editingMember.full_name}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, full_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  പിതാവിന്റെ പേര് (Father&apos;s Name) *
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ജനനത്തീയതി (Date of Birth) *
                </label>
                <input
                  type="date"
                  required
                  value={editingMember.dob}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, dob: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  രക്തഗ്രൂപ്പ് (Blood Group)
                </label>
                <select
                  value={editingMember.blood_group ?? ""}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      blood_group: e.target.value || null,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  വൈവാഹിക നില (Marital Status)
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Select</option>
                  {MARITAL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {editingMember.marital_status === "Married" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ഭാര്യയുടെ പേര് (Wife&apos;s Name)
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
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      കുട്ടികളുടെ എണ്ണം (Number of Children)
                    </label>
                    <select
                      value={editingMember.children_count ?? 0}
                      onChange={(e) => handleChildrenCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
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
                    കുട്ടികളുടെ വിവരങ്ങൾ (Children Details)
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                      >
                        <option value="Son">മകൻ (Son)</option>
                        <option value="Daughter">മകൾ (Daughter)</option>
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

            {/* Nominee & Varis */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold uppercase text-blue-800">
                നോമിനി &amp; അനന്തരാവകാശികൾ (Nominee &amp; Varis)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    നോമിനിയുടെ പേര് (Nominee Name)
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ബന്ധം (Relation)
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ഫോൺ നമ്പർ (Nominee Phone)
                  </label>
                  <input
                    type="tel"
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  അനന്തരാവകാശികളുടെ എണ്ണം (Number of Varis)
                </label>
                <select
                  value={editingMember.varis_count ?? 0}
                  onChange={(e) => handleVarisCount(Number(e.target.value))}
                  className="w-full sm:w-1/2 rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>

              {(editingMember.varis_details?.length ?? 0) > 0 && (
                <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3">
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                      <textarea
                        rows={2}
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
                        className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 2. Contact */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-blue-900 border-b border-slate-100 pb-2">
              2. ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ (Contact Details)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  മൊബൈൽ നമ്പർ (Mobile) *
                </label>
                <input
                  type="tel"
                  required
                  value={editingMember.phone}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  വാട്സ്ആപ്പ് നമ്പർ (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={editingMember.whatsapp}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      whatsapp: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ഇമെയിൽ (Email)
                </label>
                <input
                  type="email"
                  value={editingMember.email ?? ""}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 3. Education & Profession */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-blue-900 border-b border-slate-100 pb-2">
              3. വിദ്യാഭ്യാസവും തൊഴിലും (Education &amp; Profession)
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                മത വിദ്യാഭ്യാസം (Islamic Qualifications)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ISLAMIC_QUALIFICATION_OPTIONS.map((opt) => {
                  const list = editingMember.islamic_qualification ?? [];
                  const checked = list.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer"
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
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ഭൗതിക വിദ്യാഭ്യാസം (General Education) *
                </label>
                <select
                  value={editingMember.general_education}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      general_education: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  {GENERAL_EDUCATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  തൊഴിൽ (Profession) *
                </label>
                <select
                  value={editingMember.profession}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      profession: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  {PROFESSION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 4. Address & Residence */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-blue-900 border-b border-slate-100 pb-2">
              4. താമസസ്ഥല വിവരങ്ങൾ (Address &amp; Residence — in English)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  വീട്ടുപേര് (Home Name — in English) *
                </label>
                <input
                  type="text"
                  required
                  value={editingMember.house_name}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, house_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  സ്ഥലം (Correct Place — in English) *
                </label>
                <input
                  type="text"
                  required
                  value={editingMember.place_po}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, place_po: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  പോസ്റ്റ് ഓഫീസ് (Post Office — in English) *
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ജില്ല (District) *
                </label>
                <select
                  value={editingMember.district}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, district: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  പിൻകോഡ് (PIN) *
                </label>
                <input
                  type="text"
                  required
                  value={editingMember.pincode}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, pincode: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  വീടിന്റെ അവസ്ഥ (House Status)
                </label>
                <select
                  value={editingMember.house_status ?? ""}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      house_status: e.target.value || null,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Select</option>
                  {HOUSE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  നിലവിൽ താമസിക്കുന്നത് (Currently Residing In)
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="Naatil">നാട്ടിൽ (In India)</option>
                  <option value="Abroad">വിദേശത്ത് (Abroad)</option>
                </select>
              </div>
              {editingMember.residence_type === "Abroad" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    രാജ്യം (Country)
                  </label>
                  <select
                    value={editingMember.current_region}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        current_region: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {ABROAD_REGION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  നിലവിലെ മേൽവിലാസം (Current Address) *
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 5. Connection with Shaikhuna & Maasavari */}
          <section className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-blue-900 border-b border-slate-100 pb-2">
              5. ശൈഖുനായുമായുള്ള ബന്ധവും വരിസംഖ്യയും (Shaikhuna &amp; Maasavari)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ശൈഖുനായുമായുള്ള ബന്ധം (Connection)
                </label>
                <select
                  value={editingMember.shaikhuna_connection ?? ""}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      shaikhuna_connection: e.target.value || null,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="">Select</option>
                  {SHAIKHUNA_CONNECTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  പഠന കാലഘട്ടം മുതൽ (From Year)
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  വരെ (To Year)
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
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              {editingMember.shaikhuna_connection ===
                "Shaikhunayude Shishya Parambara" && (
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ശിഷ്യ പരമ്പരയുടെ വിവരങ്ങൾ (Shishya Parambara Details)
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
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  മാസവരി തുക ₹ (Maasavari Amount, Min ₹100) *
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={editingMember.subscription_amount}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      subscription_amount: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingMember(null);
                setMatches(null);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>തിരികെ (Back)</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-800 disabled:opacity-60 transition"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {saving
                  ? "സേവ് ചെയ്യുന്നു..."
                  : "മാറ്റങ്ങൾ സേവ് ചെയ്യുക (Save Changes)"}
              </span>
            </button>
          </div>
        </form>
      </>
    );
  }

  /* Step 2: Multiple Matches Picker */
  if (matches && matches.length > 1) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-sm space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            നിങ്ങളുടെ പ്രൊഫൈൽ തിരഞ്ഞെടുക്കുക (Select Your Profile)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            ഈ വിവരങ്ങളുമായി {matches.length} അംഗങ്ങൾ കണ്ടെത്തിയിട്ടുണ്ട്. താഴെ നിന്ന്
            നിങ്ങളുടെ പ്രൊഫൈൽ തിരഞ്ഞെടുക്കുക.
            <br />
            Multiple records matched your DOB year &amp; phone number. Please
            select your own record below:
          </p>
        </div>

        <div className="space-y-3">
          {matches.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-blue-400 transition"
            >
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                  {m.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.photo_url}
                      alt={m.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-slate-400" />
                  )}
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-slate-900 text-base">
                    {m.full_name}
                  </p>
                  <p className="text-xs text-slate-600">
                    Phone: <strong>{m.phone}</strong> • DOB:{" "}
                    <strong>{m.dob}</strong>
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatPermanentAddress(m)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingMember(m)}
                className="w-full sm:w-auto shrink-0 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition"
              >
                തിരഞ്ഞെടുക്കുക (Select)
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMatches(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>തിരികെ പോവുക (Try Another Number)</span>
        </button>
      </div>
    );
  }

  /* Step 1: Lookup Form */
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-6 sm:p-8 shadow-md border border-slate-200 space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          നിങ്ങളുടെ അംഗത്വ വിവരങ്ങൾ തിരുത്തുക
        </h2>
        <p className="text-sm font-semibold text-blue-900">
          Find &amp; Update Your Membership Details
        </p>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
          നിങ്ങളുടെ <strong>ജനനവർഷവും ഫോൺ നമ്പറും</strong> താഴെ നൽകിയിട്ടുള്ള
          മാതൃകയിൽ ടൈപ്പ് ചെയ്യുക (ഉദാ: <code>1986-9539121237</code>).
          <br />
          Enter your <strong>Birth Year - Phone Number</strong> (e.g.{" "}
          <code>1986-9539121237</code>) to locate your profile.
        </p>
      </div>

      {lookupError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm font-medium text-red-800">
          {lookupError}
        </div>
      )}

      {notFound && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-amber-950">
            നിങ്ങൾ നൽകിയ വിവരങ്ങളുമായി പൊരുത്തപ്പെടുന്ന അംഗത്വ വിവരങ്ങൾ
            കണ്ടെത്താനായില്ല. ദയവായി ആദ്യം രജിസ്റ്റർ ചെയ്യുക.
          </p>
          <p className="text-xs text-amber-900">
            No membership record found matching this birth year and phone number.
            Please register first.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>രജിസ്റ്റർ ചെയ്യുക (Register Now)</span>
          </Link>
        </div>
      )}

      <form onSubmit={handleLookup} className="space-y-4">
        <div>
          <label className="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
            ജനനവർഷം - ഫോൺ നമ്പർ (Birth Year - Phone Number)
          </label>
          <input
            type="text"
            required
            value={lookupKey}
            onChange={(e) => setLookupKey(e.target.value)}
            placeholder="1986-9539121237"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <button
          type="submit"
          disabled={searching}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm sm:text-base font-bold text-white hover:bg-blue-800 disabled:opacity-60 transition"
        >
          {searching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>തിരയുന്നു... (Searching...)</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>പ്രൊഫൈൽ തിരയുക (Find My Profile)</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
