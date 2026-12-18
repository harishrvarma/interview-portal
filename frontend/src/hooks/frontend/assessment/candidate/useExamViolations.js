import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { connectSocket } from '@/lib/socket';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

/**
 * useExamViolations
 *
 * Fetches active violation configuration for the candidate's exam paper,
 * attaches native browser event listeners for each enabled violation type,
 * and reports violations to the backend. On each violation, evaluates the
 * returned count against warning / lock / auto-submit thresholds and fires
 * the appropriate callback.
 *
 * @param {string}   urlKey        - Assessment paper URL key (from route params)
 * @param {boolean}  isActive      - True only when the candidate is inside the exam and time is running
 * @param {Function} onWarning     - Called with (violationCode, count, threshold) when warning threshold is hit
 * @param {Function} onLock        - Called with (violationCode, count, threshold) when lock threshold is hit
 * @param {Function} onAutoSubmit  - Called with (violationCode, count, threshold) when auto-submit threshold is hit
 */
export function useExamViolations(urlKey, isActive, onWarning, onLock, onAutoSubmit) {
    const [config, setConfig] = useState(null);       // { assessment_id, enabled_services, rules, counts }
    const [configLoaded, setConfigLoaded] = useState(false);
    // Dev-only log: array of { code, count, action, ts } — only populated in dev mode
    const [devLog, setDevLog] = useState([]);

    const configRef = useRef(null);           // always-current config reference
    const pendingRef = useRef(false);         // debounce – one in-flight request at a time per violation
    const callbacksRef = useRef({ onWarning, onLock, onAutoSubmit });
    useEffect(() => {
        callbacksRef.current = { onWarning, onLock, onAutoSubmit };
    }, [onWarning, onLock, onAutoSubmit]);

    const isUnloadingRef = useRef(false);    // true when page is being refreshed/navigated away

    // ------------------------------------------------------------------ //
    //  1. Fetch violation configuration once the exam becomes active      //
    // ------------------------------------------------------------------ //
    useEffect(() => {
        if (!urlKey || !isActive) return;

        let cancelled = false;

        const fetchConfig = async () => {
            try {
                const res = await axios.get(
                    `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/violation-config`,
                    { withCredentials: true }
                );
                if (!cancelled && res.data?.success) {
                    const cfg = res.data.data;
                    setConfig(cfg);
                    configRef.current = cfg;
                    setConfigLoaded(true);

                    // Evaluate thresholds immediately upon initial load
                    if (cfg && cfg.auto_submit_on_violation !== 0) {
                        if (cfg.total_violations !== undefined && cfg.max_violation_count !== undefined && cfg.total_violations > cfg.max_violation_count) {
                            callbacksRef.current.onAutoSubmit?.('TOTAL_VIOLATIONS', cfg.total_violations, cfg.max_violation_count);
                        } else if (cfg.rules && cfg.counts) {
                            for (const [violationCode, rule] of Object.entries(cfg.rules)) {
                                const count = cfg.counts[violationCode] || 0;
                                const { auto_submit_threshold, lock_threshold } = rule;
                                if (auto_submit_threshold !== null && auto_submit_threshold !== undefined && count >= auto_submit_threshold) {
                                    callbacksRef.current.onAutoSubmit?.(violationCode, count, auto_submit_threshold);
                                    break;
                                } else if (lock_threshold !== null && lock_threshold !== undefined && count >= lock_threshold) {
                                    callbacksRef.current.onLock?.(violationCode, count, lock_threshold);
                                }
                            }
                        }
                    }
                }
            } catch (err) {
                // Silently ignore – violation tracking should not break the exam
                console.warn('[useExamViolations] Failed to fetch violation config:', err?.response?.data?.message || err.message);
            }
        };

        fetchConfig();
        return () => { cancelled = true; };
    }, [urlKey, isActive]);


    // ------------------------------------------------------------------ //
    //  2. Core: send a violation to the backend and evaluate thresholds   //
    // ------------------------------------------------------------------ //
    const handleViolationResponse = useCallback((violationCode, rule, responseData) => {
        const { total_count: count, total_violations } = responseData;

        // Update local counts
        configRef.current = {
            ...configRef.current,
            counts: { ...configRef.current.counts, [violationCode]: count },
            total_violations: total_violations ?? ((configRef.current.total_violations || 0) + 1)
        };
        setConfig(prev => prev ? {
            ...prev,
            counts: { ...prev.counts, [violationCode]: count },
            total_violations: total_violations ?? ((prev.total_violations || 0) + 1)
        } : prev);

        const autoSubmitOnViolation = configRef.current?.auto_submit_on_violation !== 0;
        const maxViolationCount = configRef.current?.max_violation_count;
        const currentTotalViolations = configRef.current?.total_violations ?? 0;

        // Evaluate thresholds (auto-submit > lock > warning, in order of severity)
        const { auto_submit_threshold, lock_threshold, warning_threshold } = rule;

        let action = 'logged';
        if (autoSubmitOnViolation) {
            if (maxViolationCount !== undefined && currentTotalViolations > maxViolationCount) {
                action = 'AUTO_SUBMIT';
                callbacksRef.current.onAutoSubmit?.('TOTAL_VIOLATIONS', currentTotalViolations, maxViolationCount);
            } else if (auto_submit_threshold !== null && auto_submit_threshold !== undefined && count >= auto_submit_threshold) {
                action = 'AUTO_SUBMIT';
                callbacksRef.current.onAutoSubmit?.(violationCode, count, auto_submit_threshold);
            } else if (lock_threshold !== null && lock_threshold !== undefined && count >= lock_threshold) {
                action = 'LOCK';
                callbacksRef.current.onLock?.(violationCode, count, lock_threshold);
            } else if (warning_threshold !== null && warning_threshold !== undefined && count >= warning_threshold) {
                action = 'WARNING';
                callbacksRef.current.onWarning?.(violationCode, count, warning_threshold);
            }
        }

        // Dev-mode: record to log
        if (import.meta.env.DEV) {
            setDevLog(prev => [
                { code: violationCode, count, action, ts: new Date().toLocaleTimeString() },
                ...prev
            ].slice(0, 30)); // keep last 30 entries
        }
    }, []);

    const triggerHttpViolation = useCallback(async (violationCode, violationData, rule) => {
        console.log('[Proctor] triggerHttpViolation calling API for:', violationCode);
        try {
            const res = await axios.post(
                `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/log-violation`,
                { violation_code: violationCode, violation_data: violationData },
                { withCredentials: true }
            );

            if (res.data?.success) {
                handleViolationResponse(violationCode, rule, res.data.data);
            }
        } catch (err) {
            console.warn('[useExamViolations] HTTP fallback failed to log violation:', err?.response?.data?.message || err.message);
        }
    }, [urlKey, handleViolationResponse]);

    const handleViolation = useCallback(async (violationCode, violationData = {}) => {
        console.log('[Proctor] handleViolation called:', violationCode, violationData);
        if (isUnloadingRef.current) {
            console.log('[Proctor] Suppressing violation during page unload:', violationCode);
            return;
        }
        if (!configRef.current) return;
        const cfg = configRef.current;

        // Only handle if a rule exists for this code
        const rule = cfg.rules?.[violationCode];
        if (!rule) {
            console.warn('[Proctor] No rule found for violation code:', violationCode);
            return;
        }

        // Suppress duplicate static camera violations if already logged once in this session
        if ((violationCode === 'CAMERA_DISCONNECTED' || violationCode === 'CAMERA_DENIED') && cfg.counts?.[violationCode] > 0) {
            console.log(`[Proctor] Suppressing duplicate ${violationCode} log`);
            return;
        }

        const socket = connectSocket('candidate');
        if (socket.connected) {
            console.log('[Proctor] Socket connected, emitting log_violation:', violationCode);
            socket.emit('log_violation', { violation_code: violationCode, violation_data: violationData }, (res) => {
                if (res && res.success) {
                    handleViolationResponse(violationCode, rule, res.data || res);
                } else {
                    console.warn('[Socket] Violation logging rejected by server, falling back to HTTP');
                    triggerHttpViolation(violationCode, violationData, rule);
                }
            });
        } else {
            console.log('[Proctor] Socket disconnected, falling back to HTTP for:', violationCode);
            triggerHttpViolation(violationCode, violationData, rule);
        }
    }, [handleViolationResponse, triggerHttpViolation]);

    // ------------------------------------------------------------------ //
    //  3. Attach / detach native event listeners                          //
    // ------------------------------------------------------------------ //
    useEffect(() => {
        if (!isActive || !configLoaded || !configRef.current) return;

        const cfg = configRef.current;
        const enabledServices = cfg.enabled_services || [];
        const rules = cfg.rules || {};

        const listeners = [];

        const on = (target, event, fn, opts) => {
            target.addEventListener(event, fn, opts);
            listeners.push({ target, event, fn });
        };

        // Helper: check if a violation code has an active rule
        const hasRule = (code) => !!rules[code];

        // Track page unload/refresh to suppress false violations
        isUnloadingRef.current = false;
        const markUnloading = () => { isUnloadingRef.current = true; };
        on(window, 'beforeunload', markUnloading);
        on(window, 'pagehide', markUnloading);

        // ----- TAB_SWITCH ------------------------------------------------
        if (hasRule('TAB_SWITCH')) {
            const onVisibility = () => {
                // Ignore: page is being refreshed or navigated away
                if (isUnloadingRef.current) return;
                if (document.visibilityState === 'hidden') {
                    handleViolation('TAB_SWITCH', { visibility_state: 'hidden' });
                }
            };
            on(document, 'visibilitychange', onVisibility);
        }

        // ----- WINDOW_BLUR -----------------------------------------------
        if (hasRule('WINDOW_BLUR')) {
            const onBlur = () => {
                // Ignore: page is being refreshed or navigated away
                if (isUnloadingRef.current) return;
                handleViolation('WINDOW_BLUR', { timestamp: new Date().toISOString() });
            };
            on(window, 'blur', onBlur);
        }

        // ----- FULLSCREEN_EXIT -------------------------------------------
        if (hasRule('FULLSCREEN_EXIT')) {
            const isInFullscreen = () => !!(
                document.fullscreenElement ||
                document.webkitFullscreenElement ||
                document.mozFullScreenElement ||
                document.msFullscreenElement ||
                document.webkitIsFullScreen ||
                document.mozFullScreen
            );
            const onFsChange = () => {
                // Fire violation any time fullscreen is exited while exam is active
                // Use a small timeout to let the browser settle the fullscreen state
                setTimeout(() => {
                    if (!isInFullscreen()) {
                        handleViolation('FULLSCREEN_EXIT', { timestamp: new Date().toISOString() });
                    }
                }, 200);
            };
            on(document, 'fullscreenchange', onFsChange);
            on(document, 'webkitfullscreenchange', onFsChange);
            on(document, 'mozfullscreenchange', onFsChange);
            on(document, 'MSFullscreenChange', onFsChange);
            on(window, 'fullscreenchange', onFsChange);
        }

        // ----- COPY / PASTE / CUT (separate DB codes) --------------------
        if (hasRule('COPY')) {
            const onCopy = () => handleViolation('COPY', { action: 'copy' });
            on(document, 'copy', onCopy);
        }
        if (hasRule('PASTE')) {
            const onPaste = () => handleViolation('PASTE', { action: 'paste' });
            on(document, 'paste', onPaste);
        }
        if (hasRule('CUT')) {
            const onCut = () => handleViolation('CUT', { action: 'cut' });
            on(document, 'cut', onCut);
        }


        // ----- RIGHT_CLICK -----------------------------------------------
        if (hasRule('RIGHT_CLICK')) {
            const onCtxMenu = (e) => {
                e.preventDefault();
                handleViolation('RIGHT_CLICK', { timestamp: new Date().toISOString() });
            };
            on(document, 'contextmenu', onCtxMenu);
        }

        if (import.meta.env.DEV) {
            const logKeyEvent = (e) => {
                console.log(`[Proctor Debug] Event: ${e.type}, key: "${e.key}", code: "${e.code}", keyCode: ${e.keyCode}, shift: ${e.shiftKey}, meta: ${e.metaKey}`);
            };
            on(document, 'keydown', logKeyEvent);
            on(document, 'keyup', logKeyEvent);
        }

        // ----- PRINT_SCREEN ----------------------------------------------
        if (hasRule('PRINT_SCREEN')) {
            const handlePrintScreen = (e) => {
                console.log('[Proctor Debug] handlePrintScreen intercepted key:', e.type, e.key, e.code, e.keyCode);
                const isPrintScreen = e.key === 'PrintScreen' || e.keyCode === 44;
                const isWinScreenshot = e.metaKey && e.shiftKey && (e.key === 's' || e.key === 'S' || e.keyCode === 83);
                const isMacScreenshot = e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key);
                const isPrint = (e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P' || e.keyCode === 80);

                if (isPrintScreen || isWinScreenshot || isMacScreenshot || isPrint) {
                    if (isPrint) {
                        e.preventDefault();
                    }
                    
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText("Screenshots are strictly prohibited during the examination!").catch(() => {});
                    }

                    handleViolation('PRINT_SCREEN', { 
                        key: e.key || 'PrintScreen',
                        type: isPrint ? 'print_attempt' : 'screenshot_attempt',
                        timestamp: new Date().toISOString()
                    });
                }
            };
            on(document, 'keydown', handlePrintScreen);
            on(document, 'keyup', handlePrintScreen);
            on(window, 'keydown', handlePrintScreen);
            on(window, 'keyup', handlePrintScreen);
        }

        // ----- DEVTOOLS_OPEN (via devtools-detector) ----------------------
        let devtoolsCleanup = null;
        if (hasRule('DEVTOOLS_OPEN')) {
            try {
                // devtools-detector is expected to be installed
                const devtoolsDetector = window.__devtoolsDetector__;
                if (devtoolsDetector) {
                    let wasOpen = false;
                    const callback = (isOpen) => {
                        if (isOpen && !wasOpen) {
                            wasOpen = true;
                            handleViolation('DEVTOOLS_OPEN', { timestamp: new Date().toISOString() });
                        } else if (!isOpen) {
                            wasOpen = false;
                        }
                    };
                    devtoolsDetector.addListener(callback);
                    devtoolsDetector.launch();
                    devtoolsCleanup = () => {
                        devtoolsDetector.stop();
                        devtoolsDetector.removeListener(callback);
                    };
                } else {
                    // Fallback polling approach: check console via devtools-detector module
                    import('devtools-detector').then((mod) => {
                        const detector = mod.default || mod;
                        let wasOpen = false;
                        const callback = (isOpen) => {
                            if (isOpen && !wasOpen) {
                                wasOpen = true;
                                handleViolation('DEVTOOLS_OPEN', { timestamp: new Date().toISOString() });
                            } else if (!isOpen) {
                                wasOpen = false;
                            }
                        };
                        detector.addListener(callback);
                        detector.launch();
                        devtoolsCleanup = () => {
                            detector.stop();
                            detector.removeListener(callback);
                        };
                    }).catch(() => {
                        console.warn('[useExamViolations] devtools-detector module not available.');
                    });
                }
            } catch (err) {
                console.warn('[useExamViolations] DevTools detection failed to start:', err.message);
            }
        }

        return () => {
            // Remove all registered listeners
            listeners.forEach(({ target, event, fn }) => {
                target.removeEventListener(event, fn);
            });
            if (devtoolsCleanup) devtoolsCleanup();
        };
    }, [isActive, configLoaded, handleViolation]);

    return {
        config,
        configLoaded,
        devLog,
        handleViolation
    };
}
