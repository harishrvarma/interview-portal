import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const initialFormData = {
  first_name: '',
  middle_name: '',
  surname: '',
  email: '',
  mobile_number: '',
  alternate_mobile_number: '',
  is_whatsapp_number: 1,
  gender: '',
  dob: '',
  college_id: '',
  interested_designation_id: '',
  course_id: '',
  branch_id: '',
  graduation_year: '',
  current_semester: '',
  current_backlog_count: '0',
  cgpa_score: '',
  education_board: '',
  ssc_percentage_percentile: '',
  education_track: '',
  diploma_percentage: '',
  hsc_stream: '',
  hsc_percentile: '',
  hsc_percentage: '',
  physics_marks: '',
  chemistry_marks: '',
  maths_marks: '',
  jee_percentile: '',
  appeared_jee: false,
  gujcet_percentile: '',
  appeared_gujcet: false,
  category_id: '',
  category_ids: [],
  linkedin_url: '',
  github_url: '',
  portfolio_url: '',
  existing_resume_name: '',
  existing_resume_path: '',
  existing_profile_photo_name: '',
  existing_profile_photo_path: ''
};

export const useRegistrationStore = create(
  persist(
    (set) => ({
      formData: { ...initialFormData, resume: null, profile_photo: null },
      activeTab: 1,
      maxAllowedTab: 1,
      candidateId: null,
      isSubmitted: false,
      registrationNumber: null,
      lastSavedTab1: null,
      lastSavedTab2: null,
      lastSavedTab3: null,
      setFormData: (update) =>
        set((state) => ({
          formData: typeof update === 'function' ? update(state.formData) : { ...state.formData, ...update }
        })),
      setActiveTab: (tab) => set({ activeTab: tab }),
      setMaxAllowedTab: (tab) => set({ maxAllowedTab: tab }),
      setCandidateId: (id) => set({ candidateId: id }),
      setIsSubmitted: (val) => set({ isSubmitted: val }),
      setRegistrationNumber: (val) => set({ registrationNumber: val }),
      setLastSavedTab1: (val) => set({ lastSavedTab1: val }),
      setLastSavedTab2: (val) => set({ lastSavedTab2: val }),
      setLastSavedTab3: (val) => set({ lastSavedTab3: val }),
      resetStore: () =>
        set({
          formData: { ...initialFormData, resume: null, profile_photo: null },
          activeTab: 1,
          maxAllowedTab: 1,
          candidateId: null,
          isSubmitted: false,
          registrationNumber: null,
          lastSavedTab1: null,
          lastSavedTab2: null,
          lastSavedTab3: null
        })
    }),
    {
      name: 'candidate-registration-store',
      version: 3,
      // Filter out raw file inputs before persisting to localStorage
      partialize: (state) => {
        const { resume, profile_photo, ...formDataRest } = state.formData;
        return {
          ...state,
          formData: {
            ...formDataRest,
            resume: null,
            profile_photo: null
          }
        };
      }
    }
  )
);
