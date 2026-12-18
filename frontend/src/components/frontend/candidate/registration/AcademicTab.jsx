
import React, { useMemo } from 'react';
import TextInput from '@/components/frontend/core/form-elements/TextInput';
import SelectInput from '@/components/frontend/core/form-elements/SelectInput';
import HierarchicalMultiSelectInput from '@/components/frontend/core/form-elements/HierarchicalMultiSelectInput';

export default function AcademicTab({ formData, formErrors, handleInputChange, colleges = [], designations = [], courses = [], branches = [], courseBranchMaps = [], categories = [], categoryGroups = [] }) {
  // Filter branches based on selected course
  const filteredBranches = useMemo(() => {
    if (!formData.course_id) return [];
    const allowedBranchIds = courseBranchMaps
      .filter(map => String(map.course_id) === String(formData.course_id))
      .map(map => map.branch_id);
    return branches.filter(b => allowedBranchIds.includes(b.branch_id));
  }, [formData.course_id, branches, courseBranchMaps]);

  // Normalize selected category values as array
  const selectedCategoryIds = useMemo(() => {
    if (Array.isArray(formData.category_ids)) return formData.category_ids;
    if (Array.isArray(formData.category_id)) return formData.category_id;
    if (formData.category_id) return [String(formData.category_id)];
    return [];
  }, [formData.category_ids, formData.category_id]);

  // Construct 2-level hierarchical category groups for optgroup dropdown
  const categoryGroupsMemo = useMemo(() => {
    if (categoryGroups && categoryGroups.length > 0) return categoryGroups;
    if (!categories || categories.length === 0) return [];

    const map = new Map();
    categories.forEach(c => {
      const parentLabel = c.parent_category_name || (c.category_name?.includes(' / ') ? c.category_name.split(' / ')[0] : 'General');
      const leafLabel = c.leaf_category_name || (c.category_name?.includes(' / ') ? c.category_name.split(' / ')[1] : c.category_name);

      if (!map.has(parentLabel)) {
        map.set(parentLabel, []);
      }
      map.get(parentLabel).push({
        value: String(c.category_id),
        label: leafLabel
      });
    });

    return Array.from(map.entries()).map(([label, options]) => ({
      label,
      options
    }));
  }, [categories, categoryGroups]);

  const showCollegeDropdown = colleges && colleges.length > 0;

  const selectedDesignation = designations.find(
    d => String(d.designation_id) === String(formData.interested_designation_id)
  );
  // Show Technology when no designation selected (default) OR selected designation is technical
  const showCategory = !formData.interested_designation_id || selectedDesignation?.is_technical === 1;

  return (
    <div className="space-y-6">

      {/* SSC (10th Grade) Details Section */}
      <div className="space-y-3">
        <h3 className="text-[18px] font-bold text-slate-800">
          SSC
        </h3>
        <div className="bg-[#F9F9F9] p-6 rounded-2xl border border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2"> Percentage/Percentile <span className="text-red-500">*</span></label>
              <TextInput
                name="ssc_percentage_percentile"
                value={formData.ssc_percentage_percentile}
                onChange={handleInputChange}
                placeholder="92.40"
                inputMode="decimal"
                error={formErrors.ssc_percentage_percentile}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 12th Grade (HSC) / Diploma Details Section */}
      <div className="space-y-3">
        <h3 className="text-[18px] font-bold text-slate-800">
          HSC / Diploma
        </h3>
        <div className="bg-[#F9F9F9] p-6 rounded-2xl border border-slate-100 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Education Track <span className="text-red-500">*</span></label>
              <SelectInput
                name="education_track"
                value={formData.education_track}
                onChange={handleInputChange}
                placeholder="Select Track"
                options={[
                  { value: 'HSC', label: 'HSC' },
                  { value: 'Diploma', label: 'Diploma' }
                ]}
                error={formErrors.education_track}
              />
            </div>

            {formData.education_track === 'HSC' && (
              <>
                <div className="animate-fadeIn">
                  <label className="block text-[14px] font-bold text-[#666666] mb-2">Stream <span className="text-red-500">*</span></label>
                  <SelectInput
                    name="hsc_stream"
                    value={formData.hsc_stream}
                    onChange={handleInputChange}
                    placeholder="Select Stream"
                    options={[
                      { value: 'Science', label: 'Science' },
                      { value: 'Commerce', label: 'Commerce' }
                    ]}
                    error={formErrors.hsc_stream}
                  />
                </div>
                <div className="animate-fadeIn">
                  <label className="block text-[14px] font-bold text-[#666666] mb-2">Education Board <span className="text-red-500">*</span></label>
                  <SelectInput
                    name="education_board"
                    value={formData.education_board}
                    onChange={handleInputChange}
                    placeholder="Select Board"
                    options={[
                      { value: 'GSEB', label: 'GSEB' },
                      { value: 'CBSE', label: 'CBSE' }
                    ]}
                    error={formErrors.education_board}
                  />
                </div>
              </>
            )}

            {formData.education_track === 'Diploma' && (
              <div className="animate-fadeIn">
                <label className="block text-[14px] font-bold text-[#666666] mb-2">Diploma Percentage <span className="text-red-500">*</span></label>
                <TextInput
                  name="diploma_percentage"
                  value={formData.diploma_percentage}
                  onChange={handleInputChange}
                  placeholder="84.20"
                  inputMode="decimal"
                  error={formErrors.diploma_percentage}
                />
              </div>
            )}
          </div>

          {/* HSC conditional percentiles/percentages and PCM marks */}
          {formData.education_track === 'HSC' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Show Board-specific HSC percentile/percentage */}
              {(formData.education_board === 'GSEB' || formData.education_board === 'CBSE') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-50 animate-fadeIn">
                  {formData.education_board === 'GSEB' && (
                    <div className="animate-fadeIn">
                      <label className="block text-[14px] font-bold text-[#666666] mb-2">HSC Percentile <span className="text-red-500">*</span></label>
                      <TextInput
                        name="hsc_percentile"
                        value={formData.hsc_percentile}
                        onChange={handleInputChange}
                        placeholder="88.00"
                        inputMode="decimal"
                        error={formErrors.hsc_percentile}
                      />
                    </div>
                  )}

                  {formData.education_board === 'CBSE' && (
                    <div className="animate-fadeIn">
                      <label className="block text-[14px] font-bold text-[#666666] mb-2">HSC Percentage <span className="text-red-500">*</span></label>
                      <TextInput
                        name="hsc_percentage"
                        value={formData.hsc_percentage}
                        onChange={handleInputChange}
                        placeholder="88.00"
                        inputMode="decimal"
                        error={formErrors.hsc_percentage}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* PCM marks for Science Stream */}
              {formData.hsc_stream === 'Science' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-50 animate-fadeIn">
                  <div>
                    <label className="block text-[14px] font-bold text-[#666666] mb-2">Physics Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="physics_marks"
                      value={formData.physics_marks}
                      onChange={handleInputChange}
                      placeholder="95"
                      inputMode="numeric"
                      error={formErrors.physics_marks}
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-[#666666] mb-2">Chemistry Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="chemistry_marks"
                      value={formData.chemistry_marks}
                      onChange={handleInputChange}
                      placeholder="90"
                      inputMode="numeric"
                      error={formErrors.chemistry_marks}
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] font-bold text-[#666666] mb-2">Maths Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="maths_marks"
                      value={formData.maths_marks}
                      onChange={handleInputChange}
                      placeholder="98"
                      inputMode="numeric"
                      error={formErrors.maths_marks}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Competitive Exams Section — only visible when Science stream is selected */}
      {formData.hsc_stream === 'Science' && (
        <div className="space-y-3">
          <h3 className="text-[18px] font-bold text-slate-800">
            Competitive Exams (JEE / Gujcet)
          </h3>
          <div className="bg-[#F9F9F9] p-6 rounded-2xl border border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* JEE Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 py-1">
                  <input
                    type="checkbox"
                    id="appeared_jee"
                    name="appeared_jee"
                    checked={!!formData.appeared_jee}
                    onChange={(e) => handleInputChange({ target: { name: 'appeared_jee', value: e.target.checked } })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <label htmlFor="appeared_jee" className="text-[14px] font-bold text-[#666666] select-none cursor-pointer">
                    Appeared in JEE
                  </label>
                </div>

                {formData.appeared_jee && (
                  <div className="animate-fadeIn">
                    <label className="block text-[14px] font-bold text-[#666666] mb-2">JEE Percentile <span className="text-red-500">*</span></label>
                    <TextInput
                      name="jee_percentile"
                      value={formData.jee_percentile}
                      onChange={handleInputChange}
                      placeholder="98.54320"
                      inputMode="decimal"
                      error={formErrors.jee_percentile}
                    />
                  </div>
                )}
              </div>

              {/* GujCET Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 py-1">
                  <input
                    type="checkbox"
                    id="appeared_gujcet"
                    name="appeared_gujcet"
                    checked={!!formData.appeared_gujcet}
                    onChange={(e) => handleInputChange({ target: { name: 'appeared_gujcet', value: e.target.checked } })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <label htmlFor="appeared_gujcet" className="text-[14px] font-bold text-[#666666] select-none cursor-pointer">
                    Appeared in GujCET
                  </label>
                </div>

                {formData.appeared_gujcet && (
                  <div className="animate-fadeIn">
                    <label className="block text-[14px] font-bold text-[#666666] mb-2">GujCET Percentile <span className="text-red-500">*</span></label>
                    <TextInput
                      name="gujcet_percentile"
                      value={formData.gujcet_percentile}
                      onChange={handleInputChange}
                      placeholder="98.12340"
                      inputMode="decimal"
                      error={formErrors.gujcet_percentile}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* College & Course Details Section */}
      <div className="space-y-3">
        <h3 className="text-[18px] font-bold text-slate-800">
          College & Course Details
        </h3>
        <div className="bg-[#F9F9F9] p-6 rounded-2xl border border-slate-100 space-y-4">
          {/* College Name / University */}
          {showCollegeDropdown && (
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-[14px] font-bold text-[#666666] mb-2">College Name / University <span className="text-red-500">*</span></label>
                <SelectInput
                  name="college_id"
                  value={formData.college_id}
                  onChange={handleInputChange}
                  placeholder="Select College"
                  options={colleges.map(c => ({ value: c.college_id, label: c.name }))}
                  error={formErrors.college_id}
                />
              </div>
            </div>
          )}

          {/* Course, Branch, and Graduation Year Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Degree / Course <span className="text-red-500">*</span></label>
              <SelectInput
                name="course_id"
                value={formData.course_id}
                onChange={handleInputChange}
                placeholder="Select Course"
                options={courses.map(c => ({ value: c.course_id, label: c.display_label }))}
                error={formErrors.course_id}
              />
            </div>
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Branch / Spec. <span className="text-red-500">*</span></label>
              <SelectInput
                name="branch_id"
                value={formData.branch_id}
                onChange={handleInputChange}
                placeholder="Select Branch"
                options={filteredBranches.map(b => ({ value: b.branch_id, label: b.display_label }))}
                error={formErrors.branch_id}
              />
            </div>
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Graduation Year <span className="text-red-500">*</span></label>
              {(() => {
                const currentYear = new Date().getFullYear();
                const yearOptions = [
                  { value: String(currentYear), label: String(currentYear) },
                  { value: String(currentYear + 1), label: String(currentYear + 1) }
                ];
                return (
                  <SelectInput
                    name="graduation_year"
                    value={formData.graduation_year}
                    onChange={handleInputChange}
                    placeholder="Select Year"
                    options={yearOptions}
                    error={formErrors.graduation_year}
                  />
                );
              })()}
            </div>
          </div>

          {/* Semester, Backlogs, CPI / CGPA Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Current Semester <span className="text-red-500">*</span></label>
              <SelectInput
                name="current_semester"
                value={formData.current_semester}
                onChange={handleInputChange}
                placeholder="Select Semester"
                options={[
                  { value: '7', label: '7' },
                  { value: '8', label: '8' },
                  { value: '9', label: '9' },
                  { value: '10', label: '10' },
                ]}
                error={formErrors.current_semester}
              />
            </div>
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Active Backlogs</label>
              <TextInput
                type="number"
                name="current_backlog_count"
                value={formData.current_backlog_count}
                onChange={handleInputChange}
                placeholder="0"
                error={formErrors.current_backlog_count}
              />
            </div>
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">CPI / CGPA <span className="text-red-500">*</span></label>
              <TextInput
                name="cgpa_score"
                value={formData.cgpa_score}
                onChange={handleInputChange}
                placeholder="8.50"
                inputMode="decimal"
                error={formErrors.cgpa_score}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interested Designation Details Section */}
      <div className="space-y-3">
        <h3 className="text-[18px] font-bold text-slate-800">
          Interested Designation Details
        </h3>
        <div className="bg-[#F9F9F9] p-6 rounded-2xl border border-slate-100">
          <div className={`grid grid-cols-1 ${showCategory ? 'sm:grid-cols-2' : ''} gap-4`}>
            <div>
              <label className="block text-[14px] font-bold text-[#666666] mb-2">Interested Designation <span className="text-red-500">*</span></label>
              <SelectInput
                name="interested_designation_id"
                value={formData.interested_designation_id}
                onChange={handleInputChange}
                placeholder="Select Designation"
                options={designations.map(d => ({ value: d.designation_id, label: d.name }))}
                error={formErrors.interested_designation_id}
              />
            </div>

            {showCategory && (
              <div>
                <label className="block text-[14px] font-bold text-[#666666] mb-2">Technology <span className="text-red-500">*</span></label>
                <HierarchicalMultiSelectInput
                  name="category_ids"
                  value={selectedCategoryIds}
                  onChange={handleInputChange}
                  placeholder="Select Technologies..."
                  groups={categoryGroupsMemo}
                  options={categoryGroupsMemo.length > 0 ? [] : categories.map(c => ({ value: String(c.category_id), label: c.category_name }))}
                  error={formErrors.category_id || formErrors.category_ids}
                />
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
