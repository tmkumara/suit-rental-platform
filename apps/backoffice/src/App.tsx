import { useState } from "react";
import type { ReactNode } from "react";

const sections = [
  "Dashboard",
  "Inventory",
  "Customers",
  "Reservations",
  "Rentals",
  "Payments",
  "Reports",
  "Settings",
] as const;
type Section = (typeof sections)[number];

function Shell({
  navigation,
  children,
}: {
  navigation: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 md:grid md:grid-cols-[15rem_1fr]">
      <aside className="bg-stone-900 p-5 text-stone-100">
        <p className="mb-4 font-semibold">Suit Rental Backoffice</p>
        {navigation}
      </aside>
      <main className="p-6 sm:p-10">{children}</main>
    </div>
  );
}

export function App() {
  const [active, setActive] = useState<Section>("Dashboard");

  return (
    <Shell
      navigation={
        <nav
          aria-label="Backoffice"
          className="flex flex-wrap gap-1 md:flex-col"
        >
          {sections.map((section) => (
            <button
              type="button"
              key={section}
              aria-current={active === section ? "page" : undefined}
              onClick={() => setActive(section)}
              className="rounded px-3 py-2 text-left text-sm hover:bg-stone-700 aria-[current=page]:bg-stone-700"
            >
              {section}
            </button>
          ))}
        </nav>
      }
    >
      <h1 className="font-serif text-4xl">{active}</h1>
      <p className="mt-4 text-stone-700">{active} features will appear here.</p>
    </Shell>
  );
}
