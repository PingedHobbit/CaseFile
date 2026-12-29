"use client";

interface Props {
  suspect: string;
  motives: string[];
  disabled: boolean;
  onPick: (motive: string) => void;
}

export function MotivePanel({ suspect, motives, disabled, onPick }: Props) {
  return (
    <section className="rounded-sm bg-paper px-5 py-6 text-ink shadow-2xl sm:px-8">
      <h2 className="font-type text-2xl leading-tight">Right suspect. Why did they do it?</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {suspect} is caught. Pick the motive to close the case. The wrong one lowers your rating.
      </p>
      <div className="mt-4 space-y-2">
        {motives.map((m) => (
          <button
            key={m}
            onClick={() => onPick(m)}
            disabled={disabled}
            className="block w-full rounded-sm border border-paper-line px-4 py-3 text-left text-[15px] leading-6 hover:border-ink hover:bg-paper-dim disabled:opacity-50"
          >
            {m}
          </button>
        ))}
      </div>
    </section>
  );
}
