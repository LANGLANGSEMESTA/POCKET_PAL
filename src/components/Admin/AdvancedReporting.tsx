import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { FileText, Download, Filter, Calendar, Users, Target, TrendingUp } from 'lucide-react';

interface ReportFilters {
  reportType: string;
  startDate: string;
  endDate: string;
  userFilter: string;
  subjectFilter: string;
  minScore: number;
  maxScore: number;
}

export default function AdvancedReporting() {
  const [filters, setFilters] = useState<ReportFilters>({
    reportType: 'user_performance',
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    userFilter: '',
    subjectFilter: '',
    minScore: 0,
    maxScore: 100
  });
  const [generating, setGenerating] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const reportTypes = [
    { value: 'user_performance', label: 'User Performance Report', icon: Users },
    { value: 'subject_analysis', label: 'Subject Analysis Report', icon: Target },
    { value: 'engagement_metrics', label: 'Engagement Metrics Report', icon: TrendingUp },
    { value: 'comprehensive', label: 'Comprehensive Report', icon: FileText }
  ];

  const generateReport = async () => {
    try {
      setGenerating(true);
      setReportData(null);

      let query = supabase
        .from('exam_attempts')
        .select(`
          *,
          user_profiles(email, full_name),
          question_sets(name, subject)
        `)
        .gte('created_at', filters.startDate)
        .lte('created_at', filters.endDate)
        .gte('score', filters.minScore)
        .lte('score', filters.maxScore);

      const { data: attempts, error } = await query;

      if (error) throw error;

      let filteredAttempts = attempts || [];

      if (filters.userFilter) {
        filteredAttempts = filteredAttempts.filter(a =>
          (a as any).user_profiles?.email?.toLowerCase().includes(filters.userFilter.toLowerCase())
        );
      }

      if (filters.subjectFilter) {
        filteredAttempts = filteredAttempts.filter(a =>
          (a as any).question_sets?.subject?.toLowerCase().includes(filters.subjectFilter.toLowerCase())
        );
      }

      const report = await processReport(filteredAttempts, filters.reportType);
      setReportData(report);

      await supabase.from('report_exports').insert({
        generated_by: (await supabase.auth.getUser()).data.user?.id,
        report_type: filters.reportType,
        filters: filters,
        status: 'completed'
      });

    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const processReport = async (attempts: any[], reportType: string) => {
    switch (reportType) {
      case 'user_performance':
        return processUserPerformance(attempts);
      case 'subject_analysis':
        return processSubjectAnalysis(attempts);
      case 'engagement_metrics':
        return processEngagementMetrics(attempts);
      case 'comprehensive':
        return processComprehensive(attempts);
      default:
        return null;
    }
  };

  const processUserPerformance = (attempts: any[]) => {
    const userStats: Record<string, any> = {};

    attempts.forEach(attempt => {
      const email = attempt.user_profiles?.email || 'Unknown';
      if (!userStats[email]) {
        userStats[email] = {
          email,
          name: attempt.user_profiles?.full_name || 'Unknown',
          totalAttempts: 0,
          totalScore: 0,
          avgScore: 0,
          bestScore: 0,
          worstScore: 100,
          subjects: new Set()
        };
      }

      userStats[email].totalAttempts++;
      userStats[email].totalScore += attempt.score;
      userStats[email].bestScore = Math.max(userStats[email].bestScore, attempt.score);
      userStats[email].worstScore = Math.min(userStats[email].worstScore, attempt.score);
      if (attempt.question_sets?.subject) {
        userStats[email].subjects.add(attempt.question_sets.subject);
      }
    });

    Object.values(userStats).forEach((stats: any) => {
      stats.avgScore = stats.totalScore / stats.totalAttempts;
      stats.subjectCount = stats.subjects.size;
      delete stats.subjects;
    });

    return {
      type: 'user_performance',
      summary: {
        totalUsers: Object.keys(userStats).length,
        totalAttempts: attempts.length,
        avgScore: attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length || 0
      },
      data: Object.values(userStats).sort((a: any, b: any) => b.avgScore - a.avgScore)
    };
  };

  const processSubjectAnalysis = (attempts: any[]) => {
    const subjectStats: Record<string, any> = {};

    attempts.forEach(attempt => {
      const subject = attempt.question_sets?.subject || 'Unknown';
      if (!subjectStats[subject]) {
        subjectStats[subject] = {
          subject,
          totalAttempts: 0,
          totalScore: 0,
          avgScore: 0,
          uniqueUsers: new Set()
        };
      }

      subjectStats[subject].totalAttempts++;
      subjectStats[subject].totalScore += attempt.score;
      subjectStats[subject].uniqueUsers.add(attempt.user_id);
    });

    Object.values(subjectStats).forEach((stats: any) => {
      stats.avgScore = stats.totalScore / stats.totalAttempts;
      stats.userCount = stats.uniqueUsers.size;
      delete stats.uniqueUsers;
    });

    return {
      type: 'subject_analysis',
      summary: {
        totalSubjects: Object.keys(subjectStats).length,
        totalAttempts: attempts.length
      },
      data: Object.values(subjectStats).sort((a: any, b: any) => b.totalAttempts - a.totalAttempts)
    };
  };

  const processEngagementMetrics = (attempts: any[]) => {
    const dailyActivity: Record<string, number> = {};
    const hourlyActivity: Record<number, number> = {};

    attempts.forEach(attempt => {
      const date = new Date(attempt.created_at).toISOString().split('T')[0];
      const hour = new Date(attempt.created_at).getHours();

      dailyActivity[date] = (dailyActivity[date] || 0) + 1;
      hourlyActivity[hour] = (hourlyActivity[hour] || 0) + 1;
    });

    return {
      type: 'engagement_metrics',
      summary: {
        totalAttempts: attempts.length,
        avgDailyAttempts: Object.values(dailyActivity).reduce((a, b) => a + b, 0) / Object.keys(dailyActivity).length || 0,
        peakHour: Object.entries(hourlyActivity).sort((a, b) => b[1] - a[1])[0]?.[0] || 0
      },
      dailyActivity: Object.entries(dailyActivity).map(([date, count]) => ({ date, count })),
      hourlyActivity: Object.entries(hourlyActivity).map(([hour, count]) => ({ hour: parseInt(hour), count }))
    };
  };

  const processComprehensive = (attempts: any[]) => {
    return {
      type: 'comprehensive',
      userPerformance: processUserPerformance(attempts),
      subjectAnalysis: processSubjectAnalysis(attempts),
      engagementMetrics: processEngagementMetrics(attempts),
      summary: {
        dateRange: `${filters.startDate} to ${filters.endDate}`,
        totalAttempts: attempts.length,
        totalUsers: new Set(attempts.map(a => a.user_id)).size,
        avgScore: attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length || 0
      }
    };
  };

  const exportToCSV = () => {
    if (!reportData) return;

    let csv = '';
    if (reportData.type === 'user_performance') {
      csv = 'Email,Name,Total Attempts,Average Score,Best Score,Worst Score,Subjects\n';
      reportData.data.forEach((user: any) => {
        csv += `${user.email},${user.name},${user.totalAttempts},${user.avgScore.toFixed(2)},${user.bestScore},${user.worstScore},${user.subjectCount}\n`;
      });
    } else if (reportData.type === 'subject_analysis') {
      csv = 'Subject,Total Attempts,Average Score,Unique Users\n';
      reportData.data.forEach((subject: any) => {
        csv += `${subject.subject},${subject.totalAttempts},${subject.avgScore.toFixed(2)},${subject.userCount}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportData.type}_${new Date().toISOString()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="w-8 h-8" />
          Advanced Reporting
        </h2>
      </div>

      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Report Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Report Type</label>
            <select
              value={filters.reportType}
              onChange={(e) => setFilters({ ...filters, reportType: e.target.value })}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            >
              {reportTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">User Filter (Email)</label>
            <input
              type="text"
              value={filters.userFilter}
              onChange={(e) => setFilters({ ...filters, userFilter: e.target.value })}
              placeholder="Enter email..."
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Subject Filter</label>
            <input
              type="text"
              value={filters.subjectFilter}
              onChange={(e) => setFilters({ ...filters, subjectFilter: e.target.value })}
              placeholder="Enter subject..."
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Min Score</label>
              <input
                type="number"
                value={filters.minScore}
                onChange={(e) => setFilters({ ...filters, minScore: parseInt(e.target.value) })}
                min="0"
                max="100"
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Max Score</label>
              <input
                type="number"
                value={filters.maxScore}
                onChange={(e) => setFilters({ ...filters, maxScore: parseInt(e.target.value) })}
                min="0"
                max="100"
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <button
          onClick={generateReport}
          disabled={generating}
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText className="w-5 h-5" />
          {generating ? 'Generating...' : 'Generate Report'}
        </button>
      </div>

      {reportData && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-white">Report Results</h3>
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reportData.summary && Object.entries(reportData.summary).map(([key, value]) => (
                <div key={key} className="bg-gray-700 rounded-lg p-4">
                  <p className="text-gray-400 text-sm capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    {typeof value === 'number' ? value.toFixed(2) : value}
                  </p>
                </div>
              ))}
            </div>

            {reportData.data && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      {Object.keys(reportData.data[0] || {}).map(key => (
                        <th key={key} className="text-left text-gray-400 pb-3 px-4 font-medium capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.data.map((row: any, index: number) => (
                      <tr key={index} className="border-b border-gray-700/50">
                        {Object.values(row).map((value: any, i) => (
                          <td key={i} className="py-3 px-4 text-white">
                            {typeof value === 'number' ? value.toFixed(2) : value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
