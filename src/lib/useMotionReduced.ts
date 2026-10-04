import { useHorizon } from "../components/foundations/HorizonProvider";
import { useReducedMotion } from "./useReducedMotion";

/** True when the user or the provider asks for reduced motion: simulated streaming then reveals everything at once. */
export function useMotionReduced(): boolean {
  const os = useReducedMotion();
  const provider = useHorizon().reducedMotion;
  return os || provider;
}
