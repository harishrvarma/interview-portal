import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMassaction } from '@/hooks/backend/entity/massaction/useMassaction';
import { useFlash } from '@/context/FlashContext';
import PageHeader     from '@/components/backend/core/PageHeader';
import Spinner        from '@/components/backend/core/Spinner';
import EntityFormTabs from '@/components/backend/core/EntityFormTabs';
import FormActions    from '@/components/backend/core/FormActions';
import { encryptValue } from '@/utils/crypto';

export default function MassactionForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { id: routeId } = useParams();
  const navigate    = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : routeId;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);

  const saveModeRef = useRef('save');

  const {
    formData, formErrors, submitting, loading,
    entityOptions, methodOptions, selectionTypeOptions,
    onSuccessOptions, fieldTypeOptions, optionsSourceOptions, statusOptions,
    fields,
    handleInputChange,
    fetchFormOptions, fetchMassaction,
    createMassaction, updateMassaction,
    addField, removeField, updateField,
    addFieldOption, removeFieldOption, updateFieldOption,
  } = useMassaction();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchMassaction(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const isSave    = saveModeRef.current === 'save';
    const handleSuccessCallback = (res) => {
      showFlash('success', res?.message || 'Mass action rule updated successfully.');
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate('/admin/massactions');
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.massaction?.id || res?.data?.massaction_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/massactions/edit/${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createMassaction(e, handleSuccessCallback);
    else          updateMassaction(id, e, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? 'Add Mass Action' : 'Edit Mass Action'} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="massaction_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="massaction"
              viewCode="massaction_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                massaction_info: {
                  entityOptions, methodOptions, selectionTypeOptions,
                  onSuccessOptions, statusOptions,
                },
                massaction_fields: {
                  fields,
                  fieldTypeOptions,
                  optionsSourceOptions,
                  isCreate,
                  onAddField:          addField,
                  onRemoveField:       removeField,
                  onUpdateField:       updateField,
                  onAddFieldOption:    addFieldOption,
                  onRemoveFieldOption: removeFieldOption,
                  onUpdateFieldOption: updateFieldOption,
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
              else navigate('/admin/massactions');
            }}
          />
        </form>
      </div>
    </div>
  );
}
