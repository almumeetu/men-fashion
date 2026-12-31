import React from "react";

export default function OptionSelect({
  optionName,
  values,
  selectProductOptions,
  product,
  colors,
  productIndex,
  selectOption,
}: {
  optionName: string;
  values: string[];
  selectProductOptions: (
    e: React.MouseEvent,
    optionName: string,
    value: string,
    product: unknown
  ) => void;
  product: unknown;
  colors?: string[];
  productIndex: number;
  selectOption?: { Size?: string; Color?: string };
}) {
  const getColorDot = (colorName: string) => {
    const c = (colorName || "").toLowerCase();
    if (c.includes("olive") || c.includes("green"))
      return "bg-[#3F4A38] border-[#56634D]";
    if (c.includes("navy") || c.includes("blue"))
      return "bg-[#1B2B44] border-[#334B6E]";
    if (c.includes("black") || c.includes("obsidian"))
      return "bg-[#14171C] border-neutral-500";
    return "bg-slate-500 border-slate-600";
  };

  const getOptionLabel = (name: string) => {
    if (name.toLowerCase() === "size") return "সাইজ (Size)";
    if (name.toLowerCase() === "color" || name.toLowerCase() === "colour")
      return "কালার (Color)";
    return name;
  };

  return (
    <div className="mt-2.5">
      <div key={optionName} className="flex flex-wrap gap-2 items-center">
        <span className="font-body font-medium text-xs sm:text-sm text-ink-500 shrink-0">
          {getOptionLabel(optionName)}:
        </span>
        <div className="flex flex-wrap gap-1.5 items-center">
          {optionName === "Size" &&
            values.map((value, index) => {
              const isSelected = selectOption?.Size === value;
              return (
                <button
                  key={value + index}
                  type="button"
                  className={`rounded-[5px] border px-3 py-1 text-xs font-latin font-semibold transition-colors cursor-pointer min-w-[38px] text-center ${
                    isSelected
                      ? "border-obsidian-900 bg-obsidian-900 text-white"
                      : "border-ink/20 text-ink-700 bg-white hover:border-obsidian-900 hover:bg-frost-50"
                  }`}
                  onClick={(e) =>
                    selectProductOptions(e, optionName, value, product)
                  }
                >
                  {value}
                </button>
              );
            })}

          {optionName === "Color" && (
            <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-ink/20 font-body font-medium text-obsidian-900 bg-frost-50 px-2.5 py-1 text-xs">
              <span
                className={`w-2.5 h-2.5 rounded-[2px] border ${getColorDot(
                  selectOption?.Color || colors?.[productIndex] || ""
                )}`}
              />
              <span>{selectOption?.Color || colors?.[productIndex] || ""}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
