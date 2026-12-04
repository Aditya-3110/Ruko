import Link from "next/link";

// Placeholder /emergency route — teammate owns full implementation.
export default function EmergencyPlaceholderPage() {
  return (
    <main className="flex flex-1 flex-col justify-between px-5 py-8">
      <div>
        <Link
          href="/"
          className="inline-flex min-h-[56px] items-center rounded-2xl border-2 border-slate-900 bg-slate-100 px-5 text-xl font-bold text-slate-950"
        >
          ← Back / वापस
        </Link>

        <div className="mt-6 rounded-3xl border-4 border-red-900 bg-red-50 p-6">
          <h1 className="text-3xl font-extrabold text-red-900">
            Emergency Help • तुरंत मदद
          </h1>
          <p className="mt-3 text-xl font-semibold text-slate-900">
            If you already sent money or shared an OTP, act immediately:
          </p>
          <p className="mt-1 text-xl font-semibold text-slate-800">
            अगर आपने पैसे भेजे हैं या OTP बताया है, तो तुरंत कॉल करें:
          </p>

          <a
            href="tel:1930"
            className="mt-6 flex min-h-[84px] w-full items-center justify-center rounded-2xl border-4 border-red-950 bg-red-700 px-6 text-center text-2xl font-extrabold text-white shadow-md"
          >
            📞 Call 1930 Now / 1930 पर कॉल करें
          </a>

          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-[72px] w-full items-center justify-center rounded-2xl border-2 border-slate-900 bg-white px-6 text-center text-xl font-bold text-slate-950"
          >
            Report on cybercrime.gov.in
          </a>
        </div>
      </div>

      <p className="mt-6 text-center text-base text-slate-600">
        Also call your bank&apos;s official helpline number to freeze your
        account or card.
      </p>
    </main>
  );
}
