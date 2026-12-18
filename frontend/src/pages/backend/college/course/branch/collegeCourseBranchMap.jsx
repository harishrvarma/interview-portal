import { useEffect } from "react";
import { useCollegeCourseBranchMap } from "@/hooks/backend/college/course/branch/useCollegeCourseBranchMap";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Icon from "@/components/backend/core/Icon";
import { Pencil } from "lucide-react";
import CollegeCourseBranchMapLayer from "@/components/backend/college/course/branch/collegeCourseBranchMap";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "college_id": return row.college?.name || "—";
    case "course_id": return row.course?.display_label || "—";
    case "branch_id": return row.branch?.display_label || "—";
    case "branch_map_id": return row.branch_map_id ?? "—";
    default: return row[columnCode] ?? "—";
  }
}

function CollegeCourseBranchMapGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const ccbm = useCollegeCourseBranchMap({
    defaultSortBy: defaultSort.field || 'branch_map_id',
    defaultSortDir: defaultSort.direction || 'DESC'
  });

  useEffect(() => {
    ccbm.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <div className="relative">
      <Grid
        title={entityName || "College Course Branch Mapping"}
        actionLabel="+ Add Mapping"
        actionOnClick={ccbm.openAddLayer}
        showSpinner={ccbm.apiLoading || ccbm.showSpinner}
        fetchUrl={ccbm.baseUrl}

        rows={ccbm.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}

        orderBy={ccbm.orderBy}
        sortOrder={ccbm.sortOrder}
        onSort={ccbm.handleSort}

        currentPage={ccbm.currentPage}
        totalPages={ccbm.totalPages}
        totalRecords={ccbm.totalRecords}
        itemsPerPage={ccbm.itemsPerPage}
        onPageChange={ccbm.handlePageChange}
        onLimitChange={ccbm.handleLimitChange}

        loading={ccbm.loading}
        tableLoading={ccbm.tableLoading}

        filterValues={ccbm.filterValues}
        filterOpen={ccbm.filterOpen}
        filterActive={ccbm.filterActive}
        setFilterOpen={ccbm.setFilterOpen}
        onSearch={ccbm.handleSearch}
        onReset={ccbm.handleReset}

        onDeleteRow={(row) => ccbm.handleDelete(row.branch_map_id)}

        renderCell={renderCell}

        renderRowActions={(row) => (
          <button
            onClick={() => ccbm.openEditLayer(row)}
            className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
            title="Edit"
          >
            <Icon icon={Pencil} size={14} />
          </button>
        )}

        showDeleteModal={ccbm.showDeleteModal}
        deleteModalTitle="Delete Mapping"
        deleteModalMessage="Are you sure you want to delete this college course branch mapping? This action cannot be undone."
        onConfirmDelete={ccbm.handleConfirmDelete}
        onCancelDelete={ccbm.handleCancelDelete}

        onMassActionSuccess={() => {
          ccbm.fetchInitialData();
          showFlash("success", "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}
      />

      {/* Add/Edit Mapping Layer and sub-layers */}
      <CollegeCourseBranchMapLayer ccbm={ccbm} />
    </div>
  );
}

function CollegeCourseBranchMapGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CollegeCourseBranchMapGridInner />;
}

export default function CollegeCourseBranchMapGrid() {
  return (
    <EntityConfigProvider entityCode="college_course_branch_map">
      <CollegeCourseBranchMapGridLoader />
    </EntityConfigProvider>
  );
}
