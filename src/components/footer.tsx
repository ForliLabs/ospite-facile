import Link from "next/link";

interface FooterProps {
  brand: string;
  tagline?: string;
}

export function Footer({ brand, tagline }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-indigo-100 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          <div>
            <p className="text-lg font-bold text-slate-900">{brand}</p>
            {tagline && <p className="mt-1 text-sm text-slate-500">{tagline}</p>}
          </div>
          <div className="mt-4 flex gap-6 md:mt-0">
            <Link href="/privacy" className="text-sm text-slate-500 hover:text-indigo-700">
              Privacy
            </Link>
            <Link href="/terms" className="text-sm text-slate-500 hover:text-indigo-700">
              Termini
            </Link>
            <Link href="/contact" className="text-sm text-slate-500 hover:text-indigo-700">
              Contatti
            </Link>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {brand}. Tutti i diritti riservati. Made in Forlì 🇮🇹
        </p>
      </div>
    </footer>
  );
}
