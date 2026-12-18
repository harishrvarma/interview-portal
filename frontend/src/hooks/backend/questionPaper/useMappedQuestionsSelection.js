import { useState, useCallback } from "react";

export function useMappedQuestionsSelection() {
  const [selectedMappedQuestions, setSelectedMappedQuestions] = useState({});

  const handleMappedCheckboxToggle = useCallback((qId) => {
    setSelectedMappedQuestions((prev) => {
      const next = { ...prev };
      if (next[qId]) {
        delete next[qId];
      } else {
        next[qId] = true;
      }
      return next;
    });
  }, []);

  const handleMappedSelectAll = useCallback((checked, activeSection) => {
    if (checked && activeSection) {
      const next = {};
      (activeSection.questions || []).forEach((q) => {
        if (q.has_answers !== 1) {
          next[q.question_id] = true;
        }
      });
      setSelectedMappedQuestions(next);
    } else {
      setSelectedMappedQuestions({});
    }
  }, []);

  const removeSelectedMappedQuestions = useCallback((activeSection, activeSectionIndex, paperSections, setPaperSections, showFlash) => {
    if (!activeSection) return;

    const hasAnsweredQuestions = (activeSection.questions || []).some(
      (q) => selectedMappedQuestions[q.question_id] && q.has_answers === 1
    );

    if (hasAnsweredQuestions) {
      if (showFlash) {
        showFlash("error", "Cannot remove one or more selected questions because candidates have already answered them.");
      }
      return;
    }

    const updated = [...paperSections];
    updated[activeSectionIndex].questions = (activeSection.questions || []).filter(
      (q) => !selectedMappedQuestions[q.question_id]
    );
    setPaperSections(updated);
    setSelectedMappedQuestions({});
  }, [selectedMappedQuestions]);

  const clearSelection = useCallback(() => {
    setSelectedMappedQuestions({});
  }, []);

  return {
    selectedMappedQuestions,
    handleMappedCheckboxToggle,
    handleMappedSelectAll,
    removeSelectedMappedQuestions,
    clearSelection
  };
}
