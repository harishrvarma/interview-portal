import { useState, useCallback } from "react";
import { callApi } from "@/lib/api";

export function useAssessmentCandidateMapping() {
  const [candidateGrid, setCandidateGrid] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyUnmapped, setShowOnlyUnmapped] = useState(false);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [layerFlashMessage, setLayerFlashMessage] = useState(null);

  const showLayerFlash = useCallback((type, message) => {
    setLayerFlashMessage({ type, message, timestamp: Date.now() });
  }, []);

  const clearLayerFlash = useCallback(() => {
    setLayerFlashMessage(null);
  }, []);

  const resetMappingState = useCallback(() => {
    setCandidateGrid([]);
    setSearchQuery("");
    setShowOnlyUnmapped(false);
    setSelectedCandidateIds([]);
    setHasSearched(false);
    setLayerFlashMessage(null);
  }, []);

  const fetchCandidateGrid = useCallback(async (assessmentId, search = "", filterMode = 0) => {
    if (!assessmentId) return;
    try {
      setLoading(true);
      setHasSearched(true);
      const query = encodeURIComponent(search.trim());
      const res = await callApi(`/assessments/${assessmentId}/search-candidates?search=${query}&show_only_unmapped=${filterMode}`);
      setCandidateGrid(res.data || []);
      return res.data;
    } catch (err) {
      showLayerFlash("error", err?.message || "Failed to fetch candidate search results.");
    } finally {
      setLoading(false);
    }
  }, [showLayerFlash]);

  const validateMapCandidate = useCallback((candidateIds) => {
    if (!candidateIds || (Array.isArray(candidateIds) && candidateIds.length === 0)) {
      return "Please select at least one candidate to map.";
    }
    return null;
  }, []);

  const mapCandidate = useCallback(async (assessmentId, candidateIds, search = "", filterMode = 0) => {
    const errorMsg = validateMapCandidate(candidateIds);
    if (errorMsg) {
      showLayerFlash("error", errorMsg);
      return false;
    }

    const idsList = Array.isArray(candidateIds) ? candidateIds.map(Number) : [Number(candidateIds)];

    try {
      setLoading(true);
      const res = await callApi(`/assessments/${assessmentId}/candidates/map`, {
        method: "POST",
        body: JSON.stringify({ candidate_ids: idsList })
      });
      if (res.success) {
        showLayerFlash("success", res.message || "Candidate(s) mapped successfully!");
        setSelectedCandidateIds([]);
        await fetchCandidateGrid(assessmentId, search, filterMode);
        return true;
      } else {
        showLayerFlash("error", res.message || "Failed to map candidate(s).");
        return false;
      }
    } catch (err) {
      showLayerFlash("error", err?.message || "Failed to map candidate(s).");
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCandidateGrid, showLayerFlash, validateMapCandidate]);

  const unmapCandidateBulk = useCallback(async (assessmentId, mappingsToUnmap, search = "", filterMode = 0) => {
    if (!mappingsToUnmap || mappingsToUnmap.length === 0) {
      showLayerFlash("error", "No mapped candidates selected to unmap.");
      return false;
    }

    try {
      setLoading(true);
      for (const assessmentCandidateId of mappingsToUnmap) {
        await callApi(`/assessments/${assessmentId}/candidates/${assessmentCandidateId}`, {
          method: "DELETE"
        });
      }
      showLayerFlash("success", "Candidate(s) unmapped successfully!");
      setSelectedCandidateIds([]);
      await fetchCandidateGrid(assessmentId, search, filterMode);
      return true;
    } catch (err) {
      showLayerFlash("error", err?.message || "Failed to unmap candidate(s).");
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCandidateGrid, showLayerFlash]);

  const toggleCandidateSelection = useCallback((candidateId) => {
    const numId = Number(candidateId);
    setSelectedCandidateIds(prev =>
      prev.includes(numId) ? prev.filter(id => id !== numId) : [...prev, numId]
    );
  }, []);

  const toggleSelectAll = useCallback((candidates = []) => {
    const allIds = candidates.map(c => Number(c.candidate_id));
    setSelectedCandidateIds(prev => {
      const allSelected = allIds.every(id => prev.includes(id));
      if (allSelected) {
        return prev.filter(id => !allIds.includes(id));
      } else {
        return Array.from(new Set([...prev, ...allIds]));
      }
    });
  }, []);

  return {
    candidateGrid,
    searchQuery,
    setSearchQuery,
    showOnlyUnmapped,
    setShowOnlyUnmapped,
    selectedCandidateIds,
    setSelectedCandidateIds,
    hasSearched,
    loading,
    layerFlashMessage,
    clearLayerFlash,
    showLayerFlash,
    resetMappingState,
    fetchCandidateGrid,
    validateMapCandidate,
    mapCandidate,
    unmapCandidateBulk,
    toggleCandidateSelection,
    toggleSelectAll
  };
}
