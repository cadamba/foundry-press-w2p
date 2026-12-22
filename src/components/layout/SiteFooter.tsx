import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DFDAD0] bg-[#121417] text-[#F5F2EB]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-display text-lg font-bold tracking-tight">
            FOUNDRY PRESS
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#A5AAB2]">
            Custom print, engraving, and laser fabrication for brands, sporting
            events, and makers — designed online with instant pricing and fast
            turnaround.
          </p>
          <p className="font-mono-tech mt-4 text-[11px] uppercase tracking-wider text-[#F07B52]">
            No Subscriptions · Pay Per Order
          </p>
        </div>

        <div>
          <p className="font-mono-tech text-xs uppercase tracking-wider text-[#A5AAB2]">
            Products
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-[#D6D9DE]">
            <li>
              <Link href="/divisions/labels-stickers" className="hover:text-white">
                Labels & Stickers
              </Link>
            </li>
            <li>
              <Link href="/divisions/race-event-numbers" className="hover:text-white">
                Race & Event Numbers
              </Link>
            </li>
            <li>
              <Link href="/divisions/mtb-boards" className="hover:text-white">
                MTB Boards
              </Link>
            </li>
            <li>
              <Link href="/divisions/stamps" className="hover:text-white">
                Stamps
              </Link>
            </li>
            <li>
              <Link href="/divisions/trophies" className="hover:text-white">
                Trophies
              </Link>
            </li>
            <li>
              <Link href="/divisions/laser-cut-work" className="hover:text-white">
                Laser-Cut Work
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono-tech text-xs uppercase tracking-wider text-[#A5AAB2]">
            Customer Portal
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-[#D6D9DE]">
            <li>
              <Link href="/dashboard" prefetch={false} className="hover:text-white">
                Dashboard & Proof Approvals
              </Link>
            </li>
            <li>
              <Link href="/configure/die-cut-vinyl-labels" className="hover:text-white">
                Online Design Studio
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Sign In
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white">
                Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono-tech text-xs uppercase tracking-wider text-[#A5AAB2]">
            Quality Standards
          </p>
          <ul className="font-mono-tech mt-3 space-y-1.5 text-xs text-[#A5AAB2]">
            <li>300–600 DPI Press Output</li>
            <li>Verified Bleed & Safe Margins</li>
            <li>Online Proof Sign-Off</li>
            <li>VAT Invoices & 1-Click Reorder</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#8D939C]">
        © 2026 Foundry Press. All rights reserved.
      </div>
    </footer>
  );
}
