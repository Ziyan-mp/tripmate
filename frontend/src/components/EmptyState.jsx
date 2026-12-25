export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white rounded-3xl border border-forest-100 p-8 text-center flex flex-col items-center justify-center shadow-soft">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-forest-50 text-forest-700 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-base font-semibold text-charcoal mb-1">{title}</h3>
      {description && <p className="text-sm text-charcoal/65 max-w-sm mb-4">{description}</p>}
      {action}
    </div>
  );
}
