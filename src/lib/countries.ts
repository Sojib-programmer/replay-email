export type Country = { code: string; name: string };

// Deprecated / reserved ISO codes that Intl still names (former countries,
// exceptional reservations, duplicates like UK for GB).
const EXCLUDED = new Set(
  "AC AN BU CP CQ CS DD DG DY EA EU EZ FX HV IC NH QO RH SU TA TP UK UN VD XA XB YD YU ZR".split(
    " ",
  ),
);

/** Full country/region list from the platform's own locale data (ISO 3166). */
export function allCountries(): Country[] {
  const display = new Intl.DisplayNames(["en"], { type: "region" });
  const countries: Country[] = [];
  for (let a = 65; a < 91; a++) {
    for (let b = 65; b < 91; b++) {
      const code = String.fromCharCode(a, b);
      if (EXCLUDED.has(code)) continue;
      const name = display.of(code);
      if (name && name !== code && !name.startsWith("Unknown")) countries.push({ code, name });
    }
  }
  return countries.sort((x, y) => x.name.localeCompare(y.name));
}

export function searchCountries(countries: Country[], query: string): Country[] {
  const q = query.trim().toLowerCase();
  if (!q) return countries;
  return countries
    .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q)
    .sort((a, b) => Number(b.code.toLowerCase() === q) - Number(a.code.toLowerCase() === q));
}
