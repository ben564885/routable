/** A vendor's logo, from the vendor part of a model id ("google/gemini-…" → google). Square, like the rest of the UI. */
const KNOWN = new Set(["assemblyai", "elevenlabs", "fish-audio", "google", "groq", "inworld", "microsoft", "mistral", "openai"]);

export function VendorLogo({ model, size = 20 }: { model: string; size?: number }) {
  const vendor = model.split("/")[0];
  return KNOWN.has(vendor) ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/vendors/${vendor}.png`} alt={vendor} width={size} height={size} className="shrink-0 border border-[#ebebeb] bg-white object-contain p-[2px]" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center border border-[#ebebeb] bg-[#f7f7f7] text-[10px] font-[650] uppercase text-[#616161]" style={{ width: size, height: size }}>{vendor.slice(0, 2)}</span>
  );
}
