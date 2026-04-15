import { createActor } from "@/backend";
import type { backendInterface } from "@/backend.d";
import { useActor } from "@caffeineai/core-infrastructure";

export function useBackendActor() {
  return useActor<backendInterface>(createActor);
}
