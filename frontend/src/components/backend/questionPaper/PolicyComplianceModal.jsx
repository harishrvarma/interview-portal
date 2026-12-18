import { createPortal } from "react-dom";
import Icon from "@/components/backend/core/Icon";
import { CheckCircle, XCircle, ShieldAlert, X } from "lucide-react";

export default function PolicyComplianceModal({
  isOpen,
  onClose,
  complianceData,
  loading = false
}) {
  if (!isOpen) return null;

  const isValid = complianceData?.is_valid;
  const policy = complianceData?.policy || {};
  const sections = complianceData?.sections || [];

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black/60 px-4 py-6" style={{ zIndex: 99999 }}>
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className={`px-6 py-4 border-b flex items-center justify-between ${isValid ? 'bg-emerald-50/80 border-emerald-200' : 'bg-rose-50/80 border-rose-200'}`}>
          <div className="flex items-center gap-3">
            <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${isValid ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              <Icon icon={isValid ? CheckCircle : ShieldAlert} className="h-5 w-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isValid ? 'text-emerald-950' : 'text-rose-950'}`}>
                {isValid ? "Question Policy Rules Satisfied" : "Policy Requirements Not Satisfied"}
              </h3>
              <p className="text-xs text-gray-600 font-medium">
                {policy.name || 'Question Policy'} — {policy.title || 'Policy Evaluation'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-black/5 transition-colors"
          >
            <Icon icon={X} className="w-5 h-5" />
          </button>
        </div>

        {/* Content (Scrollable) */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 min-h-0">

          {/* Section-Wise Rules Evaluation */}
          <div className="space-y-5">
            {sections.map((sec, sIdx) => {
              const secFailed = (sec.rules || []).some((r) => !r.is_satisfied);

              return (
                <div
                  key={sec.section_id || sIdx}
                  className="rounded-xl border border-gray-200 overflow-hidden shadow-sm bg-white"
                >
                  {/* Section Header */}
                  <div
                    className={`px-4 py-2.5 border-b flex items-center justify-between ${
                      secFailed ? "bg-rose-50/70 border-rose-200" : "bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-gray-800 text-xs">{sec.name}</h4>
                      {sec.fixed_time === 1 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          Fixed Time ({sec.max_allowed_minutes} Mins)
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        secFailed
                          ? "bg-rose-100 text-rose-800 border border-rose-300"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      }`}
                    >
                      {secFailed ? "Action Required" : "Satisfied"}
                    </span>
                  </div>

                  {/* Rules Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-100/80 text-gray-600 uppercase tracking-wider font-semibold border-b text-[11px]">
                          <th className="px-4 py-2">Category</th>
                          <th className="px-4 py-2">Question Type</th>
                          <th className="px-4 py-2">Difficulty Status</th>
                          <th className="px-4 py-2 text-center">Required</th>
                          <th className="px-4 py-2 text-center">Available</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(sec.rules || []).map((rule, rIdx) => {
                          const failed = !rule.is_satisfied;
                          return (
                            <tr
                              key={rule.rule_id || rIdx}
                              className={
                                failed
                                  ? "bg-rose-50/95 text-rose-950 font-medium"
                                  : "hover:bg-gray-50/60 text-gray-800"
                              }
                            >
                              <td className="px-4 py-2.5 font-semibold">
                                {rule.category_name}
                              </td>
                              <td className="px-4 py-2.5">{rule.question_type_name}</td>
                              <td className="px-4 py-2.5">
                                {rule.difficulty_status_name}
                              </td>
                              <td className="px-4 py-2.5 text-center font-bold">
                                {rule.required_count}
                              </td>
                              <td
                                className={`px-4 py-2.5 text-center font-bold ${
                                  failed ? "text-rose-700 underline" : "text-emerald-700"
                                }`}
                              >
                                {rule.available_count}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-gray-200 bg-gray-50/80">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors shadow-sm"
          >
            Close
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}
