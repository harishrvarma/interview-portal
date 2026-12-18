import { useEffect, useState } from "react";
import { useQuestionPaper } from "@/hooks/backend/questionPaper/useQuestionPaper";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import QuestionPaperForm from "@/components/backend/questionPaper/Form";
import ViewPaperModal from "@/components/backend/questionPaper/Form/ViewPaperModal";
import { encryptValue } from "@/utils/crypto";
import { Eye, Calendar, Clock } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "status_label":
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
    case "created_at":
      if (row.created_at) {
        const date = new Date(row.created_at);
        if (!isNaN(date.getTime())) {
          const formattedDate = date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
          });
          const formattedTime = date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          });
          return (
            <div className="flex flex-col gap-1.5 py-0.5">
              <div className="flex items-center gap-1.5 text-xs text-gray-700 font-semibold">
                <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium">
                <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span>{formattedTime}</span>
              </div>
            </div>
          );
        }
      }
      return "—";
    default:
      return row[columnCode] ?? "—";
  }
}

function QuestionPaperGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();
  const [viewRecordId, setViewRecordId] = useState(null);

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    showDeleteModal, fetchInitialData,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    baseUrl
  } = useQuestionPaper({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName || "Question Papers"}
        actionLabel="+ Add Paper"
        fetchUrl={baseUrl}

        rows={collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}
        isEditDisabled={(row) => row.is_editable !== 1}

        groupBy="paper_id"
        groupSpanColumns={[
          "paper_id",
          "code",
          "title",
          "designation_id",
          "difficulty_status_id",
          "total_marks",
          "duration_minutes",
          "status_id",
          "created_at",
          "mapped_questions"
        ]}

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

        onViewRow={(row) => setViewRecordId(encryptValue(String(row.paper_id)))}
        renderRowActions={(row) => (
          <Tooltip label="View Details" align="right">
            <button
              onClick={() => setViewRecordId(encryptValue(String(row.paper_id)))}
              className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              type="button"
            >
              <Icon icon={Eye} size={14} />
            </button>
          </Tooltip>
        )}

        FormComponent={QuestionPaperForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.paper_id))}
        onFormSaveSuccess={fetchInitialData}
        layerWidthClass="max-w-7xl"
        layerMinWidth={1100}

        renderCell={(columnCode, row) => {
          if (columnCode === "code") {
            return row.code || "—";
          }
          if (columnCode === "designation_id") {
            return row.designation_name || "—";
          }
          if (columnCode === "section_fixed_time") {
            if (row.section_fixed_time === 1) return "Yes";
            if (row.section_fixed_time === 2) return "No";
            return "—";
          }
          return renderCell(columnCode, row);
        }}

        onMassActionSuccess={(msg) => { fetchInitialData(); showFlash("success", msg || "Mass action applied successfully."); }}
        onMassActionError={(msg) => showFlash("error", msg)}
      />

      {viewRecordId && (
        <ViewPaperModal
          encryptedId={viewRecordId}
          onClose={() => setViewRecordId(null)}
        />
      )}
    </>
  );
}

function QuestionPaperGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <QuestionPaperGridInner />;
}

export default function QuestionPaperGrid() {
  return (
    <EntityConfigProvider entityCode="question_paper">
      <QuestionPaperGridLoader />
    </EntityConfigProvider>
  );
}
