import { useEffect, useState } from "react";
import {
  readJsonCollection,
  writeJsonCollection,
} from "../shared/lib/localJsonStorage.js";

export function usePersistentState(name, fallback) {
  const [value, setValue] = useState(() => readJsonCollection(name, fallback));

  useEffect(() => {
    writeJsonCollection(name, value);
  }, [name, value]);

  return [value, setValue];
}
