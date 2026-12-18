import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuestion } from "@/hooks/backend/question/useQuestion";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import QuestionForm from "@/components/backend/question/Form";
import { encryptValue } from "@/utils/crypto";
import { Eye } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import ViewQuestionModal from "@/components/backend/question/ViewQuestionModal";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "question_text":
      const text = row.question_text || "";
      const cleanText = text.replace(/<[^>]*>/g, ""); // strip HTML if any
      return cleanText.length > 80 ? cleanText.substring(0, 80) + "..." : cleanText;
    case "status_id":
    case "status": {
      const val = row[columnCode];
      if (!val || val === "—") return "—";
      const bgcolor = row.status_bgcolor;
      const description = row.status_description;
      return (
        <span
          style={bgcolor ? { color: bgcolor } : undefined}
          title={description || val}
          className={`font-semibold cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
        >
          {val}
        </span>
      );
    }
    case "difficulty_status_id":
    case "difficulty_level": {
      const val = row[columnCode];
      if (!val || val === "—") return "—";
      const bgcolor = row.difficulty_status_bgcolor;
      const description = row.difficulty_status_description;
      return (
        <span
          style={bgcolor ? { color: bgcolor } : undefined}
          title={description || val}
          className={`font-semibold cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
        >
          {val}
        </span>
      );
    }
    case "source_id":
    case "source_name":
      return row.source_name || row.source_id || "—";
    case "source_primary_id":
      if (!row.source_primary_id || row.source_primary_id === "—") return "—";
      return <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs text-gray-800">{row.source_primary_id}</code>;
    case "created_at":
      if (row.created_at) {
        const date = new Date(row.created_at);
        return isNaN(date.getTime()) ? row.created_at : date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric"
        });
      }
      return "—";
    default:
      return row[columnCode] ?? "—";
  }
}

function QuestionGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();
  const navigate = useNavigate();

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    showDeleteModal, fetchInitialData,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    baseUrl
  } = useQuestion({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewEncryptedId, setViewEncryptedId] = useState(null);

  const handleViewRow = (row) => {
    setViewEncryptedId(encryptValue(String(row.question_id)));
    setViewModalOpen(true);
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  const extraActions = [
    {
      label: "Import Questions",
      onClick: () => navigate("/admin/questions/import"),
      variant: "secondary"
    }
  ];

  return (
    <>
      <Grid
        title={entityName}
        actionLabel="+ Add Question"
        extraActions={extraActions}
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


        FormComponent={QuestionForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.question_id))}
        onFormSaveSuccess={fetchInitialData}
        layerWidthClass="max-w-5xl"
        isEditDisabled={(row) => row.is_editable !== 1}
        isDeleteDisabled={(row) => row.is_mapped_to_paper === 1}
        showAddInEditLayer={true}

        renderCell={renderCell}

        renderRowActions={(row) => (
          <Tooltip label="View Details">
            <button
              onClick={() => handleViewRow(row)}
              className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              type="button"
            >
              <Icon icon={Eye} size={14} />
            </button>
          </Tooltip>
        )}

        onMassActionSuccess={(msg) => { fetchInitialData(); showFlash("success", msg || "Mass action applied successfully."); }}
        onMassActionError={(msg) => showFlash("error", msg)}
      />

      <ViewQuestionModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        encryptedId={viewEncryptedId}
      />
    </>
  );
}

function QuestionGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <QuestionGridInner />;
}

export default function QuestionGrid() {
  return (
    <EntityConfigProvider entityCode="question">
      <QuestionGridLoader />
    </EntityConfigProvider>
  );
}
