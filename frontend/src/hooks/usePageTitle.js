import { useEffect } from 'react';

/**
 * Sets the browser tab title. Appends nothing else — just the page name.
 * @param {string} title - The page/entity name to display in the tab.
 */
export function usePageTitle(title) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
    return () => {
      // Reset to default when component unmounts
      document.title = 'App';
    };
  }, [title]);
}
