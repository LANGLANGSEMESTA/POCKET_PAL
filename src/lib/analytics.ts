declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

export const GA_TRACKING_ID = import.meta.env.VITE_GA_TRACKING_ID || '';

export const pageview = (url: string) => {
  if (typeof window.gtag !== 'undefined') {
    window.gtag('config', GA_TRACKING_ID, {
      page_path: url,
    });
  }
};

export const event = ({
  action,
  category,
  label,
  value,
}: {
  action: string;
  category: string;
  label?: string;
  value?: number;
}) => {
  if (typeof window.gtag !== 'undefined') {
    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value,
    });
  }
};

export const trackUserAction = (action: string, details?: Record<string, any>) => {
  event({
    action: action,
    category: 'User Interaction',
    label: JSON.stringify(details),
  });
};

export const trackExamStart = (setNumber: number) => {
  event({
    action: 'exam_start',
    category: 'Exam',
    label: `Set ${setNumber}`,
  });
};

export const trackExamComplete = (setNumber: number, score: number) => {
  event({
    action: 'exam_complete',
    category: 'Exam',
    label: `Set ${setNumber}`,
    value: score,
  });
};

export const trackGlossaryView = (subject: string, term: string) => {
  event({
    action: 'glossary_view',
    category: 'Glossary',
    label: `${subject} - ${term}`,
  });
};

export const trackRegistration = (method: string) => {
  event({
    action: 'sign_up',
    category: 'Authentication',
    label: method,
  });
};

export const trackLogin = (method: string) => {
  event({
    action: 'login',
    category: 'Authentication',
    label: method,
  });
};
