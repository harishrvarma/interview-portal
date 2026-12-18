import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 4 ? 'grid-cols-1 md:grid-cols-4' : cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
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

export default function CollegeBranchSeatInfoTab({
  formData,
  formErrors,
  onChange,
  aicteOptions = [],
  collegeOptions = [],
  branchOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="General Details" cols={2}>
        <Field label="College" required>
          <SelectInput
            name="college_id"
            value={formData.college_id || ""}
            onChange={onChange}
            options={collegeOptions}
            error={formErrors.college_id}
            showAll={false}
          />
        </Field>

        <Field label="Branch" required>
          <SelectInput
            name="branch_id"
            value={formData.branch_id || ""}
            onChange={onChange}
            options={branchOptions}
            error={formErrors.branch_id}
            showAll={false}
          />
        </Field>

        <Field label="AICTE Approved">
          <SelectInput
            name="is_aicte_approved"
            value={formData.is_aicte_approved || "1"}
            onChange={onChange}
            options={aicteOptions}
            error={formErrors.is_aicte_approved}
            showAll={false}
          />
        </Field>

        <Field label="NBA Validity Date">
          <TextInput
            type="date"
            name="nba_validity_date"
            value={formData.nba_validity_date || ""}
            onChange={onChange}
            error={formErrors.nba_validity_date}
          />
        </Field>

        <Field label="Intake 2026-27">
          <TextInput
            type="number"
            name="intake_2026_27"
            value={formData.intake_2026_27 || "0"}
            onChange={onChange}
            error={formErrors.intake_2026_27}
          />
        </Field>
      </Section>

      <Section title="Management & TFWS Seats" cols={2}>
        <Field label="Mgmt Seats GUJCET">
          <TextInput
            type="number"
            name="management_seats_gujcet"
            value={formData.management_seats_gujcet || "0"}
            onChange={onChange}
            error={formErrors.management_seats_gujcet}
          />
        </Field>

        <Field label="Mgmt Seats JEE">
          <TextInput
            type="number"
            name="management_seats_jee"
            value={formData.management_seats_jee || "0"}
            onChange={onChange}
            error={formErrors.management_seats_jee}
          />
        </Field>

        <Field label="Mgmt Seats NRI">
          <TextInput
            type="number"
            name="management_seats_nri"
            value={formData.management_seats_nri || "0"}
            onChange={onChange}
            error={formErrors.management_seats_nri}
          />
        </Field>

        <Field label="GUJCET TFWS Seats">
          <TextInput
            type="number"
            name="gujcet_tfws"
            value={formData.gujcet_tfws || "0"}
            onChange={onChange}
            error={formErrors.gujcet_tfws}
          />
        </Field>
      </Section>

      <Section title="Govt Seats & Bifurcations" cols={3}>
        <Field label="Govt Seats Total" className="col-span-3">
          <TextInput
            type="number"
            name="government_seats_gujcet_total"
            value={formData.government_seats_gujcet_total || "0"}
            onChange={onChange}
            error={formErrors.government_seats_gujcet_total}
          />
        </Field>

        <Field label="Govt Seats Open">
          <TextInput
            type="number"
            name="govt_bifurcation_open"
            value={formData.govt_bifurcation_open || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_open}
          />
        </Field>

        <Field label="Govt Seats Open-PH">
          <TextInput
            type="number"
            name="govt_bifurcation_open_ph"
            value={formData.govt_bifurcation_open_ph || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_open_ph}
          />
        </Field>

        <Field label="Govt Seats SC">
          <TextInput
            type="number"
            name="govt_bifurcation_sc"
            value={formData.govt_bifurcation_sc || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_sc}
          />
        </Field>

        <Field label="Govt Seats SC-PH">
          <TextInput
            type="number"
            name="govt_bifurcation_sc_ph"
            value={formData.govt_bifurcation_sc_ph || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_sc_ph}
          />
        </Field>

        <Field label="Govt Seats ST">
          <TextInput
            type="number"
            name="govt_bifurcation_st"
            value={formData.govt_bifurcation_st || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_st}
          />
        </Field>

        <Field label="Govt Seats ST-PH">
          <TextInput
            type="number"
            name="govt_bifurcation_st_ph"
            value={formData.govt_bifurcation_st_ph || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_st_ph}
          />
        </Field>

        <Field label="Govt Seats SEBC">
          <TextInput
            type="number"
            name="govt_bifurcation_sebc"
            value={formData.govt_bifurcation_sebc || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_sebc}
          />
        </Field>

        <Field label="Govt Seats SEBC-PH">
          <TextInput
            type="number"
            name="govt_bifurcation_sebc_ph"
            value={formData.govt_bifurcation_sebc_ph || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_sebc_ph}
          />
        </Field>

        <Field label="Govt Seats EWS">
          <TextInput
            type="number"
            name="govt_bifurcation_ews"
            value={formData.govt_bifurcation_ews || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_ews}
          />
        </Field>

        <Field label="Govt Seats EWS-PH">
          <TextInput
            type="number"
            name="govt_bifurcation_ews_ph"
            value={formData.govt_bifurcation_ews_ph || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_ews_ph}
          />
        </Field>

        <Field label="Govt Seats DS">
          <TextInput
            type="number"
            name="govt_bifurcation_ds"
            value={formData.govt_bifurcation_ds || "0"}
            onChange={onChange}
            error={formErrors.govt_bifurcation_ds}
          />
        </Field>
      </Section>
    </div>
  );
}
