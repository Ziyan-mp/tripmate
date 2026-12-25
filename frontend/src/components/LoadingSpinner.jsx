export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3 text-forest-700">
      <div className="w-9 h-9 border-4 border-forest-100 border-t-forest-700 rounded-full animate-spin" />
      <p className="text-sm font-medium text-charcoal/70">{label}</p>
    </div>
  );
}
