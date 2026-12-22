export function formatDateTime(
  now: Date,
  format: string,
  timeZone?: string,
  display: "preview" | "cell" | "full" = "preview",
) {
  const locale =
    format === "12" ? "en-US" : format === "24" ? "en-GB" : format === "iso" ? "sv-SE" : undefined;
  const options: Intl.DateTimeFormatOptions = {
    timeZone,
    timeZoneName: display === "preview" ? "shortOffset" : undefined,
    second: display === "full" ? "2-digit" : undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  };
  if (format !== "default") options.hour12 = format === "12";
  return new Intl.DateTimeFormat(locale, options).format(now);
}

export const storedFormat = () => localStorage.getItem("forge-datetime") || "default";
export function storedZone() {
  const zone = localStorage.getItem("forge-timezone");
  if (!zone || /^[+-]/.test(zone)) return undefined;
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: zone });
    return zone;
  } catch {
    return undefined;
  }
}
