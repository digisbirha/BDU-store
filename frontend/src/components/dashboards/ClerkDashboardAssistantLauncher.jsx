import { useState } from "react";
import { BrainCircuit, X } from "lucide-react";
import ClerkOperationsAssistant from "./ClerkOperationsAssistant";

export default function ClerkDashboardAssistantLauncher() {
  const [open, setOpen] = useState(false);
  return <div className={`clerk-dashboard-ai ${open ? "is-open" : ""}`}>{open ? <div className="clerk-dashboard-ai-panel"><button type="button" onClick={() => setOpen(false)} className="clerk-dashboard-ai-close" aria-label="Close Clerk AI copilot"><X className="h-4 w-4" /></button><ClerkOperationsAssistant /></div> : <button type="button" onClick={() => setOpen(true)} className="clerk-dashboard-ai-trigger"><BrainCircuit className="h-4 w-4" />Clerk AI Copilot</button>}</div>;
}
