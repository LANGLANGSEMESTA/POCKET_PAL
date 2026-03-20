import { useAuth } from '../contexts/AuthContext';
import { useIPAddress } from '../hooks/useAntiCheat';

export function Watermark() {
  const { user } = useAuth();
  const ipAddress = useIPAddress();

  if (!user) return null;

  const watermarkText = `${user.email} | IP: ${ipAddress}`;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      <div className="absolute inset-0 flex flex-wrap items-center justify-center opacity-10">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="text-gray-600 text-sm font-bold rotate-[-45deg] m-8 whitespace-nowrap"
          >
            {watermarkText}
          </div>
        ))}
      </div>
    </div>
  );
}
