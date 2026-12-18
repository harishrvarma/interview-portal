import { useState, useEffect } from "react";
import Layer from "@/components/backend/core/Layer";
import Button from "@/components/backend/core/Button";
import Icon from "@/components/backend/core/Icon";
import Alert from "@/components/backend/core/Alert";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/backend/core/grid/Table";
import { UserPlus, UserMinus, Search, Check, Mail, Phone, Users } from "lucide-react";
import { useAssessmentCandidateMapping } from "@/hooks/backend/assessment/candidate";
import { encryptValue } from "@/utils/crypto";

export default function CandidateMappingLayer({ assessmentRecord, onClose, onSaveSuccess }) {
  if (!assessmentRecord) return null;

  const assessmentEncryptedId = encryptValue(String(assessmentRecord.assessment_id));
  const {
    candidateGrid,
    searchQuery,
    setSearchQuery,
    showOnlyUnmapped,
    setShowOnlyUnmapped,
    selectedCandidateIds,
    hasSearched,
    loading,
    layerFlashMessage,
    clearLayerFlash,
    resetMappingState,
    fetchCandidateGrid,
    mapCandidate,
    unmapCandidateBulk,
    toggleCandidateSelection,
    toggleSelectAll
  } = useAssessmentCandidateMapping();

  const [isMappedAny, setIsMappedAny] = useState(false);

  useEffect(() => {
    if (assessmentRecord) {
      resetMappingState();
      setIsMappedAny(false);
      fetchCandidateGrid(assessmentEncryptedId, "", 2);
    }
  }, [assessmentRecord, resetMappingState, fetchCandidateGrid, assessmentEncryptedId]);

  const handleClose = () => {
    if (isMappedAny && onSaveSuccess) {
      onSaveSuccess();
    }
    setIsMappedAny(false);
    onClose();
  };

  const handleSearch = () => {
    const mode = showOnlyUnmapped ? 1 : 0;
    fetchCandidateGrid(assessmentEncryptedId, searchQuery, mode);
  };

  const handleUnmappedChange = (e) => {
    const val = e.target.checked;
    setShowOnlyUnmapped(val);
    const mode = val ? 1 : 0;
    fetchCandidateGrid(assessmentEncryptedId, searchQuery, mode);
  };

  const selectedCandidates = candidateGrid.filter(c => selectedCandidateIds.includes(c.candidate_id));
  const selectedUnmappedIds = selectedCandidates.filter(c => !c.is_mapped).map(c => c.candidate_id);
  const selectedMappedRecordIds = selectedCandidates.filter(c => c.is_mapped).map(c => c.assessment_candidate_id).filter(Boolean);

  const isMapEnabled = selectedUnmappedIds.length > 0;
  const isUnmapEnabled = selectedMappedRecordIds.length > 0;

  const handleMap = async () => {
    if (selectedUnmappedIds.length === 0) return;
    const mode = showOnlyUnmapped ? 1 : 0;
    const success = await mapCandidate(assessmentEncryptedId, selectedUnmappedIds, searchQuery, mode);
    if (success) {
      setIsMappedAny(true);
    }
  };

  const handleUnmap = async () => {
    if (selectedMappedRecordIds.length === 0) return;
    const hasAssignedPapers = selectedCandidates.some(c => c.is_mapped && (c.assigned_papers || 0) > 0);
    if (hasAssignedPapers) {
      const confirmUnmap = window.confirm(
        "Some of the selected candidates have papers assigned to them. Unmapping them will also delete their assigned papers, results, and other related records. Are you sure you want to proceed?"
      );
      if (!confirmUnmap) return;
    }
    const mode = showOnlyUnmapped ? 1 : 0;
    const success = await unmapCandidateBulk(assessmentEncryptedId, selectedMappedRecordIds, searchQuery, mode);
    if (success) {
      setIsMappedAny(true);
    }
  };

  const isAllSelected = candidateGrid.length > 0 && candidateGrid.every(c => selectedCandidateIds.includes(c.candidate_id));

  return (
    <Layer
      open={Boolean(assessmentRecord)}
      onClose={handleClose}
      title={`Map Candidates — ${assessmentRecord.title || 'Drive'}`}
      widthClass="max-w-3xl"
      scrollable={false}
      loading={loading}
    >
      <div className="flex flex-col h-full min-h-0 justify-between py-2 space-y-4">
        <div className="space-y-4 flex-1 min-h-0 flex flex-col">
          {/* Layer Flash Alert */}
          {layerFlashMessage && (
            <Alert
              key={layerFlashMessage.timestamp}
              type={layerFlashMessage.type}
              message={layerFlashMessage.message}
              onClose={clearLayerFlash}
            />
          )}

          {/* Top Controls & Search Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm flex-shrink-0">
            <div className="flex-1 min-w-[240px] relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                placeholder="Search by name, email, or mobile..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
              />
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showOnlyUnmapped}
                onChange={handleUnmappedChange}
                className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
              />
              <span>Unmapped Participants</span>
            </label>

            <Button
              variant="primary"
              size="md"
              onClick={handleSearch}
            >
              Search
            </Button>
          </div>

          {/* Candidate Results Grid - Stretches to fill remaining layer height */}
          <div className="flex-1 min-h-0 flex flex-col">
            {!hasSearched ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 bg-slate-50/50 border border-dashed border-gray-200 rounded-xl space-y-2">
                <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Icon icon={Users} className="h-6 w-6" />
                </div>
                <p className="text-sm text-slate-600 font-medium">
                  Search for candidates by name, email, or mobile to map them.
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm flex flex-col">
                {candidateGrid.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-12 bg-gray-50/50">
                    <p className="text-sm text-gray-500 font-medium">
                      No candidates found matching your criteria.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <Table className="table-auto border-0">
                      <TableHeader className="bg-slate-50 text-slate-700 font-semibold text-xs border-b border-gray-200 sticky top-0 z-10">
                        <TableRow className="hover:bg-slate-50">
                          <TableCell isHeader className="w-12 text-center py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={isAllSelected}
                              onChange={() => toggleSelectAll(candidateGrid)}
                              disabled={candidateGrid.length === 0}
                              className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                            />
                          </TableCell>
                          <TableCell isHeader className="py-2.5 px-3">Name</TableCell>
                          <TableCell isHeader className="py-2.5 px-3">Email</TableCell>
                          <TableCell isHeader className="py-2.5 px-3">Mobile</TableCell>
                          <TableCell isHeader className="py-2.5 px-3 text-center">Assigned Papers</TableCell>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {candidateGrid.map((c) => {
                          const isSelected = selectedCandidateIds.includes(c.candidate_id);
                          return (
                            <TableRow
                              key={c.candidate_id}
                              className={`transition-colors ${c.is_mapped
                                  ? "bg-emerald-50/80 hover:bg-emerald-100/60 text-slate-800"
                                  : isSelected
                                    ? "bg-orange-50/60 hover:bg-orange-100/60 text-slate-800"
                                    : "hover:bg-slate-50 text-slate-800"
                                }`}
                            >
                              <TableCell className="py-2.5 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleCandidateSelection(c.candidate_id)}
                                  className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                                />
                              </TableCell>
                              <TableCell className="py-2.5 px-3 font-medium text-slate-900">
                                <span>{c.name}</span>
                              </TableCell>
                              <TableCell className="py-2.5 px-3 text-slate-600">
                                <div className="flex items-center gap-1.5">
                                  <Icon icon={Mail} className="h-3.5 w-3.5 text-slate-400" />
                                  <span>{c.email}</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-2.5 px-3 text-slate-600">
                                <div className="flex items-center gap-1.5">
                                  <Icon icon={Phone} className="h-3.5 w-3.5 text-slate-400" />
                                  <span>{c.mobile_number}</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-2.5 px-3 text-center font-medium text-slate-700">
                                <span>{c.assigned_papers ?? 0}</span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action Buttons - Sticky at bottom left */}
        <div className="pt-3 border-t border-gray-200 flex items-center justify-start gap-3 flex-shrink-0 mt-auto bg-white z-10">
          <Button
            variant="primary"
            size="md"
            onClick={handleMap}
            disabled={loading || !isMapEnabled}
            className="flex items-center gap-2"
          >
            <Icon icon={UserPlus} className="h-4 w-4" />
            <span>Map Candidates ({selectedUnmappedIds.length})</span>
          </Button>
          <Button
            variant="danger"
            size="md"
            onClick={handleUnmap}
            disabled={loading || !isUnmapEnabled}
            className="flex items-center gap-2"
          >
            <Icon icon={UserMinus} className="h-4 w-4" />
            <span>Unmap Candidates ({selectedMappedRecordIds.length})</span>
          </Button>
          <Button variant="secondary" size="md" onClick={handleClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Layer>
  );
}
