export type MapMode = "usa" | "world";

const OPTIONS: { value: MapMode; label: string }[] = [
  { value: "usa", label: "USA" },
  { value: "world", label: "World" },
];

interface Props {
  mode: MapMode;
  onChange: (mode: MapMode) => void;
}

function MapModeToggle({ mode, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Map view"
      className="fixed top-32 md:top-5 left-1/2 -translate-x-1/2 z-40 grid grid-cols-2 p-1 rounded-full bg-white border border-(--blackberry) font-cascadia text-sm"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[var(--blackberry)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          mode === "world" ? "translate-x-full" : "translate-x-0"
        }`}
      />
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={mode === option.value}
          onClick={() => onChange(option.value)}
          className={`clickable relative cursor-pointer px-4 py-1 rounded-full transition-colors duration-300 ${
            mode === option.value ? "text-white" : "text-black hover:bg-gray-200"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default MapModeToggle;
