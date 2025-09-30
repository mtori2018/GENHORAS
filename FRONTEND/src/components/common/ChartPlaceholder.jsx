// src/components/common/ChartPlaceholder.jsx
export default function ChartPlaceholder({ title, height = 'h-96' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-rosen-gray-50 border border-rosen-gray-200 rounded-lg ${height}`}
    >
      <div className="w-10 h-10 mb-3 bg-rosen-gray-200 rounded-full animate-pulse" />
      <p className="text-sm text-rosen-gray-400">{title}</p>
    </div>
  );
}
