import { useEffect, useRef, useState } from 'react';

interface AntiCheatConfig {
  onTabSwitch: () => void;
  maxTabSwitches: number;
  onMaxTabSwitchesReached: () => void;
}

export function useAntiCheat({ onTabSwitch, maxTabSwitches, onMaxTabSwitchesReached }: AntiCheatConfig) {
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [isWarningVisible, setIsWarningVisible] = useState(false);
  const warningTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((prev) => {
          const newCount = prev + 1;

          setIsWarningVisible(true);
          onTabSwitch();

          if (warningTimeoutRef.current) {
            clearTimeout(warningTimeoutRef.current);
          }

          warningTimeoutRef.current = setTimeout(() => {
            setIsWarningVisible(false);
          }, 5000);

          if (newCount >= maxTabSwitches) {
            onMaxTabSwitchesReached();
          }

          return newCount;
        });
      }
    };

    const handleBlur = () => {
      if (!document.hidden) {
        handleVisibilityChange();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }
    };
  }, [maxTabSwitches, onTabSwitch, onMaxTabSwitchesReached]);

  return { tabSwitchCount, isWarningVisible };
}

export function useDevToolsBlocker() {
  useEffect(() => {
    // Anti-cheat disabled for development
    // Uncomment the code below to enable in production

    /*
    const detectDevTools = () => {
      const threshold = 160;
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;

      if (widthThreshold || heightThreshold) {
        document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-size:24px;color:#ef4444;">Developer tools detected. Please close them to continue.</div>';
      }
    };

    const interval = setInterval(detectDevTools, 1000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.metaKey && e.altKey && (e.key === 'I' || e.key === 'J' || e.key === 'C'))
      ) {
        e.preventDefault();
        return false;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
      return false;
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('copy', handleCopy);

    const style = document.createElement('style');
    style.innerHTML = `
      * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      clearInterval(interval);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('copy', handleCopy);
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    };
    */
  }, []);
}

export function useIPAddress() {
  const [ipAddress, setIpAddress] = useState<string>('');

  useEffect(() => {
    fetch('https://api.ipify.org?format=json')
      .then((res) => res.json())
      .then((data) => setIpAddress(data.ip))
      .catch(() => setIpAddress('Unknown'));
  }, []);

  return ipAddress;
}
