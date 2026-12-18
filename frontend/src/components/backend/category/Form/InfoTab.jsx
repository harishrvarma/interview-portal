import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import HierarchicalSingleSelect from "@/components/backend/core/form-elements/HierarchicalSingleSelect";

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

export default function CategoryInfoTab({
  formData,
  formErrors,
  onChange,
  filteredParentCategories = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Category Details">
        {/* Parent Category */}
        <Field label="Parent Category" className="col-span-2">
          <HierarchicalSingleSelect
            name="parent_category_id"
            value={formData.parent_category_id || ""}
            onChange={onChange}
            options={filteredParentCategories}
            allLabel="None (Root Level 1)"
            error={formErrors.parent_category_id}
          />
        </Field>

        {/* Category Name */}
        <Field label="Category Name" required className="col-span-2">
          <TextInput
            name="category_name"
            value={formData.category_name || ""}
            onChange={onChange}
            error={formErrors.category_name}
            placeholder="Enter category name..."
          />
        </Field>

        {/* Description */}
        <Field label="Description" className="col-span-2">
          <TextareaInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter category description..."
            rows={3}
          />
        </Field>

        {/* Status */}
        <Field label="Status">
          <SelectInput
            name="is_active"
            value={formData.is_active !== undefined ? String(formData.is_active) : "1"}
            onChange={onChange}
            showAll={false}
            showSearch={false}
            options={[
              { value: "1", label: "Active" },
              { value: "0", label: "Inactive" }
            ]}
            error={formErrors.is_active}
          />
        </Field>
      </Section>
    </div>
  );
}
