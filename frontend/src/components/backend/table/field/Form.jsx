import { useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTableField } from '@/hooks/backend/table/field/useTableField';
import { useFlash } from '@/context/FlashContext';
import PageHeader from '@/components/backend/core/PageHeader';
import Spinner from '@/components/backend/core/Spinner';
import EntityFormTabs from '@/components/backend/core/EntityFormTabs';
import FormActions from '@/components/backend/core/FormActions';
import { encryptValue } from '@/utils/crypto';

export default function TableFieldForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate    = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : (routeId || searchParams.get('fid'));
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);
  const fieldId = isCreate ? null : id;

  const saveModeRef = useRef('save');

  const {
    formData, formErrors, submitting, loading,
    tableOptions, columnOptions, columnsLoading, optionsLoading,
    handleInputChange,
    fetchFormOptions, fetchTableField, fetchColumns, fetchTableFieldOptions,
    createTableField, updateTableField,
  } = useTableField();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (fieldId) fetchTableField(fieldId);
  }, [fieldId, isCreate]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === 'save';
    const handleSuccessCallback = (res) => {
      showFlash('success', res?.message || 'Table field updated successfully.');
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate('/admin/table-fields');
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.field?.id || res?.data?.field_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/table-fields/edit?fid=${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createTableField(e, handleSuccessCallback);
    else          updateTableField(e, fieldId, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {(columnsLoading || optionsLoading) && <Spinner fullScreen={true} />}
      {!onClose && <PageHeader title={isCreate ? 'Add Table Field' : 'Edit Table Field'} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="table_field_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="table_field"
              viewCode="table_field_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                field_info: {
                  tableOptions,
                  columnOptions,
                  fetchColumns,
                },
                field_options: {
                  fieldId,
                  fetchTableFieldOptions,
                  optionsLoading,
                },
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => {
              if (onClose) onClose();
              else navigate('/admin/table-fields');
            }}
          />
        </form>
      </div>
    </div>
  );
}
