import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, XCircle, AlertTriangle, Loader2, User, Calendar, Search } from 'lucide-react';
import { motion } from 'framer-motion';

interface ModerationItem {
  id: string;
  user_id: string;
  image_url: string;
  status: string;
  ai_score: number | null;
  ai_flags: any;
  created_at: string;
  user_profiles: {
    full_name: string;
    email: string;
  };
}

interface Report {
  id: string;
  reporter_user_id: string;
  reported_user_id: string;
  avatar_url: string;
  reason: string;
  description: string | null;
  status: string;
  created_at: string;
  reporter: {
    full_name: string;
    email: string;
  };
  reported: {
    full_name: string;
    email: string;
  };
}

export function AvatarModeration() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'queue' | 'reports'>('queue');
  const [moderationQueue, setModerationQueue] = useState<ModerationItem[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('pending');

  useEffect(() => {
    loadData();
  }, [activeTab, filterStatus]);

  const loadData = async () => {
    setLoading(true);

    if (activeTab === 'queue') {
      const query = supabase
        .from('avatar_moderation_queue')
        .select(`
          *,
          user_profiles!avatar_moderation_queue_user_id_fkey (
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (filterStatus !== 'all') {
        query.eq('status', filterStatus);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading moderation queue:', error);
      } else {
        setModerationQueue(data || []);
      }
    } else {
      const query = supabase
        .from('avatar_reports')
        .select(`
          *,
          reporter:user_profiles!avatar_reports_reporter_user_id_fkey (
            full_name,
            email
          ),
          reported:user_profiles!avatar_reports_reported_user_id_fkey (
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (filterStatus !== 'all') {
        query.eq('status', filterStatus);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading reports:', error);
      } else {
        setReports(data || []);
      }
    }

    setLoading(false);
  };

  const handleModerate = async (itemId: string, action: 'approve' | 'reject' | 'flag', notes?: string) => {
    if (!user) return;

    setProcessingId(itemId);

    const item = moderationQueue.find(i => i.id === itemId);
    if (!item) return;

    const newStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'flagged';

    const { error: queueError } = await supabase
      .from('avatar_moderation_queue')
      .update({
        status: newStatus,
        reviewed_by: user.id,
        review_notes: notes || null,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', itemId);

    if (queueError) {
      console.error('Error updating moderation queue:', queueError);
      alert('Failed to update moderation status');
      setProcessingId(null);
      return;
    }

    const avatarStatus = action === 'approve' ? 'approved' : 'rejected';
    const updateData: any = { avatar_status: avatarStatus };

    if (action === 'reject' || action === 'flag') {
      updateData.avatar_url = null;
    }

    const { error: profileError } = await supabase
      .from('user_profiles')
      .update(updateData)
      .eq('id', item.user_id);

    if (profileError) {
      console.error('Error updating profile:', profileError);
    }

    setProcessingId(null);
    loadData();
  };

  const handleReport = async (reportId: string, action: 'action_taken' | 'dismissed', notes?: string) => {
    if (!user) return;

    setProcessingId(reportId);

    const { error } = await supabase
      .from('avatar_reports')
      .update({
        status: action,
        reviewed_by: user.id,
        review_notes: notes || null,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', reportId);

    if (error) {
      console.error('Error updating report:', error);
      alert('Failed to update report status');
    }

    setProcessingId(null);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Avatar Moderation</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'queue'
                ? 'bg-[#C62828] text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Moderation Queue
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              activeTab === 'reports'
                ? 'bg-[#C62828] text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            User Reports
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-4 mb-4">
          <Search className="w-5 h-5 text-gray-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="flagged">Flagged</option>
            {activeTab === 'reports' && (
              <>
                <option value="reviewed">Reviewed</option>
                <option value="action_taken">Action Taken</option>
                <option value="dismissed">Dismissed</option>
              </>
            )}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#C62828]" />
          </div>
        ) : activeTab === 'queue' ? (
          <ModerationQueue
            items={moderationQueue}
            onModerate={handleModerate}
            processingId={processingId}
          />
        ) : (
          <ReportsList
            reports={reports}
            onHandle={handleReport}
            processingId={processingId}
          />
        )}
      </div>
    </div>
  );
}

function ModerationQueue({
  items,
  onModerate,
  processingId
}: {
  items: ModerationItem[];
  onModerate: (id: string, action: 'approve' | 'reject' | 'flag', notes?: string) => void;
  processingId: string | null;
}) {
  const [reviewNotes, setReviewNotes] = useState<{ [key: string]: string }>({});

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No items in moderation queue
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          <div className="flex gap-6">
            <div className="flex-shrink-0">
              <img
                src={item.image_url}
                alt="Avatar under review"
                className="w-32 h-32 rounded-lg object-cover"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{item.user_profiles.full_name}</h3>
                  <p className="text-sm text-gray-600">{item.user_profiles.email}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    item.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : item.status === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : item.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(item.created_at).toLocaleDateString()}
                </div>
                {item.ai_score !== null && (
                  <div className="flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    AI Score: {(item.ai_score * 100).toFixed(0)}%
                  </div>
                )}
              </div>

              {item.status === 'pending' && (
                <div className="space-y-2">
                  <textarea
                    placeholder="Review notes (optional)"
                    value={reviewNotes[item.id] || ''}
                    onChange={(e) =>
                      setReviewNotes({ ...reviewNotes, [item.id]: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent text-sm"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => onModerate(item.id, 'approve', reviewNotes[item.id])}
                      disabled={processingId === item.id}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 text-sm"
                    >
                      {processingId === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() => onModerate(item.id, 'reject', reviewNotes[item.id])}
                      disabled={processingId === item.id}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                    <button
                      onClick={() => onModerate(item.id, 'flag', reviewNotes[item.id])}
                      disabled={processingId === item.id}
                      className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 text-sm"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      Flag
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function ReportsList({
  reports,
  onHandle,
  processingId
}: {
  reports: Report[];
  onHandle: (id: string, action: 'action_taken' | 'dismissed', notes?: string) => void;
  processingId: string | null;
}) {
  const [reviewNotes, setReviewNotes] = useState<{ [key: string]: string }>({});

  if (reports.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No reports found
      </div>
    );
  }

  const reasonLabels: { [key: string]: string } = {
    inappropriate: 'Inappropriate Content',
    offensive: 'Offensive Content',
    spam: 'Spam',
    not_real_person: 'Not a Real Person',
    other: 'Other'
  };

  return (
    <div className="space-y-4">
      {reports.map((report) => (
        <motion.div
          key={report.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          <div className="flex gap-6">
            <div className="flex-shrink-0">
              <img
                src={report.avatar_url}
                alt="Reported avatar"
                className="w-32 h-32 rounded-lg object-cover"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">Reported User: {report.reported.full_name}</h3>
                  <p className="text-sm text-gray-600">{report.reported.email}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Reporter: {report.reporter.full_name} ({report.reporter.email})
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    report.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : report.status === 'action_taken'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {report.status.replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-1 text-sm">
                <p className="font-semibold text-red-600">
                  Reason: {reasonLabels[report.reason] || report.reason}
                </p>
                {report.description && (
                  <p className="text-gray-700">
                    Description: {report.description}
                  </p>
                )}
                <p className="text-gray-500">
                  Reported: {new Date(report.created_at).toLocaleString()}
                </p>
              </div>

              {report.status === 'pending' && (
                <div className="space-y-2">
                  <textarea
                    placeholder="Review notes (optional)"
                    value={reviewNotes[report.id] || ''}
                    onChange={(e) =>
                      setReviewNotes({ ...reviewNotes, [report.id]: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent text-sm"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => onHandle(report.id, 'action_taken', reviewNotes[report.id])}
                      disabled={processingId === report.id}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                    >
                      {processingId === report.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      Take Action
                    </button>
                    <button
                      onClick={() => onHandle(report.id, 'dismissed', reviewNotes[report.id])}
                      disabled={processingId === report.id}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 text-sm"
                    >
                      <XCircle className="w-4 h-4" />
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
