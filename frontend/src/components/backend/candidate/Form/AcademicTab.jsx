import React, { useMemo } from "react";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import HierarchicalMultiSelect from '@/components/backend/core/form-elements/HierarchicalMultiSelect';

function buildCategoryGroups(categoryOptions) {
  const map = new Map();
  for (const cat of categoryOptions) {
    const pathSegments = cat.path_ids ? cat.path_ids.split('/') : [];
    const rootId    = pathSegments[0] ?? '__none__';
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel  = labelParts[0] || 'Uncategorized';
    if (!map.has(rootId)) map.set(rootId, { groupKey: rootId, groupLabel: rootLabel, options: [] });
    map.get(rootId).options.push({ value: String(cat.value ?? cat.category_id ?? ""), label: cat.label ?? cat.category_name ?? "", path_ids: cat.path_ids });
  }
  return Array.from(map.values());
}

export default function AcademicTab({
  formData,
  formErrors,
  onChange,
  colleges = [],
  designations = [],
  courses = [],
  branches = [],
  courseBranchMaps = [],
  categories = []
}) {
  const filteredBranches = useMemo(() => {
    if (!formData.course_id) return [];
    const allowedBranchIds = courseBranchMaps
      .filter((map) => String(map.course_id) === String(formData.course_id))
      .map((map) => map.branch_id);
    return branches.filter((b) => allowedBranchIds.includes(b.branch_id));
  }, [formData.course_id, branches, courseBranchMaps]);

  const showCollegeDropdown = colleges && colleges.length > 0;

  const selectedDesignation = designations.find(
    (d) => String(d.designation_id) === String(formData.interested_designation_id)
  );
  // Show Technology when no designation selected (default) OR selected designation is technical
  const showCategory = !formData.interested_designation_id || selectedDesignation?.is_technical === 1;

  return (
    <div className="space-y-6 pb-4">
      {/* SSC Section */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-800">SSC</h3>
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-150">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Percentage/Percentile <span className="text-red-500">*</span></label>
              <TextInput
                name="ssc_percentage_percentile"
                value={formData.ssc_percentage_percentile || ""}
                onChange={onChange}
                placeholder="e.g. 92.40"
                error={formErrors.ssc_percentage_percentile}
              />
            </div>
          </div>
        </div>
      </div>

      {/* HSC / Diploma Section */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-800">HSC / Diploma</h3>
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-150 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Education Track <span className="text-red-500">*</span></label>
              <SelectInput
                name="education_track"
                value={formData.education_track || ""}
                onChange={onChange}
                placeholder="Select Track"
                showAll={false}
                autoSelectFirst={false}
                options={[
                  { value: "HSC", label: "HSC" },
                  { value: "Diploma", label: "Diploma" }
                ]}
                error={formErrors.education_track}
              />
            </div>

            {formData.education_track === "HSC" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-gray-650 mb-1">Stream <span className="text-red-500">*</span></label>
                  <SelectInput
                    name="hsc_stream"
                    value={formData.hsc_stream || ""}
                    onChange={onChange}
                    placeholder="Select Stream"
                    showAll={false}
                    autoSelectFirst={false}
                    options={[
                      { value: "Science", label: "Science" },
                      { value: "Commerce", label: "Commerce" }
                    ]}
                    error={formErrors.hsc_stream}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-650 mb-1">Board <span className="text-red-500">*</span></label>
                  <SelectInput
                    name="education_board"
                    value={formData.education_board || ""}
                    onChange={onChange}
                    placeholder="Select Board"
                    showAll={false}
                    autoSelectFirst={false}
                    options={[
                      { value: "GSEB", label: "GSEB" },
                      { value: "CBSE", label: "CBSE" }
                    ]}
                    error={formErrors.education_board}
                  />
                </div>
              </>
            )}

            {formData.education_track === "Diploma" && (
              <div>
                <label className="block text-xs font-semibold text-gray-650 mb-1">Diploma Percentage <span className="text-red-500">*</span></label>
                <TextInput
                  name="diploma_percentage"
                  value={formData.diploma_percentage || ""}
                  onChange={onChange}
                  placeholder="e.g. 84.20"
                  error={formErrors.diploma_percentage}
                />
              </div>
            )}
          </div>

          {formData.education_track === "HSC" && (
            <div className="space-y-4">
              {(formData.education_board === "GSEB" || formData.education_board === "CBSE") && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-3">
                  {formData.education_board === "GSEB" && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-650 mb-1">HSC Percentile <span className="text-red-500">*</span></label>
                      <TextInput
                        name="hsc_percentile"
                        value={formData.hsc_percentile || ""}
                        onChange={onChange}
                        placeholder="e.g. 88.00"
                        error={formErrors.hsc_percentile}
                      />
                    </div>
                  )}

                  {formData.education_board === "CBSE" && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-650 mb-1">HSC Percentage <span className="text-red-500">*</span></label>
                      <TextInput
                        name="hsc_percentage"
                        value={formData.hsc_percentage || ""}
                        onChange={onChange}
                        placeholder="e.g. 88.00"
                        error={formErrors.hsc_percentage}
                      />
                    </div>
                  )}
                </div>
              )}

              {formData.hsc_stream === "Science" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-3 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-semibold text-gray-650 mb-1">Physics Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="physics_marks"
                      value={formData.physics_marks || ""}
                      onChange={onChange}
                      placeholder="e.g. 95"
                      error={formErrors.physics_marks}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-650 mb-1">Chemistry Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="chemistry_marks"
                      value={formData.chemistry_marks || ""}
                      onChange={onChange}
                      placeholder="e.g. 90"
                      error={formErrors.chemistry_marks}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-650 mb-1">Maths Marks (12th) <span className="text-red-500">*</span></label>
                    <TextInput
                      name="maths_marks"
                      value={formData.maths_marks || ""}
                      onChange={onChange}
                      placeholder="e.g. 98"
                      error={formErrors.maths_marks}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* JEE / Gujcet section */}
      {formData.education_track === "HSC" && formData.hsc_stream === "Science" && (
        <div className="space-y-2 animate-fadeIn">
          <h3 className="text-sm font-bold text-gray-800">Competitive Exams</h3>
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="appeared_jee"
                    name="appeared_jee"
                    checked={!!formData.appeared_jee}
                    onChange={(e) => onChange({ target: { name: "appeared_jee", value: e.target.checked } })}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="appeared_jee" className="text-xs font-bold text-gray-600 cursor-pointer select-none">
                    Appeared in JEE
                  </label>
                </div>
                {formData.appeared_jee && (
                  <div className="animate-fadeIn">
                    <label className="block text-[10px] font-bold text-gray-500 mb-1">JEE Percentile <span className="text-red-500">*</span></label>
                    <TextInput
                      name="jee_percentile"
                      value={formData.jee_percentile || ""}
                      onChange={onChange}
                      placeholder="e.g. 98.54"
                      error={formErrors.jee_percentile}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="appeared_gujcet"
                    name="appeared_gujcet"
                    checked={!!formData.appeared_gujcet}
                    onChange={(e) => onChange({ target: { name: "appeared_gujcet", value: e.target.checked } })}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="appeared_gujcet" className="text-xs font-bold text-gray-600 cursor-pointer select-none">
                    Appeared in GujCET
                  </label>
                </div>
                {formData.appeared_gujcet && (
                  <div className="animate-fadeIn">
                    <label className="block text-[10px] font-bold text-gray-500 mb-1">GujCET Percentile <span className="text-red-500">*</span></label>
                    <TextInput
                      name="gujcet_percentile"
                      value={formData.gujcet_percentile || ""}
                      onChange={onChange}
                      placeholder="e.g. 98.12"
                      error={formErrors.gujcet_percentile}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* College & Course Section */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-800">College & Course Details</h3>
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-150 space-y-4">
          {showCollegeDropdown && (
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">College <span className="text-red-500">*</span></label>
              <SelectInput
                name="college_id"
                value={formData.college_id || ""}
                onChange={onChange}
                placeholder="Select College"
                showAll={false}
                autoSelectFirst={false}
                options={colleges.map((c) => ({ value: c.college_id, label: c.name ?? "" }))}
                error={formErrors.college_id}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Degree / Course <span className="text-red-500">*</span></label>
              <SelectInput
                name="course_id"
                value={formData.course_id || ""}
                onChange={onChange}
                placeholder="Select Course"
                showAll={false}
                autoSelectFirst={false}
                options={courses.map((c) => ({ value: c.course_id, label: c.display_label ?? "" }))}
                error={formErrors.course_id}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Branch / Spec. <span className="text-red-500">*</span></label>
              <SelectInput
                name="branch_id"
                value={formData.branch_id || ""}
                onChange={onChange}
                placeholder="Select Branch"
                showAll={false}
                autoSelectFirst={false}
                options={filteredBranches.map((b) => ({ value: b.branch_id, label: b.display_label ?? "" }))}
                error={formErrors.branch_id}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Graduation Year <span className="text-red-500">*</span></label>
              {(() => {
                const cur = new Date().getFullYear();
                const yearOpts = [
                  { value: String(cur), label: String(cur) },
                  { value: String(cur + 1), label: String(cur + 1) }
                ];
                return (
                  <SelectInput
                    name="graduation_year"
                    value={formData.graduation_year || ""}
                    onChange={onChange}
                    placeholder="Select Year"
                    showAll={false}
                    autoSelectFirst={false}
                    options={yearOpts}
                    error={formErrors.graduation_year}
                  />
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Current Semester <span className="text-red-500">*</span></label>
              <SelectInput
                name="current_semester"
                value={formData.current_semester || ""}
                onChange={onChange}
                placeholder="Select Sem"
                showAll={false}
                autoSelectFirst={false}
                options={[
                  { value: "7", label: "7" },
                  { value: "8", label: "8" },
                  { value: "9", label: "9" },
                  { value: "10", label: "10" }
                ]}
                error={formErrors.current_semester}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Active Backlogs</label>
              <TextInput
                type="number"
                name="current_backlog_count"
                value={formData.current_backlog_count || "0"}
                onChange={onChange}
                placeholder="0"
                error={formErrors.current_backlog_count}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">CPI / CGPA <span className="text-red-500">*</span></label>
              <TextInput
                name="cgpa_score"
                value={formData.cgpa_score || ""}
                onChange={onChange}
                placeholder="e.g. 8.50"
                error={formErrors.cgpa_score}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Designation & technology */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-gray-800">Preferences</h3>
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-150">
          <div className={`grid grid-cols-1 ${showCategory ? 'sm:grid-cols-2' : ''} gap-4`}>
          <div>
            <label className="block text-xs font-semibold text-gray-650 mb-1">Interested Designation <span className="text-red-500">*</span></label>
            <SelectInput
              name="interested_designation_id"
              value={formData.interested_designation_id || ""}
              onChange={onChange}
              placeholder="Select Designation"
              showAll={false}
              autoSelectFirst={false}
              options={designations.map((d) => ({ value: d.designation_id, label: d.name ?? "" }))}
              error={formErrors.interested_designation_id}
            />
          </div>

          {showCategory && (
            <div>
              <label className="block text-xs font-semibold text-gray-650 mb-1">Technology <span className="text-red-500">*</span></label>
              <HierarchicalMultiSelect
                name="category_ids"
                selected={Array.isArray(formData.category_ids) && formData.category_ids.length > 0 ? formData.category_ids : (formData.category_id ? [formData.category_id] : [])}
                onChange={onChange}
                options={categories}
                placeholder="Select Technologies..."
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
