export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[#F0E6E2] bg-white px-6 py-14 text-center shadow-[0_4px_24px_-8px_rgba(41,36,45,0.05)] animate-card-enter">
      {Icon && (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD6C2]/60 to-[#F8DCE6]/70 text-[#E76F51]">
          <Icon className="h-8 w-8" />
        </div>
      )}
      <h3 className="text-xl font-bold text-[#29242D]">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-[15px] sm:text-base text-[#77717D] leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
