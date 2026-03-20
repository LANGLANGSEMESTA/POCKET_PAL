import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface AccessStatus {
  hasAccess: boolean;
  isExpired: boolean;
  expiresAt: string | null;
  isLoading: boolean;
}

export function useAccessGuard(userId: string | undefined, setId: string) {
  const [accessStatus, setAccessStatus] = useState<AccessStatus>({
    hasAccess: false,
    isExpired: false,
    expiresAt: null,
    isLoading: true,
  });

  useEffect(() => {
    if (!userId || !setId) {
      setAccessStatus({ hasAccess: false, isExpired: false, expiresAt: null, isLoading: false });
      return;
    }

    checkAccess();
  }, [userId, setId]);

  const checkAccess = async () => {
    if (!userId || !setId) return;

    try {
      // Check if set is free
      const { data: setData } = await supabase
        .from('question_sets')
        .select('is_free')
        .eq('id', setId)
        .maybeSingle();

      if (setData?.is_free) {
        setAccessStatus({ hasAccess: true, isExpired: false, expiresAt: null, isLoading: false });
        return;
      }

      // Check user access with expiry
      const { data: accessData } = await supabase
        .from('user_set_access')
        .select('has_access, expires_at')
        .eq('user_id', userId)
        .eq('question_set_id', setId)
        .maybeSingle();

      if (!accessData || !accessData.has_access) {
        setAccessStatus({ hasAccess: false, isExpired: false, expiresAt: null, isLoading: false });
        return;
      }

      // Check if expired
      if (accessData.expires_at) {
        const expiryDate = new Date(accessData.expires_at);
        const now = new Date();

        if (now > expiryDate) {
          setAccessStatus({
            hasAccess: false,
            isExpired: true,
            expiresAt: accessData.expires_at,
            isLoading: false
          });
          return;
        }
      }

      setAccessStatus({
        hasAccess: true,
        isExpired: false,
        expiresAt: accessData.expires_at,
        isLoading: false
      });
    } catch (error) {
      console.error('Access check error:', error);
      setAccessStatus({ hasAccess: false, isExpired: false, expiresAt: null, isLoading: false });
    }
  };

  return accessStatus;
}
