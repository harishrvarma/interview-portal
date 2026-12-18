
import React from 'react';
import { FileText, Upload, Eye } from 'lucide-react';
import TextInput from '@/components/frontend/core/form-elements/TextInput';

export default function DocumentPortfolioTab({ formData, formErrors, handleInputChange, handleFileChange, fileServerRoot }) {
  const resumeUrl = formData.existing_resume_path && fileServerRoot
    ? `${fileServerRoot}/${formData.existing_resume_path.replace('public/', '')}`
    : null;

  const photoUrl = formData.existing_profile_photo_path && fileServerRoot
    ? `${fileServerRoot}/${formData.existing_profile_photo_path.replace('public/', '')}`
    : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        {/* File upload for Resume */}
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-3">Resume / CV (PDF Only) <span className="text-red-500">*</span></label>
          <div className="relative group border-2 border-dashed border-slate-200 hover:border-blue-500 hover:bg-blue-50/10 rounded-2xl p-6 bg-slate-50/50 text-center transition-all">
            <input
              type="file"
              name="resume"
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="h-8 w-8 text-slate-400 group-hover:text-blue-500 mx-auto mb-2 transition-colors" />
            <p className="text-sm font-semibold text-slate-700">
              {formData.resume
                ? formData.resume.name
                : (formData.existing_resume_name ? `Saved: ${formData.existing_resume_name}` : 'Choose PDF File')}
            </p>
            <p className="text-xs text-slate-400 mt-1">Max file size 5MB</p>
          </div>
          {resumeUrl && (
            <div className="mt-3 flex items-center justify-between bg-slate-50 border border-slate-150 rounded-xl px-3.5 py-2.5 animate-fadeIn">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 truncate mr-2">
                <FileText className="h-4 w-4 text-red-500 flex-shrink-0" />
                <span className="truncate">{formData.existing_resume_name}</span>
              </div>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 hover:text-slate-750 transition-colors uppercase tracking-wider bg-slate-200/60 hover:bg-slate-200 px-3 py-2 rounded-lg flex-shrink-0"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </a>
            </div>
          )}
          {formErrors.resume && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 font-semibold animate-fadeIn">
              <svg className="h-3.5 w-3.5 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              <span>{formErrors.resume}</span>
            </div>
          )}
        </div>

        {/* File upload for Photo */}
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-3">Profile Photo (JPG/PNG) <span className="text-red-500">*</span></label>
          <div className="relative group border-2 border-dashed border-slate-200 hover:border-blue-500 hover:bg-blue-50/10 rounded-2xl p-6 bg-slate-50/50 text-center transition-all">
            <input
              type="file"
              name="profile_photo"
              accept="image/*"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="h-8 w-8 text-slate-400 group-hover:text-blue-500 mx-auto mb-2 transition-colors" />
            <p className="text-sm font-semibold text-slate-700">
              {formData.profile_photo
                ? formData.profile_photo.name
                : (formData.existing_profile_photo_name ? `Saved: ${formData.existing_profile_photo_name}` : 'Choose Image File')}
            </p>
            <p className="text-xs text-slate-400 mt-1">Min: 200x200 px | Max size: 2MB</p>
          </div>
          {photoUrl && (
            <div className="mt-3 flex items-center justify-between bg-slate-50 border border-slate-150 rounded-xl p-2.5 animate-fadeIn">
              <div className="flex items-center gap-3">
                <img
                  src={photoUrl}
                  alt="Uploaded profile photo"
                  className="h-10 w-10 rounded-lg object-cover border border-slate-200 shadow-sm flex-shrink-0"
                />
                <div className="text-xs font-medium text-slate-600 truncate max-w-[120px] sm:max-w-[180px]">
                  <span className="truncate block font-semibold text-slate-700">{formData.existing_profile_photo_name}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 hover:text-slate-750 transition-colors uppercase tracking-wider bg-slate-200/60 hover:bg-slate-200 px-3 py-2 rounded-lg"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </a>
              </div>
            </div>
          )}
          {formErrors.profile_photo && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 font-semibold animate-fadeIn">
              <svg className="h-3.5 w-3.5 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              <span>{formErrors.profile_photo}</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-slate-150">
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">LinkedIn Profile URL</label>
          <TextInput
            name="linkedin_url"
            value={formData.linkedin_url}
            onChange={handleInputChange}
            placeholder="https://linkedin.com/in/username"
            error={formErrors.linkedin_url}
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">GitHub Profile URL</label>
          <TextInput
            name="github_url"
            value={formData.github_url}
            onChange={handleInputChange}
            placeholder="https://github.com/username"
            error={formErrors.github_url}
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Portfolio Website URL</label>
          <TextInput
            name="portfolio_url"
            value={formData.portfolio_url}
            onChange={handleInputChange}
            placeholder="https://myportfolio.com"
            error={formErrors.portfolio_url}
          />
        </div>
      </div>
    </div>
  );
}
