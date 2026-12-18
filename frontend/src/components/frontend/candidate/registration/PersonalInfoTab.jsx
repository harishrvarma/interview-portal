
import React from 'react';
import { User as UserIcon } from 'lucide-react';
import TextInput from '@/components/frontend/core/form-elements/TextInput';
import SelectInput from '@/components/frontend/core/form-elements/SelectInput';

export default function PersonalInfoTab({ formData, formErrors, handleInputChange }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">First Name <span className="text-red-500">*</span></label>
          <TextInput
            name="first_name"
            value={formData.first_name}
            onChange={handleInputChange}
            placeholder="John"
            error={formErrors.first_name}
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Middle Name</label>
          <TextInput
            name="middle_name"
            value={formData.middle_name}
            onChange={handleInputChange}
            placeholder="Robert"
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Last Name <span className="text-red-500">*</span></label>
          <TextInput
            name="surname"
            value={formData.surname}
            onChange={handleInputChange}
            placeholder="Doe"
            error={formErrors.surname}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Email Address <span className="text-red-500">*</span></label>
          <TextInput
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            placeholder="john.doe@example.com"
            error={formErrors.email}
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Gender <span className="text-red-500">*</span></label>
          <SelectInput
            name="gender"
            value={formData.gender}
            onChange={handleInputChange}
            placeholder="Select Gender"
            options={[
              { value: 'Male', label: 'Male' },
              { value: 'Female', label: 'Female' },
              { value: 'Other', label: 'Other' }
            ]}
            error={formErrors.gender}
          />
        </div>
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Date of Birth <span className="text-red-500">*</span></label>
          <TextInput
            type="date"
            name="dob"
            value={formData.dob}
            onChange={handleInputChange}
            error={formErrors.dob}
            className="[color-scheme:light]"
            max={(() => {
              const d = new Date();
              d.setFullYear(d.getFullYear() - 20);
              return d.toISOString().split('T')[0];
            })()}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-start">
        <div>
          <label className="block text-[14px] font-bold text-[#666666] mb-2">Mobile Number <span className="text-red-500">*</span></label>
          <TextInput
            name="mobile_number"
            value={formData.mobile_number}
            onChange={handleInputChange}
            placeholder="10-digit mobile number"
            error={formErrors.mobile_number}
          />
          <div className="mt-3 flex items-center gap-2.5 bg-emerald-50/40 border border-emerald-100/60 rounded-xl px-3.5 py-2.5 animate-fadeIn">
            <input
              type="checkbox"
              id="is_whatsapp_number"
              name="is_whatsapp_number"
              checked={formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === '1' || formData.is_whatsapp_number === true}
              onChange={(e) => {
                const target = {
                  name: 'is_whatsapp_number',
                  value: e.target.checked ? 1 : 0
                };
                handleInputChange({ target });
                if (e.target.checked) {
                  handleInputChange({ target: { name: 'alternate_mobile_number', value: '' } });
                }
              }}
              className="h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer transition-all"
            />
            <label htmlFor="is_whatsapp_number" className="text-xs text-slate-600 font-semibold select-none cursor-pointer flex items-center gap-1">
              <span>Active on <span className="text-emerald-600 font-bold">WhatsApp</span></span>
            </label>
          </div>
        </div>
        <div>
          {(formData.is_whatsapp_number === 0 || formData.is_whatsapp_number === '0' || formData.is_whatsapp_number === false) && (
            <div className="animate-fadeIn">
              <label className="block text-[14px] font-bold text-[#666666] mb-2">WhatsApp Number <span className="text-red-500">*</span></label>
              <TextInput
                name="alternate_mobile_number"
                value={formData.alternate_mobile_number}
                onChange={handleInputChange}
                placeholder="10-digit WhatsApp number"
                error={formErrors.alternate_mobile_number}
              />
            </div>
          )}
        </div>
        <div></div>
      </div>
    </div>
  );
}
