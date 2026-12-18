
import React from "react";
import { FileText, Upload, Eye } from "lucide-react";
import TextInput from "@/components/backend/core/form-elements/TextInput";

export default function DocumentTab({
  formData,
  formErrors,
  onChange,
  handleFileChange,
  fileServerRoot,
  resumePreviewUrl,
  photoPreviewUrl
}) {
  const finalResumeUrl = resumePreviewUrl || (formData.existing_resume_path && fileServerRoot
    ? `${fileServerRoot}/${formData.existing_resume_path.replace('public/', '')}`
    : null);

  const finalPhotoUrl = photoPreviewUrl || (formData.existing_profile_photo_path && fileServerRoot
    ? `${fileServerRoot}/${formData.existing_profile_photo_path.replace('public/', '')}`
    : null);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Resume upload card */}
        <div className="flex flex-col">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Resume / CV (PDF Only) <span className="text-red-500">*</span></label>
          <div className="relative group border-2 border-dashed border-gray-300 hover:border-indigo-500 hover:bg-indigo-50/10 rounded-xl p-6 bg-gray-50/50 text-center transition-all">
            <input
              type="file"
              name="resume"
              accept=".pdf"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="h-7 w-7 text-gray-400 group-hover:text-indigo-500 mx-auto mb-2 transition-colors" />
            <p className="text-xs font-semibold text-gray-700">
              {formData.resume
                ? formData.resume.name
                : (formData.existing_resume_name ? `Saved: ${formData.existing_resume_name}` : "Choose PDF File")}
            </p>
            <p className="text-[10px] text-gray-400 mt-1">Max file size 5MB</p>
          </div>
          {finalResumeUrl && (
            <div className="mt-3 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 animate-fadeIn">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-600 truncate mr-2">
                <FileText className="h-4 w-4 text-red-500 flex-shrink-0" />
                <span className="truncate">{formData.resume ? formData.resume.name : formData.existing_resume_name}</span>
              </div>
              <a
                href={finalResumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[10px] font-bold text-gray-600 hover:text-gray-900 transition-colors uppercase bg-gray-200/60 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex-shrink-0"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </a>
            </div>
          )}
          {formErrors.resume && (
            <p className="mt-1 text-xs text-red-500 font-semibold">{formErrors.resume}</p>
          )}
        </div>

        {/* Photo upload card */}
        <div className="flex flex-col">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Profile Photo (JPG/PNG) <span className="text-red-500">*</span></label>
          <div className="relative group border-2 border-dashed border-gray-300 hover:border-indigo-500 hover:bg-indigo-50/10 rounded-xl p-6 bg-gray-50/50 text-center transition-all">
            <input
              type="file"
              name="profile_photo"
              accept="image/*"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="h-7 w-7 text-gray-400 group-hover:text-indigo-500 mx-auto mb-2 transition-colors" />
            <p className="text-xs font-semibold text-gray-700">
              {formData.profile_photo
                ? formData.profile_photo.name
                : (formData.existing_profile_photo_name ? `Saved: ${formData.existing_profile_photo_name}` : "Choose Image File")}
            </p>
            <p className="text-[10px] text-gray-400 mt-1">Min: 200x200 px | Max size: 2MB</p>
          </div>
          {finalPhotoUrl && (
            <div className="mt-3 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-2 animate-fadeIn">
              <div className="flex items-center gap-2">
                <img
                  src={finalPhotoUrl}
                  alt="Profile Preview"
                  className="h-9 w-9 rounded-md object-cover border border-gray-200 shadow-sm flex-shrink-0"
                />
                <span className="text-xs font-semibold text-gray-600 truncate max-w-[150px]">
                  {formData.profile_photo ? formData.profile_photo.name : formData.existing_profile_photo_name}
                </span>
              </div>
              <a
                href={finalPhotoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[10px] font-bold text-gray-600 hover:text-gray-900 transition-colors uppercase bg-gray-200/60 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex-shrink-0"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </a>
            </div>
          )}
          {formErrors.profile_photo && (
            <p className="mt-1 text-xs text-red-500 font-semibold">{formErrors.profile_photo}</p>
          )}
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-gray-150">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">LinkedIn Profile URL</label>
          <TextInput
            name="linkedin_url"
            value={formData.linkedin_url || ""}
            onChange={onChange}
            placeholder="https://linkedin.com/in/username"
            error={formErrors.linkedin_url}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">GitHub Profile URL</label>
          <TextInput
            name="github_url"
            value={formData.github_url || ""}
            onChange={onChange}
            placeholder="https://github.com/username"
            error={formErrors.github_url}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Portfolio Website URL</label>
          <TextInput
            name="portfolio_url"
            value={formData.portfolio_url || ""}
            onChange={onChange}
            placeholder="https://myportfolio.com"
            error={formErrors.portfolio_url}
          />
        </div>
      </div>
    </div>
  );
}
