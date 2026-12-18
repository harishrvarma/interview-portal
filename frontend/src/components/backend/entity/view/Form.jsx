import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEntityView } from '@/hooks/backend/entity/view/useEntityView';
import { useFlash } from '@/context/FlashContext';
import PageHeader      from '@/components/backend/core/PageHeader';
import Spinner         from '@/components/backend/core/Spinner';
import EntityFormTabs  from '@/components/backend/core/EntityFormTabs';
import FormActions     from '@/components/backend/core/FormActions';
import { encryptValue } from '@/utils/crypto';

export default function EntityViewForm({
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
    entityOptions, renderModeOptions, statusOptions,
    handleInputChange, handleTabData,
    fetchFormOptions,
    addTab, removeTab, handleTabChange,
    createEntityView, updateEntityView,
  } = useEntityView();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
  }, [isCreate]);

  const handleSubmit = (e) => {
    const isSave    = saveModeRef.current === 'save';
    const handleSuccessCallback = (res) => {
      showFlash('success', res?.message || 'Entity view updated successfully.');
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate('/admin/entity-views');
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.view?.id || res?.data?.view_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/entity-views/edit/${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createEntityView(e, handleSuccessCallback);
    else          updateEntityView(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? 'Add Entity View' : 'Edit Entity View'} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="entity_view_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="entity_view"
              viewCode="entity_view_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              recordId={!isCreate ? id : undefined}
              onTabData={handleTabData}
              isLayer={!!onClose}
              tabProps={{
                entity_view_info: { entityOptions, renderModeOptions, statusOptions },
                entity_view_tabs: {
                  onTabChange: handleTabChange,
                  onAddTab:    addTab,
                  onRemoveTab: removeTab,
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
              else navigate('/admin/entity-views');
            }}
          />
        </form>
      </div>
    </div>
  );
}
