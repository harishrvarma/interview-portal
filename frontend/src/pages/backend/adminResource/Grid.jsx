import { useState, useEffect, useMemo, useCallback } from "react";
import { UncontrolledTreeEnvironment, Tree, StaticTreeDataProvider } from "react-complex-tree";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";
import AdminResourceForm from "@/components/backend/adminResource/Form";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { Folder, Key, Plus, Trash2, FolderPlus, RefreshCw } from "lucide-react";
import 'react-complex-tree/lib/style-modern.css';

function AdminResourceTreeInner() {
  const { entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [resources, setResources] = useState([]);
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await callApi("/admin-resources/sync", { method: "POST" });
      showFlash("success", res.message || "Resources synchronized successfully.");
      fetchResources();
    } catch (err) {
      showFlash("error", err.message || "Synchronization failed.");
    } finally {
      setSyncing(false);
    }
  };
  const [loading, setLoading] = useState(true);
  
  // Selected / Editing state
  const [selectedResourceId, setSelectedResourceId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [defaultParentId, setDefaultParentId] = useState(null);

  // View state for react-complex-tree
  const [viewState, setViewState] = useState({
    'resource-tree': {
      focusedItem: undefined,
      selectedItems: [],
      expandedItems: []
    }
  });

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch all resources unpaginated
  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      const res = await callApi("/admin-resources/list?limit=1000&sort_by=position&sort_dir=ASC", {
        method: "POST",
        body: {}
      });
      console.log("fetchResources raw response:", res);
      const rows = res.data?.grid_rows || [];
      console.log("fetchResources mapped rows:", rows);
      setResources(rows);
    } catch (err) {
      console.error("fetchResources error:", err);
      showFlash("error", err.message || "Failed to fetch resources.");
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  // Construct flat index structure for react-complex-tree
  const treeItems = useMemo(() => {
    const items = {
      root: {
        index: "root",
        isFolder: true,
        children: [],
        data: "Root"
      }
    };

    // Sort resources by position to ensure correct children list order
    const sorted = [...resources].sort((a, b) => Number(a.position || 0) - Number(b.position || 0));

    // Initialize all resource items
    sorted.forEach(r => {
      items[String(r.id)] = {
        index: String(r.id),
        isFolder: r.route ? false : true, // If no route, treat as folder/group
        children: [],
        data: r.name,
        resource: r
      };
    });

    // Populate children lists and automatically resolve FOLDER status
    sorted.forEach(r => {
      const parentId = r.parent_resource_id ? String(r.parent_resource_id) : "root";
      if (items[parentId]) {
        items[parentId].children.push(String(r.id));
        if (parentId !== "root") {
          items[parentId].isFolder = true;
        }
      } else {
        items["root"].children.push(String(r.id));
      }
    });

    return items;
  }, [resources]);

  const dataProvider = useMemo(() => {
    return new StaticTreeDataProvider(treeItems, (item, newName) => ({ ...item, data: newName }));
  }, [treeItems]);

  const handleDrop = async (draggedItems, target) => {
    if (!draggedItems || draggedItems.length === 0) return;
    const draggedItem = draggedItems[0];
    const resourceId = draggedItem.index;

    // Avoid dropping onto itself
    if (String(target.targetItem) === String(resourceId)) return;

    let newParentId = null;
    let targetParentKey = "root";
    let index = 0;

    if (target.targetType === "root") {
      newParentId = null;
      targetParentKey = "root";
      const siblings = treeItems["root"].children.filter(id => id !== resourceId);
      index = siblings.length;
    } else if (target.targetType === "item") {
      newParentId = target.targetItem === "root" ? null : parseInt(target.targetItem);
      targetParentKey = String(target.targetItem);
      const siblings = (treeItems[targetParentKey]?.children || []).filter(id => id !== resourceId);
      index = siblings.length;
    } else if (target.targetType === "between-items") {
      newParentId = target.parentItem === "root" ? null : parseInt(target.parentItem);
      targetParentKey = String(target.parentItem);
      index = target.childIndex;
    }

    const parentNode = treeItems[targetParentKey];
    if (!parentNode) return;

    // Exclude the dragged node from parent's children (if already present) to find correct siblings
    const siblings = (parentNode.children || []).filter(id => id !== resourceId);
    const siblingResources = siblings.map(id => treeItems[id]?.resource).filter(Boolean);

    // Compute new position based on drop index
    let newPosition = 0.00;

    if (siblingResources.length === 0) {
      newPosition = 1.00;
    } else if (index === 0) {
      const firstPos = parseFloat(siblingResources[0].position || 0);
      newPosition = firstPos - 1.00;
    } else if (index >= siblingResources.length) {
      const lastPos = parseFloat(siblingResources[siblingResources.length - 1].position || 0);
      newPosition = lastPos + 1.00;
    } else {
      const prevPos = parseFloat(siblingResources[index - 1].position || 0);
      const nextPos = parseFloat(siblingResources[index].position || 0);
      newPosition = (prevPos + nextPos) / 2.00;
    }

    try {
      const encryptedId = encryptValue(String(resourceId));
      const response = await callApi(`/admin-resources/${encryptedId}`, {
        method: "PUT",
        body: {
          parent_resource_id: newParentId,
          position: parseFloat(newPosition.toFixed(2))
        }
      });
      showFlash("success", response.message || "Resource reordered successfully.");

      // Auto-expand the target parent so we can see the dropped item
      if (newParentId) {
        setViewState(prev => ({
          ...prev,
          "resource-tree": {
            ...prev["resource-tree"],
            expandedItems: Array.from(new Set([...(prev["resource-tree"]?.expandedItems || []), String(newParentId)]))
          }
        }));
      }
      
      fetchResources();
    } catch (err) {
      showFlash("error", err.message || "Failed to update hierarchy.");
    }
  };

  // Add Root Resource Button Trigger
  const handleAddRoot = () => {
    setSelectedResourceId(null);
    setDefaultParentId(null);
    setIsCreating(true);
    setViewState(prev => ({
      ...prev,
      "resource-tree": {
        ...prev["resource-tree"],
        selectedItems: []
      }
    }));
  };

  // Add Sub-resource Button Trigger
  const handleAddSubresource = () => {
    if (!selectedResourceId) return;
    setDefaultParentId(selectedResourceId);
    setSelectedResourceId(null);
    setIsCreating(true);
    setViewState(prev => ({
      ...prev,
      "resource-tree": {
        ...prev["resource-tree"],
        selectedItems: []
      }
    }));
  };

  // Handle Resource Deletion
  const handleDeleteClick = () => {
    if (selectedResourceId) {
      setShowDeleteModal(true);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleting(true);
      const encryptedId = encryptValue(String(selectedResourceId));
      const res = await callApi(`/admin-resources/${encryptedId}`, { method: "DELETE" });
      showFlash("success", res.message || "Resource deleted successfully.");
      setSelectedResourceId(null);
      setShowDeleteModal(false);
      fetchResources();
    } catch (err) {
      showFlash("error", err.message || "Failed to delete resource.");
    } finally {
      setDeleting(false);
    }
  };

  // Form close & save success handlers
  const handleFormClose = () => {
    setSelectedResourceId(null);
    setIsCreating(false);
    setDefaultParentId(null);
  };

  const handleFormSuccess = () => {
    fetchResources();
    setSelectedResourceId(null);
    setIsCreating(false);
    setDefaultParentId(null);
  };

  const handleIdChange = (newEncryptedId) => {
    setIsCreating(false);
    fetchResources();
  };

  if (loading && resources.length === 0) {
    return (
      <div className="flex min-h-[400px] items-center justify-center bg-white border border-gray-200 rounded-lg shadow-sm">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6 bg-white border border-gray-200 rounded-lg shadow-sm pb-8">
      <PageHeader
        title={entityName || "Manage Admin Resources"}
        renderHeaderActions={() => (
          <Button
            variant="outline"
            onClick={handleSync}
            disabled={syncing || loading}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 border-gray-300 hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Resources'}
          </Button>
        )}
      />

      {/* Main split screen layout */}
      <div className="flex gap-6 items-start">
        
        {/* LEFT PANEL: Resource Tree Hierarchy */}
        <div className="flex flex-col w-80 bg-white border border-gray-200 rounded-lg shadow-sm flex-shrink-0">
          
          {/* Actions Header */}
          <div className="p-4 border-b border-gray-100 flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-gray-700">Hierarchy</h3>
            
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddRoot}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                Root
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddSubresource}
                disabled={!selectedResourceId}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded-md border-gray-300 hover:bg-gray-50 disabled:opacity-50"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Sub-resource
              </Button>

              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteClick}
                disabled={!selectedResourceId}
                className="flex items-center justify-center gap-1 p-2 rounded-md hover:bg-red-50 disabled:opacity-50"
                title="Delete Selected"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Tree Container */}
          <div className="p-4">
            {resources.length === 0 ? (
              <div className="text-center py-8 text-sm text-gray-400">
                No resources found. Click "Root" to add one.
              </div>
            ) : (
              <UncontrolledTreeEnvironment
                dataProvider={dataProvider}
                getItemTitle={(item) => item.data}
                viewState={viewState}
                onViewStateChange={(newViewState) => {
                  setViewState(prev => ({ ...prev, ...newViewState }));
                }}
                onFocusItem={(item) => {
                  setViewState(prev => ({
                    ...prev,
                    "resource-tree": {
                      ...prev["resource-tree"],
                      focusedItem: item.index
                    }
                  }));
                }}
                onSelectItems={(items) => {
                  setViewState(prev => ({
                    ...prev,
                    "resource-tree": {
                      ...prev["resource-tree"],
                      selectedItems: items
                    }
                  }));
                  if (items.length > 0) {
                    setSelectedResourceId(items[0]);
                    setIsCreating(false);
                  } else {
                    setSelectedResourceId(null);
                  }
                }}
                canDragAndDrop={true}
                canDropOnFolder={true}
                canReorderItems={true}
                onDrop={handleDrop}
                renderItem={({ item, depth, children, title, context, arrow }) => {
                  const isSelected = context.isSelected;
                  const isExpanded = context.isExpanded;
                  const hasChildren = item.isFolder || (item.children && item.children.length > 0);
                  const isActive = item.resource?.is_active === 1;

                  return (
                    <li {...context.itemContainerWithChildrenProps} className="list-none my-0.5">
                      <div
                        {...context.itemContainerWithoutChildrenProps}
                        {...context.interactiveElementProps}
                        className={`
                          flex items-center px-2.5 py-1.5 rounded-md transition-all cursor-pointer select-none group border-l-2
                          ${isSelected 
                            ? 'bg-indigo-50/70 border-indigo-500 text-indigo-600 font-semibold pl-2' 
                            : 'border-transparent text-gray-700 hover:bg-gray-50/80'
                          }
                          ${!isActive ? 'text-gray-400 bg-gray-50 border-dashed border border-gray-200' : ''}
                        `}
                      >
                        {/* Spacing for indentation depth */}
                        <div style={{ width: `${depth * 14}px` }} className="flex-shrink-0" />

                        {/* Expand/Collapse Arrow */}
                        <div className="w-5 h-5 flex items-center justify-center mr-0.5 text-gray-400 hover:text-gray-600">
                          {hasChildren ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isExpanded) {
                                  context.onCollapse();
                                } else {
                                  context.onExpand();
                                }
                              }}
                              className="focus:outline-none flex items-center justify-center w-full h-full"
                            >
                              <span className="text-[10px] transform transition-transform duration-200">
                                {isExpanded ? "▼" : "▶"}
                              </span>
                            </button>
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 ml-0.5" />
                          )}
                        </div>

                        {/* Custom visual icons depending on type */}
                        <span className="mr-2 text-gray-400 group-hover:text-indigo-500">
                          {item.isFolder ? (
                            <Folder className="w-3.5 h-3.5 fill-gray-100" />
                          ) : (
                            <Key className="w-3.5 h-3.5" />
                          )}
                        </span>

                        {/* Title */}
                        <span className="flex-grow truncate text-xs">
                          {title}
                        </span>

                        {/* Active/Draft Indicator */}
                        {!isActive && (
                          <span className="text-[8px] tracking-wide uppercase bg-gray-100 text-gray-400 px-1 py-0.5 rounded font-bold">
                            Draft
                          </span>
                        )}
                      </div>
                      {isExpanded && (
                        <ul {...context.itemChildrenListProps} className="m-0 p-0">
                          {children}
                        </ul>
                      )}
                    </li>
                  );
                }}
              >
                <Tree treeId="resource-tree" rootItem="root" />
              </UncontrolledTreeEnvironment>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Form Editor Container */}
        <div className="flex-grow bg-white border border-gray-200 rounded-lg shadow-sm">
          {selectedResourceId || isCreating ? (
            <div className="p-6">
              <AdminResourceForm
                id={selectedResourceId ? encryptValue(String(selectedResourceId)) : undefined}
                isCreate={isCreating}
                defaultParentId={defaultParentId}
                onClose={handleFormClose}
                onSuccess={handleFormSuccess}
                onIdChange={handleIdChange}
              />
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center p-8 text-center bg-gray-50/50">
              <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mb-4">
                <Folder className="w-8 h-8" />
              </div>
              <h3 className="text-base font-semibold text-gray-800 mb-1">No Resource Selected</h3>
              <p className="text-xs text-gray-500 max-w-sm mb-4">
                Select a resource item from the tree on the left to edit it, or create a new resource at the root or as a sub-resource.
              </p>
              
              {/* Fallback buttons list */}
              {resources.length > 0 && (
                <div className="mb-6 max-w-md">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Quick Access List</p>
                  <div className="flex flex-wrap gap-1.5 justify-center max-h-[120px] overflow-y-auto p-1 bg-gray-100/50 rounded-md">
                    {resources.map(r => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setSelectedResourceId(r.id);
                          setIsCreating(false);
                          setViewState(prev => ({
                            ...prev,
                            "resource-tree": {
                              ...prev["resource-tree"],
                              selectedItems: [String(r.id)]
                            }
                          }));
                        }}
                        className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] hover:border-indigo-500 hover:text-indigo-600 transition-colors shadow-sm text-gray-700"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="primary" size="sm" onClick={handleAddRoot} className="text-xs font-semibold px-4 py-2">
                  <Plus className="w-4 h-4 mr-1.5" /> Add Root Resource
                </Button>
              </div>
            </div>
          )}
        </div>

      </div>

      {(loading || syncing || deleting) && <Spinner fullScreen={true} />}

      {/* Confirmation modal for deletions */}
      <ConfirmModal
        show={showDeleteModal}
        title="Delete Resource"
        message="Are you sure you want to delete this resource? This action cannot be undone and will fail if the resource has nested sub-resources."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

function AdminResourceTreeLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center bg-white border border-gray-200 rounded-lg shadow-sm">
        <Spinner />
      </div>
    );
  }
  return <AdminResourceTreeInner />;
}

export default function AdminResourceGrid() {
  return (
    <EntityConfigProvider entityCode="admin_resource">
      <AdminResourceTreeLoader />
    </EntityConfigProvider>
  );
}
