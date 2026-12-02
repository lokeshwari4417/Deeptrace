export default function ModuleHeader({ icon: Icon, title, description, badge, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-4">
        {Icon && (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E76F51] to-[#D85A75] text-white shadow-[0_8px_20px_-6px_rgba(231,111,81,0.45)]">
            <Icon className="h-7 w-7" />
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-[#29242D] leading-tight">
              {title}
            </h1>
            {badge && (
              <span className="inline-flex items-center rounded-full bg-[#F8DCE6] px-3 py-1 text-xs font-bold text-[#D85A75]">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-2 text-base sm:text-[17px] text-[#77717D] max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
