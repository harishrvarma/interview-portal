import Icon from "@/components/backend/core/Icon";
import Button from "@/components/backend/core/Button";
import { Plus, Save } from "lucide-react";
import CollegeForm from "@/components/backend/college/Form.jsx";
import CourseForm from "@/components/backend/college/course/Form.jsx";
import BranchForm from "@/components/backend/college/course/branch/Form.jsx";
import Layer from "@/components/backend/core/Layer";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import Alert from "@/components/backend/core/Alert";
import { FlashProvider, useFlash } from "@/context/FlashContext";
import FormActions from "@/components/backend/core/FormActions";


function LayerFlashAlert() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;
  return (
    <div className="mb-4">
      <Alert
        type={flash.type}
        message={flash.message}
        onClose={clearFlash}
      />
    </div>
  );
}

function CollegeCourseBranchMapLayerInner({ ccbm }) {
  const { showFlash: localShowFlash } = useFlash();

  return (
    <>
      <Layer
        open={ccbm.layerOpen}
        onClose={() => ccbm.setLayerOpen(false)}
        title={ccbm.editMode ? "Edit Mapping" : "Add Mapping"}
        zIndex="z-50"
        widthClass="max-w-lg"
        scrollable={false}
      >
        <LayerFlashAlert />

        {/* Form */}
        <form
          id="college_course_branch_map_form"
          onSubmit={(e) => ccbm.saveMapping(e, localShowFlash)}
          className="flex-grow flex flex-col min-h-0"
        >
          <div className="flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0">
            <EntityFormTabs
              entityCode="college_course_branch_map"
              viewCode="college_course_branch_map_form"
              isCreate={!ccbm.editMode}
              isLayer={true}
              tabProps={{
                college_course_branch_map_info: {
                  ccbm
                }
              }}
            />
          </div>

          {/* Submit buttons / Fixed footer */}
          <FormActions
            className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
            submitting={ccbm.submitting}
            onCancel={() => ccbm.setLayerOpen(false)}
            showSaveAndContinue={false}
          />
        </form>
      </Layer>

      {/* Sub-layers for creating entities dynamically */}
      <Layer
        open={ccbm.collegeLayerOpen}
        onClose={() => ccbm.setCollegeLayerOpen(false)}
        title="Add New College"
        zIndex="z-[60]"
        scrollable={false}
        widthClass="max-w-xl"
      >
        <FlashProvider>
          <LayerFlashAlert />
          <CollegeForm
            isCreate={true}
            onClose={() => ccbm.setCollegeLayerOpen(false)}
            onSuccess={(saveMode, res) => {
              if (res && res.data) {
                ccbm.onCollegeCreated(res.data);
              }
            }}
          />
        </FlashProvider>
      </Layer>
      <Layer
        open={ccbm.courseLayerOpen}
        onClose={() => ccbm.setCourseLayerOpen(false)}
        title="Add New Course"
        zIndex="z-[60]"
        scrollable={false}
        widthClass="max-w-xl"
      >
        <FlashProvider>
          <LayerFlashAlert />
          <CourseForm
            isCreate={true}
            onClose={() => ccbm.setCourseLayerOpen(false)}
            onSuccess={(saveMode, res) => {
              if (res && res.data) {
                ccbm.onCourseCreated(res.data);
              }
            }}
          />
        </FlashProvider>
      </Layer>
      <Layer
        open={ccbm.branchLayerOpen}
        onClose={() => ccbm.setBranchLayerOpen(false)}
        title="Add New Branch"
        zIndex="z-[60]"
        scrollable={false}
        widthClass="max-w-xl"
      >
        <FlashProvider>
          <LayerFlashAlert />
          <BranchForm
            isCreate={true}
            onClose={() => ccbm.setBranchLayerOpen(false)}
            onSuccess={(saveMode, res) => {
              if (res && res.data) {
                ccbm.onBranchCreated(res.data);
              }
            }}
          />
        </FlashProvider>
      </Layer>
    </>
  );
}

export default function CollegeCourseBranchMapLayer({ ccbm }) {
  return (
    <FlashProvider>
      <CollegeCourseBranchMapLayerInner ccbm={ccbm} />
    </FlashProvider>
  );
}
