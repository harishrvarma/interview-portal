import { createContext, useContext, useState, useCallback } from "react";

const FlashContext = createContext(null);

export function FlashProvider({ children }) {
  const [flash, setFlash] = useState(null); // { type: "success"|"error"|..., message: string }

  const showFlash = useCallback((type, message) => {
    setFlash({ type, message, timestamp: Date.now() });
  }, []);

  const clearFlash = useCallback(() => {
    setFlash(null);
  }, []);

  return (
    <FlashContext.Provider value={{ flash, showFlash, clearFlash }}>
      {children}
    </FlashContext.Provider>
  );
}

export function useFlash() {
  const ctx = useContext(FlashContext);
  if (!ctx) throw new Error("useFlash must be used inside FlashProvider");
  return ctx;
}
