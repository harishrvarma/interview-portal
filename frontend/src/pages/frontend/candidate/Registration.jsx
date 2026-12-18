
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useRegistrationStore } from '@/store/useRegistrationStore';

axios.defaults.withCredentials = true;
import {
  User as UserIcon,
  BookOpen,
  FileText,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Calendar,
  Clock,
  Check,
  Save,
  Loader2,
  Copy
} from 'lucide-react';
import Button from '@/components/frontend/core/Button';
import FutureState from '@/components/frontend/candidate/registration/FutureState';
import ClosedState from '@/components/frontend/candidate/registration/ClosedState';
import UnpublishedState from '@/components/frontend/candidate/registration/UnpublishedState';
import ToastNotification from '@/components/frontend/core/ToastNotification';
import PersonalInfoTab from '@/components/frontend/candidate/registration/PersonalInfoTab';
import AcademicTab from '@/components/frontend/candidate/registration/AcademicTab';
import DocumentPortfolioTab from '@/components/frontend/candidate/registration/DocumentPortfolioTab';
import RegistrationSuccessCard from '@/components/frontend/candidate/registration/RegistrationSuccessCard';
import AlreadySubmittedCard from '@/components/frontend/candidate/registration/AlreadySubmittedCard';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export default function Registration({ mode }) {
  const { assessment_url_key } = useParams();
  const navigate = useNavigate();

  // Form navigation and progress states from Zustand Store (persists on refresh)
  const {
    formData,
    setFormData,
    activeTab,
    setActiveTab,
    maxAllowedTab,
    setMaxAllowedTab,
    candidateId,
    setCandidateId,
    isSubmitted,
    setIsSubmitted,
    registrationNumber,
    setRegistrationNumber,
    lastSavedTab1,
    setLastSavedTab1,
    lastSavedTab2,
    setLastSavedTab2,
    lastSavedTab3,
    setLastSavedTab3,
    resetStore
  } = useRegistrationStore();

  // Assessment validation states
  const [loading, setLoading] = useState(true);
  const [draftLoading, setDraftLoading] = useState(mode === 'existing' || !!candidateId);
  const [assessment, setAssessment] = useState(null);
  const [status, setStatus] = useState(''); // ACTIVE, FUTURE, CLOSED
  const [errorMessage, setErrorMessage] = useState('');
  const [initialLoadError, setInitialLoadError] = useState('');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [latestToast, setLatestToast] = useState(null); // { message, type }
  const [localRegNumber, setLocalRegNumber] = useState(null);
  const [regCopied, setRegCopied] = useState(false);

  // In edit mode, all tabs are always accessible
  useEffect(() => {
    if (mode === 'existing') setMaxAllowedTab(3);
  }, [mode]);

  const showToast = (message, type) => {
    setSaveSuccessMsg(type === 'success' ? message : '');
    setErrorMessage(type === 'error' ? message : '');
    setLatestToast({ message, type });
  };

  const dismissToast = () => {
    setSaveSuccessMsg('');
    setErrorMessage('');
    setLatestToast(null);
  };
  const hasFetchedDraft = useRef(false);



  // Reset store if visiting for the first time in the current session
  useEffect(() => {
    const allowed = sessionStorage.getItem('allowed_entry') === 'true';
    const initialized = sessionStorage.getItem('registration_initialized') === 'true';

    if (!allowed && !initialized) {
      // Direct URL entry, redirect back to landing page
      navigate(`/drive/reg/${assessment_url_key}`, { replace: true });
      return;
    }

    // Clean allowed entry token since entry was successful
    sessionStorage.removeItem('allowed_entry');

    if (!initialized) {
      resetStore();
      sessionStorage.setItem('registration_initialized', 'true');
    }
  }, [resetStore, navigate, assessment_url_key]);

  const [colleges, setColleges] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryGroups, setCategoryGroups] = useState([]);
  const [courseBranchMaps, setCourseBranchMaps] = useState([]);
  const [saving, setSaving] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [newDraftToken, setNewDraftToken] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);

  const [formErrors, setFormErrors] = useState({});

  // 1. Initial Assessment Verification Check
  useEffect(() => {
    if (!assessment_url_key) {
      navigate('/404', { replace: true });
      return;
    }

    const checkAssessment = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/frontend/registration/${assessment_url_key}`);
        if (response.data?.success) {
          const resData = response.data.data;
          setAssessment(resData);
          setStatus(resData.status);
        } else {
          navigate('/404', { replace: true });
        }
      } catch (err) {
        console.error('Error fetching assessment info:', err);
        if (err.response?.status === 404) {
          navigate('/404', { replace: true });
        } else {
          setInitialLoadError(err.response?.data?.error?.message || err.message || 'Failed to load assessment information.');
        }
      } finally {
        setLoading(false);
      }
    };

    checkAssessment();
  }, [assessment_url_key, navigate]);

  // 2. Fetch Academic Options Mapped/Required for Assessment (Colleges, Designations, Courses, Branches)
  useEffect(() => {
    if (assessment_url_key && status === 'ACTIVE') {
      axios.get(`${API_BASE_URL}/frontend/registration/${assessment_url_key}/academic-options`)
        .then(res => {
          if (res.data?.success) {
            const { colleges, designations, courses, branches, courseBranchMaps, categories, categoryGroups } = res.data.data;
            setColleges(colleges || []);
            setDesignations(designations || []);
            setCourses(courses || []);
            setBranches(branches || []);
            setCourseBranchMaps(courseBranchMaps || []);
            setCategories(categories || []);
            setCategoryGroups(categoryGroups || []);
          }
        })
        .catch(err => {
          console.error('Failed to load academic metadata options:', err);
        });
    }
  }, [assessment_url_key, status]);

  // Auto-select when only one option is available for college, course, or branch
  useEffect(() => {
    if (colleges.length === 1 && !formData.college_id) {
      setFormData(prev => ({ ...prev, college_id: String(colleges[0].college_id) }));
    }
  }, [colleges]);

  useEffect(() => {
    if (courses.length === 1 && !formData.course_id) {
      setFormData(prev => ({ ...prev, course_id: String(courses[0].course_id), branch_id: '' }));
    }
  }, [courses]);

  useEffect(() => {
    if (!formData.course_id) return;
    const allowedBranchIds = courseBranchMaps
      .filter(m => String(m.course_id) === String(formData.course_id))
      .map(m => m.branch_id);
    const filteredBranches = branches.filter(b => allowedBranchIds.includes(b.branch_id));
    if (filteredBranches.length === 1 && !formData.branch_id) {
      setFormData(prev => ({ ...prev, branch_id: String(filteredBranches[0].branch_id) }));
    }
  }, [formData.course_id, branches, courseBranchMaps]);

  // 3. Fetch and Reconcile Candidate Draft data on mount
  useEffect(() => {
    if (status !== 'ACTIVE') return;
    if (hasFetchedDraft.current) return;

    if (mode === 'existing' || candidateId) {
      hasFetchedDraft.current = true;

      const fetchDraftData = async () => {
        try {
          setDraftLoading(true);
          const response = await axios.get(`${API_BASE_URL}/frontend/registration/draft-data?assessment_id=${assessment.assessment_id}`);
          if (response.data?.success) {
            const dbData = response.data.data;

            setFormData((prev) => {
              const merged = { ...prev };
              for (const key in dbData) {
                if (dbData[key] !== undefined && dbData[key] !== null) {
                  let dbVal = dbData[key];
                  if (['physics_marks', 'chemistry_marks', 'maths_marks'].includes(key) && dbVal !== '') {
                    dbVal = Math.round(Number(dbVal));
                  }

                  // For critical select inputs and candidate IDs, always force overwrite with DB values if the DB has a value
                  if (['education_track', 'hsc_stream', 'candidate_id', 'college_id', 'course_id', 'branch_id', 'interested_designation_id', 'category_id', 'category_ids', 'education_board', 'mobile_number', 'alternate_mobile_number', 'current_backlog_count'].includes(key)) {
                    if (dbVal !== undefined && dbVal !== null && dbVal !== '') {
                      merged[key] = dbVal;
                    }
                  } else if (prev[key] === '' || prev[key] === null || prev[key] === undefined) {
                    merged[key] = dbVal;
                  } else if (String(prev[key]) !== String(dbVal)) {
                    // Keep local changes if they differ
                    merged[key] = prev[key];
                  } else {
                    merged[key] = dbVal;
                  }
                }
              }
              // Explicitly set derived checkbox properties and category arrays
              merged.appeared_jee = !!(dbData.jee_percentile && dbData.jee_percentile !== '' && Number(dbData.jee_percentile) > 0);
              merged.appeared_gujcet = !!(dbData.gujcet_percentile && dbData.gujcet_percentile !== '' && Number(dbData.gujcet_percentile) > 0);
              merged.is_whatsapp_number = dbData.alternate_mobile_number ? 0 : 1;
              if (dbData.category_ids && Array.isArray(dbData.category_ids) && dbData.category_ids.length > 0) {
                merged.category_ids = dbData.category_ids.map(String);
                merged.category_id = String(dbData.category_ids[0]);
              } else if (dbData.category_id) {
                merged.category_ids = [String(dbData.category_id)];
                merged.category_id = String(dbData.category_id);
              }
              return merged;
            });

            if (dbData.candidate_id) {
              setCandidateId(dbData.candidate_id);
            }

            if (dbData.registration_number) {
              setRegistrationNumber(dbData.registration_number);
              setLocalRegNumber(dbData.registration_number);
            }

            if (dbData.is_submitted) {
              setIsSubmitted(true);
            }

            const tab1Snapshot = {
              first_name: dbData.first_name || '',
              middle_name: dbData.middle_name || '',
              surname: dbData.surname || '',
              email: dbData.email || '',
              mobile_number: dbData.mobile_number || '',
              alternate_mobile_number: dbData.alternate_mobile_number || '',
              is_whatsapp_number: dbData.alternate_mobile_number ? 0 : 1,
              gender: dbData.gender || '',
              dob: dbData.dob || ''
            };
            if (isTabComplete(1, tab1Snapshot)) setLastSavedTab1(tab1Snapshot);

            const tab2Snapshot = {
              college_id: dbData.college_id || '',
              interested_designation_id: dbData.interested_designation_id || '',
              category_id: dbData.category_id || '',
              course_id: dbData.course_id || '',
              branch_id: dbData.branch_id || '',
              graduation_year: dbData.graduation_year || '',
              current_semester: dbData.current_semester || '',
              current_backlog_count: dbData.current_backlog_count || '0',
              cgpa_score: dbData.cgpa_score || '',
              education_board: dbData.education_board || '',
              ssc_percentage_percentile: dbData.ssc_percentage_percentile || '',
              education_track: dbData.education_track || '',
              diploma_percentage: dbData.diploma_percentage || '',
              hsc_stream: dbData.hsc_stream || '',
              hsc_percentile: dbData.hsc_percentile || '',
              hsc_percentage: dbData.hsc_percentage || '',
              physics_marks: dbData.physics_marks ? Math.round(Number(dbData.physics_marks)) : '',
              chemistry_marks: dbData.chemistry_marks ? Math.round(Number(dbData.chemistry_marks)) : '',
              maths_marks: dbData.maths_marks ? Math.round(Number(dbData.maths_marks)) : '',
              jee_percentile: dbData.jee_percentile || '',
              appeared_jee: !!(dbData.jee_percentile && dbData.jee_percentile !== '' && Number(dbData.jee_percentile) > 0),
              gujcet_percentile: dbData.gujcet_percentile || '',
              appeared_gujcet: !!(dbData.gujcet_percentile && dbData.gujcet_percentile !== '' && Number(dbData.gujcet_percentile) > 0)
            };
            if (isTabComplete(2, tab2Snapshot)) setLastSavedTab2(tab2Snapshot);

            if (dbData.college_id && dbData.course_id && dbData.branch_id) {
              setMaxAllowedTab(Math.max(maxAllowedTab, 3));
            } else if (dbData.candidate_id) {
              setMaxAllowedTab(Math.max(maxAllowedTab, 2));
            }

            // Restore tab3 saved state if documents were previously uploaded
            if (dbData.existing_resume_name && dbData.existing_profile_photo_name) {
              const tab3Snapshot = {
                resume: null,
                profile_photo: null,
                linkedin_url: dbData.linkedin_url || '',
                github_url: dbData.github_url || '',
                portfolio_url: dbData.portfolio_url || ''
              };
              if (isTabComplete(3, { existing_resume_name: dbData.existing_resume_name, existing_profile_photo_name: dbData.existing_profile_photo_name })) {
                setLastSavedTab3(tab3Snapshot);
              }
            }
          } else if (response.data?.code === 'SESSION_EXPIRED') {
            resetStore();
            navigate(`/drive/reg/${assessment_url_key}?session_expired=true`, { replace: true });
          } else {
            if (mode === 'existing') {
              navigate(`/drive/reg/${assessment_url_key}`, { replace: true });
            }
          }
        } catch (err) {
          console.error('Failed to load draft candidate details:', err);
        } finally {
          setDraftLoading(false);
        }
      };

      fetchDraftData();
    } else {
      setDraftLoading(false);
    }
  }, [status, mode, candidateId, resetStore, assessment_url_key, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    const integerFields = [
      'physics_marks',
      'chemistry_marks',
      'maths_marks',
      'current_semester',
      'current_backlog_count',
      'mobile_number',
      'alternate_mobile_number'
    ];

    const decimalFields = [
      'cgpa_score',
      'ssc_percentage_percentile',
      'hsc_percentile',
      'hsc_percentage',
      'diploma_percentage',
      'jee_percentile',
      'gujcet_percentile'
    ];

    let sanitizedValue = value;
    if (typeof value === 'string') {
      if (integerFields.includes(name)) {
        sanitizedValue = value.replace(/[^0-9]/g, '');
        if (name === 'mobile_number' || name === 'alternate_mobile_number') {
          sanitizedValue = sanitizedValue.slice(0, 10);
        }
      } else if (decimalFields.includes(name)) {
        sanitizedValue = value.replace(/[^0-9.]/g, '');
        const parts = sanitizedValue.split('.');
        if (parts.length > 2) {
          sanitizedValue = parts[0] + '.' + parts.slice(1).join('');
        }
      }
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: sanitizedValue };

      if (name === 'category_ids') {
        const arr = Array.isArray(sanitizedValue) ? sanitizedValue : (sanitizedValue ? [sanitizedValue] : []);
        updated.category_ids = arr;
        updated.category_id = arr[0] || '';
      } else if (name === 'category_id') {
        const arr = Array.isArray(sanitizedValue) ? sanitizedValue : (sanitizedValue ? [sanitizedValue] : []);
        updated.category_ids = arr;
        updated.category_id = arr[0] || '';
      } else if (name === 'interested_designation_id') {
        const selected = designations.find(d => String(d.designation_id) === String(sanitizedValue));
        if (!selected || selected.is_technical !== 1) {
          updated.category_id = '';
          updated.category_ids = [];
        }
      } else if (name === 'course_id') {
        updated.branch_id = '';
      } else if (name === 'education_track') {
        if (sanitizedValue === 'Diploma') {
          updated.education_board = '';
          updated.hsc_stream = '';
          updated.hsc_percentile = '';
          updated.hsc_percentage = '';
          updated.physics_marks = '';
          updated.chemistry_marks = '';
          updated.maths_marks = '';
        } else if (sanitizedValue === 'HSC') {
          updated.diploma_percentage = '';
        }
      } else if (name === 'education_board') {
        if (sanitizedValue === 'GSEB') {
          updated.hsc_percentage = '';
        } else if (sanitizedValue === 'CBSE') {
          updated.hsc_percentile = '';
        }
      } else if (name === 'hsc_stream') {
        if (sanitizedValue !== 'Science') {
          updated.physics_marks = '';
          updated.chemistry_marks = '';
          updated.maths_marks = '';
        }
      } else if (name === 'appeared_jee') {
        if (!sanitizedValue) {
          updated.jee_percentile = '';
        }
      } else if (name === 'appeared_gujcet') {
        if (!sanitizedValue) {
          updated.gujcet_percentile = '';
        }
      }

      return updated;
    });

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: null }));
    }

    // Clear validation errors for hidden fields
    if (name === 'education_track') {
      setFormErrors((prev) => {
        const copy = { ...prev };
        if (value === 'Diploma') {
          delete copy.education_board;
          delete copy.hsc_stream;
          delete copy.hsc_percentile;
          delete copy.hsc_percentage;
          delete copy.physics_marks;
          delete copy.chemistry_marks;
          delete copy.maths_marks;
        } else if (value === 'HSC') {
          delete copy.diploma_percentage;
        }
        return copy;
      });
    } else if (name === 'education_board') {
      setFormErrors((prev) => {
        const copy = { ...prev };
        if (value === 'GSEB') {
          delete copy.hsc_percentage;
        } else if (value === 'CBSE') {
          delete copy.hsc_percentile;
        }
        return copy;
      });
    } else if (name === 'hsc_stream' && value !== 'Science') {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.physics_marks;
        delete copy.chemistry_marks;
        delete copy.maths_marks;
        return copy;
      });
    } else if (name === 'appeared_jee' && !value) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.jee_percentile;
        return copy;
      });
    } else if (name === 'appeared_gujcet' && !value) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.gujcet_percentile;
        return copy;
      });
    }
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    if (files && files.length > 0) {
      const file = files[0];

      if (name === 'profile_photo') {
        // 1. File size check (2MB)
        if (file.size > 2 * 1024 * 1024) {
          setFormErrors((prev) => ({ ...prev, profile_photo: 'Photo size must be less than 2 MB' }));
          setFormData((prev) => ({ ...prev, profile_photo: null }));
          return;
        }

        // 2. Image dimensions check (minimum 200 x 200)
        const img = new Image();
        img.src = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(img.src);
          if (img.width < 200 || img.height < 200) {
            setFormErrors((prev) => ({
              ...prev,
              profile_photo: `Photo dimensions must be at least 200 x 200 pixels (Selected: ${img.width}x${img.height}px)`
            }));
            setFormData((prev) => ({ ...prev, profile_photo: null }));
          } else {
            setFormData((prev) => ({ ...prev, profile_photo: file }));
            setFormErrors((prev) => ({ ...prev, profile_photo: null }));
          }
        };
        img.onerror = () => {
          setFormErrors((prev) => ({ ...prev, profile_photo: 'Invalid image file' }));
          setFormData((prev) => ({ ...prev, profile_photo: null }));
        };
      } else if (name === 'resume') {
        // PDF format check
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          setFormErrors((prev) => ({ ...prev, resume: 'Only PDF files are allowed for resume.' }));
          setFormData((prev) => ({ ...prev, resume: null }));
          return;
        }
        // Size check for resume (5MB)
        if (file.size > 5 * 1024 * 1024) {
          setFormErrors((prev) => ({ ...prev, resume: 'Resume size must be less than 5 MB' }));
          setFormData((prev) => ({ ...prev, resume: null }));
        } else {
          setFormData((prev) => ({ ...prev, resume: file }));
          setFormErrors((prev) => ({ ...prev, resume: null }));
        }
      }
    }
  };

  // Full validation — required fields + format checks (used on submit or when already submitted)
  const validateTabFull = (tabIndex) => {
    const errors = {};
    if (tabIndex === 1) {
      if (!formData.first_name.trim()) errors.first_name = 'First name is required';
      if (!formData.surname.trim()) errors.surname = 'Surname is required';
      if (!formData.email.trim()) {
        errors.email = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        errors.email = 'Invalid email address';
      }
      if (!formData.mobile_number.trim()) {
        errors.mobile_number = 'Mobile number is required';
      } else if (!/^[0-9]{10}$/.test(formData.mobile_number.trim())) {
        errors.mobile_number = 'Mobile number must be exactly 10 digits';
      }
      if (formData.is_whatsapp_number === 0 || formData.is_whatsapp_number === '0' || formData.is_whatsapp_number === false) {
        if (!formData.alternate_mobile_number || !formData.alternate_mobile_number.trim()) {
          errors.alternate_mobile_number = 'WhatsApp number is required';
        } else if (!/^[0-9]{10}$/.test(formData.alternate_mobile_number.trim())) {
          errors.alternate_mobile_number = 'WhatsApp number must be exactly 10 digits';
        }
      }
      if (!formData.gender) errors.gender = 'Gender selection is required';
      if (!formData.dob) {
        errors.dob = 'Date of birth is required';
      } else {
        const selectedDate = new Date(formData.dob);
        const limitDate = new Date();
        limitDate.setFullYear(limitDate.getFullYear() - 20);
        limitDate.setHours(0, 0, 0, 0);
        selectedDate.setHours(0, 0, 0, 0);
        if (selectedDate > limitDate) {
          errors.dob = 'You must be at least 20 years old to register';
        }
      }
    } else if (tabIndex === 2) {
      if (colleges.length > 0 && !formData.college_id) errors.college_id = 'College selection is required';
      if (designations.length > 0 && !formData.interested_designation_id) errors.interested_designation_id = 'Designation selection is required';
      const selDes = designations.find(d => String(d.designation_id) === String(formData.interested_designation_id));
      if (categories.length > 0 && selDes?.is_technical === 1 && !formData.category_id) errors.category_id = 'Technology selection is required';
      if (!formData.course_id) errors.course_id = 'Course selection is required';
      if (!formData.branch_id) errors.branch_id = 'Branch selection is required';
      if (!formData.graduation_year) errors.graduation_year = 'Graduation year is required';
      if (!formData.current_semester) errors.current_semester = 'Current semester is required';
      if (!formData.cgpa_score) { errors.cgpa_score = 'CGPA is required'; }
      else if (isNaN(formData.cgpa_score) || Number(formData.cgpa_score) <= 0 || Number(formData.cgpa_score) > 10) errors.cgpa_score = 'Must be greater than 0 and up to 10';
      if (!formData.ssc_percentage_percentile) { errors.ssc_percentage_percentile = 'SSC percentage/percentile is required'; }
      else if (isNaN(formData.ssc_percentage_percentile) || Number(formData.ssc_percentage_percentile) <= 0 || Number(formData.ssc_percentage_percentile) > 100) errors.ssc_percentage_percentile = 'Must be greater than 0 and up to 100';
      if (!formData.education_track) {
        errors.education_track = 'Education track is required';
      } else if (formData.education_track === 'Diploma') {
        if (!formData.diploma_percentage) { errors.diploma_percentage = 'Diploma percentage is required'; }
        else if (isNaN(formData.diploma_percentage) || Number(formData.diploma_percentage) <= 0 || Number(formData.diploma_percentage) > 100) errors.diploma_percentage = 'Must be greater than 0 and up to 100';
      } else if (formData.education_track === 'HSC') {
        if (!formData.education_board) { errors.education_board = 'Education Board is required'; }
        else if (formData.education_board === 'GSEB') {
          if (!formData.hsc_percentile) { errors.hsc_percentile = 'HSC percentile is required'; }
          else if (isNaN(formData.hsc_percentile) || Number(formData.hsc_percentile) <= 0 || Number(formData.hsc_percentile) > 100) errors.hsc_percentile = 'Must be greater than 0 and up to 100';
        } else if (formData.education_board === 'CBSE') {
          if (!formData.hsc_percentage) { errors.hsc_percentage = 'HSC percentage is required'; }
          else if (isNaN(formData.hsc_percentage) || Number(formData.hsc_percentage) <= 0 || Number(formData.hsc_percentage) > 100) errors.hsc_percentage = 'Must be greater than 0 and up to 100';
        }
        if (!formData.hsc_stream) { errors.hsc_stream = 'HSC stream selection is required'; }
        else if (formData.hsc_stream === 'Science') {
          if (!formData.physics_marks) { errors.physics_marks = 'Physics mark is required'; }
          else if (!/^\d+$/.test(String(formData.physics_marks).trim())) { errors.physics_marks = 'Must be an integer'; }
          else if (Number(formData.physics_marks) <= 0 || Number(formData.physics_marks) > 100) errors.physics_marks = 'Must be greater than 0 and up to 100';
          if (!formData.chemistry_marks) { errors.chemistry_marks = 'Chemistry mark is required'; }
          else if (!/^\d+$/.test(String(formData.chemistry_marks).trim())) { errors.chemistry_marks = 'Must be an integer'; }
          else if (Number(formData.chemistry_marks) <= 0 || Number(formData.chemistry_marks) > 100) errors.chemistry_marks = 'Must be greater than 0 and up to 100';
          if (!formData.maths_marks) { errors.maths_marks = 'Maths mark is required'; }
          else if (!/^\d+$/.test(String(formData.maths_marks).trim())) { errors.maths_marks = 'Must be an integer'; }
          else if (Number(formData.maths_marks) <= 0 || Number(formData.maths_marks) > 100) errors.maths_marks = 'Must be greater than 0 and up to 100';
        }
      }
      if (formData.appeared_jee) {
        if (!formData.jee_percentile) { errors.jee_percentile = 'JEE Percentile is required'; }
        else if (isNaN(formData.jee_percentile) || Number(formData.jee_percentile) <= 0 || Number(formData.jee_percentile) > 100) errors.jee_percentile = 'Must be greater than 0 and up to 100';
      }
      if (formData.appeared_gujcet) {
        if (!formData.gujcet_percentile) { errors.gujcet_percentile = 'GujCET Percentile is required'; }
        else if (isNaN(formData.gujcet_percentile) || Number(formData.gujcet_percentile) <= 0 || Number(formData.gujcet_percentile) > 120) errors.gujcet_percentile = 'Must be greater than 0 and up to 120';
      }
    } else if (tabIndex === 3) {
      if (!formData.resume && !formData.existing_resume_name) errors.resume = 'Resume is required';
      if (!formData.profile_photo && !formData.existing_profile_photo_name) errors.profile_photo = 'Profile photo is required';
      const urlPattern = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6}(\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=]*)?$/;
      if (formData.linkedin_url && !urlPattern.test(formData.linkedin_url)) errors.linkedin_url = 'Invalid URL format';
      if (formData.github_url && !urlPattern.test(formData.github_url)) errors.github_url = 'Invalid URL format';
      if (formData.portfolio_url && !urlPattern.test(formData.portfolio_url)) errors.portfolio_url = 'Invalid URL format';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Partial validation — format checks only, no required field enforcement (used on Save Progress / Next for tabs 2 & 3)
  const validateTabPartial = (tabIndex) => {
    const errors = {};
    if (tabIndex === 1) {
      // Tab 1 always fully validated
      return validateTabFull(1);
    } else if (tabIndex === 2) {
      if (formData.cgpa_score && (isNaN(formData.cgpa_score) || Number(formData.cgpa_score) <= 0 || Number(formData.cgpa_score) > 10)) errors.cgpa_score = 'Must be greater than 0 and up to 10';
      if (formData.ssc_percentage_percentile && (isNaN(formData.ssc_percentage_percentile) || Number(formData.ssc_percentage_percentile) <= 0 || Number(formData.ssc_percentage_percentile) > 100)) errors.ssc_percentage_percentile = 'Must be greater than 0 and up to 100';
      if (formData.diploma_percentage && (isNaN(formData.diploma_percentage) || Number(formData.diploma_percentage) <= 0 || Number(formData.diploma_percentage) > 100)) errors.diploma_percentage = 'Must be greater than 0 and up to 100';
      if (formData.hsc_percentile && (isNaN(formData.hsc_percentile) || Number(formData.hsc_percentile) <= 0 || Number(formData.hsc_percentile) > 100)) errors.hsc_percentile = 'Must be greater than 0 and up to 100';
      if (formData.hsc_percentage && (isNaN(formData.hsc_percentage) || Number(formData.hsc_percentage) <= 0 || Number(formData.hsc_percentage) > 100)) errors.hsc_percentage = 'Must be greater than 0 and up to 100';
      if (formData.physics_marks) {
        if (!/^\d+$/.test(String(formData.physics_marks).trim())) {
          errors.physics_marks = 'Must be an integer';
        } else if (Number(formData.physics_marks) <= 0 || Number(formData.physics_marks) > 100) {
          errors.physics_marks = 'Must be greater than 0 and up to 100';
        }
      }
      if (formData.chemistry_marks) {
        if (!/^\d+$/.test(String(formData.chemistry_marks).trim())) {
          errors.chemistry_marks = 'Must be an integer';
        } else if (Number(formData.chemistry_marks) <= 0 || Number(formData.chemistry_marks) > 100) {
          errors.chemistry_marks = 'Must be greater than 0 and up to 100';
        }
      }
      if (formData.maths_marks) {
        if (!/^\d+$/.test(String(formData.maths_marks).trim())) {
          errors.maths_marks = 'Must be an integer';
        } else if (Number(formData.maths_marks) <= 0 || Number(formData.maths_marks) > 100) {
          errors.maths_marks = 'Must be greater than 0 and up to 100';
        }
      }
      if (formData.appeared_jee && formData.jee_percentile && (isNaN(formData.jee_percentile) || Number(formData.jee_percentile) <= 0 || Number(formData.jee_percentile) > 100)) errors.jee_percentile = 'Must be greater than 0 and up to 100';
      if (formData.appeared_gujcet && formData.gujcet_percentile && (isNaN(formData.gujcet_percentile) || Number(formData.gujcet_percentile) <= 0 || Number(formData.gujcet_percentile) > 120)) errors.gujcet_percentile = 'Must be greater than 0 and up to 120';
    } else if (tabIndex === 3) {
      const hasAnyValue =
        formData.resume ||
        formData.profile_photo ||
        formData.existing_resume_name ||
        formData.existing_profile_photo_name ||
        formData.linkedin_url?.trim() ||
        formData.github_url?.trim() ||
        formData.portfolio_url?.trim();
      if (!hasAnyValue) {
        errors._tab3 = 'Please upload at least one file or fill in a portfolio URL before saving.';
        setFormErrors(errors);
        showToast('Please upload at least one file or fill in a portfolio URL before saving.', 'error');
        return false;
      } else {
        const urlPattern = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6}(\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=]*)?$/;
        if (formData.linkedin_url && !urlPattern.test(formData.linkedin_url)) errors.linkedin_url = 'Invalid URL format';
        if (formData.github_url && !urlPattern.test(formData.github_url)) errors.github_url = 'Invalid URL format';
        if (formData.portfolio_url && !urlPattern.test(formData.portfolio_url)) errors.portfolio_url = 'Invalid URL format';
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Checks if a tab's saved data satisfies all required fields
  const isTabComplete = (tabIndex, data) => {
    if (tabIndex === 1) {
      return !!data.first_name?.trim() && !!data.surname?.trim() &&
        !!data.email?.trim() && /\S+@\S+\.\S+/.test(data.email) &&
        /^[0-9]{10}$/.test(data.mobile_number?.trim() || '') &&
        !!data.gender && !!data.dob;
    }
    if (tabIndex === 2) {
      if (!data.course_id || !data.branch_id || !data.graduation_year ||
        !data.current_semester || !data.cgpa_score || !data.ssc_percentage_percentile ||
        !data.education_track) return false;
      if (Number(data.cgpa_score) <= 0 || Number(data.ssc_percentage_percentile) <= 0) return false;
      if (data.education_track === 'Diploma' && (!data.diploma_percentage || Number(data.diploma_percentage) <= 0)) return false;
      if (data.education_track === 'HSC') {
        if (!data.education_board) return false;
        if (data.education_board === 'GSEB' && (!data.hsc_percentile || Number(data.hsc_percentile) <= 0)) return false;
        if (data.education_board === 'CBSE' && (!data.hsc_percentage || Number(data.hsc_percentage) <= 0)) return false;
        if (!data.hsc_stream) return false;
        if (data.hsc_stream === 'Science' && (!data.physics_marks || Number(data.physics_marks) <= 0 || !data.chemistry_marks || Number(data.chemistry_marks) <= 0 || !data.maths_marks || Number(data.maths_marks) <= 0)) return false;
      }
      return true;
    }
    if (tabIndex === 3) {
      return !!(data.existing_resume_name || data.resume) &&
        !!(data.existing_profile_photo_name || data.profile_photo);
    }
    return false;
  };

  const isTabDirty = (tabIndex) => {
    const normalize = (val) => (val === null || val === undefined ? '' : String(val).trim());

    if (tabIndex === 1) {
      if (!lastSavedTab1) return true;
      return (
        normalize(formData.first_name) !== normalize(lastSavedTab1.first_name) ||
        normalize(formData.middle_name) !== normalize(lastSavedTab1.middle_name) ||
        normalize(formData.surname) !== normalize(lastSavedTab1.surname) ||
        normalize(formData.email) !== normalize(lastSavedTab1.email) ||
        normalize(formData.mobile_number) !== normalize(lastSavedTab1.mobile_number) ||
        normalize(formData.alternate_mobile_number) !== normalize(lastSavedTab1.alternate_mobile_number) ||
        normalize(formData.is_whatsapp_number) !== normalize(lastSavedTab1.is_whatsapp_number) ||
        normalize(formData.gender) !== normalize(lastSavedTab1.gender) ||
        normalize(formData.dob) !== normalize(lastSavedTab1.dob)
      );
    }
    if (tabIndex === 2) {
      if (!lastSavedTab2) return true;
      return (
        normalize(formData.college_id) !== normalize(lastSavedTab2.college_id) ||
        normalize(formData.interested_designation_id) !== normalize(lastSavedTab2.interested_designation_id) ||
        normalize(formData.category_id) !== normalize(lastSavedTab2.category_id) ||
        normalize(formData.course_id) !== normalize(lastSavedTab2.course_id) ||
        normalize(formData.branch_id) !== normalize(lastSavedTab2.branch_id) ||
        normalize(formData.graduation_year) !== normalize(lastSavedTab2.graduation_year) ||
        normalize(formData.current_semester) !== normalize(lastSavedTab2.current_semester) ||
        normalize(formData.current_backlog_count) !== normalize(lastSavedTab2.current_backlog_count) ||
        normalize(formData.cgpa_score) !== normalize(lastSavedTab2.cgpa_score) ||
        normalize(formData.education_board) !== normalize(lastSavedTab2.education_board) ||
        normalize(formData.ssc_percentage_percentile) !== normalize(lastSavedTab2.ssc_percentage_percentile) ||
        normalize(formData.education_track) !== normalize(lastSavedTab2.education_track) ||
        normalize(formData.diploma_percentage) !== normalize(lastSavedTab2.diploma_percentage) ||
        normalize(formData.hsc_stream) !== normalize(lastSavedTab2.hsc_stream) ||
        normalize(formData.hsc_percentile) !== normalize(lastSavedTab2.hsc_percentile) ||
        normalize(formData.hsc_percentage) !== normalize(lastSavedTab2.hsc_percentage) ||
        normalize(formData.physics_marks) !== normalize(lastSavedTab2.physics_marks) ||
        normalize(formData.chemistry_marks) !== normalize(lastSavedTab2.chemistry_marks) ||
        normalize(formData.maths_marks) !== normalize(lastSavedTab2.maths_marks) ||
        normalize(formData.jee_percentile) !== normalize(lastSavedTab2.jee_percentile) ||
        normalize(formData.appeared_jee) !== normalize(lastSavedTab2.appeared_jee) ||
        normalize(formData.gujcet_percentile) !== normalize(lastSavedTab2.gujcet_percentile) ||
        normalize(formData.appeared_gujcet) !== normalize(lastSavedTab2.appeared_gujcet)
      );
    }
    if (tabIndex === 3) {
      if (!lastSavedTab3) return true;
      return (
        formData.resume !== lastSavedTab3.resume ||
        formData.profile_photo !== lastSavedTab3.profile_photo ||
        normalize(formData.linkedin_url) !== normalize(lastSavedTab3.linkedin_url) ||
        normalize(formData.github_url) !== normalize(lastSavedTab3.github_url) ||
        normalize(formData.portfolio_url) !== normalize(lastSavedTab3.portfolio_url)
      );
    }
    return true;
  };



  // Independent Tab Progress Save Action
  const saveTab = async (tabIndex, isSubmit = false, isNextStep = false) => {
    // Use full validation on submit or when candidate already submitted; partial otherwise for tabs 2 & 3
    const useFullValidation = isSubmit || isSubmitted;
    const valid = useFullValidation ? validateTabFull(tabIndex) : validateTabPartial(tabIndex);
    if (!valid) return false;

    // If the data hasn't been changed since the last successful save, skip API call and proceed
    if (!isTabDirty(tabIndex) && !isSubmit) {
      if (!isNextStep) {
        showToast('No changes detected since last save.', 'success');
      }
      return true;
    }

    setSaving(true);
    setLatestToast(null);

    try {
      if (tabIndex === 1) {
        const payload = {
          candidate_id: candidateId,
          assessment_id: assessment.assessment_id,
          first_name: formData.first_name,
          middle_name: formData.middle_name,
          surname: formData.surname,
          email: formData.email,
          mobile_number: formData.mobile_number,
          alternate_mobile_number: formData.alternate_mobile_number,
          is_whatsapp_number: (formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === '1' || formData.is_whatsapp_number === true) ? 1 : 0,
          dob: formData.dob,
          gender: formData.gender
        };

        const response = await axios.post(`${API_BASE_URL}/frontend/registration/personal`, payload);
        if (response.data?.success) {
          const isFirstSave = !candidateId;
          const token = response.data.data.draft_token;
          const regNumber = response.data.data.registration_number;

          setCandidateId(response.data.data.candidate_id);
          if (regNumber) {
            setRegistrationNumber(regNumber);
            setLocalRegNumber(regNumber);
          }
          const tab1Saved = {
            first_name: formData.first_name,
            middle_name: formData.middle_name,
            surname: formData.surname,
            email: formData.email,
            mobile_number: formData.mobile_number,
            alternate_mobile_number: formData.alternate_mobile_number,
            is_whatsapp_number: (formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === '1' || formData.is_whatsapp_number === true) ? 1 : 0,
            gender: formData.gender,
            dob: formData.dob
          };
          if (isTabComplete(1, tab1Saved)) setLastSavedTab1(tab1Saved);
          setMaxAllowedTab((prev) => Math.max(prev, 2));
          // Only show toast if NOT a first-time save (first save shows token modal instead)
          if (!isFirstSave) {
            showToast('Personal details saved successfully.', 'success');
          }
          setSaving(false);

          if (isFirstSave && token) {
            setNewDraftToken(token);
            setShowTokenModal(true);
          }
          return true;
        } else if (response.data?.code === 'SESSION_EXPIRED') {
          resetStore();
          navigate(`/drive/reg/${assessment_url_key}?session_expired=true`, { replace: true });
          setSaving(false);
          return false;
        } else if (response.data?.code === 'EMAIL_EXISTS') {
          setFormErrors((prev) => ({
            ...prev,
            email: 'seems registration with this email is already exists, please try with another email.'
          }));
          setSaving(false);
          return false;
        } else {
          showToast(response.data?.message || 'Failed to save personal details.', 'error');
          setSaving(false);
          return false;
        }
      } else if (tabIndex === 2) {
        if (!candidateId) {
          showToast('Please save Personal details (Step 1) before saving academic details.', 'error');
          setSaving(false);
          return false;
        }

        const activeCatIds = (Array.isArray(formData.category_ids) && formData.category_ids.length > 0)
          ? formData.category_ids.map(String)
          : (formData.category_id ? [String(formData.category_id)] : []);

        const isTechnicalCategoryRequired = (categories.length > 0 && designations.find(d => String(d.designation_id) === String(formData.interested_designation_id))?.is_technical === 1);

        const payload = {
          candidate_id: candidateId,
          college_id: colleges.length > 0 ? formData.college_id : null,
          course_id: formData.course_id,
          branch_id: formData.branch_id,
          graduation_year: formData.graduation_year,
          current_semester: formData.current_semester,
          current_backlog_count: formData.current_backlog_count,
          cgpa_score: formData.cgpa_score,
          education_board: formData.education_board,
          ssc_percentage_percentile: formData.ssc_percentage_percentile,
          education_track: formData.education_track,
          diploma_percentage: formData.diploma_percentage,
          hsc_stream: formData.hsc_stream,
          hsc_percentile: formData.hsc_percentile,
          hsc_percentage: formData.hsc_percentage,
          physics_marks: formData.physics_marks,
          chemistry_marks: formData.chemistry_marks,
          maths_marks: formData.maths_marks,
          jee_percentile: formData.appeared_jee ? formData.jee_percentile : null,
          gujcet_percentile: formData.appeared_gujcet ? formData.gujcet_percentile : null,
          interested_designation_id: designations.length > 0 ? formData.interested_designation_id : null,
          category_id: isTechnicalCategoryRequired ? (activeCatIds[0] || null) : null,
          category_ids: isTechnicalCategoryRequired ? activeCatIds : []
        };

        const response = await axios.post(`${API_BASE_URL}/frontend/registration/academic`, payload);
        if (response.data?.success) {
          const tab2Saved = {
            college_id: formData.college_id,
            interested_designation_id: formData.interested_designation_id,
            category_id: formData.category_id,
            course_id: formData.course_id,
            branch_id: formData.branch_id,
            graduation_year: formData.graduation_year,
            current_semester: formData.current_semester,
            current_backlog_count: formData.current_backlog_count,
            cgpa_score: formData.cgpa_score,
            education_board: formData.education_board,
            ssc_percentage_percentile: formData.ssc_percentage_percentile,
            education_track: formData.education_track,
            diploma_percentage: formData.diploma_percentage,
            hsc_stream: formData.hsc_stream,
            hsc_percentile: formData.hsc_percentile,
            hsc_percentage: formData.hsc_percentage,
            physics_marks: formData.physics_marks,
            chemistry_marks: formData.chemistry_marks,
            maths_marks: formData.maths_marks,
            jee_percentile: formData.appeared_jee ? formData.jee_percentile : '',
            appeared_jee: formData.appeared_jee,
            gujcet_percentile: formData.appeared_gujcet ? formData.gujcet_percentile : '',
            appeared_gujcet: formData.appeared_gujcet
          };
          if (isTabComplete(2, tab2Saved)) setLastSavedTab2(tab2Saved);
          else setLastSavedTab2(null);
          setMaxAllowedTab((prev) => Math.max(prev, 3));
          showToast('Academic details saved successfully.', 'success');
          setSaving(false);
          return true;
        } else if (response.data?.code === 'SESSION_EXPIRED') {
          resetStore();
          navigate(`/drive/reg/${assessment_url_key}?session_expired=true`, { replace: true });
          setSaving(false);
          return false;
        } else {
          showToast(response.data?.message || 'Failed to save academic details.', 'error');
          setSaving(false);
          return false;
        }
      } else if (tabIndex === 3) {
        if (!candidateId) {
          showToast('Please save Personal info (Step 1) before saving documents.', 'error');
          setSaving(false);
          return false;
        }

        const data = new FormData();
        data.append('candidate_id', candidateId);
        data.append('assessment_id', assessment.assessment_id);
        data.append('linkedin_url', formData.linkedin_url || '');
        data.append('github_url', formData.github_url || '');
        data.append('portfolio_url', formData.portfolio_url || '');
        data.append('is_submit', isSubmit ? 'true' : 'false');

        if (formData.resume) {
          data.append('resume', formData.resume);
        }
        if (formData.profile_photo) {
          data.append('profile_photo', formData.profile_photo);
        }

        const response = await axios.post(`${API_BASE_URL}/frontend/registration/documents`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (response.data?.success) {
          const { resume_path, resume_name, photo_path, photo_name, registration_number } = response.data.data || {};
          if (registration_number) {
            setRegistrationNumber(registration_number);
            setLocalRegNumber(registration_number);
          }
          const tab3Saved = {
            resume: null,
            profile_photo: null,
            linkedin_url: formData.linkedin_url,
            github_url: formData.github_url,
            portfolio_url: formData.portfolio_url
          };
          const resumePresent = resume_name || formData.resume?.name || formData.existing_resume_name;
          const photoPresent = photo_name || formData.profile_photo?.name || formData.existing_profile_photo_name;
          if (resumePresent && photoPresent) setLastSavedTab3(tab3Saved);
          else setLastSavedTab3(null);
          showToast('Documents and Portfolio saved successfully.', 'success');
          setFormData(prev => ({
            ...prev,
            resume: null,
            existing_resume_name: resume_name || (formData.resume ? formData.resume.name : prev.existing_resume_name),
            existing_resume_path: resume_path || prev.existing_resume_path,
            profile_photo: null,
            existing_profile_photo_name: photo_name || (formData.profile_photo ? formData.profile_photo.name : prev.existing_profile_photo_name),
            existing_profile_photo_path: photo_path || prev.existing_profile_photo_path,
          }));
          setSaving(false);
          return true;
        } else if (response.data?.code === 'SESSION_EXPIRED') {
          resetStore();
          navigate(`/drive/reg/${assessment_url_key}?session_expired=true`, { replace: true });
          setSaving(false);
          return false;
        } else {
          showToast(response.data?.message || 'Failed to save registration documents.', 'error');
          setSaving(false);
          return false;
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.code === 'SESSION_EXPIRED') {
        resetStore();
        navigate(`/drive/reg/${assessment_url_key}?session_expired=true`, { replace: true });
        setSaving(false);
        return false;
      }

      // Handle ValidationError details from backend Joi schema validation
      if (err.response?.data?.error?.name === 'ValidationError' && Array.isArray(err.response.data.error.details)) {
        const backendErrs = {};
        err.response.data.error.details.forEach(detail => {
          backendErrs[detail.field] = detail.message;
        });
        setFormErrors(backendErrs);
        showToast('Please fix the validation errors displayed on the page.', 'error');
      } else {
        showToast(err.response?.data?.error?.message || err.response?.data?.message || err.message || 'An error occurred while saving.', 'error');
      }

      setSaving(false);
      return false;
    }
  };

  // Validates all tabs and returns { valid, failedTabs }
  const validateAllTabsForSubmit = () => {
    const tab1Errors = {};
    const tab2Errors = {};
    const tab3Errors = {};

    // Tab 1
    if (!formData.first_name.trim()) tab1Errors.first_name = 'First name is required';
    if (!formData.surname.trim()) tab1Errors.surname = 'Surname is required';
    if (!formData.email.trim()) { tab1Errors.email = 'Email is required'; }
    else if (!/\S+@\S+\.\S+/.test(formData.email)) tab1Errors.email = 'Invalid email address';
    if (!formData.mobile_number.trim()) { tab1Errors.mobile_number = 'Mobile number is required'; }
    else if (!/^[0-9]{10}$/.test(formData.mobile_number.trim())) tab1Errors.mobile_number = 'Mobile number must be exactly 10 digits';
    if (formData.is_whatsapp_number === 0 || formData.is_whatsapp_number === '0' || formData.is_whatsapp_number === false) {
      if (!formData.alternate_mobile_number?.trim()) tab1Errors.alternate_mobile_number = 'WhatsApp number is required';
      else if (!/^[0-9]{10}$/.test(formData.alternate_mobile_number.trim())) tab1Errors.alternate_mobile_number = 'WhatsApp number must be exactly 10 digits';
    }
    if (!formData.gender) tab1Errors.gender = 'Gender selection is required';
    if (!formData.dob) { tab1Errors.dob = 'Date of birth is required'; }
    else {
      const d = new Date(formData.dob), today = new Date();
      today.setHours(0, 0, 0, 0); d.setHours(0, 0, 0, 0);
      if (d > today) tab1Errors.dob = 'Date of birth cannot be in the future';
    }

    // Tab 2
    if (colleges.length > 0 && !formData.college_id) tab2Errors.college_id = 'College selection is required';
    if (designations.length > 0 && !formData.interested_designation_id) tab2Errors.interested_designation_id = 'Designation selection is required';
    const selDes = designations.find(d => String(d.designation_id) === String(formData.interested_designation_id));
    if (categories.length > 0 && selDes?.is_technical === 1 && !formData.category_id) tab2Errors.category_id = 'Technology selection is required';
    if (!formData.course_id) tab2Errors.course_id = 'Course selection is required';
    if (!formData.branch_id) tab2Errors.branch_id = 'Branch selection is required';
    if (!formData.graduation_year) tab2Errors.graduation_year = 'Graduation year is required';
    if (!formData.current_semester) tab2Errors.current_semester = 'Current semester is required';
    if (!formData.cgpa_score) { tab2Errors.cgpa_score = 'CGPA is required'; }
    else if (isNaN(formData.cgpa_score) || formData.cgpa_score < 0 || formData.cgpa_score > 10) tab2Errors.cgpa_score = 'Must be between 0 and 10';
    if (!formData.ssc_percentage_percentile) { tab2Errors.ssc_percentage_percentile = 'SSC percentage/percentile is required'; }
    else if (isNaN(formData.ssc_percentage_percentile) || formData.ssc_percentage_percentile < 0 || formData.ssc_percentage_percentile > 100) tab2Errors.ssc_percentage_percentile = 'Must be between 0 and 100';
    if (!formData.education_track) {
      tab2Errors.education_track = 'Education track is required';
    } else if (formData.education_track === 'Diploma') {
      if (!formData.diploma_percentage) { tab2Errors.diploma_percentage = 'Diploma percentage is required'; }
      else if (isNaN(formData.diploma_percentage) || formData.diploma_percentage < 0 || formData.diploma_percentage > 100) tab2Errors.diploma_percentage = 'Must be between 0 and 100';
    } else if (formData.education_track === 'HSC') {
      if (!formData.education_board) { tab2Errors.education_board = 'Education Board is required'; }
      else if (formData.education_board === 'GSEB') {
        if (!formData.hsc_percentile) { tab2Errors.hsc_percentile = 'HSC percentile is required'; }
        else if (isNaN(formData.hsc_percentile) || formData.hsc_percentile < 0 || formData.hsc_percentile > 100) tab2Errors.hsc_percentile = 'Must be between 0 and 100';
      } else if (formData.education_board === 'CBSE') {
        if (!formData.hsc_percentage) { tab2Errors.hsc_percentage = 'HSC percentage is required'; }
        else if (isNaN(formData.hsc_percentage) || formData.hsc_percentage < 0 || formData.hsc_percentage > 100) tab2Errors.hsc_percentage = 'Must be between 0 and 100';
      }
      if (!formData.hsc_stream) { tab2Errors.hsc_stream = 'HSC stream selection is required'; }
      else if (formData.hsc_stream === 'Science') {
        if (!formData.physics_marks) { tab2Errors.physics_marks = 'Physics mark is required'; }
        else if (!/^\d+$/.test(String(formData.physics_marks).trim())) { tab2Errors.physics_marks = 'Must be an integer'; }
        else if (Number(formData.physics_marks) < 0 || Number(formData.physics_marks) > 100) tab2Errors.physics_marks = 'Must be between 0 and 100';
        if (!formData.chemistry_marks) { tab2Errors.chemistry_marks = 'Chemistry mark is required'; }
        else if (!/^\d+$/.test(String(formData.chemistry_marks).trim())) { tab2Errors.chemistry_marks = 'Must be an integer'; }
        else if (Number(formData.chemistry_marks) < 0 || Number(formData.chemistry_marks) > 100) tab2Errors.chemistry_marks = 'Must be between 0 and 100';
        if (!formData.maths_marks) { tab2Errors.maths_marks = 'Maths mark is required'; }
        else if (!/^\d+$/.test(String(formData.maths_marks).trim())) { tab2Errors.maths_marks = 'Must be an integer'; }
        else if (Number(formData.maths_marks) < 0 || Number(formData.maths_marks) > 100) tab2Errors.maths_marks = 'Must be between 0 and 100';
      }
    }
    if (formData.appeared_jee) {
      if (!formData.jee_percentile) { tab2Errors.jee_percentile = 'JEE Percentile is required'; }
      else if (isNaN(formData.jee_percentile) || Number(formData.jee_percentile) < 0 || Number(formData.jee_percentile) > 100) tab2Errors.jee_percentile = 'Must be between 0 and 100';
    }
    if (formData.appeared_gujcet) {
      if (!formData.gujcet_percentile) { tab2Errors.gujcet_percentile = 'GujCET Percentile is required'; }
      else if (isNaN(formData.gujcet_percentile) || Number(formData.gujcet_percentile) < 0 || Number(formData.gujcet_percentile) > 120) tab2Errors.gujcet_percentile = 'Must be between 0 and 120';
    }

    // Tab 3
    if (!formData.resume && !formData.existing_resume_name) tab3Errors.resume = 'Resume is required';
    if (!formData.profile_photo && !formData.existing_profile_photo_name) tab3Errors.profile_photo = 'Profile photo is required';
    const urlPattern = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6}(\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=]*)?$/;
    if (formData.linkedin_url && !urlPattern.test(formData.linkedin_url)) tab3Errors.linkedin_url = 'Invalid URL format';
    if (formData.github_url && !urlPattern.test(formData.github_url)) tab3Errors.github_url = 'Invalid URL format';
    if (formData.portfolio_url && !urlPattern.test(formData.portfolio_url)) tab3Errors.portfolio_url = 'Invalid URL format';

    const failedTabs = [];
    if (Object.keys(tab1Errors).length > 0) failedTabs.push({ tab: 1, label: 'Personal Info', errors: tab1Errors });
    if (Object.keys(tab2Errors).length > 0) failedTabs.push({ tab: 2, label: 'Academic Details', errors: tab2Errors });
    if (Object.keys(tab3Errors).length > 0) failedTabs.push({ tab: 3, label: 'Documents & Portfolio', errors: tab3Errors });

    return { valid: failedTabs.length === 0, failedTabs, tab1Errors, tab2Errors, tab3Errors };
  };

  // Called by "Submit Registration" button — validate all tabs first
  const handleSubmitClick = () => {
    dismissToast();
    const { valid, failedTabs, tab1Errors, tab2Errors, tab3Errors } = validateAllTabsForSubmit();
    if (!valid) {
      const firstFailed = failedTabs[0];
      setActiveTab(firstFailed.tab);
      // Merge ALL tab errors so switching tabs still shows field errors
      setFormErrors({ ...tab1Errors, ...tab2Errors, ...tab3Errors });
      const tabNames = failedTabs.map(f => f.label).join(', ');
      showToast(`Please complete required fields in: ${tabNames}.`, 'error');
      return;
    }
    setSubmitConfirmOpen(true);
  };

  const handleNextTab = async () => {
    const success = await saveTab(activeTab, false, true);
    if (success) {
      const nextTab = activeTab + 1;
      setMaxAllowedTab((prev) => Math.max(prev, nextTab));
      setActiveTab(nextTab);
      dismissToast();
    }
  };

  const handlePrevTab = () => {
    if (activeTab > 1) {
      setActiveTab(activeTab - 1);
      dismissToast();
    }
  };

  const handleTabClick = (tabIndex) => {
    // In edit mode all tabs always accessible.
    // In create mode: tab 1 always, tab 2+ requires candidateId to exist, tab 3 requires maxAllowedTab >= 3.
    if (mode !== 'existing') {
      if (tabIndex === 2 && !candidateId) return;
      if (tabIndex === 3 && maxAllowedTab < 3) return;
    }
    setActiveTab(tabIndex);
    dismissToast();
  };

  const handleSubmit = async () => {
    dismissToast();
    // Save all tabs that have unsaved changes before final submit
    if (isTabDirty(1)) {
      const ok = await saveTab(1, true);
      if (!ok) return;
    }
    if (isTabDirty(2)) {
      const ok = await saveTab(2, true);
      if (!ok) return;
    }
    const success = await saveTab(3, true);
    if (success) {
      setIsSubmitted(true);
      setRegistrationComplete(true);
      resetStore();
      window.history.replaceState(null, '', `/drive/reg/${assessment_url_key}`);
    }
  };

  const handleCopyToken = () => {
    const textToCopy = newDraftToken;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(textToCopy)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(err => {
          console.error('Failed to copy using clipboard API, trying fallback:', err);
          fallbackCopyText(textToCopy);
        });
    } else {
      fallbackCopyText(textToCopy);
    }
  };

  const fallbackCopyText = (text) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        console.error('Fallback: Copy command was unsuccessful');
      }
    } catch (err) {
      console.error('Fallback: Oops, unable to copy', err);
    }
    document.body.removeChild(textArea);
  };

  const handleCopyText = (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => {
          setRegCopied(true);
          setTimeout(() => setRegCopied(false), 2000);
        })
        .catch(err => {
          console.error('Failed to copy using clipboard API, trying fallback:', err);
          fallbackCopyTextGeneric(text);
        });
    } else {
      fallbackCopyTextGeneric(text);
    }
  };

  const fallbackCopyTextGeneric = (text) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setRegCopied(true);
        setTimeout(() => setRegCopied(false), 2000);
      }
    } catch (err) {
      console.error('Fallback failed', err);
    }
    document.body.removeChild(textArea);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 1. Loading State
  if (loading || draftLoading) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-800">
        <div className="flex flex-col items-center">
          <Loader2 className="h-12 w-12 animate-spin text-slate-600 mb-4" />
          <p className="text-sm text-slate-600 font-medium animate-pulse">Loading registration details...</p>
        </div>
      </div>
    );
  }

  // 2. Registration Success Completed State
  if (registrationComplete) {
    return <RegistrationSuccessCard assessmentTitle={assessment?.title} registrationNumber={localRegNumber || registrationNumber} />;
  }

  // 3. Already Submitted — user tries to continue via draft token but is already registered
  if (isSubmitted && !registrationComplete) {
    return <AlreadySubmittedCard registrationNumber={localRegNumber || registrationNumber} />;
  }

  // 3. Error State
  if (initialLoadError) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-800 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-8 shadow-xl text-center">
          <AlertCircle className="mx-auto h-16 w-16 text-red-500 mb-4 animate-bounce" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Registration Error</h2>
          <p className="text-sm text-slate-500 mb-6">{initialLoadError}</p>
          <Button variant="secondary" onClick={() => window.location.reload()} className="w-full">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // 4. FUTURE State
  if (status === 'FUTURE' && assessment) {
    return <FutureState assessment={assessment} />;
  }

  // 5. CLOSED State
  if (status === 'CLOSED' && assessment) {
    return <ClosedState assessment={assessment} />;
  }

  // 5.5 UNPUBLISHED State
  if (status === 'UNPUBLISHED' && assessment) {
    return <UnpublishedState assessment={assessment} />;
  }

  // 6. ACTIVE / Form State
  return (
    <div className="w-full bg-transparent text-slate-800 py-12 px-4 sm:px-8 lg:px-12 xl:px-16 flex flex-col justify-start items-center font-sans">
      <div className="w-full max-w-[980px] mx-auto relative z-10">
        {/* Registration Form Stepper & Fields (Full Width) */}
        <div className="bg-white border border-slate-100 rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col justify-between w-full">
          <div>
            {/* Custom Stepper */}
            <div className="mb-8 pb-6 border-b border-slate-100">
              <div className="grid grid-cols-3 gap-0 max-w-2xl mx-auto relative">
                {/* Progress Line */}
                <div className="absolute top-5 left-[calc(16.67%+20px)] right-[calc(16.67%+20px)] h-0.5 bg-slate-200 z-0">
                  <div
                    className="h-full bg-orange-500 transition-all duration-500 ease-in-out"
                    style={{ width: `${((activeTab - 1) / 2) * 100}%` }}
                  ></div>
                </div>

                {/* Step 1 */}
                <button
                  type="button"
                  onClick={() => handleTabClick(1)}
                  className="focus:outline-none flex flex-col items-center z-10"
                >
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 font-bold ${activeTab === 1
                    ? 'border-orange-500 bg-orange-500 text-white shadow-lg ring-4 ring-orange-100'
                    : lastSavedTab1
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-white text-slate-400'
                    }`}>
                    {lastSavedTab1 && activeTab !== 1 ? <Check className="h-4.5 w-4.5" /> : <UserIcon className="h-4.5 w-4.5" />}
                  </div>
                  <span className={`text-xs font-bold mt-2 text-center transition-colors ${activeTab === 1 ? 'text-orange-500' : 'text-slate-500'}`}>
                    Personal
                  </span>
                </button>

                {/* Step 2 */}
                <button
                  type="button"
                  onClick={() => handleTabClick(2)}
                  disabled={mode !== 'existing' && !candidateId}
                  className="focus:outline-none flex flex-col items-center disabled:cursor-not-allowed z-10"
                >
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 font-bold ${activeTab === 2
                    ? 'border-orange-500 bg-orange-500 text-white shadow-lg ring-4 ring-orange-100'
                    : lastSavedTab2
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-white text-slate-400'
                    }`}>
                    {lastSavedTab2 && activeTab !== 2 ? <Check className="h-4.5 w-4.5" /> : <GraduationCap className="h-4.5 w-4.5" />}
                  </div>
                  <span className={`text-xs font-bold mt-2 text-center transition-colors ${activeTab === 2 ? 'text-orange-500' : 'text-slate-500'}`}>
                    Academic
                  </span>
                </button>

                {/* Step 3 */}
                <button
                  type="button"
                  onClick={() => handleTabClick(3)}
                  disabled={mode !== 'existing' && maxAllowedTab < 3}
                  className="focus:outline-none flex flex-col items-center disabled:cursor-not-allowed z-10"
                >
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 font-bold ${activeTab === 3
                    ? 'border-orange-500 bg-orange-500 text-white shadow-lg ring-4 ring-orange-100'
                    : lastSavedTab3
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-200 bg-white text-slate-400'
                    }`}>
                    {lastSavedTab3 && activeTab !== 3 ? <Check className="h-4.5 w-4.5" /> : <FileText className="h-4.5 w-4.5" />}
                  </div>
                  <span className={`text-xs font-bold mt-2 text-center transition-colors ${activeTab === 3 ? 'text-orange-600' : 'text-slate-500'}`}>
                    Document & Portfolio
                  </span>
                </button>
              </div>
            </div>



            {/* Form Tab Content */}
            <form onSubmit={(e) => e.preventDefault()} className="space-y-2">
              {activeTab === 1 && (
                <div className="animate-fadeIn">
                  <PersonalInfoTab
                    formData={formData}
                    formErrors={formErrors}
                    handleInputChange={handleInputChange}
                  />
                </div>
              )}

              {activeTab === 2 && (
                <div className="animate-fadeIn">
                  <AcademicTab
                    formData={formData}
                    formErrors={formErrors}
                    handleInputChange={handleInputChange}
                    colleges={colleges}
                    designations={designations}
                    courses={courses}
                    branches={branches}
                    courseBranchMaps={courseBranchMaps}
                    categories={categories}
                    categoryGroups={categoryGroups}
                  />
                </div>
              )}

              {activeTab === 3 && (
                <div className="animate-fadeIn">
                  <DocumentPortfolioTab
                    formData={formData}
                    formErrors={formErrors}
                    handleInputChange={handleInputChange}
                    handleFileChange={handleFileChange}
                    fileServerRoot={API_BASE_URL.replace('/api', '')}
                  />
                </div>
              )}

              {/* Form Actions Footer */}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-4 mt-10 pt-6 border-t border-slate-100">
                <div className="flex w-full sm:w-auto justify-stretch sm:justify-start">
                  {activeTab > 1 ? (
                    <Button
                      variant="secondary"
                      onClick={handlePrevTab}
                      className="w-full sm:w-auto flex items-center justify-center text-slate-600 hover:text-slate-800 transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                  ) : (
                    <div className="hidden sm:block"></div>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-3 w-full sm:w-auto items-stretch sm:items-center">
                  {/* Independent Save Progress Button */}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveTab(activeTab)}
                    className="flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 hover:border-orange-500 text-slate-600 hover:text-orange-500 rounded-xl text-sm font-bold transition-all disabled:opacity-50 w-full sm:w-auto"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Draft
                  </button>

                  {activeTab < 3 ? (
                    <Button
                      variant="primary"
                      onClick={handleNextTab}
                      disabled={saving}
                      className="flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl transition-all duration-300 disabled:opacity-50 w-full sm:w-auto"
                    >
                      {saving ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1" /> : null}
                      Next Step
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      onClick={handleSubmitClick}
                      disabled={saving}
                      className="flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl transition-all disabled:opacity-50 w-full sm:w-auto"
                    >
                      {saving ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1" /> : null}
                      Submit Application
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>

      </div>

      <ToastNotification
        message={latestToast?.message}
        type={latestToast?.type}
        onClose={dismissToast}
      />

      {showTokenModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 text-slate-800 relative animate-scaleUp overflow-hidden">

            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <span className="text-xl">✅</span>
              Draft Saved Successfully
            </h3>

            <p className="text-sm text-slate-500 leading-relaxed mb-4">
              Your registration progress has been saved. This token is also your login credential for the candidate portal — you'll use it to check your drive status, view assigned question papers, and take your exam.
            </p>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-6">
              ⚠️ You will not be able to retrieve this token again. Please save it somewhere safe before continuing.
            </p>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4">
              <span className="text-xs font-mono select-all text-slate-700 break-all flex-grow">
                {newDraftToken}
              </span>
              <button
                type="button"
                onClick={handleCopyToken}
                className={`p-2 rounded-lg transition-colors border ${copied
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                  : 'bg-white text-slate-500 hover:bg-slate-100 border-slate-200'
                  }`}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>



            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowTokenModal(false)}
                className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-orange-500/10"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {submitConfirmOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 text-slate-800 relative animate-scaleUp overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xl">⚠️</span>
              <h3 className="text-lg font-bold text-slate-900">
                Submit Application
              </h3>
            </div>

            <div className="space-y-3 text-sm text-slate-600 leading-relaxed mb-6 text-left">
              <p>
                You are about to submit your application for <span className="font-semibold text-slate-800">{assessment?.title || 'Campus Drive 2026'}</span>.
              </p>
              <p>
                <span className="font-semibold text-slate-800">Once submitted, you will not be able to make any changes to your application.</span> Please review all your details carefully before proceeding.
              </p>
              <p>
                Are you sure you want to submit?
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubmitConfirmOpen(false)}
                className="px-4 py-2 bg-slate-150 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors"
              >
                Go Back & Review
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmitConfirmOpen(false);
                  handleSubmit();
                }}
                className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-orange-500/10"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
