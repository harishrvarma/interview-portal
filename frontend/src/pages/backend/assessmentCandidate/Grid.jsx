import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAssessmentCandidate } from "@/hooks/backend/assessmentCandidate/useAssessmentCandidate";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { encryptValue } from "@/utils/crypto";
import { Eye } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import CandidateDetailLayer from "@/components/backend/assessmentCandidate/CandidateDetailLayer";
import PaperManagementLayer from "@/components/backend/assessmentCandidate/PaperManagementLayer";

function renderCell(columnCode, row, updateStatus, showArchivedRecords, onManagePapers) {
  switch (columnCode) {
    case "assessment_id":
      return Number(row.assessment_is_archived) === 1 && Number(showArchivedRecords) !== 1 ? (
        <span>{row.assessment_title || "—"}</span>
      ) : (
        <Link
          to={`/admin/assessments?assessment_id=${row.assessment_id}`}
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
        >
          {row.assessment_title || "—"}
        </Link>
      );
    case "status_id":
    case "status_label": {
      const val = row.status_label || row[columnCode];
      if (!val || val === "—") return "—";
      const bgcolor = row.status_bgcolor;
      const description = row.status_description;
      return (
        <span
          style={bgcolor ? { color: bgcolor } : undefined}
          title={description || val}
          className={`font-normal cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
        >
          {val}
        </span>
      );
    }
    case "paper_names":
    case "assigned_papers":
    case "paper_title": {
      const papersList = row.assigned_papers_list && row.assigned_papers_list.length > 0
        ? row.assigned_papers_list.map(p => p.title)
        : (row.paper_names && row.paper_names !== "—" ? row.paper_names.split(",").map(p => p.trim()).filter(Boolean) : []);

      if (papersList.length === 0) {
        return (
          <button
            type="button"
            onClick={() => onManagePapers(row.id)}
            className="text-sky-600 hover:text-sky-800 italic text-xs cursor-pointer underline decoration-dashed underline-offset-4 focus:outline-none"
          >
            — (Click to assign)
          </button>
        );
      }

      return (
        <div className="flex flex-col">
          {papersList.map((paperTitle, idx) => (
            <div
              key={idx}
              onClick={() => onManagePapers(row.id)}
              className="py-1 border-b border-gray-100 last:border-b-0 cursor-pointer text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal transition-colors"
            >
              {paperTitle}
            </div>
          ))}
        </div>
      );
    }
    case "college":
      return row.college_name || "—";
    case "candidate_name":
      return row.candidate_name || "—";
    case "candidate_email":
      return row.candidate_email || "—";
    case "candidate_mobile":
      return row.candidate_mobile || "—";
    case "designation":
      return row.designation_name || "—";
    case "technology":
      return row.technology_names || "—";
    // Campus profile columns
    case "course_name":
      return row.course_name || "—";
    case "branch_name":
      return row.branch_name || "—";
    case "graduation_year":
      return row.graduation_year ?? "—";
    case "current_semester":
      return row.current_semester ?? "—";
    case "cgpa_score":
      return row.cgpa_score ?? "—";
    case "current_backlog_count":
      return row.current_backlog_count ?? "—";
    case "ssc_percentage":
      return row.ssc_percentage != null && row.ssc_percentage !== "—"
        ? `${row.ssc_percentage}%`
        : "—";
    case "hsc_percentage":
      return row.hsc_percentage != null && row.hsc_percentage !== "—"
        ? `${row.hsc_percentage}%`
        : "—";
    case "diploma_percentage":
      return row.diploma_percentage != null && row.diploma_percentage !== "—"
        ? `${row.diploma_percentage}%`
        : "—";
    case "hsc_stream":
      return row.hsc_stream || "—";
    case "jee_percentile":
      return row.jee_percentile ?? "—";
    case "gujcet_percentile":
      return row.gujcet_percentile ?? "—";
    case "physics_marks":
      return row.physics_marks ?? "—";
    case "chemistry_marks":
      return row.chemistry_marks ?? "—";
    case "maths_marks":
      return row.maths_marks ?? "—";
    default:
      return row[columnCode] ?? "—";
  }
}

function CandidateGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [viewOpen, setViewOpen] = useState(false);

  const [paperCandidateId, setPaperCandidateId] = useState(null);
  const [paperLayerOpen, setPaperLayerOpen] = useState(false);

  const asmCandidate = useAssessmentCandidate({
    defaultSortBy: defaultSort?.field || "assessment_candidate_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    asmCandidate.fetchInitialData();
  }, []);

  const handleOpenPaperLayer = (candidateId) => {
    setPaperCandidateId(candidateId);
    setPaperLayerOpen(true);
  };

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName || "Drive Participants"}
        fetchUrl={asmCandidate.baseUrl}

        rows={asmCandidate.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}

        orderBy={asmCandidate.orderBy}
        sortOrder={asmCandidate.sortOrder}
        onSort={asmCandidate.handleSort}

        currentPage={asmCandidate.currentPage}
        totalPages={asmCandidate.totalPages}
        totalRecords={asmCandidate.totalRecords}
        itemsPerPage={asmCandidate.itemsPerPage}
        onPageChange={asmCandidate.handlePageChange}
        onLimitChange={asmCandidate.handleLimitChange}

        loading={asmCandidate.loading}
        tableLoading={asmCandidate.tableLoading}

        filterValues={asmCandidate.filterValues}
        filterOpen={asmCandidate.filterOpen}
        filterActive={asmCandidate.filterActive}
        setFilterOpen={asmCandidate.setFilterOpen}
        onSearch={asmCandidate.handleSearch}
        onReset={asmCandidate.handleReset}

        onDeleteRow={(row) => asmCandidate.handleDelete(row.id)}

        renderRowActions={(row) => (
          <Tooltip label="View Details" align="right">
            <button
              onClick={() => {
                setSelectedCandidateId(row.id);
                setViewOpen(true);
              }}
              className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              type="button"
            >
              <Icon icon={Eye} size={14} />
            </button>
          </Tooltip>
        )}

        renderCell={(columnCode, row) =>
          renderCell(
            columnCode,
            row,
            asmCandidate.updateStatus,
            asmCandidate.collection?.show_archived_records,
            handleOpenPaperLayer
          )
        }

        showDeleteModal={asmCandidate.showDeleteModal}
        deleteModalTitle="Delete Participant"
        deleteModalMessage="Are you sure you want to delete this participant registration? This action cannot be undone."
        onConfirmDelete={asmCandidate.handleConfirmDelete}
        onCancelDelete={asmCandidate.handleCancelDelete}

        onMassActionSuccess={(msg) => {
          asmCandidate.fetchInitialData();
          showFlash("success", msg || "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}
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
      <PaperManagementLayer
        id={paperCandidateId}
        open={paperLayerOpen}
        onClose={() => {
          setPaperLayerOpen(false);
          setPaperCandidateId(null);
        }}
        onSuccess={() => asmCandidate.fetchInitialData()}
      />
    </>
  );
}

function CandidateGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CandidateGridInner />;
}

export default function AssessmentCandidateGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate">
      <CandidateGridLoader />
    </EntityConfigProvider>
  );
}
