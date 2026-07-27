import { createContext, useContext } from "react";

/** Current canvas zoom scale, so node dragging can convert screen-pixel
 * deltas into world-space deltas regardless of zoom level. */
export const ScaleContext = createContext(1);

export function useCanvasScale() {
  return useContext(ScaleContext);
}
