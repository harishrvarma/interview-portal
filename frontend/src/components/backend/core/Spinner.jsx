export default function Spinner({ fullScreen = false }) {
  const spinner = (
    <div className="flex items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black/10" style={{ zIndex: 9999 }}>
        <div className="bg-white/90 border border-white/40 shadow-xl rounded-2xl p-7 flex items-center justify-center">
          {spinner}
        </div>
      </div>
    );
  }

  return spinner;
}
