import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col justify-between px-5 py-8">
      <header className="text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border-2 border-slate-900 bg-amber-100 px-5 py-2 text-lg font-bold text-slate-950">
          <span aria-hidden="true">✋</span>
          <span>RUKO • रुको</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
          Pause Before You Pay
        </h1>
        <p className="mt-2 text-xl font-semibold text-slate-700">
          पैसे भेजने से पहले एक पल रुकें
        </p>
      </header>

      <nav
        aria-label="Main actions"
        className="my-6 flex flex-1 flex-col justify-center gap-4"
      >
        <Link
          href="/check"
          className="flex min-h-[128px] w-full flex-col items-center justify-center rounded-3xl border-4 border-emerald-950 bg-emerald-700 px-6 py-5 text-center text-white shadow-lg transition-transform active:scale-[0.98] hover:bg-emerald-800 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-slate-950"
        >
          <span className="mb-1 text-3xl" aria-hidden="true">
            🛡️
          </span>
          <span className="text-2xl font-extrabold leading-snug">
            Check a Message or Call
          </span>
          <span className="mt-1 text-xl font-bold leading-snug text-emerald-50">
            मैसेज या कॉल जाँचें
          </span>
        </Link>

        <Link
          href="/emergency"
          className="flex min-h-[128px] w-full flex-col items-center justify-center rounded-3xl border-4 border-red-950 bg-red-700 px-6 py-5 text-center text-white shadow-lg transition-transform active:scale-[0.98] hover:bg-red-800 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-slate-950"
        >
          <span className="mb-1 text-3xl" aria-hidden="true">
            🚨
          </span>
          <span className="text-2xl font-extrabold leading-snug">
            I Got Scammed
          </span>
          <span className="mt-1 text-xl font-bold leading-snug text-red-50">
            मेरे साथ फ्रॉड हुआ
          </span>
        </Link>

        <Link
          href="/drill"
          className="flex min-h-[128px] w-full flex-col items-center justify-center rounded-3xl border-4 border-amber-950 bg-amber-400 px-6 py-5 text-center text-slate-950 shadow-lg transition-transform active:scale-[0.98] hover:bg-amber-300 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-slate-950"
        >
          <span className="mb-1 text-3xl" aria-hidden="true">
            📞
          </span>
          <span className="text-2xl font-extrabold leading-snug">
            Practice Scam Call
          </span>
          <span className="mt-1 text-xl font-bold leading-snug text-slate-900">
            नकली कॉल से बचने का अभ्यास
          </span>
        </Link>
      </nav>

      <footer className="rounded-2xl border-2 border-slate-300 bg-slate-50 px-4 py-4 text-center">
        <p className="text-lg font-bold text-slate-900">
          Cyber Crime Helpline: <span className="underline">1930</span>
        </p>
        <p className="mt-1 text-base font-medium text-slate-700">
          Free • Private • Speak in Hindi or English
        </p>
      </footer>
    </main>
  );
}
