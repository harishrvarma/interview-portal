import { useEffect } from "react";
import { useQuestionSource } from "@/hooks/backend/questionSource/useQuestionSource";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import QuestionSourceForm from "@/components/backend/questionSource/Form";

function renderCell(columnCode, row) {
  const val = row[columnCode];
  switch (columnCode) {
    case "url":
      if (!val || val === "—") return "—";
      return (
        <a
          href={val}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal"
          onClick={(e) => e.stopPropagation()}
        >
          {val}
        </a>
      );
    case "primary_key":
      if (!val || val === "—") return "—";
      return <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs text-gray-800">{val}</code>;
    case "note":
      if (!val || val === "—") return "—";
      return <span className="text-gray-600 text-xs truncate max-w-xs block" title={val}>{val}</span>;
    default:
      return val ?? "—";
  }
}

function QuestionSourceGridInner() {
  const { config, defaultColumns, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useQuestionSource({
    defaultSortBy: config?.default_sort_field || 'source_id',
    defaultSortDir: config?.default_sort_direction || 'DESC'
  });

  const allColumns = config?.columns || [];

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  return (
    <Grid
      title={entityName || "Question Sources"}
      actionLabel="+ Add Question Source"
      fetchUrl={col.baseUrl}
      showSpinner={col.showSpinner}

      rows={col.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={col.orderBy}
      sortOrder={col.sortOrder}
      onSort={col.handleSort}

      currentPage={col.currentPage}
      totalPages={col.totalPages}
      totalRecords={col.totalRecords}
      itemsPerPage={col.itemsPerPage}
      onPageChange={col.handlePageChange}
      onLimitChange={col.handleLimitChange}

      loading={col.loading}
      tableLoading={col.tableLoading}

      filterValues={col.filterValues}
      filterOpen={col.filterOpen}
      filterActive={col.filterActive}
      setFilterOpen={col.setFilterOpen}
      onSearch={col.handleSearch}
      onReset={col.handleReset}

      onDeleteRow={(row) => col.handleDelete(row.source_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Question Source"
      deleteModalMessage="Are you sure you want to delete this Question Source? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={QuestionSourceForm}
      showFormInLayer={true}
      getRecordId={(row) => String(row.source_id)}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function QuestionSourceGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <QuestionSourceGridInner />;
}

export default function QuestionSourceGrid() {
  return (
    <EntityConfigProvider entityCode="question_source">
      <QuestionSourceGridLoader />
    </EntityConfigProvider>
  );
}
