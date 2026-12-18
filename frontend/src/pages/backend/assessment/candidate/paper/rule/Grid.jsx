import React, { useEffect } from "react";
import { useAssessmentCandidatePaperRule } from "@/hooks/backend/assessment/candidate/paper/rule";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import OverlayLoader from "@/components/frontend/core/OverlayLoader";
import RuleForm from "@/components/backend/assessment/candidate/paper/rule/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "candidate_paper_status_id":
      return row.paperStatus?.display_label || "—";
    case "assessment_status_id":
      return row.assessmentStatus?.display_label || "—";
    case "allow_entry":
    case "can_modify_answers":
      return row[columnCode] === 1 ? "Yes" : "No";
    case "bgcolor": {
      const val = row.bgcolor;
      if (val) {
        return (
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border border-gray-300 inline-block shrink-0 shadow-sm" style={{ backgroundColor: val }} />
            <span className="font-mono text-xs uppercase text-gray-500">{val}</span>
          </div>
        );
      }
      return "—";
    }
    case "description":
      return row.description || "—";
    case "is_active":
      return row.is_active === 1 ? "Active" : "Inactive";
    default:
      return row[columnCode] ?? "—";
  }
}

function RuleGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const ruleHook = useAssessmentCandidatePaperRule({
    defaultSortBy: defaultSort?.field || "rule_id",
    defaultSortDir: defaultSort?.direction || "ASC"
  });

  useEffect(() => {
    ruleHook.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <div className="relative">
      {(ruleHook.apiLoading || ruleHook.loading || ruleHook.tableLoading) && (
        <OverlayLoader message="Fetching data..." />
      )}

      <Grid
        title={entityName || "Candidate Paper Rules"}
        actionLabel="+ Add Rule"
        fetchUrl={ruleHook.baseUrl}

        rows={ruleHook.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}

        orderBy={ruleHook.orderBy}
        sortOrder={ruleHook.sortOrder}
        onSort={ruleHook.handleSort}

        currentPage={ruleHook.currentPage}
        totalPages={ruleHook.totalPages}
        totalRecords={ruleHook.totalRecords}
        itemsPerPage={ruleHook.itemsPerPage}
        onPageChange={ruleHook.handlePageChange}
        onLimitChange={ruleHook.handleLimitChange}

        loading={ruleHook.loading}
        tableLoading={ruleHook.tableLoading}

        filterValues={ruleHook.filterValues}
        filterOpen={ruleHook.filterOpen}
        filterActive={ruleHook.filterActive}
        setFilterOpen={ruleHook.setFilterOpen}
        onSearch={ruleHook.handleSearch}
        onReset={ruleHook.handleReset}

        onDeleteRow={(row) => ruleHook.handleDelete(row.rule_id)}

        renderCell={renderCell}

        showDeleteModal={ruleHook.showDeleteModal}
        deleteModalTitle="Delete Rule"
        deleteModalMessage="Are you sure you want to delete this candidate paper rule? This action cannot be undone."
        onConfirmDelete={ruleHook.handleConfirmDelete}
        onCancelDelete={ruleHook.handleCancelDelete}

        onMassActionSuccess={() => {
          ruleHook.fetchInitialData();
          showFlash("success", "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}

        // Slide-over Form Configurations
        FormComponent={RuleForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.rule_id))}
        onFormSaveSuccess={ruleHook.fetchInitialData}
        layerWidthClass="max-w-xl"
      />
    </div>
  );
}

function RuleGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <RuleGridInner />;
}

export default function RuleGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate_paper_rule">
      <RuleGridLoader />
    </EntityConfigProvider>
  );
}
