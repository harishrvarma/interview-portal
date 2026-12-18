import { Plus } from "lucide-react";
import Button from "@/components/backend/core/Button";
import Icon from "@/components/backend/core/Icon";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import Field from "@/components/backend/core/form-elements/Field";

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
        {title}
      </h3>
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-5">
        <div className={`grid ${gridClass} gap-x-6 gap-y-5`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function CollegeCourseBranchMapInfoTab({ ccbm }) {
  return (
    <div className="flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0">
      <Section title="Mapping Details">
        {/* College Select */}
        <Field label="College" required className="col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <SelectInput
                name="college_id"
                value={ccbm.collegeId}
                onChange={(e) => {
                  ccbm.setCollegeId(e.target.value);
                  ccbm.setCourseId("");
                  ccbm.setBranchIds([]);
                }}
                options={ccbm.colleges}
                showAll={true}
                allLabel="Select College..."
                disabled={ccbm.editMode}
                showSearch={true}
                error={ccbm.errors.college_id}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => ccbm.setCollegeLayerOpen(true)}
              disabled={ccbm.editMode}
              className="h-10 w-10 shrink-0 p-0"
              title="Add New College"
            >
              <Icon icon={Plus} size={18} />
            </Button>
          </div>
        </Field>

        {/* Course Select */}
        <Field label="Course" required className="col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <SelectInput
                name="course_id"
                value={ccbm.courseId}
                onChange={(e) => {
                  ccbm.setCourseId(e.target.value);
                  ccbm.setBranchIds([]);
                }}
                options={ccbm.courses}
                showAll={true}
                allLabel="Select Course..."
                disabled={!ccbm.collegeId || ccbm.editMode}
                showSearch={true}
                error={ccbm.errors.course_id}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => ccbm.setCourseLayerOpen(true)}
              disabled={!ccbm.collegeId || ccbm.editMode}
              className="h-10 w-10 shrink-0 p-0"
              title="Add New Course"
            >
              <Icon icon={Plus} size={18} />
            </Button>
          </div>
        </Field>

        {/* Branch Select */}
        <Field label="Branch" className="col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <MultiSelectDropdown
                name="branch_ids"
                options={ccbm.branches.map((b) => {
                  const isMapped = ccbm.mappedBranchIds.includes(parseInt(b.value));
                  return {
                    ...b,
                    style: isMapped ? { backgroundColor: "#d1fae5" } : undefined
                  };
                })}
                selected={ccbm.branchIds}
                onChange={(name, vals) => ccbm.setBranchIds(vals)}
                placeholder="Select Branches..."
                disabled={!ccbm.courseId}
                showSearch={true}
                onOpen={() => {
                  if (!ccbm.courseId) {
                    return false;
                  }
                }}
                error={ccbm.errors.branch_id}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => ccbm.setBranchLayerOpen(true)}
              className="h-10 w-10 shrink-0 p-0"
              title="Add New Branch"
            >
              <Icon icon={Plus} size={18} />
            </Button>
          </div>
        </Field>
      </Section>
    </div>
  );
}
