export function Check({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      checked={value}
      aria-label={"Include " + label}
      title={"Include " + label}
      onChange={onChange}
    />
  );
}
export function Move({
  label,
  index,
  count,
  move,
}: {
  label: string;
  index: number;
  count: number;
  move: (target: number) => void;
}) {
  return (
    <div className="moves">
      {[-1, 1].map((step) => (
        <button
          type="button"
          key={step}
          title={"Move " + label + (step < 0 ? " up" : " down")}
          disabled={index + step < 0 || index + step >= count}
          onClick={() => move(index + step)}
        >
          {step < 0 ? "↑" : "↓"}
        </button>
      ))}
    </div>
  );
}
