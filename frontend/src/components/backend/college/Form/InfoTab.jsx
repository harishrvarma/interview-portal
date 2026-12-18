import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 3 ? 'grid-cols-1 md:grid-cols-3' : cols === 4 ? 'grid-cols-1 md:grid-cols-4' : 'grid-cols-1 md:grid-cols-2';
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

export default function CollegeInfoTab({
  formData,
  formErrors,
  onChange,
  statusOptions = [],
  boolOptions = [],
  universityOptions = [],
  districtOptions = [],
  collegeTypeOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="College Details" cols={2}>
        <Field label="College Name" required className="col-span-2">
          <TextInput
            name="name"
            value={formData.name || ""}
            onChange={onChange}
            error={formErrors.name}
            placeholder="Enter college name..."
          />
        </Field>

        <Field label="College Type" required>
          <SelectInput
            name="college_type_id"
            value={formData.college_type_id || ""}
            onChange={onChange}
            options={collegeTypeOptions}
            error={formErrors.college_type_id}
            showAll={false}
          />
        </Field>

        <Field label="University" required>
          <SelectInput
            name="university_id"
            value={formData.university_id || ""}
            onChange={onChange}
            options={universityOptions}
            error={formErrors.university_id}
            showAll={false}
          />
        </Field>

        <Field label="District" required>
          <SelectInput
            name="district_id"
            value={formData.district_id || ""}
            onChange={onChange}
            options={districtOptions}
            error={formErrors.district_id}
            showAll={false}
          />
        </Field>

        <Field label="Status">
          <SelectInput
            name="is_active"
            value={formData.is_active || "1"}
            onChange={onChange}
            options={statusOptions}
            error={formErrors.is_active}
            showAll={false}
          />
        </Field>
      </Section>

      <Section title="Facilities & Fees" cols={2}>
        <Field label="Tuition Fee Details">
          <TextInput
            name="tuition_fee_details"
            value={formData.tuition_fee_details || ""}
            onChange={onChange}
            error={formErrors.tuition_fee_details}
            placeholder="e.g., 1500/- for Boys, Nil for Girls..."
          />
        </Field>

        <Field label="Boys Hostel">
          <SelectInput
            name="has_boys_hostel"
            value={formData.has_boys_hostel || "0"}
            onChange={onChange}
            options={boolOptions}
            error={formErrors.has_boys_hostel}
            showAll={false}
          />
        </Field>

        <Field label="Girls Hostel">
          <SelectInput
            name="has_girls_hostel"
            value={formData.has_girls_hostel || "0"}
            onChange={onChange}
            options={boolOptions}
            error={formErrors.has_girls_hostel}
            showAll={false}
          />
        </Field>

        <Field label="Mess Facility">
          <SelectInput
            name="has_mess"
            value={formData.has_mess || "0"}
            onChange={onChange}
            options={boolOptions}
            error={formErrors.has_mess}
            showAll={false}
          />
        </Field>

        <Field label="Transportation">
          <SelectInput
            name="has_transportation"
            value={formData.has_transportation || "0"}
            onChange={onChange}
            options={boolOptions}
            error={formErrors.has_transportation}
            showAll={false}
          />
        </Field>
      </Section>

      <Section title="Additional Information" cols={1}>
        <Field label="Remarks">
          <TextareaInput
            name="remarks"
            value={formData.remarks || ""}
            onChange={onChange}
            error={formErrors.remarks}
            placeholder="Enter additional remarks..."
            rows={4}
          />
        </Field>
      </Section>
    </div>
  );
}
