import type { BridgeModel } from '../lib/bridge-model';
import type { LineModel } from '../lib/line-model';

declare global {
  interface Window {
    /** Which animations are playing, by figure id. */
    __motion: Record<string, boolean>;
    /** Set once the 3D code has been requested. */
    __loaded?: boolean;
    /** Live scene asked for before the 3D code arrived. */
    __want?: string[];
    __stages?: Record<string, unknown>;
    __bridge?: BridgeModel;
    __line?: LineModel;
    /** Query string supplied by the single-file preview, where the address bar is not available. */
    __search?: string;
  }
  interface Navigator {
    connection?: { saveData?: boolean };
  }
}
export {};
