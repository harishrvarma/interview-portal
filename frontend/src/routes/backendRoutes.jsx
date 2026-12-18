import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/backend/core/ProtectedRoute";
import AdminLayout from "@/layouts/backend/AdminLayout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/backend/Dashboard";
import AdminGrid from "@/pages/backend/admin/Grid";
import EntityGrid from "@/pages/backend/entity/Grid";
import ColumnGrid from "@/pages/backend/entity/column/Grid";
import ColumnGroupGrid from "@/pages/backend/entity/columnGroup/Grid";
import EntityViewGrid from "@/pages/backend/entity/view/Grid";
import MassactionGrid from "@/pages/backend/entity/massaction/Grid";
import TableFieldGrid from "@/pages/backend/table/field/Grid";
import CollegeCourseBranchMapGrid from "@/pages/backend/college/course/branch/collegeCourseBranchMap";
import BranchGrid from "@/pages/backend/college/course/branch/Grid";
import CollegeGrid from "@/pages/backend/college/Grid";
import DesignationGrid from "@/pages/backend/designation/Grid";
import CandidateDesignationGrid from "@/pages/backend/candidate/designation/Grid";
import DepartmentGrid from "@/pages/backend/department/Grid";
import CategoryGrid from "@/pages/backend/category/Grid";
import AdminRoleGrid from "@/pages/backend/adminRole/Grid";
import CourseGrid from "@/pages/backend/college/course/Grid";
import AssessmentGrid from "@/pages/backend/assessment/Grid";
import CandidateGrid from "@/pages/backend/assessmentCandidate/Grid";
import CandidateAdminGrid from "@/pages/backend/candidate/Grid";
import MenuGrid from "@/pages/backend/menu/Grid";
import AdminResourceGrid from "@/pages/backend/adminResource/Grid";
import QuestionGrid from "@/pages/backend/question/Grid";
import QuestionImport from "@/pages/backend/question/Import";
import QuestionPaperGrid from "@/pages/backend/questionPaper/Grid";
import AssessmentCandidateStatusGrid from "@/pages/backend/assessmentCandidateStatus/Grid";
import AssessmentStatusGrid from "@/pages/backend/assessmentStatus/Grid";
import CandidateStatusGrid from "@/pages/backend/candidateStatus/Grid";
import CandidateTypeGrid from "@/pages/backend/candidateType/Grid";
import QuestionStatusGrid from "@/pages/backend/questionStatus/Grid";
import QuestionSourceGrid from "@/pages/backend/questionSource/Grid";
import QuestionTypeGrid from "@/pages/backend/questionType/Grid";
import DifficultyStatusGrid from "@/pages/backend/difficulty/status/Grid";
import QuestionPaperStatusGrid from "@/pages/backend/questionPaperStatus/Grid";
import AssessmentCandidatePaperStatusGrid from "@/pages/backend/assessmentCandidatePaperStatus/Grid";
import AssessmentPaperGrid from "@/pages/backend/assessmentPaper/Grid";
import AssessmentResultGrid from "@/pages/backend/assessmentResult/Grid"; // touched to force Vite reload 2
import AssessmentCandidateResultStatusGrid from "@/pages/backend/assessment/candidate/result/status/Grid";
import AssessmentStatusRuleGrid from "@/pages/backend/assessment/status/rule/Grid";
import AssessmentCandidatePaperGrid from "@/pages/backend/assessmentCandidatePaper/Grid";
import RuleGrid from "@/pages/backend/assessment/candidate/paper/rule/Grid";
import UniversityGrid from "@/pages/backend/university/Grid";
import ConfigGrid from "@/pages/backend/config/Grid";
import DistrictGrid from "@/pages/backend/district/Grid";
import CollegeTypeGrid from "@/pages/backend/collegeType/Grid";
import CollegeBranchSeatGrid from "@/pages/backend/collegeBranchSeat/Grid";
import AssessmentServiceGrid from "@/pages/backend/assessmentService/Grid";
import AssessmentViolationTypeGrid from "@/pages/backend/assessmentViolationType/Grid";
import AssessmentViolationRuleGrid from "@/pages/backend/assessmentViolationRule/Grid";
import AssessmentCandidateViolationSummaryGrid from "@/pages/backend/assessmentCandidateViolationSummary/Grid";
import ExecutionEnvironmentGrid from "@/pages/backend/executionEnvironment/Grid";
import TagGrid from "@/pages/backend/tag/Grid";
import QuestionPolicyGrid from "@/pages/backend/question/policy/Grid";

