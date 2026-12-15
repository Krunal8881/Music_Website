export function BrandMark({ className = "" }) {
  return <img className={className} src="/vida-logo.svg" alt="" />;
}

export default function BrandLogo({ compact = false, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className="size-11 shrink-0" />
      {!compact && (
        <span className="whitespace-nowrap text-lg font-black uppercase tracking-[-0.02em] text-[#f4f4ef]">
          La Vida <span className="text-lime">Music</span>
        </span>
      )}
    </span>
  );
}
