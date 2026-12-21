import { useState } from "react";
import { MessageCircle, X } from "lucide-react";

// Always-visible chat button so people can find the agent. Shown while nothing is selected
// (once something is selected, the selection bar carries the "Ask agent" button).
export default function AgentLauncher() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="How to use the agent"
          className="w-72 rounded-lg border border-bark bg-chalk p-4 text-sm text-bark shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-lg">Ask your saved links</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="grid size-7 shrink-0 place-items-center rounded outline-none hover:bg-lichen focus-visible:ring-2 focus-visible:ring-plum"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-5 leading-6">
            <li>Tick the items or folders you want.</li>
            <li>Press <b>Ask agent</b> in the bar that appears.</li>
            <li>Ask, summarize or compare. Answers cite your sources.</li>
          </ol>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Ask the agent"
        title="Ask the agent"
        className="grid size-14 place-items-center rounded-full bg-plum text-chalk shadow-xl outline-none transition-colors hover:bg-bark focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2 focus-visible:ring-offset-lichen"
      >
        <MessageCircle className="size-6" aria-hidden />
      </button>
    </div>
  );
}
