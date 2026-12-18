import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export function useCandidateAuth() {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: null }));
        }
    };

    const validate = () => {
        const errs = {};
        if (!formData.email?.trim()) {
            errs.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            errs.email = 'Invalid email address';
        }
        if (!formData.password?.trim()) {
            errs.password = 'Token / Password is required';
        }
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const login = async (onSuccess, onError) => {
        if (!validate()) return;
        setLoading(true);
        try {
            const response = await axios.post(`${API_BASE_URL}/frontend/registration/login`, {
                email: formData.email.trim(),
                password: formData.password.trim(),
            }, { withCredentials: true });
            if (response.data?.success) {
                onSuccess?.(response.data.data);
            } else {
                onError?.(response.data?.message || 'Login failed.');
            }
        } catch (err) {
            const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Login failed.';
            onError?.(msg);
        } finally {
            setLoading(false);
        }
    };

    return {
        formData,
        errors,
        loading,
        handleInputChange,
        login,
    };
}

export function useCandidateDashboard() {
    const [profile, setProfile] = useState(null);
    const [drives, setDrives] = useState([]);
    const [profileLoading, setProfileLoading] = useState(false);
    const [drivesLoading, setDrivesLoading] = useState(false);
    const [changePasswordLoading, setChangePasswordLoading] = useState(false);

    const [passwordData, setPasswordData] = useState({
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [passwordErrors, setPasswordErrors] = useState({});

    const handlePasswordInputChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({ ...prev, [name]: value }));
        if (passwordErrors[name]) {
            setPasswordErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const validatePassword = () => {
        const errs = {};
        if (!passwordData.oldPassword?.trim()) {
            errs.oldPassword = 'Old password is required';
        }
        if (!passwordData.newPassword?.trim()) {
            errs.newPassword = 'New password is required';
        } else if (passwordData.newPassword.length < 6) {
            errs.newPassword = 'New password must be at least 6 characters';
        }
        if (passwordData.confirmPassword !== passwordData.newPassword) {
            errs.confirmPassword = 'Passwords do not match';
        }
        setPasswordErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const fetchProfile = async (onError) => {
        setProfileLoading(true);
        try {
            const response = await axios.get(`${API_BASE_URL}/frontend/registration/me`, { withCredentials: true });
            if (response.data?.success) {
                setProfile(response.data.data);
            } else {
                onError?.(response.data?.message || 'Failed to fetch profile.');
            }
        } catch (err) {
            if (err.response?.status === 401) {
                window.location.href = '/login';
                return;
            }
            const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Failed to fetch profile.';
            onError?.(msg);
        } finally {
            setProfileLoading(false);
        }
    };

    const fetchDrives = async (onError, isSilent = false) => {
        if (!isSilent) {
            setDrivesLoading(true);
        }
        try {
            const response = await axios.get(`${API_BASE_URL}/frontend/registration/drives`, { withCredentials: true });
            if (response.data?.success) {
                setDrives(response.data.data);
            } else {
                onError?.(response.data?.message || 'Failed to fetch drives.');
            }
        } catch (err) {
            if (err.response?.status === 401) {
                window.location.href = '/login';
                return;
            }
            const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Failed to fetch drives.';
            onError?.(msg);
        } finally {
            if (!isSilent) {
                setDrivesLoading(false);
            }
        }
    };

    const changePassword = async (onSuccess, onError) => {
        if (!validatePassword()) return;
        setChangePasswordLoading(true);
        try {
            const response = await axios.post(`${API_BASE_URL}/frontend/registration/change-password`, {
                oldPassword: passwordData.oldPassword.trim(),
                newPassword: passwordData.newPassword.trim()
            }, { withCredentials: true });

            if (response.data?.success) {
                setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
                onSuccess?.(response.data.message || 'Password changed successfully.');
            } else {
                onError?.(response.data?.message || 'Failed to change password.');
            }
        } catch (err) {
            if (err.response?.status === 401) {
                window.location.href = '/login';
                return;
            }
            const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Failed to change password.';
            onError?.(msg);
        } finally {
            setChangePasswordLoading(false);
        }
    };

    const logout = async (onSuccess, onError) => {
        try {
            const response = await axios.post(`${API_BASE_URL}/frontend/registration/clear-session`, {}, { withCredentials: true });
            if (response.data?.success) {
                onSuccess?.();
            } else {
                onError?.(response.data?.message || 'Logout failed.');
            }
        } catch (err) {
            const msg = err.response?.data?.error?.message || err.response?.data?.message || err.message || 'Logout failed.';
            onError?.(msg);
        }
    };

    const getPaperStatus = (examStartAt, examEndAt, submittedAt) => {
        if (!examStartAt || !examEndAt) return { isOngoing: false, text: 'Exam timing not set' };

        const now = new Date();
        const start = new Date(examStartAt);
        const end = new Date(examEndAt);

        if (now < start) {
            const diffMs = start.getTime() - now.getTime();
            const diffHours = diffMs / (1000 * 60 * 60);
            if (diffHours > 24) {
                return {
                    isOngoing: false,
                    text: `Exam will start on: ${start.toLocaleString()}`
                };
            } else {
                const hours = Math.ceil(diffHours);
                return {
                    isOngoing: false,
                    text: `Exam will start in ${hours} ${hours === 1 ? 'hour' : 'hours'}`
                };
            }
        } else if (now >= start && now <= end) {
            return {
                isOngoing: true,
                text: 'Exam is ongoing'
            };
        } else {
            return {
                isOngoing: false,
                text: 'Exam is closed' + (submittedAt ? '' : ' (You missed exam)')
            };
        }
    };

    const [showInstructions, setShowInstructions] = useState(false);

    const openInstructions = () => {
        setShowInstructions(true);
    };

    const closeInstructions = () => {
        setShowInstructions(false);
    };

    return {
        profile,
        drives,
        profileLoading,
        drivesLoading,
        changePasswordLoading,
        passwordData,
        passwordErrors,
        handlePasswordInputChange,
        fetchProfile,
        fetchDrives,
        changePassword,
        logout,
        getPaperStatus,
        showInstructions,
        openInstructions,
        closeInstructions
    };
}

export function useExamCountdown(targetTimeStr) {
    const [timeLeft, setTimeLeft] = useState(0);

    useEffect(() => {
        if (!targetTimeStr) return;

        const calculateTimeLeft = () => {
            const difference = new Date(targetTimeStr).getTime() - Date.now();
            return Math.max(0, difference);
        };

        setTimeLeft(calculateTimeLeft());

        const timer = setInterval(() => {
            const remaining = calculateTimeLeft();
            setTimeLeft(remaining);
            if (remaining <= 0) {
                clearInterval(timer);
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [targetTimeStr]);

    const minutes = Math.floor((timeLeft / 1000 / 60) % 60);
    const seconds = Math.floor((timeLeft / 1000) % 60);
    const totalHours = Math.floor(timeLeft / 1000 / 60 / 60);

    let formattedTime = '';
    if (totalHours > 0) {
        formattedTime = `${String(totalHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else {
        formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    return {
        timeLeft,
        formattedTime,
        isReady: timeLeft <= 0,
        showTimer: timeLeft > 0 && timeLeft <= 60 * 60 * 1000
    };
}

