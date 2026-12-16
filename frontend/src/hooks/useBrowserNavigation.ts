import { useEffect, useState } from "react";

interface BrowserNavigation {
  currentPath: string;
  navigate: (path: string) => void;
}

export function useBrowserNavigation(): BrowserNavigation {
  const [currentPath, setCurrentPath] = useState(
    () => window.location.pathname,
  );

  function navigate(path: string) {
    window.history.pushState({}, "", path);
    setCurrentPath(path);
  }

  useEffect(() => {
    function handlePopState() {
      setCurrentPath(window.location.pathname);
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return { currentPath, navigate };
}
