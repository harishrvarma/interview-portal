import { useEffect, useState } from "react";
import { useQuestionPolicy } from "@/hooks/backend/question/policy/useQuestionPolicy";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import QuestionPolicyForm from "@/components/backend/question/policy/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "is_active":
    case "status": {
      const isActive = row.is_active === 1 || row.is_active === "1";
      return isActive ? "Active" : "Inactive";
    }
    case "designation_id":
    case "designation":
      return row.designation_name || row.designation_label || "—";
    case "difficulty_status_id":
    case "difficulty_level": {
      const label = row.difficulty_status_label || row.difficulty_status_id || "—";
      const bgcolor = row.difficulty_status_bgcolor;
      if (!label || label === "—") return "—";
      return (
        <span
          style={bgcolor ? { color: bgcolor } : undefined}
          className={`font-semibold ${!bgcolor ? 'text-gray-700' : ''}`}
        >
          {label}
        </span>
      );
    }
    default:
      return row[columnCode] ?? "—";
  }
}

function QuestionPolicyGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    fetchInitialData, baseUrl
  } = useQuestionPolicy({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Question Policies"}
      actionLabel="+ Add Policy"
      fetchUrl={baseUrl}

      rows={collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={orderBy}
      sortOrder={sortOrder}
      onSort={handleSort}

      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      itemsPerPage={itemsPerPage}
      onPageChange={handlePageChange}
      onLimitChange={handleLimitChange}

      loading={loading}
      tableLoading={tableLoading}

      filterValues={filterValues}
      filterOpen={filterOpen}
      filterActive={filterActive}
      setFilterOpen={setFilterOpen}
      onSearch={handleSearch}
      onReset={handleReset}

      FormComponent={QuestionPolicyForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.policy_id))}
      onFormSaveSuccess={fetchInitialData}
      layerWidthClass="max-w-6xl"
      layerMinWidth={1150}

      renderCell={renderCell}

      onMassActionSuccess={(msg) => { fetchInitialData(); showFlash("success", msg || "Mass action applied successfully."); }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
  );
}

function QuestionPolicyGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <QuestionPolicyGridInner />;
}

export default function QuestionPolicyGrid() {
  return (
    <EntityConfigProvider entityCode="question_policy">
      <QuestionPolicyGridLoader />
    </EntityConfigProvider>
  );
}
