import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";
import { 
  Building2, 
  BookOpen, 
  Users, 
  FileText, 
  Search, 
  PlusCircle, 
  Calendar,
  Clock, 
  AlertCircle,
  AlertOctagon
} from "lucide-react";

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedDrives, setExpandedDrives] = useState({});

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setLoading(true);
        const res = await callApi("/dashboard");
        if (res.success && res.data) {
          setData(res.data);
        } else {
          setError(res.message || "Failed to load dashboard data.");
        }
      } catch (err) {
        console.error(err);
        setError(err.message || "An error occurred while fetching dashboard data.");
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  const toggleExpand = (driveId) => {
    setExpandedDrives(prev => ({
      ...prev,
      [driveId]: !prev[driveId]
    }));
  };

  const formatDateStr = (dateStr) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const formatTimeStr = (timeStr) => {
    if (!timeStr) return "";
    const parts = timeStr.split(":");
    if (parts.length < 2) return timeStr;
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Main Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {/* Search & Button Skeleton */}
            <div className="flex gap-2">
              <div className="h-10 bg-gray-200 rounded-xl flex-1"></div>
              <div className="h-10 bg-gray-200 rounded-xl w-32"></div>
            </div>
            {/* Pill List Skeleton */}
            {[1, 2, 3].map(n => (
              <div key={n} className="h-20 bg-gray-200 rounded-2xl w-full"></div>
            ))}
          </div>
          <div className="hidden lg:block"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
        <AlertOctagon className="h-12 w-12 text-red-500 mb-4" />
        <h3 className="text-lg font-semibold text-red-800 mb-1">Failed to load Dashboard</h3>
        <p className="text-sm text-red-600 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const { stats, drives } = data || { stats: {}, drives: [] };

  // Filter drives by search term (searches title, college, drive code, and paper title)
  const filteredDrives = drives.filter(drive => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;

    const matchesTitle = drive.title?.toLowerCase().includes(term);
    const matchesCode = drive.assessment_code?.toLowerCase().includes(term);
    const matchesCollege = drive.college?.toLowerCase().includes(term);
    const matchesPaper = drive.detailed_papers?.some(paper => 
      paper.title?.toLowerCase().includes(term)
    );

    return matchesTitle || matchesCode || matchesCollege || matchesPaper;
  });

  return (
    <div className="space-y-6">
      {/* Main Content Layout: left-half for Drive details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Drives Schedule Directory */}
        <div className="space-y-4">
          {/* Search Header Row */}
          <div className="flex gap-2 items-center justify-between">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search drives by title, college, code, papers..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200"
              />
            </div>
            <Link
              to="/admin/assessments?action=add"
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all duration-200 shrink-0"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create New Drive</span>
            </Link>
          </div>

          {/* Drives Cards List */}
          <div className="space-y-3">
            {filteredDrives.length > 0 ? (
              filteredDrives.map((drive) => {
                // Custom styles for drive_status_rule bgcolor
                const ruleBg = drive.drive_status_rule_bgcolor;
                const ruleStyle = ruleBg ? {
                  backgroundColor: `${ruleBg}12`,
                  color: ruleBg,
                  borderColor: `${ruleBg}33`
                } : {};

                const isExpanded = !!expandedDrives[drive.assessment_id];

                return (
                  <div 
                    key={drive.assessment_id}
                    className="border border-slate-100 rounded-2xl bg-white shadow-sm overflow-visible hover:border-slate-200 transition-colors duration-200"
                  >
                    {/* Unexpanded 2-Row Design Header */}
                    <div 
                      onClick={() => toggleExpand(drive.assessment_id)}
                      className="p-3.5 cursor-pointer hover:bg-slate-50/40 flex items-center justify-between gap-3"
                    >
                      {/* Left & Right 2-Row Content Container */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        {/* Row 1: Drive Name (left) | Registration Date Range (right) */}
                        <div className="flex items-center justify-between gap-3 min-w-0">
                          {/* Left: Drive Name */}
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/admin/assessments?action=edit&id=${encryptValue(String(drive.assessment_id))}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-sm font-bold text-slate-800 hover:text-indigo-600 transition-colors inline-block truncate max-w-full"
                              title={drive.title}
                            >
                              {drive.title}
                            </Link>
                          </div>

                          {/* Right: Registration Date Range (with hover tooltip) */}
                          {drive.registration_required === 1 && drive.registration_start_at && (
                            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                              <div className="relative group">
                                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-md border border-slate-200/60 cursor-pointer transition-colors">
                                  <Calendar className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                                  <span>
                                    {formatDateStr(drive.registration_start_at)}
                                    {drive.registration_end_at ? ` - ${formatDateStr(drive.registration_end_at)}` : ''}
                                  </span>
                                </div>
                                {/* Hover Tooltip displaying dates with time */}
                                <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block z-50 w-64 bg-slate-900 text-white text-xs rounded-lg p-2.5 shadow-xl border border-slate-800 pointer-events-none">
                                  <div className="space-y-1 text-left">
                                    <div className="font-bold border-b border-slate-700 pb-1 mb-1 text-slate-300">Registration Period</div>
                                    <div className="flex justify-between items-center gap-2">
                                      <span className="text-slate-400">Start:</span>
                                      <span className="font-semibold text-slate-200">
                                        {formatDateStr(drive.registration_start_at)}, {formatTimeStr(drive.registration_start_at)}
                                      </span>
                                    </div>
                                    {drive.registration_end_at && (
                                      <div className="flex justify-between items-center gap-2">
                                        <span className="text-slate-400">End:</span>
                                        <span className="font-semibold text-slate-200">
                                          {formatDateStr(drive.registration_end_at)}, {formatTimeStr(drive.registration_end_at)}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Row 2: College Name (left) | Drive Status Badge (right) */}
                        <div className="flex items-center justify-between gap-3 min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0 flex-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate" title={drive.college || '—'}>
                              {drive.college || '—'}
                            </span>
                          </div>

                          {/* Drive Status Rule in next line under registration date range */}
                          {drive.drive_status_rule && (
                            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                              <span 
                                style={ruleBg ? { color: ruleBg } : undefined}
                                title={drive.drive_status_rule_description || drive.drive_status_rule}
                                className={`text-xs font-semibold cursor-help shrink-0 ${!ruleBg ? 'text-slate-700' : ''}`}
                              >
                                {drive.drive_status_rule}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Far Right: Chevron Expand Icon */}
                      <span className="text-slate-400 hover:text-slate-600 p-0.5 shrink-0 self-center pl-1">
                        {isExpanded ? (
                          <svg className="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" /></svg>
                        ) : (
                          <svg className="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                        )}
                      </span>
                    </div>

                    {/* Expanded Content View: Displays ONLY compact single-liner paper list */}
                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 border-t border-slate-100 bg-slate-50/20 space-y-2 pt-2.5">
                        {drive.detailed_papers && drive.detailed_papers.length > 0 ? (
                          <div className="space-y-1.5">
                            {drive.detailed_papers.map((paper) => (
                              <div 
                                key={paper.assessment_paper_id} 
                                className="bg-white border border-slate-150 rounded-xl px-3 py-2 flex items-center justify-between gap-3 text-xs shadow-2xs hover:border-slate-300 transition-colors" 
                                onClick={(e) => e.stopPropagation()}
                              >
                                {/* Left: Active indicator dot + Paper Name (clickable link limited to name) */}
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span 
                                    className={`w-2 h-2 rounded-full shrink-0 ${paper.is_active === 1 ? 'bg-emerald-500' : 'bg-slate-300'}`} 
                                    title={paper.is_active === 1 ? 'Active' : 'Inactive'} 
                                  />
                                  <Link
                                    to={`/admin/assessment-papers?assessment_id=${drive.assessment_id}&paper_id=${paper.paper_id}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-semibold text-slate-800 hover:text-indigo-600 transition-colors truncate inline-block max-w-full"
                                    title={paper.title}
                                  >
                                    {paper.title}
                                  </Link>
                                </div>

                                {/* Right: Date & Time, Separator, and Status with fixed width for alignment */}
                                <div className="flex items-center gap-2.5 shrink-0">
                                  {paper.exam_date && paper.exam_start_time && paper.exam_end_time ? (
                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                                      <Calendar className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                                      <span>
                                        {formatDateStr(paper.exam_date)}, {formatTimeStr(paper.exam_start_time)} - {formatTimeStr(paper.exam_end_time)}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 italic">No schedule set</span>
                                  )}

                                  {/* Vertical Separator aligned across all paper rows */}
                                  <div className="h-3.5 w-px bg-slate-200 shrink-0" />

                                  {/* Paper Status in pre-occupied left-aligned container fitted up to 'Scheduled', longer statuses truncated with '...' */}
                                  <div className="w-20 text-left shrink-0">
                                    <span
                                      style={paper.status_bgcolor ? { color: paper.status_bgcolor } : undefined}
                                      title={paper.status_description || paper.status}
                                      className={`text-xs font-semibold cursor-help truncate block w-full ${!paper.status_bgcolor ? 'text-slate-700' : ''}`}
                                    >
                                      {paper.status || "Not scheduled"}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 py-1.5 italic text-center">No assigned exam papers.</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-slate-400 border border-slate-100 rounded-2xl bg-white">
                <AlertCircle className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold">No drives found matching criteria.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Empty space (maintains the left-half drive details layout on large screens) */}
        <div className="hidden lg:block"></div>
      </div>
    </div>
  );
}
