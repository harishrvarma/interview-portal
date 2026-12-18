import { Route, Navigate } from "react-router-dom";
import Registration from "@/pages/frontend/candidate/Registration";
import RegistrationLanding from "@/pages/frontend/candidate/RegistrationLanding";
import CandidateLogin from "@/pages/frontend/candidate/Login";
import Home from "@/pages/frontend/candidate/Home";
import Exam from "@/pages/frontend/candidate/Exam";
import FrontendLayout from "@/layouts/frontend/FrontendLayout";

export default function getFrontendRoutes() {
  return (
    <>
      <Route element={<FrontendLayout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<CandidateLogin />} />
        <Route path="/drive/reg/:assessment_url_key" element={<RegistrationLanding />} />
        <Route path="/drive/reg/:assessment_url_key/n" element={<Registration mode="new" />} />
        <Route path="/drive/reg/:assessment_url_key/e" element={<Registration mode="existing" />} />
      </Route>
      <Route path="/drive/exam/:url_key" element={<Exam />} />
    </>
  );
}

