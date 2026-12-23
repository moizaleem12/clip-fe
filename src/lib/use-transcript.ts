import { createContext, useContext, useSyncExternalStore } from "react";
import type { TranscriptJobs } from "./transcript-jobs";

export const TranscriptContext = createContext<TranscriptJobs | null>(null);

export function useTranscript(id: string) {
  const jobs = useContext(TranscriptContext);
  if (!jobs) throw new Error("TranscriptContext missing");
  const state = useSyncExternalStore(jobs.subscribe, () => jobs.get(id), () => undefined);
  return { jobs, state };
}