export default function getBackendRoutes() {
  return (
    <>
      <Route path="/admin/login" element={<Login />} />

      {/* Admin Layout & Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<Dashboard />} />

          {/* Question Policy Module */}
          <Route path="/admin/question-policies" element={<QuestionPolicyGrid />} />
          <Route path="/admin/tags" element={<TagGrid />} />
          <Route path="/admin/admins" element={<AdminGrid />} />

          {/* Entity Module */}
          <Route path="/admin/entities" element={<EntityGrid />} />

          {/* Entity View Module */}
          <Route path="/admin/entity-views" element={<EntityViewGrid />} />

          {/* Mass Action Module */}
          <Route path="/admin/massactions" element={<MassactionGrid />} />

          {/* Column Module */}
          <Route path="/admin/columns" element={<ColumnGrid />} />
          <Route path="/admin/column-groups" element={<ColumnGroupGrid />} />

          {/* Table Field Module */}
          <Route path="/admin/table-fields" element={<TableFieldGrid />} />

          {/* College Course Branch Mapping Module */}
          <Route path="/admin/college-course-branch-maps" element={<CollegeCourseBranchMapGrid />} />

          {/* Colleges Module */}
          <Route path="/admin/colleges" element={<CollegeGrid />} />

          {/* Designation Module */}
          <Route path="/admin/designations" element={<DesignationGrid />} />
          <Route path="/admin/candidate/designations" element={<CandidateDesignationGrid />} />

          {/* Department Module */}
          <Route path="/admin/departments" element={<DepartmentGrid />} />

          {/* Category Module */}
          <Route path="/admin/categories" element={<CategoryGrid />} />

          {/* Tags Module */}
          <Route path="/admin/tags" element={<TagGrid />} />

          {/* Admin Roles Module */}
          <Route path="/admin/roles" element={<AdminRoleGrid />} />

          {/* Courses Module */}
          <Route path="/admin/courses" element={<CourseGrid />} />

          {/* Branches Module */}
          <Route path="/admin/branches" element={<BranchGrid />} />

          {/* Assessment Module */}
          <Route path="/admin/assessments" element={<AssessmentGrid />} />
          <Route path="/admin/assessments/candidates" element={<CandidateGrid />} />

          {/* Candidate Management Module */}
          <Route path="/admin/candidates" element={<CandidateAdminGrid />} />

          {/* Menu Module */}
          <Route path="/admin/menus" element={<MenuGrid />} />

          {/* Admin Resource Module */}
          <Route path="/admin/resources" element={<AdminResourceGrid />} />

          {/* Question Module */}
          <Route path="/admin/questions" element={<QuestionGrid />} />
          <Route path="/admin/questions/import" element={<QuestionImport />} />

          {/* Question Paper Module */}
          <Route path="/admin/papers" element={<QuestionPaperGrid />} />
          {/* Lookup / Status / Type Modules */}
          <Route path="/admin/assessment-candidate-statuses" element={<AssessmentCandidateStatusGrid />} />
          <Route path="/admin/assessment-statuses" element={<AssessmentStatusGrid />} />
          <Route path="/admin/candidate-statuses" element={<CandidateStatusGrid />} />
          <Route path="/admin/candidate-types" element={<CandidateTypeGrid />} />
          <Route path="/admin/configs" element={<ConfigGrid />} />
          <Route path="/admin/question-statuses" element={<QuestionStatusGrid />} />
          <Route path="/admin/question-sources" element={<QuestionSourceGrid />} />
          <Route path="/admin/question-types" element={<QuestionTypeGrid />} />
  <Route path="/admin/difficulty-statuses" element={<DifficultyStatusGrid />} />
          <Route path="/admin/question-paper-statuses" element={<QuestionPaperStatusGrid />} />
          <Route path="/admin/assessment-candidate-paper-statuses" element={<AssessmentCandidatePaperStatusGrid />} />
          <Route path="/admin/assessment-papers" element={<AssessmentPaperGrid />} />
           <Route path="/admin/assessment-results" element={<AssessmentResultGrid />} />
            <Route path="/admin/assessment-result-statuses" element={<AssessmentCandidateResultStatusGrid />} />
            <Route path="/admin/assessment-status-rules" element={<AssessmentStatusRuleGrid />} />
           <Route path="/admin/assessment-candidate-paper" element={<AssessmentCandidatePaperGrid />} />
           <Route path="/admin/assessment-candidate-paper-rules" element={<RuleGrid />} />
          <Route path="/admin/assessment-services" element={<AssessmentServiceGrid />} />
          <Route path="/admin/assessment-violation-types" element={<AssessmentViolationTypeGrid />} />
          <Route path="/admin/assessment-violation-rules" element={<AssessmentViolationRuleGrid />} />
          <Route path="/admin/assessment-candidate-violation-summaries" element={<AssessmentCandidateViolationSummaryGrid />} />

          {/* College Management Lookup Tables */}
          <Route path="/admin/universities" element={<UniversityGrid />} />
          <Route path="/admin/districts" element={<DistrictGrid />} />
          <Route path="/admin/college-types" element={<CollegeTypeGrid />} />
          <Route path="/admin/college-branch-seats" element={<CollegeBranchSeatGrid />} />
          <Route path="/admin/execution-environments" element={<ExecutionEnvironmentGrid />} />
        </Route>
      </Route>
    </>
  );
}
