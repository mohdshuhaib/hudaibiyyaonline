import MemberSelfEdit from "@/components/MemberSelfEdit";
import { TrustLogo } from "@/components/TrustBrand";

export default function MemberEditPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 text-white shadow-md">
        <div className="mx-auto max-w-3xl px-4 py-5 flex items-center gap-3.5">
          <TrustLogo className="w-12 h-12 shrink-0" />
          <div>
            <p className="text-xs sm:text-sm font-medium text-blue-200">
              ജാമിഅഃ ഹുദൈബിയ്യ ഇസ്ലാമിക് ചാരിറ്റബിൾ ട്രസ്റ്റ്
            </p>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
              Jamia Hudaibiya Islamic Charitable Trust
            </h1>
            <p className="text-[11px] sm:text-xs text-blue-100/90 mt-0.5">
              അംഗത്വ വിവരങ്ങൾ തിരുത്തൽ • Member Details Self-Update
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-6 sm:py-8">
        <MemberSelfEdit />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        <p className="font-medium text-slate-700">
          Jamia Hudaibiya Islamic Charitable Trust • ജാമിഅഃ ഹുദൈബിയ്യ ഇസ്ലാമിക് ചാരിറ്റബിൾ ട്രസ്റ്റ്
        </p>
      </footer>
    </div>
  );
}
