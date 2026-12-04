export function BookEmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-full text-center">
      <p className="text-sm text-[#8A7C70] italic">{message}</p>
    </div>
  );
}