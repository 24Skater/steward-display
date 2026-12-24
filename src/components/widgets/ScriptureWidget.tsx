import { textSize } from "@/lib/textSize";
import { SetupHint } from "./SetupHint";

export interface ScriptureConfig {
  reference?: string;
  text?: string;
  version?: string;
}

export function ScriptureWidget({ config }: { config: ScriptureConfig }) {
  if (!config.text) return <SetupHint>Add a verse to display.</SetupHint>;
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="italic leading-snug" style={{ fontSize: textSize(3) }}>
        {config.text}
      </p>
      {config.reference && (
        <p className="font-semibold opacity-80" style={{ fontSize: textSize(2) }}>
          {config.reference}
          {config.version ? ` · ${config.version}` : ""}
        </p>
      )}
    </div>
  );
}
