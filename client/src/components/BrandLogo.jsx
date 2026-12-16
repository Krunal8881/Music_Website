export function BrandMark({ className = "" }) {
  return <img className={className} src="/vida-logo.svg" alt="" />;
}

export default function BrandLogo({ compact = false, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className="size-11 shrink-0" />
      {!compact && (
        <span className="brand-wordmark whitespace-nowrap text-lg font-black uppercase tracking-[-0.02em]">
          Sound <span className="text-lime">Stage</span>
        </span>
      )}
    </span>
  );
}
