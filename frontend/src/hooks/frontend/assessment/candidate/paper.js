import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { connectSocket, disconnectSocket } from '@/lib/socket';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

const parseTimeStringToSeconds = (timeStr) => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  return (parseInt(parts[0], 10) || 0) * 3600 + (parseInt(parts[1], 10) || 0) * 60 + (parseInt(parts[2], 10) || 0);
};

export function useCandidateExam(urlKey, onValidationError, isViewMode = false) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [paper, setPaper] = useState(null);
  const [sections, setSections] = useState([]);
  const [answers, setAnswers] = useState({});
  const [completedSections, setCompletedSections] = useState([]); // array of completed section IDs
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState(null);
  const [sectionStatuses, setSectionStatuses] = useState({});
  const [timeLeft, setTimeLeft] = useState(0); // Total exam time left in seconds
  const [sectionTimeLeft, setSectionTimeLeft] = useState(null); // Active section time left in seconds
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [validationWarning, setValidationWarning] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [unsavedAnswers, setUnsavedAnswers] = useState({});
  const [sectionTimedOutHandled, setSectionTimedOutHandled] = useState([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [activeSectionViewOnly, setActiveSectionViewOnly] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState(null);
  const lastLoadedSectionIdRef = useRef(null);
  const localLastActivityRef = useRef(Date.now());
  const pendingQuestionIdxRef = useRef(null);

  // Set current question index based on last_paper_question_id when activeSectionId changes
  useEffect(() => {
    if (activeSectionId) {
      const activeSec = sections.find(s => s.paper_section_id === activeSectionId);
      if (activeSec && activeSec.questions && activeSec.questions.length > 0) {
        if (lastLoadedSectionIdRef.current !== activeSectionId) {
          setSectionTimeLeft(null);
          lastLoadedSectionIdRef.current = activeSectionId;

          if (pendingQuestionIdxRef.current !== null && pendingQuestionIdxRef.current !== undefined) {
            setCurrentQuestionIdx(pendingQuestionIdxRef.current);
            pendingQuestionIdxRef.current = null;
            return;
          }

          const lastQId = sectionStatuses[activeSectionId]?.last_paper_question_id;
          if (lastQId) {
            const qIdx = activeSec.questions.findIndex(q => q.paper_question_id === lastQId);
            if (qIdx !== -1) {
              setCurrentQuestionIdx(qIdx);
              return;
            }
          }
          setCurrentQuestionIdx(0);
        }
      }
    } else {
      lastLoadedSectionIdRef.current = null;
    }
  }, [activeSectionId, sections, sectionStatuses]);

  // Redirect to home only if the exam has been submitted already (skip in view mode)
  useEffect(() => {
    if (paper && !isViewMode) {
      const submittedAt = paper.candidate_paper?.submitted_at;
      if (submittedAt) {
        navigate('/home', { state: { error: 'You have already submitted this exam paper.' } });
      }
    }
  }, [paper, navigate, isViewMode]);

  // Keep references to state values to avoid stale closures in timers
  const stateRef = useRef({
    sections: [],
    activeSectionIdx: 0,
    answers: {},
    urlKey,
    timeLeft: 0,
    sectionTimeLeft: null,
    paper: null,
    completedSections: [],
    unsavedAnswers: {},
    sectionTimedOutHandled: [],
    activeSectionId: null,
    sectionStatuses: {}
  });

  const isSubmittingRef = useRef(false);

  useEffect(() => {
    stateRef.current = {
      sections,
      activeSectionIdx,
      answers,
      urlKey,
      timeLeft,
      sectionTimeLeft,
      paper,
      completedSections,
      unsavedAnswers,
      sectionTimedOutHandled,
      activeSectionId,
      sectionStatuses
    };
  }, [sections, activeSectionIdx, answers, urlKey, timeLeft, sectionTimeLeft, paper, completedSections, unsavedAnswers, sectionTimedOutHandled, activeSectionId, sectionStatuses]);

  // Load exam data on mount
  useEffect(() => {
    if (urlKey) {
      fetchExamDetails();
    }
  }, [urlKey]);

  // Accurate Clock-based ticking effect
  useEffect(() => {
    if (!paper || isViewMode) return;
    if (paper.candidate_paper?.can_modify_answers === false || paper.candidate_paper?.can_modify_answers === 0) {
      return;
    }

    const interval = setInterval(() => {
      const currentRef = stateRef.current;
      const nowMs = Date.now();

      // 1. Calculate absolute total exam time left directly from question_paper duration_minutes
      const totalAllowedMinutes = currentRef.paper.question_paper.duration_minutes || 60;
      const totalAllowedSeconds = totalAllowedMinutes * 60;

      const startedAtStr = currentRef.paper.candidate_paper.started_at;
      const lastActivityAtStr = currentRef.paper.candidate_paper.last_activity_at;
      const examStartAt = currentRef.paper.assessment_paper.exam_start_at;
      const examEndAt = currentRef.paper.assessment_paper.exam_end_at;

      let totalSecLeft = 0;

      if (startedAtStr && lastActivityAtStr) {
        const startMs = new Date(startedAtStr).getTime();
        const lastActivityMs = new Date(lastActivityAtStr).getTime();

        const durationMs = totalAllowedMinutes * 60 * 1000;
        const totalLimitMs = startMs + durationMs;
        const endLimitMs = examEndAt ? new Date(examEndAt).getTime() : null;
        const finalTotalLimitMs = (endLimitMs && !isNaN(endLimitMs)) ? Math.min(totalLimitMs, endLimitMs) : totalLimitMs;

        const maxAllowedSecs = Math.max(0, Math.floor((finalTotalLimitMs - startMs) / 1000));
        const elapsedOnServer = Math.max(0, Math.floor((lastActivityMs - startMs) / 1000));
        const elapsedSinceLastActivity = Math.max(0, Math.floor((nowMs - localLastActivityRef.current) / 1000));

        totalSecLeft = Math.max(0, maxAllowedSecs - (elapsedOnServer + elapsedSinceLastActivity));
      } else if (startedAtStr) {
        const startMs = new Date(startedAtStr).getTime();
        const durationMs = totalAllowedMinutes * 60 * 1000;
        const totalLimitMs = startMs + durationMs;
        const endLimitMs = examEndAt ? new Date(examEndAt).getTime() : null;
        const finalTotalLimitMs = (endLimitMs && !isNaN(endLimitMs)) ? Math.min(totalLimitMs, endLimitMs) : totalLimitMs;

        totalSecLeft = Math.max(0, Math.floor((finalTotalLimitMs - nowMs) / 1000));
      } else {
        const endLimitMs = examEndAt ? new Date(examEndAt).getTime() : null;
        const diffSeconds = endLimitMs ? Math.floor((endLimitMs - nowMs) / 1000) : totalAllowedSeconds;
        totalSecLeft = Math.max(0, Math.min(totalAllowedSeconds, diffSeconds));
      }

      setTimeLeft(totalSecLeft);

      if (totalSecLeft <= 0) {
        clearInterval(interval);
        handleAutoSubmit();
        return;
      }

      // 2. Calculate current section timer if activeSec has fixed_time === 1 and max_allowed_minutes
      const activeSec = currentRef.activeSectionId
        ? currentRef.sections.find(s => s.paper_section_id === currentRef.activeSectionId)
        : null;
      if (activeSec && activeSec.fixed_time === 1 && activeSec.max_allowed_minutes) {
        const status = currentRef.sectionStatuses[activeSec.paper_section_id] || {};
        const spentOnServer = Number(status.time_consumed_seconds) || 0;
        const localElapsed = status.current_time ? Math.max(0, Math.floor((nowMs - localLastActivityRef.current) / 1000)) : 0;
        const totalSpent = spentOnServer + localElapsed;

        const maxSecs = activeSec.max_allowed_minutes * 60;
        const secSecLeft = Math.max(0, maxSecs - totalSpent);

        setSectionTimeLeft(secSecLeft);

        if (secSecLeft <= 0) {
          // Section timer expired! Auto-advance to next section if not already completed
          if (!currentRef.completedSections.includes(activeSec.paper_section_id) && !currentRef.submitSuccess) {
            if (!currentRef.sectionTimedOutHandled?.includes(activeSec.paper_section_id)) {
              handleSectionTimeout();
            }
          }
        }
      } else {
        setSectionTimeLeft(null);
      }

    }, 1000);

    return () => clearInterval(interval);
    // Only restart on paper load — stateRef handles all live data reads inside the callback
  }, [paper]);

  const handleHeartbeatResponse = useCallback((data) => {
    const { active_section, candidate_paper, time_left_seconds, duration_minutes, exam_end_at } = data;

    localLastActivityRef.current = Date.now();

    if (time_left_seconds !== undefined && time_left_seconds !== null) {
      setTimeLeft(time_left_seconds);
    }

    if (candidate_paper) {
      setPaper(prev => {
        if (!prev) return prev;
        const updatedPaper = {
          ...prev,
          candidate_paper: {
            ...prev.candidate_paper,
            started_at: candidate_paper.started_at,
            last_activity_at: candidate_paper.last_activity_at
          },
          question_paper: {
            ...prev.question_paper,
            duration_minutes: duration_minutes !== undefined && duration_minutes !== null
              ? duration_minutes
              : prev.question_paper.duration_minutes
          },
          assessment_paper: {
            ...prev.assessment_paper,
            exam_end_at: exam_end_at !== undefined
              ? exam_end_at
              : prev.assessment_paper.exam_end_at
          }
        };
        stateRef.current.paper = updatedPaper;
        return updatedPaper;
      });
    }

    if (active_section) {
      setSectionStatuses(prev => {
        const updated = {
          ...prev,
          [active_section.section_id]: {
            ...prev[active_section.section_id],
            time_consumed_seconds: active_section.time_consumed_seconds,
            current_time: active_section.current_time
          }
        };
        stateRef.current.sectionStatuses = updated;
        return updated;
      });
    }
  }, []);

  const triggerHttpHeartbeat = useCallback(async () => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/heartbeat`,
        {},
        { withCredentials: true }
      );
      if (response.data?.success && response.data?.data) {
        handleHeartbeatResponse(response.data.data);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Heartbeat HTTP fallback failed:', err);
    }
  }, [urlKey, navigate, handleHeartbeatResponse]);

  // Establish socket connection
  useEffect(() => {
    if (!paper || !urlKey) return;
    if (paper.candidate_paper?.can_modify_answers === false || paper.candidate_paper?.can_modify_answers === 0) {
      return;
    }

    const socket = connectSocket('candidate');

    const handleConnect = () => {
      console.log('[Socket] Socket connected, emitting join_exam...');
      socket.emit('join_exam', { url_key: urlKey }, (res) => {
        if (res && res.success) {
          console.log('[Socket] Joined exam room successfully.');
        } else {
          console.warn('[Socket] Failed to join exam room:', res?.message);
        }
      });
    };

    socket.on('connect', handleConnect);
    if (socket.connected) {
      handleConnect();
    }

    const handleTimeExtended = (data) => {
      const { extra_time_minutes, duration_minutes, exam_end_at } = data;
      if (extra_time_minutes !== undefined && stateRef.current.paper) {
        setPaper(prev => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            assessment_paper: {
              ...prev.assessment_paper,
              exam_end_at: exam_end_at !== undefined ? exam_end_at : prev.assessment_paper?.exam_end_at
            },
            question_paper: {
              ...prev.question_paper,
              duration_minutes: duration_minutes !== undefined ? duration_minutes : prev.question_paper?.duration_minutes
            },
            candidate_paper: {
              ...prev.candidate_paper,
              extra_time_minutes: extra_time_minutes
            }
          };
          stateRef.current.paper = updated;
          return updated;
        });

        // Also immediately update setTimeLeft display if they have started
        const paperObj = stateRef.current.paper;
        const startedAtStr = paperObj.candidate_paper?.started_at;
        if (startedAtStr) {
          const startMs = new Date(startedAtStr).getTime();
          const nowMs = Date.now();
          const lastActivityMs = paperObj.candidate_paper?.last_activity_at
            ? new Date(paperObj.candidate_paper.last_activity_at).getTime()
            : null;

          const totalAllowedMinutes = duration_minutes !== undefined ? duration_minutes : (paperObj.question_paper?.duration_minutes || 60);
          const finalEndMs = exam_end_at ? new Date(exam_end_at).getTime() : (startMs + totalAllowedMinutes * 60 * 1000);

          let newTimeLeft;
          if (lastActivityMs) {
            const maxAllowedSecs = Math.max(0, Math.floor((finalEndMs - startMs) / 1000));
            const elapsedOnServer = Math.max(0, Math.floor((lastActivityMs - startMs) / 1000));
            const elapsedSinceLastActivity = Math.max(0, Math.floor((nowMs - localLastActivityRef.current) / 1000));
            newTimeLeft = Math.max(0, maxAllowedSecs - (elapsedOnServer + elapsedSinceLastActivity));
          } else {
            newTimeLeft = Math.max(0, Math.floor((finalEndMs - nowMs) / 1000));
          }
          setTimeLeft(newTimeLeft);
        }

        console.log(`[Socket] Time extended by admin: +${extra_time_minutes} total mins (duration: ${duration_minutes} mins, ceiling: ${exam_end_at})`);
      }
    };

    socket.on('time_extended', handleTimeExtended);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('time_extended', handleTimeExtended);
      disconnectSocket();
    };
  }, [paper, urlKey]);

  // Heartbeat ticking effect — calls every 15 seconds silently
  useEffect(() => {
    if (!paper || isViewMode) return;
    if (paper.candidate_paper?.can_modify_answers === false || paper.candidate_paper?.can_modify_answers === 0) {
      return;
    }

    const heartbeatInterval = setInterval(async () => {
      const currentRef = stateRef.current;
      if (currentRef.timeLeft <= 20) {
        return; // do not call heartbeat api
      }
      if (currentRef.paper) {
        const socket = connectSocket('candidate');
        if (socket.connected) {
          socket.emit('heartbeat', {}, (response) => {
            if (response && response.success) {
              handleHeartbeatResponse(response.data || response);
            } else {
              console.warn('[Socket] Heartbeat event rejected by server, falling back to HTTP');
              triggerHttpHeartbeat();
            }
          });
        } else {
          triggerHttpHeartbeat();
        }
      }
    }, 15000);

    return () => clearInterval(heartbeatInterval);
  }, [paper, handleHeartbeatResponse, triggerHttpHeartbeat]);

  // Prevent accidental refresh / back / close if there are unsaved changes
  useEffect(() => {
    if (isViewMode) return;
    const handleBeforeUnload = (e) => {
      const currentRef = stateRef.current;
      const allSecs = currentRef.sections;
      let hasUnsaved = false;

      if (allSecs && allSecs.length > 0) {
        hasUnsaved = allSecs.some((sec) =>
          (sec.questions || []).some((q) => {
            const live = currentRef.unsavedAnswers[q.paper_question_id];
            const saved = currentRef.answers[q.paper_question_id] || { answer_json: null, answer_text: null };

            const liveText = live?.answer_text || '';
            const savedText = saved?.answer_text || '';
            if (liveText !== savedText) return true;

            const liveJsonStr = JSON.stringify(live?.answer_json || null);
            const savedJsonStr = JSON.stringify(saved?.answer_json || null);
            if (liveJsonStr !== savedJsonStr) return true;

            return false;
          })
        );
      }

      if (hasUnsaved) {
        e.preventDefault();
        e.returnValue = ''; // Standard way to prompt browser close confirmation
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Backup unsavedAnswers to localStorage
  useEffect(() => {
    if (isViewMode) return;
    if (!paper?.candidate_paper?.candidate_paper_id) return;
    if (Object.keys(unsavedAnswers).length === 0) return; // Don't write/wipe draft on initial load before merge
    const candidatePaperId = paper.candidate_paper.candidate_paper_id;
    localStorage.setItem(`draft_answers_${candidatePaperId}`, JSON.stringify(unsavedAnswers));
  }, [unsavedAnswers, paper]);

  const fetchExamDetails = async () => {
    setLoading(true);
    let shouldClearLoading = true;
    try {
      const response = await axios.get(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}`,
        { withCredentials: true }
      );

      if (response.data?.success) {
        const {
          assessment_paper,
          question_paper,
          candidate_paper,
          sections: fetchedSections,
          answers: fetchedAnswers,
          section_statuses: fetchedSectionStatuses,
          compiler_settings
        } = response.data.data;

        const candidatePaperId = candidate_paper.candidate_paper_id;

        // If the attempt has just started or was reset (started_at is less than 10 seconds ago),
        // clear any stale localStorage keys for this candidate paper.
        const startMs = new Date(candidate_paper.started_at).getTime();
        const nowMs = Date.now();
        if (Math.abs(nowMs - startMs) < 10000) {
          localStorage.removeItem(`completed_secs_${candidatePaperId}`);
          localStorage.removeItem(`draft_answers_${candidatePaperId}`);
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(`sec_start_${candidatePaperId}_`)) {
              localStorage.removeItem(key);
              i--;
            }
          }
        }

        // Determine completed sections from database status
        const completedFromDb = [];
        Object.keys(fetchedSectionStatuses || {}).forEach(secId => {
          const s = fetchedSectionStatuses[secId];
          if (s.is_blocked === 1 || s.is_blocked === true) {
            completedFromDb.push(Number(secId));
          }
        });
        setCompletedSections(completedFromDb);

        const sortedSecs = (fetchedSections || []).map(sec => ({
          ...sec,
          questions: (sec.questions || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0))
        }));
        setPaper({
          assessment_paper,
          question_paper,
          candidate_paper,
          compiler_settings
        });
        setSections(sortedSecs);
        setAnswers(fetchedAnswers || {});
        setSectionStatuses(fetchedSectionStatuses || {});
        localLastActivityRef.current = Date.now();

        // Auto-resume logic: find section with non-null current_time, or latest updated_at
        let resumeSecId = null;
        if (fetchedSectionStatuses) {
          const activeSecIdStr = Object.keys(fetchedSectionStatuses).find(secId => {
            const status = fetchedSectionStatuses[secId];
            return status && status.current_time !== null;
          });
          if (activeSecIdStr) {
            resumeSecId = Number(activeSecIdStr);
          } else {
            let latestTime = 0;
            Object.keys(fetchedSectionStatuses).forEach(secId => {
              const status = fetchedSectionStatuses[secId];
              if (status && status.updated_at) {
                const t = new Date(status.updated_at).getTime();
                if (t > latestTime) {
                  latestTime = t;
                  resumeSecId = Number(secId);
                }
              }
            });
          }
        }

        if (resumeSecId) {
          const idx = sortedSecs.findIndex(s => s.paper_section_id === resumeSecId);
          if (idx !== -1) {
            setActiveSectionIdx(idx);
            stateRef.current.activeSectionIdx = idx;
          }
          setActiveSectionId(resumeSecId);
          stateRef.current.activeSectionId = resumeSecId;

          const activeSec = sortedSecs.find(s => s.paper_section_id === resumeSecId);

          if (activeSec && activeSec.questions && activeSec.questions.length > 0) {
            const lastQId = fetchedSectionStatuses[resumeSecId]?.last_paper_question_id;
            if (lastQId) {
              const qIdx = activeSec.questions.findIndex(q => q.paper_question_id === lastQId);
              if (qIdx !== -1) {
                setCurrentQuestionIdx(qIdx);
              } else {
                setCurrentQuestionIdx(0);
              }
            } else {
              setCurrentQuestionIdx(0);
            }
          } else {
            setCurrentQuestionIdx(0);
          }

          const isCompleted = completedFromDb.includes(resumeSecId) || fetchedSectionStatuses[resumeSecId]?.is_blocked === 1;
          const isTimed = activeSec && activeSec.fixed_time === 1;
          setActiveSectionViewOnly(isCompleted && isTimed);
        } else {
          // Candidate is starting for the first time: auto select 1st section and 1st question
          if (sortedSecs && sortedSecs.length > 0) {
            const firstSecId = sortedSecs[0].paper_section_id;
            shouldClearLoading = false; // let startSection handle clearing the loading state!
            startSection(firstSecId, 0, false);
          }
        }
      } else {
        const errMsg = response.data?.message || 'Failed to load exam details.';
        setValidationError(errMsg);
        onValidationError?.(errMsg);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Failed to load exam.';
      setValidationError(msg);
      onValidationError?.(msg);
    } finally {
      if (shouldClearLoading) {
        setLoading(false);
      }
    }
  };

  const fetchExamDetailsSilent = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}`,
        { withCredentials: true }
      );

      if (response.data?.success) {
        const {
          sections: fetchedSections,
          answers: fetchedAnswers,
          section_statuses: fetchedSectionStatuses
        } = response.data.data;

        // Determine completed sections from database status
        const completedFromDb = [];
        Object.keys(fetchedSectionStatuses || {}).forEach(secId => {
          const s = fetchedSectionStatuses[secId];
          if (s.is_blocked === 1 || s.is_blocked === true) {
            completedFromDb.push(Number(secId));
          }
        });
        setCompletedSections(completedFromDb);

        const sortedSecs = (fetchedSections || []).map(sec => ({
          ...sec,
          questions: (sec.questions || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0))
        }));
        setSections(sortedSecs);
        setAnswers(fetchedAnswers || {});
        setSectionStatuses(fetchedSectionStatuses || {});

        // Synchronously update stateRef so the timer interval reads fresh
        // sectionStatuses immediately on the next tick (not after next render)
        stateRef.current.sectionStatuses = fetchedSectionStatuses || {};
        stateRef.current.sections = sortedSecs;
        stateRef.current.completedSections = completedFromDb;
        localLastActivityRef.current = Date.now();
      }
    } catch (err) {
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Failed to silently refresh exam details:', err);
    }
  };

  const startSection = async (sectionId, initialQuestionIdx = null, silent = false) => {
    if (initialQuestionIdx !== null) {
      pendingQuestionIdxRef.current = initialQuestionIdx;
    }
    if (isViewMode) {
      const idx = sections.findIndex(s => s.paper_section_id === Number(sectionId));
      if (idx !== -1) {
        setActiveSectionIdx(idx);
        stateRef.current.activeSectionIdx = idx;
      }
      setCurrentQuestionIdx(initialQuestionIdx !== null ? initialQuestionIdx : 0);
      pendingQuestionIdxRef.current = null;
      lastLoadedSectionIdRef.current = Number(sectionId);
      stateRef.current.activeSectionId = Number(sectionId);
      setActiveSectionViewOnly(true);
      setActiveSectionId(Number(sectionId));
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setValidationWarning('');
    try {
      const response = await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/start-section`,
        { section_id: sectionId },
        { withCredentials: true }
      );

      if (response.data?.success) {
        const isViewOnly = response.data?.data?.is_view_only === true;

        // Fetch fresh exam details — also directly updates stateRef.current synchronously
        await fetchExamDetailsSilent();

        // Find the index of this section to update activeSectionIdx
        const idx = sections.findIndex(s => s.paper_section_id === Number(sectionId));
        if (idx !== -1) {
          setActiveSectionIdx(idx);
          stateRef.current.activeSectionIdx = idx;
        }

        // Calculate and set the correct question index immediately
        let targetQuestionIdx = 0;
        if (initialQuestionIdx !== null) {
          targetQuestionIdx = initialQuestionIdx;
        } else {
          const freshStatuses = stateRef.current.sectionStatuses;
          const lastQId = freshStatuses[sectionId]?.last_paper_question_id;
          if (lastQId) {
            const activeSec = stateRef.current.sections.find(s => s.paper_section_id === Number(sectionId));
            if (activeSec && activeSec.questions) {
              const qIdx = activeSec.questions.findIndex(q => q.paper_question_id === lastQId);
              if (qIdx !== -1) {
                targetQuestionIdx = qIdx;
              }
            }
          }
        }

        setCurrentQuestionIdx(targetQuestionIdx);
        pendingQuestionIdxRef.current = null;
        lastLoadedSectionIdRef.current = Number(sectionId);
        setSectionTimeLeft(null);

        // Synchronously update activeSectionId in stateRef so the timer interval
        // immediately reads the correct section on its next tick (before React re-renders)
        stateRef.current.activeSectionId = Number(sectionId);

        // Set view-only mode based on backend response
        setActiveSectionViewOnly(isViewOnly);

        // Set activeSectionId to transition UI to questions page
        setActiveSectionId(Number(sectionId));
      }
    } catch (err) {
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Failed to start section:', err);
      const msg = err.response?.data?.error?.message || err.response?.data?.message || 'Failed to start section.';
      setValidationWarning(msg);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const submitActiveSection = async (activeSectionInputs) => {
    const activeSec = sections[activeSectionIdx];
    if (!activeSec) return;

    setLoading(true);
    setValidationWarning('');
    try {
      // 1. Save all active section questions
      await saveActiveSectionQuestions(activeSectionInputs);

      // 2. Call backend submit-section API
      const response = await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/submit-section`,
        { section_id: activeSec.paper_section_id },
        { withCredentials: true }
      );

      if (response.data?.success) {
        // Lock section locally
        const nextCompleted = [...completedSections, activeSec.paper_section_id];
        setCompletedSections(nextCompleted);

        const candidatePaperId = paper?.candidate_paper?.candidate_paper_id;
        if (candidatePaperId) {
          localStorage.setItem(`completed_secs_${candidatePaperId}`, JSON.stringify(nextCompleted));
        }

        // Silent refresh to get final answers and statuses
        await fetchExamDetailsSilent();

        // Clear warning and return to sections list
        setValidationWarning('');

        setActiveSectionId(null);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Failed to submit section:', err);
      const msg = err.response?.data?.error?.message || err.response?.data?.message || 'Failed to submit section.';
      setValidationWarning(msg);
    } finally {
      setLoading(false);
    }
  };

  const isSectionEnabled = useCallback((sectionId) => {
    if (!paper || !sections || sections.length === 0) return false;
    return true;
  }, [paper, sections]);

  // Save answer API caller
  const saveAnswerAPI = async (paperQuestionId, answerJson, answerText, submitForcefully = false, visitedVal = null, markAsReviewVal = null) => {
    if (isViewMode) return;
    const live = stateRef.current.unsavedAnswers[paperQuestionId] || {};
    const finalVisited = visitedVal !== null ? visitedVal : (live.visited || 0);
    const finalMarkAsReview = markAsReviewVal !== null ? markAsReviewVal : (live.mark_as_review || 0);

    try {
      await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-answers/save`,
        {
          url_key: urlKey,
          paper_question_id: paperQuestionId,
          answer_json: answerJson,
          answer_text: answerText,
          "submit-forcefully": submitForcefully,
          visited: finalVisited,
          mark_as_review: finalMarkAsReview
        },
        { withCredentials: true }
      );
    } catch (err) {
      if (err.response?.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
      }
      console.error(`Failed to save question ${paperQuestionId}:`, err);
      throw err;
    }
  };

  const saveQuestionAnswer = async (paperQuestionId, answerJson, answerText) => {
    if (isViewMode) return;
    setSaving(true);
    try {
      const live = unsavedAnswers[paperQuestionId] || {};
      const finalVisited = live.visited !== undefined ? live.visited : 1; // saving implies visited
      const finalMarkAsReview = live.mark_as_review || 0;

      let finalAnswerJson = answerJson;
      let question = null;
      for (const sec of sections) {
        const found = (sec.questions || []).find(q => q.paper_question_id === paperQuestionId);
        if (found) {
          question = found;
          break;
        }
      }
      if (question?.type_code === 'CODING' && (!finalAnswerJson || !Array.isArray(finalAnswerJson) || finalAnswerJson.length === 0)) {
        if (question.supported_languages && question.supported_languages.length > 0) {
          finalAnswerJson = [question.supported_languages[0].code];
        }
      }

      await saveAnswerAPI(paperQuestionId, finalAnswerJson, answerText, false, finalVisited, finalMarkAsReview);

      setAnswers((prev) => ({
        ...prev,
        [paperQuestionId]: {
          answer_json: finalAnswerJson,
          answer_text: answerText,
          visited: finalVisited,
          mark_as_review: finalMarkAsReview
        }
      }));
      setUnsavedAnswers((prev) => ({
        ...prev,
        [paperQuestionId]: {
          ...prev[paperQuestionId],
          answer_json: finalAnswerJson,
          answer_text: answerText,
          visited: finalVisited,
          mark_as_review: finalMarkAsReview
        }
      }));
    } finally {
      setSaving(false);
    }
  };

  // Saves unsaved answers for the active section only (section-specific operations)
  const saveActiveSectionQuestions = async (activeSectionInputs) => {
    if (isViewMode) return;
    setSaving(true);
    try {
      const activeSec = sections[activeSectionIdx];
      if (!activeSec) return;

      const promises = activeSec.questions.map(async (q) => {
        const input = activeSectionInputs[q.paper_question_id];
        if (input) {
          let { answer_json, answer_text, visited, mark_as_review } = input;
          if (q.type_code === 'CODING' && (!answer_json || !Array.isArray(answer_json) || answer_json.length === 0)) {
            if (q.supported_languages && q.supported_languages.length > 0) {
              answer_json = [q.supported_languages[0].code];
            }
          }
          await saveAnswerAPI(q.paper_question_id, answer_json, answer_text, false, visited, mark_as_review);
          setAnswers((prev) => ({
            ...prev,
            [q.paper_question_id]: {
              answer_json,
              answer_text,
              visited: visited || 0,
              mark_as_review: mark_as_review || 0
            }
          }));
        }
      });
      await Promise.all(promises);
    } finally {
      setSaving(false);
    }
  };

  // Saves unsaved answers for ALL sections — safe to call from timer callbacks via stateRef
  const saveAllSectionAnswers = async (allInputs, submitForcefully = false) => {
    if (isViewMode) return;
    const allSecs = stateRef.current.sections;
    if (!allSecs || allSecs.length === 0) return;
    setSaving(true);
    try {
      const promises = [];
      allSecs.forEach((sec) => {
        (sec.questions || []).forEach((q) => {
          const input = allInputs[q.paper_question_id];
          if (input) {
            let { answer_json, answer_text, visited, mark_as_review } = input;
            if (q.type_code === 'CODING' && (!answer_json || !Array.isArray(answer_json) || answer_json.length === 0)) {
              if (q.supported_languages && q.supported_languages.length > 0) {
                answer_json = [q.supported_languages[0].code];
              }
            }

            // Only save if the answer is dirty (differs from saved answers in stateRef.current.answers)
            const saved = stateRef.current.answers[q.paper_question_id] || { answer_json: null, answer_text: null, visited: 0, mark_as_review: 0 };
            const liveText = answer_text || '';
            const savedText = saved.answer_text || '';
            const liveJsonStr = JSON.stringify(answer_json || null);
            const savedJsonStr = JSON.stringify(saved.answer_json || null);
            const liveVisited = visited || 0;
            const savedVisited = saved.visited || 0;
            const liveMarkAsReview = mark_as_review || 0;
            const savedMarkAsReview = saved.mark_as_review || 0;

            const isDirty = liveText !== savedText ||
              liveJsonStr !== savedJsonStr ||
              liveVisited !== savedVisited ||
              liveMarkAsReview !== savedMarkAsReview;

            if (isDirty) {
              promises.push(
                saveAnswerAPI(q.paper_question_id, answer_json, answer_text, submitForcefully, liveVisited, liveMarkAsReview)
                  .then(() => {
                    setAnswers((prev) => ({
                      ...prev,
                      [q.paper_question_id]: {
                        answer_json,
                        answer_text,
                        visited: liveVisited,
                        mark_as_review: liveMarkAsReview
                      }
                    }));
                  })
                  .catch((e) => console.error(`Save failed for Q${q.paper_question_id}:`, e))
              );
            }
          }
        });
      });
      await Promise.all(promises);
    } finally {
      setSaving(false);
    }
  };

  const markQuestionAsVisited = async (paperQuestionId, savedAnswer = null) => {
    if (isViewMode) return;
    const live = stateRef.current.unsavedAnswers[paperQuestionId] || savedAnswer;
    if (!live) return; // Wait until answer details are loaded to prevent overwriting with nulls

    if (live.visited === 1) return; // already visited, no need to resave

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === paperQuestionId);
      if (found) {
        question = found;
        break;
      }
    }
    let finalAnswerJson = live.answer_json;
    if (question?.type_code === 'CODING' && (!finalAnswerJson || !Array.isArray(finalAnswerJson) || finalAnswerJson.length === 0)) {
      if (question.supported_languages && question.supported_languages.length > 0) {
        finalAnswerJson = [question.supported_languages[0].code];
      }
    }

    // Update locally first
    setUnsavedAnswers((prev) => ({
      ...prev,
      [paperQuestionId]: {
        ...prev[paperQuestionId],
        answer_json: finalAnswerJson,
        visited: 1
      }
    }));

    try {
      await saveAnswerAPI(paperQuestionId, finalAnswerJson, live.answer_text, false, 1, live.mark_as_review);
      setAnswers((prev) => ({
        ...prev,
        [paperQuestionId]: {
          ...prev[paperQuestionId],
          answer_json: finalAnswerJson,
          visited: 1
        }
      }));
    } catch (e) {
      console.error("Failed to mark question as visited:", e);
    }
  };

  const toggleMarkAsReview = async (paperQuestionId) => {
    if (isViewMode) return;
    const live = unsavedAnswers[paperQuestionId] || { answer_json: null, answer_text: null, visited: 0, mark_as_review: 0 };
    const nextMarkAsReview = live.mark_as_review === 1 ? 0 : 1;

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === paperQuestionId);
      if (found) {
        question = found;
        break;
      }
    }
    let finalAnswerJson = live.answer_json;
    if (question?.type_code === 'CODING' && (!finalAnswerJson || !Array.isArray(finalAnswerJson) || finalAnswerJson.length === 0)) {
      if (question.supported_languages && question.supported_languages.length > 0) {
        finalAnswerJson = [question.supported_languages[0].code];
      }
    }

    // Update locally first
    setUnsavedAnswers((prev) => ({
      ...prev,
      [paperQuestionId]: {
        ...prev[paperQuestionId],
        answer_json: finalAnswerJson,
        visited: 1, // marking as review implies visited
        mark_as_review: nextMarkAsReview
      }
    }));

    try {
      await saveAnswerAPI(paperQuestionId, finalAnswerJson, live.answer_text, false, 1, nextMarkAsReview);
      setAnswers((prev) => ({
        ...prev,
        [paperQuestionId]: {
          ...prev[paperQuestionId],
          answer_json: finalAnswerJson,
          visited: 1,
          mark_as_review: nextMarkAsReview
        }
      }));
    } catch (e) {
      console.error("Failed to toggle mark as review:", e);
    }
  };

  // Auto-mark the current question as visited
  useEffect(() => {
    if (isViewMode) return;
    if (activeSectionId && sections.length > 0) {
      const activeSec = sections.find(s => s.paper_section_id === activeSectionId);
      if (activeSec && activeSec.questions) {
        const q = activeSec.questions[currentQuestionIdx];
        if (q) {
          const savedAnswer = answers[q.paper_question_id];
          if (savedAnswer) {
            markQuestionAsVisited(q.paper_question_id, savedAnswer);
          }
        }
      }
    }
  }, [currentQuestionIdx, activeSectionId, sections, answers, isViewMode]);

  const moveSectionForward = (nextIdx, currentCompleted) => {
    if (nextIdx < sections.length) {
      setActiveSectionIdx(nextIdx);
      // Initialize section timer start if applicable
      const nextSec = sections[nextIdx];
      if (nextSec && nextSec.max_allowed_minutes) {
        const candidatePaperId = paper.candidate_paper.candidate_paper_id;
        localStorage.setItem(`sec_start_${candidatePaperId}_${nextSec.paper_section_id}`, String(Date.now()));
      }
    } else {
      // Completed last section! Return to sections list
      setActiveSectionId(null);
    }
  };

  // Go to next section, locking the current one
  const handleNextSection = async (activeSectionInputs) => {
    const activeSec = sections[activeSectionIdx];
    if (!activeSec) return;

    if (isViewMode) {
      const nextIdx = activeSectionIdx + 1;
      if (nextIdx < sections.length) {
        setActiveSectionIdx(nextIdx);
        setActiveSectionId(sections[nextIdx].paper_section_id);
      } else {
        setActiveSectionId(null);
      }
      return;
    }

    // Save all active section questions
    await saveActiveSectionQuestions(activeSectionInputs);

    // Validate required questions
    const unanswered = getUnansweredRequiredQuestions(activeSectionInputs);
    if (unanswered.length > 0) {
      setValidationWarning("You must answer all required questions in this section before proceeding.");
      return;
    }

    setValidationWarning('');

    // Lock section
    const nextCompleted = [...completedSections, activeSec.paper_section_id];
    setCompletedSections(nextCompleted);
    localStorage.setItem(`completed_secs_${paper.candidate_paper.candidate_paper_id}`, JSON.stringify(nextCompleted));

    const nextIdx = activeSectionIdx + 1;
    moveSectionForward(nextIdx, nextCompleted);
  };

  // Triggered when the section timer expires
  const handleSectionTimeout = async () => {
    const currentRef = stateRef.current;
    const activeSec = currentRef.sections[currentRef.activeSectionIdx];
    if (!activeSec) return;

    // Auto-save ALL sections' unsaved answers (avoids stale closure risk)
    try {
      await saveAllSectionAnswers(currentRef.unsavedAnswers);
    } catch (err) {
      console.error('Failed to save answers on section timeout:', err);
    }

    try {
      // Call backend submit-section API
      await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/submit-section`,
        { section_id: activeSec.paper_section_id },
        { withCredentials: true }
      );

      // Lock section locally
      const nextCompleted = [...currentRef.completedSections, activeSec.paper_section_id];
      setCompletedSections(nextCompleted);

      const candidatePaperId = currentRef.paper?.candidate_paper?.candidate_paper_id;
      if (candidatePaperId) {
        localStorage.setItem(`completed_secs_${candidatePaperId}`, JSON.stringify(nextCompleted));
      }

      setSectionTimedOutHandled((prev) => [...prev, activeSec.paper_section_id]);
      setValidationWarning('Your time has elapsed for this section. Answers have been saved and submitted automatically.');
      setNotificationMessage({ message: `Time up! "${activeSec.name}" has been auto-submitted. Your answers are saved.`, type: 'warning' });
      await fetchExamDetailsSilent();

      const nextSec = currentRef.sections.find(s => {
        const sId = s.paper_section_id;
        return sId !== activeSec.paper_section_id && !nextCompleted.includes(sId);
      });
      if (nextSec) {
        await startSection(nextSec.paper_section_id);
      } else {
        setActiveSectionId(null); // return to sections list
      }
    } catch (err) {
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Section timeout submission failed:', err);
    }
  };

  const submitExam = async (activeSectionInputs, onSuccess, onError) => {
    if (isSubmittingRef.current || submitSuccess) return;
    isSubmittingRef.current = true;
    setLoading(true);
    try {
      // Save ALL sections' unsaved answers before final submission
      await saveAllSectionAnswers(activeSectionInputs);

      const response = await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/submit`,
        { url_key: urlKey },
        { withCredentials: true }
      );

      if (response.data?.success) {
        // Clear local storage exam status keys
        const candidatePaperId = paper.candidate_paper.candidate_paper_id;
        localStorage.removeItem(`completed_secs_${candidatePaperId}`);
        localStorage.removeItem(`draft_answers_${candidatePaperId}`);
        sections.forEach(s => {
          localStorage.removeItem(`sec_start_${candidatePaperId}_${s.paper_section_id}`);
        });

        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit && (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)) {
          exit.call(document).catch((err) => console.warn('[Fullscreen] Exit failed:', err));
        }

        setSubmitSuccess(true);
        onSuccess?.();
        navigate('/home', { state: { success: 'Your exam paper has been submitted successfully.' } });
      } else {
        isSubmittingRef.current = false;
        onError?.(response.data?.message || 'Submission failed.');
      }
    } catch (err) {
      isSubmittingRef.current = false;
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Submission failed.';
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalSubmitSilent = async (submitForcefully = false, reason = null) => {
    if (isSubmittingRef.current || submitSuccess) return;
    isSubmittingRef.current = true;
    setLoading(true);
    try {
      await axios.post(
        `${API_BASE_URL}/frontend/assessment-candidate-papers/submit`,
        { url_key: urlKey, "submit-forcefully": submitForcefully, reason: reason },
        { withCredentials: true }
      );
      const candidatePaperId = paper?.candidate_paper?.candidate_paper_id;
      if (candidatePaperId) {
        localStorage.removeItem(`completed_secs_${candidatePaperId}`);
        localStorage.removeItem(`draft_answers_${candidatePaperId}`);
      }

      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit && (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)) {
        exit.call(document).catch((err) => console.warn('[Fullscreen] Exit failed:', err));
      }

      setSubmitSuccess(true);
      navigate('/home', { state: { success: 'Your exam paper has been submitted successfully.' } });
    } catch (err) {
      isSubmittingRef.current = false;
      if (err.response?.status === 403) {
        const errorMsg = err.response.data?.error?.message || err.response.data?.message || 'You are not eligible for giving this paper.';
        navigate('/home', { state: { error: errorMsg } });
        return;
      }
      console.error('Final Submit Silent Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoSubmit = async () => {
    try {
      // Use stateRef to read latest data — avoids stale closures from the timer callback
      await saveAllSectionAnswers(stateRef.current.unsavedAnswers, true);
    } catch (err) {
      console.error('Failed to auto-save answers on total timeout:', err);
    }
    await handleFinalSubmitSilent(true);
  };

  // Helper to format remaining time as HH:MM:SS
  const formatTimeLeft = (seconds) => {
    const sec = seconds || 0;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Stats calculation for the active section
  const getActiveSectionStats = () => {
    const activeSec = sections[activeSectionIdx];
    if (!activeSec) return { total: 0, answered: 0, unanswered: 0 };

    let total = 0;
    let answered = 0;

    activeSec.questions.forEach((q) => {
      total++;
      const ans = answers[q.paper_question_id];
      const hasAns = ans && (ans.answer_json !== null || (ans.answer_text !== null && ans.answer_text !== ''));
      if (hasAns) {
        answered++;
      }
    });

    return {
      total,
      answered,
      unanswered: total - answered
    };
  };

  const getUnansweredRequiredQuestions = (currentUnsaved = unsavedAnswers) => {
    if (stateRef.current.activeSectionId === null) return [];
    const activeSec = stateRef.current.sections[stateRef.current.activeSectionIdx];
    if (!activeSec) return [];

    return activeSec.questions.filter((q) => {
      if (q.is_required !== 1) return false;

      const live = currentUnsaved[q.paper_question_id];
      if (!live) return true;

      if (['textarea', 'editor'].includes(q.input_component)) {
        return !(live.answer_text !== null && live.answer_text !== undefined && live.answer_text.trim() !== '');
      }

      const hasJson = Array.isArray(live.answer_json) && live.answer_json.length > 0;
      return !hasJson;
    });
  };

  // Clear validation warning automatically when all required questions in the active section are filled
  useEffect(() => {
    if (validationWarning) {
      const unanswered = getUnansweredRequiredQuestions(unsavedAnswers);
      if (unanswered.length === 0) {
        setValidationWarning('');
      }
    }
  }, [unsavedAnswers, validationWarning]);

  // Cross-section merge: initialize unsaved answers for ALL sections from DB or localStorage without ever
  // wiping local edits. When the user selects an option and skips (without saving) then
  // switches sections, the selection is preserved because we only fill in questions that
  // are not already tracked in unsavedAnswers.
  // Priority rules:
  //   1. If the question is NOT in unsavedAnswers yet -> try localDrafts first, then DB
  //   2. If the question IS in unsavedAnswers (localDraft) but has empty answer_text
  //      while the DB has a non-empty answer_text -> prefer DB answer_text (handles
  //      coding answers saved to DB that were not cached in the local draft)
  useEffect(() => {
    if (sections.length === 0) return;

    const candidatePaperId = paper?.candidate_paper?.candidate_paper_id;
    let localDrafts = {};
    if (candidatePaperId && !isViewMode) {
      try {
        const stored = localStorage.getItem(`draft_answers_${candidatePaperId}`);
        if (stored) {
          localDrafts = JSON.parse(stored) || {};
        }
      } catch (e) {
        console.error("Failed to parse local draft answers:", e);
      }
    }

    setUnsavedAnswers((prev) => {
      const updated = { ...prev };

      // First, copy everything from localDrafts that is not already in updated
      Object.keys(localDrafts).forEach((qId) => {
        const numQId = Number(qId);
        if (!(numQId in updated)) {
          updated[numQId] = localDrafts[qId];
        }
      });

      sections.forEach((sec) => {
        (sec.questions || []).forEach((q) => {
          const saved = answers[q.paper_question_id] || { answer_json: null, answer_text: null, visited: 0, mark_as_review: 0 };

          if (!(q.paper_question_id in updated)) {
            const saved = answers[q.paper_question_id] || { answer_json: null, answer_text: null, visited: 0, mark_as_review: 0 };
            let answerJson = saved.answer_json;
            if (q.type_code === 'CODING' && (!answerJson || !Array.isArray(answerJson) || answerJson.length === 0)) {
              if (q.supported_languages && q.supported_languages.length > 0) {
                answerJson = [q.supported_languages[0].code];
              }
            }
            updated[q.paper_question_id] = {
              answer_json: answerJson,
              answer_text: saved.answer_text || '',
              is_correct: saved.is_correct,
              visited: saved.visited || 0,
              mark_as_review: saved.mark_as_review || 0
            };
          } else {
            // Question already in updated (from prev state or localDraft).
            // If local draft has empty answer_text but DB has content, restore from DB.
            // This handles coding answers that were saved to DB but not in the local draft.
            const local = updated[q.paper_question_id];
            const localText = local?.answer_text || '';
            const dbText = saved.answer_text || '';
            if (!localText.trim() && dbText.trim()) {
              updated[q.paper_question_id] = {
                ...local,
                answer_text: dbText,
                // Also restore answer_json from DB if local has none (e.g. coding language)
                answer_json: (local?.answer_json && local.answer_json.length > 0)
                  ? local.answer_json
                  : saved.answer_json,
                visited: Math.max(local?.visited || 0, saved.visited || 0),
                mark_as_review: local?.mark_as_review || saved.mark_as_review || 0
              };
            }
          }
        });
      });
      return updated;
    });
  }, [sections, answers, paper]);


  const getMediaUrl = (filePath) => {
    if (!filePath) return '';
    if (filePath.startsWith('http') || filePath.startsWith('data:') || filePath.startsWith('/')) {
      return filePath;
    }
    const fileServerRoot = API_BASE_URL.replace('/api', '');
    return `${fileServerRoot}/${filePath}`;
  };

  const formatHtmlContent = (html) => {
    if (!html) return '';
    const fileServerRoot = API_BASE_URL.replace('/api', '');
    const regex = /(src|href)="([^"]*)"/g;
    return html.replace(regex, (match, attr, url) => {
      if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('/')) {
        return `${attr}="${url}"`;
      }
      return `${attr}="${fileServerRoot}/${url}"`;
    });
  };

  const handleMcqSingleSelect = async (qId, optionId) => {
    if (isViewMode) return;
    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: [optionId],
          answer_text: null,
          visited: 1
        }
      };
    });
  };

  const handleMcqMultiSelect = async (qId, optionId) => {
    if (isViewMode) return;
    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      const currentJson = current.answer_json || [];
      let nextIds = [];
      if (currentJson.includes(optionId)) {
        nextIds = currentJson.filter(id => id !== optionId);
      } else {
        nextIds = [...currentJson, optionId];
      }
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: nextIds,
          answer_text: null,
          visited: 1
        }
      };
    });
  };

  const handleTextChange = async (qId, text) => {
    if (isViewMode) return;
    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      const codingLangs = ['python', 'javascript', 'cpp', 'java', 'c', 'csharp', 'go', 'rust', 'php', 'ruby', 'swift', 'typescript', 'shell', 'kotlin', 'scala', 'lua', 'perl', 'r'];
      const incomingText = text || '';
      const existingText = current.answer_text || '';
      if (!incomingText.trim() && existingText.trim()) {
        return prev; // reject the empty update — keep the saved answer
      }

      let isCoding = false;
      let question = null;
      for (const sec of sections) {
        const found = (sec.questions || []).find(q => q.paper_question_id === qId);
        if (found) {
          question = found;
          break;
        }
      }
      if (question?.type_code === 'CODING') {
        isCoding = true;
      } else if (current.answer_json && Array.isArray(current.answer_json) && typeof current.answer_json[0] === 'string') {
        const langVal = current.answer_json[0].toLowerCase();
        isCoding = codingLangs.some(l => langVal.includes(l) || l.includes(langVal));
      }
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: isCoding ? current.answer_json : null,
          answer_text: incomingText,
          visited: 1
        }
      };
    });
  };


  const handleLanguageChange = async (qId, lang) => {
    if (isViewMode) return;
    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: [lang],
          visited: 1
        }
      };
    });
  };

  const handleOrderingShift = async (qId, qOptions, index, direction) => {
    if (isViewMode) return;
    const currentList = unsavedAnswers[qId]?.answer_json || qOptions.map(o => o.option_id);
    const list = [...currentList];

    if (direction === 'up' && index > 0) {
      const temp = list[index];
      list[index] = list[index - 1];
      list[index - 1] = temp;
    } else if (direction === 'down' && index < list.length - 1) {
      const temp = list[index];
      list[index] = list[index + 1];
      list[index + 1] = temp;
    }

    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: list,
          answer_text: null,
          visited: 1
        }
      };
    });
  };

  const handleOrderingReorder = async (qId, qOptions, sourceIdx, targetIdx) => {
    if (isViewMode) return;
    const currentList = unsavedAnswers[qId]?.answer_json || qOptions.map(o => o.option_id);
    const list = [...currentList];

    const [draggedItem] = list.splice(sourceIdx, 1);
    list.splice(targetIdx, 0, draggedItem);

    setUnsavedAnswers((prev) => {
      const current = prev[qId] || {};
      return {
        ...prev,
        [qId]: {
          ...current,
          answer_json: list,
          answer_text: null,
          visited: 1
        }
      };
    });
  };

  const isQuestionDirty = (qId) => {
    const live = unsavedAnswers[qId];
    const saved = answers[qId] || { answer_json: null, answer_text: null };

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === qId);
      if (found) {
        question = found;
        break;
      }
    }

    const liveText = live?.answer_text || '';
    const savedText = saved?.answer_text || '';
    if (liveText !== savedText) return true;

    if (question?.type_code === 'CODING' && !liveText.trim() && !savedText.trim()) {
      return false;
    }

    const liveJsonStr = JSON.stringify(live?.answer_json || null);
    const savedJsonStr = JSON.stringify(saved?.answer_json || null);
    if (liveJsonStr !== savedJsonStr) return true;

    return false;
  };

  const isQuestionAnswered = (qId) => {
    const saved = answers?.[qId];
    const live = unsavedAnswers?.[qId];

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === qId);
      if (found) {
        question = found;
        break;
      }
    }

    if (question?.type_code === 'CODING') {
      const hasSavedText = saved && saved.answer_text !== null && saved.answer_text !== '';
      const hasLiveText = live && live.answer_text !== null && live.answer_text !== '';
      return hasSavedText || hasLiveText;
    }

    const hasSavedJson = saved && Array.isArray(saved.answer_json) && saved.answer_json.length > 0;
    const hasSavedText = saved && saved.answer_text !== null && saved.answer_text !== '';
    const hasLiveJson = live && Array.isArray(live.answer_json) && live.answer_json.length > 0;
    const hasLiveText = live && live.answer_text !== null && live.answer_text !== '';

    return hasSavedJson || hasSavedText || hasLiveJson || hasLiveText;
  };

  const hasLiveAnswer = (qId) => {
    const live = unsavedAnswers?.[qId];
    if (!live) return false;

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === qId);
      if (found) {
        question = found;
        break;
      }
    }

    if (question?.type_code === 'CODING') {
      return live.answer_text !== null && live.answer_text !== undefined && String(live.answer_text).trim() !== '';
    }

    const hasJson = Array.isArray(live.answer_json) && live.answer_json.length > 0;
    const hasText = live.answer_text !== null && live.answer_text !== undefined && String(live.answer_text).trim() !== '';

    return hasJson || hasText;
  };

  const isQuestionSaved = (qId) => {
    const saved = answers[qId];
    if (!saved) return false;

    let question = null;
    for (const sec of sections) {
      const found = (sec.questions || []).find(q => q.paper_question_id === qId);
      if (found) {
        question = found;
        break;
      }
    }

    if (question?.type_code === 'CODING') {
      return saved.answer_text !== null && saved.answer_text !== '';
    }

    const hasJson = Array.isArray(saved.answer_json) && saved.answer_json.length > 0;
    const hasText = saved.answer_text !== null && saved.answer_text !== '';
    return hasJson || hasText;
  };

  const getSortedOrderingOptions = (q) => {
    const defaultIds = q.options.map(o => o.option_id);
    const orderedIds = unsavedAnswers[q.paper_question_id]?.answer_json || defaultIds;
    const optionMap = new Map(q.options.map(o => [o.option_id, o]));
    return orderedIds.map(id => optionMap.get(id)).filter(Boolean);
  };

  const handleClearQuestion = async (qId) => {
    if (isViewMode) return;
    const nextVal = { answer_json: null, answer_text: '' };
    setUnsavedAnswers((prev) => ({ ...prev, [qId]: nextVal }));
    await saveQuestionAnswer(qId, null, null);
  };

  const openSectionModal = () => {
    const unanswered = getUnansweredRequiredQuestions(unsavedAnswers);
    if (unanswered.length > 0) {
      setValidationWarning("You must answer all required questions in this section before proceeding.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setShowSectionModal(true);
  };

  const closeSectionModal = () => {
    setShowSectionModal(false);
  };

  const confirmSubmitSection = async (onSuccess) => {
    setShowSectionModal(false);
    await submitActiveSection(unsavedAnswers);
    onSuccess?.('Section submitted successfully! You can now move to the next section.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSubmitModal = () => {
    const unanswered = getUnansweredRequiredQuestions(unsavedAnswers);
    if (unanswered.length > 0) {
      setValidationWarning("You must answer all required questions in this section before submitting the exam.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setShowSubmitModal(true);
  };
  const closeSubmitModal = () => setShowSubmitModal(false);

  const handleFinalSubmit = async (onError) => {
    await submitExam(
      unsavedAnswers,
      () => setShowSubmitModal(false),
      (err) => onError?.(err || 'Failed to submit exam.')
    );
  };
  const activeSec = sections.find(s => s.paper_section_id === activeSectionId);
  const activeQuestion = activeSec?.questions?.[currentQuestionIdx];
  const activeQuestionId = activeQuestion?.paper_question_id;
  const prevQuestionIdRef = useRef(null);

  useEffect(() => {
    const prevQId = prevQuestionIdRef.current;
    const currentQId = activeQuestionId;

    if (prevQId && prevQId !== currentQId) {
      // Revert unsaved changes for the question we navigated away from
      if (isQuestionDirty(prevQId)) {
        setUnsavedAnswers((prev) => {
          const saved = answers[prevQId] || { answer_json: null, answer_text: '', visited: 0, mark_as_review: 0 };
          return {
            ...prev,
            [prevQId]: {
              answer_json: saved.answer_json,
              answer_text: saved.answer_text || '',
              is_correct: saved.is_correct,
              visited: saved.visited || 0,
              mark_as_review: saved.mark_as_review || 0
            }
          };
        });
      }
    }

    prevQuestionIdRef.current = currentQId;
  }, [activeQuestionId, answers, unsavedAnswers]);

  return {
    loading,
    saving,
    paper,
    sections,
    answers,
    completedSections,
    activeSectionIdx,
    setActiveSectionIdx,
    activeSectionId,
    setActiveSectionId,
    sectionStatuses,
    isSectionEnabled,
    startSection,
    submitActiveSection,
    timeLeft,
    sectionTimeLeft,
    submitSuccess,
    validationError,
    validationWarning,
    setValidationWarning,
    showSubmitModal,
    unsavedAnswers,
    getMediaUrl,
    formatHtmlContent,
    handleMcqSingleSelect,
    handleMcqMultiSelect,
    handleTextChange,
    handleLanguageChange,
    handleOrderingShift,
    handleOrderingReorder,
    getSortedOrderingOptions,
    handleClearQuestion,
    showSectionModal,
    openSectionModal,
    closeSectionModal,
    confirmSubmitSection,
    openSubmitModal,
    closeSubmitModal,
    handleFinalSubmit,
    forceSubmit: (reason) => handleFinalSubmitSilent(true, reason),
    formatTimeLeft,
    getActiveSectionStats,
    isQuestionDirty,
    isQuestionSaved,
    isQuestionAnswered,
    hasLiveAnswer,
    saveQuestionAnswer,
    currentQuestionIdx,
    setCurrentQuestionIdx,
    activeSectionViewOnly,
    setActiveSectionViewOnly,
    notificationMessage,
    clearNotification: () => setNotificationMessage(null),
    toggleMarkAsReview
  };
}
