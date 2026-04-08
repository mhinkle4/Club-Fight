import { useEffect, useMemo, useRef } from "react";

type KeyState = {
  down: Record<string, boolean>;
  pressed: Record<string, boolean>;
};

export function useKeyboard() {
  const stateRef = useRef<KeyState>({ down: {}, pressed: {} });

  useEffect(() => {
    const clearAllKeys = () => {
      stateRef.current.down = {};
      stateRef.current.pressed = {};
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key;
      if (!stateRef.current.down[k]) stateRef.current.pressed[k] = true;
      stateRef.current.down[k] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.down[e.key] = false;
    };
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") clearAllKeys();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearAllKeys);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearAllKeys);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return useMemo(() => {
    const api = {
      isDown: (key: string) => !!stateRef.current.down[key],
      consumePressed: (key: string) => {
        const was = !!stateRef.current.pressed[key];
        stateRef.current.pressed[key] = false;
        return was;
      },
      consumeAnyPressed: (keys: string[]) => {
        for (const k of keys) {
          if (api.consumePressed(k)) return true;
        }
        return false;
      },
    };
    return api;
  }, []);
}

