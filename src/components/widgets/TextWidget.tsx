import { textSize } from "@/lib/textSize";
import { SetupHint } from "./SetupHint";

export interface TextConfig {
  text?: string;
  align?: "left" | "center" | "right";
}

export function TextWidget({ config }: { config: TextConfig }) {
  if (!config.text) return <SetupHint>Add text</SetupHint>;
  return (
    <div
      className={`flex h-full w-full items-center justify-center p-4 text-${config.align ?? "left"}`}
    >
      <p className="w-full leading-snug whitespace-pre-wrap" style={{ fontSize: textSize(2.5) }}>
        {config.text}
      </p>
    </div>
  );
}
