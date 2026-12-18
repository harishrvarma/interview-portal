
import { useEffect, useState } from "react";
import { useCandidate } from "@/hooks/backend/candidate/useCandidate";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import CandidateForm from "@/components/backend/candidate/Form";
import { encryptValue } from "@/utils/crypto";
import { Eye } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import CandidateDetailLayer from "@/components/backend/candidate/CandidateDetailLayer";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "candidate_id":
      return row.candidate_id ?? "—";
    case "candidate_name":
      return row.candidate_name || "—";
    case "email":
      return (
        <span className="text-gray-600 hover:text-indigo-600 transition-colors">
          {row.email}
        </span>
      );
    case "mobile_number":
      return row.mobile_number || "—";
    case "candidate_college":
      return row.candidate_college || "—";
    case "designation":
      return row.designation || "—";
    case "technology":
      return row.technology || "—";
    case "status":
    case "candidate_status_id": {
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
    case "is_active":
      return row.is_active || "—";
    default:
      return row[columnCode] ?? "—";
  }
}

function CandidateGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [viewOpen, setViewOpen] = useState(false);

  const col = useCandidate({
    defaultSortBy: defaultSort?.field || "candidate_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName || "Candidates"}
        actionLabel="+ Add Candidate"
        fetchUrl={col.baseUrl}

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


        renderRowActions={(row) => (
          <Tooltip label="View Details" align="right">
            <button
              onClick={() => {
                setSelectedCandidateId(row.candidate_id);
                setViewOpen(true);
              }}
              className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              type="button"
            >
              <Icon icon={Eye} size={14} />
            </button>
          </Tooltip>
        )}

        renderCell={renderCell}

        onMassActionSuccess={(msg) => {
          col.fetchInitialData();
          showFlash("success", msg || "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}

        // Slide-over Form configurations
        FormComponent={CandidateForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.candidate_id))}
        onFormSaveSuccess={col.fetchInitialData}
        layerWidthClass="max-w-4xl"
        isEditDisabled={(row) => row.is_editable !== 1}
        isDeleteDisabled={(row) => row.is_deletable !== 1}
      />
      <CandidateDetailLayer
        id={selectedCandidateId}
        open={viewOpen}
        onClose={() => {
          setViewOpen(false);
          setSelectedCandidateId(null);
        }}
      />
    </>
  );
}

function CandidateGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CandidateGridInner />;
}

export default function CandidateGrid() {
  return (
    <EntityConfigProvider entityCode="candidate">
      <CandidateGridLoader />
    </EntityConfigProvider>
  );
}
