import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/question-sources";
const LIST_URL = "/question-sources/list";

export function useQuestionSource({ defaultSortBy = 'source_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "question_source_form",
    routeName: "question_source",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const setFormDataRef = useRef(core.setFormData);
  setFormDataRef.current = core.setFormData;

  const fetchFormOptions = useCallback(() => {
    setFormDataRef.current({
      name: "",
      url: "",
      primary_key: "",
      note: ""
    });
  }, []);

  const fetchRecord = useCallback(async (id) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${id}`);
      if (res.data) {
        const item = res.data;
        core.setFormData({
          name: item.name || "",
          url: item.url || "",
          primary_key: item.primary_key || "",
          note: item.note || ""
        });
      }
    } catch (err) {
      core.setError(err.message);
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const saveRecord = useCallback(async (editId = null) => {
    try {
      setSubmitting(true);
      core.setError("");
      const payload = { ...formDataRef.current };
      let res;
      if (editId) {
        res = await callApi(`${BASE_URL}/${editId}`, { method: "PUT", body: payload });
      } else {
        res = await callApi(BASE_URL, { method: "POST", body: payload });
      }
      const msg = res.message || (editId ? "Question Source updated successfully." : "Question Source created successfully.");
      showFlash("success", msg);
      return { success: true, message: msg };
    } catch (err) {
      core.setError(err.message);
      showFlash("error", err.message);
      return { success: false, message: err.message };
    } finally {
      setSubmitting(false);
    }
  }, [core, showFlash]);

  const deleteRecord = useCallback(async (id) => {
    try {
      const res = await callApi(`${BASE_URL}/${id}`, { method: "DELETE" });
      showFlash("success", res.message || "Question source deleted successfully.");
      return true;
    } catch (err) {
      showFlash("error", err.message);
      return false;
    }
  }, [showFlash]);

  return {
    ...core,
    submitting,
    fetchFormOptions,
    fetchRecord,
    saveRecord,
    deleteRecord
  };
}
