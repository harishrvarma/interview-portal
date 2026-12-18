import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, CameraOff, Loader2 } from 'lucide-react';
import axios from 'axios';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';

export default function WebcamProctor({ onViolation, isActive, rules, onStateChange, enabledServices, candidatePaperId, photoCaptureDuration }) {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);

    const [modelLoaded, setModelLoaded] = useState(false);
    const [cameraState, setCameraState] = useState('checking'); // 'checking' | 'prompt_permission' | 'active' | 'denied' | 'disconnected'
    const [loadingMessage, setLoadingMessage] = useState('Initializing...');
    const [statusLabel, setStatusLabel] = useState('Secured');
    const [statusColor, setStatusColor] = useState('text-emerald-400 border-emerald-500/30 bg-emerald-950/40');

    const [position, setPosition] = useState({ bottom: 16, right: 16 });
    const dragRef = useRef(null);

    const handleDragStart = (e) => {
        if (e.target.closest('button')) return; // ignore button clicks so buttons are clickable
        e.preventDefault();
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            startRight: position.right,
            startBottom: position.bottom
        };
        const onMouseMove = (me) => {
            if (!dragRef.current) return;
            const dx = me.clientX - dragRef.current.startX;
            const dy = me.clientY - dragRef.current.startY;
            setPosition({
                right: Math.max(0, dragRef.current.startRight - dx),
                bottom: Math.max(0, dragRef.current.startBottom - dy)
            });
        };
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            dragRef.current = null;
        };
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    };



    // Notify parent of camera state changes
    useEffect(() => {
        if (onStateChange) {
            onStateChange(cameraState);
        }
    }, [cameraState, onStateChange]);

    // Ref to hold the latest onViolation callback to prevent dependency loop
    const onViolationRef = useRef(onViolation);
    useEffect(() => {
        onViolationRef.current = onViolation;
    }, [onViolation]);

    // 1. Load face-api model
    useEffect(() => {
        let isCurrent = true;
        const loadModels = async () => {
            try {
                setLoadingMessage('Loading AI models...');
                // Load TinyFaceDetector model weights from CDN
                await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
                if (isCurrent) {
                    setModelLoaded(true);
                }
            } catch (err) {
                console.error('[WebcamProctor] Failed to load face-api models:', err);
                if (isCurrent) {
                    // Fail gracefully, allow exam to proceed but flag model state
                    setModelLoaded(true); 
                }
            }
        };

        loadModels();
        return () => { isCurrent = false; };
    }, []);

    // Helper: start the webcam stream
    const startCameraStream = async () => {
        try {
            setCameraState('loading');
            setLoadingMessage('Connecting camera...');

            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 320 },
                    height: { ideal: 240 },
                    facingMode: 'user'
                },
                audio: false
            });

            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setCameraState('active');

            // Intercept mid-exam disconnects
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.onended = () => {
                    setCameraState('disconnected');
                    onViolationRef.current('CAMERA_DISCONNECTED', { wasActive: true, timestamp: new Date().toISOString() });
                };
            }
        } catch (err) {
            console.error('[WebcamProctor] Camera stream connection failed:', err);
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                setCameraState('denied');
                onViolationRef.current('CAMERA_DENIED', { wasActive: false, timestamp: new Date().toISOString() });
            } else {
                setCameraState('disconnected');
                onViolationRef.current('CAMERA_DISCONNECTED', { wasActive: false, timestamp: new Date().toISOString() });
            }
        }
    };

    // Bind stream to video element when camera is active and video is mounted
    useEffect(() => {
        if (cameraState === 'active' && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [cameraState]);

    // 2. Manage device detection and permission gate
    useEffect(() => {
        if (!isActive) return;

        const checkDeviceAndPermission = async () => {
            try {
                if (!navigator.mediaDevices) {
                    console.warn('[WebcamProctor] navigator.mediaDevices is not available (insecure context)');
                    setCameraState('disconnected');
                    return;
                }

                // Get all media devices to check physical availability
                const devices = await navigator.mediaDevices.enumerateDevices();
                const hasVideoInput = devices.some(device => device.kind === 'videoinput');

                if (!hasVideoInput) {
                    setCameraState('disabled');
                    return;
                }

                // Check permission state using Permissions API if supported
                if (navigator.permissions && navigator.permissions.query) {
                    try {
                        const status = await navigator.permissions.query({ name: 'camera' });
                        if (status.state === 'granted') {
                            startCameraStream();
                        } else if (status.state === 'denied') {
                            setCameraState('denied');
                            onViolationRef.current('CAMERA_DENIED', { wasActive: false, timestamp: new Date().toISOString() });
                        } else {
                            // Prompt state: trigger browser prompt automatically
                            startCameraStream();
                        }

                        // Listen to permission changes
                        status.onchange = () => {
                            if (status.state === 'granted') {
                                startCameraStream();
                            } else if (status.state === 'denied') {
                                setCameraState('denied');
                                onViolationRef.current('CAMERA_DENIED', { wasActive: false, timestamp: new Date().toISOString() });
                            }
                        };
                    } catch (e) {
                        // Fallback if query throws: prompt automatically
                        startCameraStream();
                    }
                } else {
                    // Fallback if permissions query is not supported: prompt automatically
                    startCameraStream();
                }
            } catch (err) {
                console.error('[WebcamProctor] Device check failed:', err);
                setCameraState('disconnected');
            }
        };

        checkDeviceAndPermission();

        // Listen for hardware connections/disconnections (plug-and-play webcams)
        const handleDeviceChange = () => {
            checkDeviceAndPermission();
        };

        if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
            navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
        }

        return () => {
            if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
                navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
            }
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [isActive]);

    // 3. Set up periodic face detection interval
    useEffect(() => {
        if (cameraState !== 'active' || !modelLoaded || !isActive) return;

        const performFaceDetection = async () => {
            if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return;

            try {
                // Perform quick face detection
                const detections = await faceapi.detectAllFaces(
                    videoRef.current,
                    new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 })
                );

                const faceCount = detections.length;

                if (faceCount === 0) {
                    setStatusLabel('No Face');
                    setStatusColor('text-rose-400 border-rose-500/30 bg-rose-950/40');
                    captureAndLogViolation('NO_FACE_DETECTED');
                } else if (faceCount > 1) {
                    setStatusLabel('Multi Face');
                    setStatusColor('text-rose-400 border-rose-500/30 bg-rose-950/40');
                    captureAndLogViolation('MULTIPLE_FACE_DETECTED');
                } else {
                    setStatusLabel('Secured');
                    setStatusColor('text-emerald-400 border-emerald-500/30 bg-emerald-950/40');
                }
            } catch (err) {
                console.warn('[WebcamProctor] Face detection failed:', err);
            }
        };

        const captureAndLogViolation = (violationCode) => {
            try {
                const video = videoRef.current;
                if (!video) return;

                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth || 320;
                canvas.height = video.videoHeight || 240;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    // Use JPEG format with 0.5 quality to ensure small base64 payload size
                    const base64Image = canvas.toDataURL('image/jpeg', 0.5);
                    onViolationRef.current(violationCode, {
                        image: base64Image,
                        timestamp: new Date().toISOString()
                    });
                }
            } catch (e) {
                console.error('[WebcamProctor] Snapshot capture failed:', e);
                // Fallback to logging violation without snapshot
                onViolationRef.current(violationCode, { timestamp: new Date().toISOString() });
            }
        };

        // Capture snapshot and analyze every 20 seconds
        intervalRef.current = setInterval(performFaceDetection, 20000);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [cameraState, modelLoaded, isActive]);

    // 4. Random interval photo capture loop for PHOTO_CAPTURE service
    useEffect(() => {
        if (cameraState !== 'active' || !isActive || !enabledServices?.includes('PHOTO_CAPTURE') || !candidatePaperId) return;

        let timerId;

        const capturePhotoRandomly = async () => {
            const video = videoRef.current;
            if (video && !video.paused && !video.ended) {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = video.videoWidth || 320;
                    canvas.height = video.videoHeight || 240;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                        const base64Image = canvas.toDataURL('image/jpeg', 0.5);

                        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
                        const urlKey = window.location.pathname.split('/').pop();
                        
                        await axios.post(
                            `${API_BASE_URL}/frontend/assessment-candidate-papers/exam/${urlKey}/capture-photo`,
                            { image: base64Image },
                            { withCredentials: true }
                        );
                        console.log('[Proctor] Candidate random photo captured & uploaded successfully.');
                    }
                } catch (err) {
                    console.warn('[WebcamProctor] Random photo capture upload failed:', err.message);
                }
            }

            // Schedule the next capture at a random interval within photoCaptureDuration (seconds)
            const maxSec = photoCaptureDuration || 300;
            const nextInterval = Math.max(10, Math.random() * maxSec) * 1000;
            timerId = setTimeout(capturePhotoRandomly, nextInterval);
        };

        // Delay first capture by a random amount of time (e.g. up to 30s) after initialization
        const maxSec = photoCaptureDuration || 300;
        const initialDelay = Math.max(5, Math.random() * Math.min(30, maxSec)) * 1000;
        timerId = setTimeout(capturePhotoRandomly, initialDelay);

        return () => {
            if (timerId) clearTimeout(timerId);
        };
    }, [cameraState, isActive, enabledServices, candidatePaperId, photoCaptureDuration]);

    if (cameraState === 'disabled') return null;

    return (
        <div 
            onMouseDown={handleDragStart}
            style={{
                bottom: `${position.bottom}px`,
                right: `${position.right}px`,
                cursor: 'grab',
                userSelect: 'none'
            }}
            className="fixed z-50 w-44 h-33 bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl"
        >
            {cameraState === 'active' && (
                <div className="relative w-full h-full">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover scale-x-[-1]"
                    />
                    {/* Live status pill */}
                    <div className={`absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold border ${statusColor} transition-all duration-300`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusLabel === 'Secured' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500 animate-ping'}`} />
                        {statusLabel}
                    </div>
                </div>
            )}

            {cameraState === 'checking' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 gap-2 p-3 text-center">
                    <Loader2 className="h-5 w-5 text-orange-500 animate-spin" />
                    <span className="text-[10px] text-slate-400 font-medium">Checking webcam...</span>
                </div>
            )}

            {cameraState === 'loading' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 gap-2 p-3 text-center">
                    <Loader2 className="h-5 w-5 text-orange-500 animate-spin" />
                    <span className="text-[10px] text-slate-400 font-medium">{loadingMessage}</span>
                </div>
            )}

            {cameraState === 'prompt_permission' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 gap-2 p-2.5 text-center">
                    <div className="w-7 h-7 rounded-full bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                        <Camera className="h-3.5 w-3.5 text-orange-400" />
                    </div>
                    <span className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">Webcam Required</span>
                    <button
                        onClick={startCameraStream}
                        className="w-full py-1.5 px-2 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold text-[9px] rounded-lg transition-all duration-100 shadow shadow-orange-500/20 cursor-pointer"
                    >
                        Allow Camera Access
                    </button>
                </div>
            )}

            {cameraState === 'denied' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 gap-1.5 p-3 text-center">
                    <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                        <CameraOff className="h-4 w-4 text-rose-400" />
                    </div>
                    <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">Camera Blocked</span>
                    <span className="text-[8px] text-slate-500 leading-tight">Enable webcam access in site settings</span>
                </div>
            )}

            {cameraState === 'disconnected' && (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 gap-1.5 p-3 text-center">
                    <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                        <Camera className="h-4 w-4 text-amber-400" />
                    </div>
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                        {!navigator.mediaDevices ? 'Insecure HTTP' : 'No Camera'}
                    </span>
                    <span className="text-[8px] text-slate-500 leading-tight">
                        {!navigator.mediaDevices 
                            ? 'Webcam access requires HTTPS or localhost' 
                            : 'Connect your webcam device to resume'}
                    </span>
                </div>
            )}
        </div>
    );
}
