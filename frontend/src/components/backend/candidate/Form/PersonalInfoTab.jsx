
import React from "react";
import { Copy } from "lucide-react";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

export default function PersonalInfoTab({
  formData,
  formErrors,
  onChange,
  copyToClipboard
}) {
  const maxDobDate = new Date(new Date().setFullYear(new Date().getFullYear() - 20)).toISOString().split("T")[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">First Name <span className="text-red-500">*</span></label>
          <TextInput
            name="first_name"
            value={formData.first_name || ""}
            onChange={onChange}
            placeholder="First Name"
            error={formErrors.first_name}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Middle Name</label>
          <TextInput
            name="middle_name"
            value={formData.middle_name || ""}
            onChange={onChange}
            placeholder="Middle Name"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Last Name <span className="text-red-500">*</span></label>
          <TextInput
            name="surname"
            value={formData.surname || ""}
            onChange={onChange}
            placeholder="Last Name"
            error={formErrors.surname}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address <span className="text-red-500">*</span></label>
          <TextInput
            type="email"
            name="email"
            value={formData.email || ""}
            onChange={onChange}
            placeholder="email@example.com"
            error={formErrors.email}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Gender <span className="text-red-500">*</span></label>
          <SelectInput
            name="gender"
            value={formData.gender || ""}
            onChange={onChange}
            placeholder="Select Gender"
            showAll={false}
            options={[
              { value: "Male", label: "Male" },
              { value: "Female", label: "Female" },
              { value: "Other", label: "Other" }
            ]}
            error={formErrors.gender}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date of Birth <span className="text-red-500">*</span></label>
          <TextInput
            type="date"
            name="dob"
            value={formData.dob || ""}
            onChange={onChange}
            max={maxDobDate}
            error={formErrors.dob}
            className="[color-scheme:light]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-start">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Is Active <span className="text-red-500">*</span></label>
          <SelectInput
            name="is_active"
            value={formData.is_active !== undefined && formData.is_active !== null ? String(formData.is_active) : "0"}
            onChange={onChange}
            placeholder="Select Status"
            showAll={false}
            options={[
              { value: "1", label: "Yes" },
              { value: "0", label: "No" }
            ]}
            error={formErrors.is_active}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mobile Number <span className="text-red-500">*</span></label>
          <TextInput
            name="mobile_number"
            value={formData.mobile_number || ""}
            onChange={onChange}
            placeholder="10-digit mobile number"
            error={formErrors.mobile_number}
          />
          <div className="mt-2.5 flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
            <input
              type="checkbox"
              id="is_whatsapp_number"
              name="is_whatsapp_number"
              checked={formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === true}
              onChange={(e) => {
                onChange({
                  target: {
                    name: "is_whatsapp_number",
                    value: e.target.checked ? 1 : 0
                  }
                });
                if (e.target.checked) {
                  onChange({ target: { name: "alternate_mobile_number", value: "" } });
                }
              }}
              className="h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <label htmlFor="is_whatsapp_number" className="text-xs text-emerald-800 font-medium select-none cursor-pointer">
              Active on WhatsApp
            </label>
          </div>
        </div>
        <div>
          {!(formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === true) && (
            <div className="animate-fadeIn">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">WhatsApp Number <span className="text-red-500">*</span></label>
              <TextInput
                name="alternate_mobile_number"
                value={formData.alternate_mobile_number || ""}
                onChange={onChange}
                placeholder="10-digit WhatsApp number"
                error={formErrors.alternate_mobile_number}
              />
            </div>
          )}
        </div>
      </div>

      {formData.draft_token && (
        <div className="mt-4 p-4 rounded-xl border border-indigo-100 bg-indigo-50/50 animate-fadeIn">
          <label className="block text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2">Candidate Draft Token</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={formData.draft_token}
              className="flex-grow rounded-md border border-indigo-250 bg-white px-3 py-2 text-sm font-mono text-gray-750 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => copyToClipboard(formData.draft_token)}
              className="inline-flex items-center gap-1.5 rounded-md bg-orange-600 hover:bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Token
            </button>
          </div>
          <p className="mt-1.5 text-xs text-indigo-500">Provide this token to the candidate to resume registration if needed.</p>
        </div>
      )}
    </div>
  );
}
