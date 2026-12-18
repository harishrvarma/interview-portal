import { useEffect, useState } from "react";
import { callApi } from "@/lib/api";
import Layer from "@/components/backend/core/Layer";
import Spinner from "@/components/backend/core/Spinner";
import Icon from "@/components/backend/core/Icon";
import { encryptValue } from "@/utils/crypto";
import {
  User,
  Mail,
  Phone,
  Calendar,
  GraduationCap,
  BookOpen,
  Briefcase,
  ExternalLink,
  FileText,
  Globe,
  Award,
  Download,
  AlertCircle
} from "lucide-react";

const LinkedinIcon = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const GithubIcon = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function CandidateDetailLayer({ id, open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [candidate, setCandidate] = useState(null);
  const [error, setError] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (open && id) {
      fetchCandidateDetails();
    }
  }, [open, id]);

  const fetchCandidateDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const encryptedId = encryptValue(String(id));
      const res = await callApi(`/assessment-candidates/${encryptedId}`);
      setCandidate(res.data);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load candidate details.");
    } finally {
      setLoading(false);
    }
  };

  const getFileUrl = (filePath) => {
    if (!filePath) return "";
    const cleanedPath = filePath.replace(/^public\//, "");
    const baseHost = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api").replace(/\/api$/, "");
    return `${baseHost}/${cleanedPath}`;
  };

  const getInitials = () => {
    if (!candidate) return "";
    const f = candidate.first_name?.[0] || "";
    const s = candidate.surname?.[0] || "";
    return `${f}${s}`.toUpperCase();
  };

  // Helper to render badge status
  const getStatusBadge = (statusId, statusLabel) => {
    const statusColors = {
      1: "bg-gray-100 text-gray-800 border-gray-200",
      2: "bg-blue-100 text-blue-800 border-blue-200",
      3: "bg-green-100 text-green-800 border-green-200",
      4: "bg-red-100 text-red-800 border-red-200",
      5: "bg-orange-100 text-orange-800 border-orange-200",
      6: "bg-purple-100 text-purple-800 border-purple-200",
      7: "bg-rose-100 text-rose-800 border-rose-200",
      8: "bg-emerald-100 text-emerald-800 border-emerald-200"
    };
    const badgeClass = statusColors[statusId] || "bg-gray-100 text-gray-800 border-gray-200";
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeClass}`}>
        {statusLabel || "—"}
      </span>
    );
  };

  return (
    <Layer
      open={open}
      onClose={onClose}
      title="Candidate Information Details"
      widthClass="max-w-2xl"
    >
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center p-6 text-center text-red-500">
          <Icon icon={AlertCircle} className="h-10 w-10 mb-2" />
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchCandidateDetails}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors text-sm"
          >
            Retry
          </button>
        </div>
      ) : candidate ? (
        <div className="space-y-6 pb-8">
          {/* Header Profile Section */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div className="relative flex-shrink-0">
              {candidate.photo_path ? (
                <img
                  src={getFileUrl(candidate.photo_path)}
                  alt={`${candidate.first_name} ${candidate.surname}`}
                  onClick={() => setPreviewOpen(true)}
                  className="h-20 w-20 rounded-full object-cover border-2 border-indigo-200 shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
                  title="Click to view full photo"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold shadow-sm">
                  {getInitials()}
                </div>
              )}
            </div>
            <div className="text-center sm:text-left flex-1">
              <h4 className="text-xl font-bold text-gray-900">
                {`${candidate.first_name} ${candidate.middle_name} ${candidate.surname}`.replace(/\s+/g, " ").trim()}
              </h4>
              <p className="text-sm text-gray-500 mt-0.5">{candidate.email}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                {getStatusBadge(candidate.status_id, candidate.status_label)}
                <span className="text-xs text-gray-400 bg-white border border-gray-200 px-2.5 py-1 rounded-full">
                  ID: {candidate.registration_number || candidate.assessment_candidate_id}
                </span>
              </div>
            </div>
          </div>

          {/* Section: Personal Info */}
          <div>
            <h5 className="flex items-center gap-2 text-sm font-semibold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2 mb-3">
              <Icon icon={User} className="h-4 w-4 text-indigo-500" />
              Personal Information
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Email Address</span>
                <span className="text-sm font-medium text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Icon icon={Mail} className="h-3.5 w-3.5 text-gray-400" />
                  {candidate.email}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Mobile Number</span>
                <span className="text-sm font-medium text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Icon icon={Phone} className="h-3.5 w-3.5 text-gray-400" />
                  {candidate.mobile_number}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Alternate Mobile</span>
                <span className="text-sm font-medium text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Icon icon={Phone} className="h-3.5 w-3.5 text-gray-400" />
                  {candidate.alternate_mobile_number || "—"}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Gender / DOB</span>
                <span className="text-sm font-medium text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Icon icon={Calendar} className="h-3.5 w-3.5 text-gray-400" />
                  {candidate.gender || "—"} {candidate.dob ? `(${candidate.dob})` : ""}
                </span>
              </div>
            </div>
          </div>

          {/* Section: Academic Info */}
          <div>
            <h5 className="flex items-center gap-2 text-sm font-semibold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2 mb-3">
              <Icon icon={GraduationCap} className="h-4 w-4 text-indigo-500" />
              Academic Information
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <span className="block text-xs font-medium text-gray-400 uppercase">College Name</span>
                <span className="text-sm font-semibold text-gray-800 mt-0.5">{candidate.college_name}</span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Course</span>
                <span className="text-sm font-medium text-gray-700 mt-0.5">{candidate.course_name}</span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Branch</span>
                <span className="text-sm font-medium text-gray-700 mt-0.5">{candidate.branch_name}</span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Interested Designation</span>
                <span className="text-sm font-medium text-gray-700 flex items-center gap-1.5 mt-0.5">
                  <Icon icon={Briefcase} className="h-3.5 w-3.5 text-gray-400" />
                  {candidate.designation_name}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Graduation Year / Sem</span>
                <span className="text-sm font-medium text-gray-700 mt-0.5">
                  Year: {candidate.graduation_year || "—"} {candidate.current_semester ? `| Sem: ${candidate.current_semester}` : ""}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">CGPA Score</span>
                <span className="text-sm font-semibold text-indigo-600 mt-0.5">{candidate.cgpa_score || "—"}</span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Active Backlogs</span>
                <span className={`text-sm font-semibold mt-0.5 ${candidate.current_backlog_count > 0 ? "text-rose-500" : "text-emerald-600"}`}>
                  {candidate.current_backlog_count}
                </span>
              </div>
            </div>
          </div>

          {/* Section: Secondary & Higher Education details */}
          <div>
            <h5 className="flex items-center gap-2 text-sm font-semibold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2 mb-3">
              <Icon icon={BookOpen} className="h-4 w-4 text-indigo-500" />
              Schooling & Track Details
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">SSC percentage/percentile</span>
                <span className="text-sm font-medium text-gray-700 mt-0.5">{candidate.ssc_percentage_percentile || "—"}</span>
              </div>
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Graduation Board</span>
                <span className="text-sm font-medium text-gray-700 mt-0.5">{candidate.education_board || "—"}</span>
              </div>

              {/* Conditional rendering based on track (Diploma or HSC) */}
              {candidate.diploma_percentage ? (
                <div className="sm:col-span-2 border-t border-slate-200/60 pt-3 mt-1">
                  <span className="block text-xs font-semibold text-gray-500 uppercase">Diploma Track Details</span>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <span className="block text-xs font-medium text-gray-400">Diploma Percentage</span>
                      <span className="text-sm font-semibold text-indigo-600">{candidate.diploma_percentage}%</span>
                    </div>
                  </div>
                </div>
              ) : (candidate.hsc_stream || candidate.hsc_percentage || candidate.hsc_percentile) ? (
                <div className="sm:col-span-2 border-t border-slate-200/60 pt-3 mt-1">
                  <span className="block text-xs font-semibold text-gray-500 uppercase">HSC Track Details</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-2">
                    <div>
                      <span className="block text-xs font-medium text-gray-400">HSC Stream</span>
                      <span className="text-sm font-medium text-gray-700">{candidate.hsc_stream || "—"}</span>
                    </div>
                    {candidate.hsc_percentage && (
                      <div>
                        <span className="block text-xs font-medium text-gray-400">HSC Percentage</span>
                        <span className="text-sm font-medium text-gray-700">{candidate.hsc_percentage}%</span>
                      </div>
                    )}
                    {candidate.hsc_percentile && (
                      <div>
                        <span className="block text-xs font-medium text-gray-400">HSC Percentile</span>
                        <span className="text-sm font-medium text-gray-700">{candidate.hsc_percentile}</span>
                      </div>
                    )}
                    {candidate.jee_percentile && (
                      <div>
                        <span className="block text-xs font-medium text-gray-400">JEE Percentile</span>
                        <span className="text-sm font-medium text-gray-700">{candidate.jee_percentile}</span>
                      </div>
                    )}
                    {candidate.gujcet_percentile && (
                      <div>
                        <span className="block text-xs font-medium text-gray-400">GUJCET Percentile</span>
                        <span className="text-sm font-medium text-gray-700">{candidate.gujcet_percentile}</span>
                      </div>
                    )}
                  </div>

                  {candidate.hsc_stream?.toLowerCase() === "science" && (
                    <div className="mt-3 bg-white p-3 rounded-lg border border-slate-200/60">
                      <span className="block text-xs font-semibold text-indigo-500 uppercase mb-2">Science Subjects Marks</span>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="block text-[10px] text-gray-400 uppercase font-medium">Physics</span>
                          <span className="text-sm font-bold text-gray-700">{candidate.physics_marks || "—"}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="block text-[10px] text-gray-400 uppercase font-medium">Chemistry</span>
                          <span className="text-sm font-bold text-gray-700">{candidate.chemistry_marks || "—"}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="block text-[10px] text-gray-400 uppercase font-medium">Maths</span>
                          <span className="text-sm font-bold text-gray-700">{candidate.maths_marks || "—"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Section: Professional profiles & Categories */}
          <div>
            <h5 className="flex items-center gap-2 text-sm font-semibold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2 mb-3">
              <Icon icon={Award} className="h-4 w-4 text-indigo-500" />
              Profiles & Technologies
            </h5>
            <div className="space-y-3">
              <div>
                <span className="block text-xs font-medium text-gray-400 uppercase">Mapped Technologies</span>
                <span className="text-sm font-semibold text-gray-800 mt-0.5">{candidate.technology_names}</span>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {candidate.linkedin_url && (
                  <a
                    href={candidate.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0A66C2]/10 text-[#0A66C2] rounded-lg text-xs font-semibold hover:bg-[#0A66C2]/20 transition-colors"
                  >
                    <Icon icon={LinkedinIcon} className="h-3.5 w-3.5" />
                    LinkedIn
                    <Icon icon={ExternalLink} className="h-3 w-3" />
                  </a>
                )}
                {candidate.github_url && (
                  <a
                    href={candidate.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900/10 text-gray-900 rounded-lg text-xs font-semibold hover:bg-gray-900/20 transition-colors"
                  >
                    <Icon icon={GithubIcon} className="h-3.5 w-3.5" />
                    GitHub
                    <Icon icon={ExternalLink} className="h-3 w-3" />
                  </a>
                )}
                {candidate.portfolio_url && (
                  <a
                    href={candidate.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-colors"
                  >
                    <Icon icon={Globe} className="h-3.5 w-3.5" />
                    Portfolio
                    <Icon icon={ExternalLink} className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Section: Documents / Resume */}
          {candidate.resume_path && (
            <div className="pt-2">
              <h5 className="flex items-center gap-2 text-sm font-semibold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-2 mb-3">
                <Icon icon={FileText} className="h-4 w-4 text-indigo-500" />
                Uploaded Documents
              </h5>
              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-white shadow-sm">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-rose-50 text-rose-500 rounded-lg">
                    <Icon icon={FileText} className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-sm font-medium text-gray-700 truncate max-w-xs sm:max-w-md">
                      {candidate.resume_name || "Resume.pdf"}
                    </span>
                    <span className="block text-xs text-gray-400">Candidate Resume Attachment</span>
                  </div>
                </div>
                <a
                  href={getFileUrl(candidate.resume_path)}
                  download={candidate.resume_name || "Resume.pdf"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
                >
                  <Icon icon={Download} className="h-3.5 w-3.5" />
                  Download
                </a>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {previewOpen && candidate && candidate.photo_path && (
        <div 
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <div 
            className="relative max-w-lg max-h-[85vh] w-full mx-4 bg-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-700 flex flex-col" 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Candidate Profile Photo</span>
              <button 
                onClick={() => setPreviewOpen(false)} 
                className="text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-hidden flex items-center justify-center bg-black rounded-xl border border-slate-800">
              <img 
                src={getFileUrl(candidate.photo_path)} 
                alt="Profile Photo Preview" 
                className="max-w-full max-h-[70vh] object-contain rounded-xl" 
              />
            </div>
          </div>
        </div>
      )}
    </Layer>
  );
}
