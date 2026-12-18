# Project Rules, Coding Guidelines, and Workflows

This document establishes the official project-scoped rules, guidelines, and workflows for this repository. Every developer and agent must follow these rules without exception.

---

## 1. General Workflow Rules
* **No Script Creation Without Permission:** Always ask and confirm with the user before preparing or writing any new helper/utility scripts.
* **Automatic Script Fixes:** If any existing script encounters an issue, identify and fix it automatically without waiting for explicit instruction.
* **No Unprompted Command Requests:** Do not prompt the user for permission to execute standard terminal commands during development or diagnostics.
* **Verification Before Deployment:** Once code changes are made, inform the user first. Let them verify locally. Do not push changes to the live server until they are explicitly approved.

---

## 2. Git & Commit Guidelines
* **Main Branch Compatibility:** Always keep the local branch fully compatible and up-to-date with `origin/main`.
* **Local Commits Only:** Stage and commit changes to the local branch only after finishing a task or closing a specific feature point. **Do not push to the remote live branch immediately.**
* **Local Verification Prompt:** After committing locally, inform the user that changes are committed locally, and ask them to verify and confirm before pushing to live.
* **Merge Requests (MR):** Once the user approves:
  1. Confirm the branch is up-to-date and compatible with `origin/main`.
  2. Generate and provide the MR (Merge Request) link.
  3. Detail any database migrations that need to be run in production or any commands that need execution.
  4. Close all open editor files in the editor after MR link generation.
* **On "Merged" Confirmation:** When the user says "Merged" (or confirms MR is merged), pull `origin/main` into local `main` and sync the current working branch with `origin/main`. **Do NOT delete the current local working branch.**

---

## 3. Database Migrations & Commands
* **Migration Commands:** Always provide the exact shell commands needed to run migrations, so the user can execute them manually.
* **Sequelize Migrations:** Write database modifications as Sequelize migrations in `backend/src/migrations/`.
* **Foreign Key Constraints:** Use cascades appropriately when modifying relationships to prevent foreign key errors.

---

## 4. Entity Configuration & Schema Rules
When a new entity is created in the database, the following metadata and schema structures must be prepared and added:
* **Entity Record:** Create a record in the `entity` table (specifying code, name, default sort column, and sort order).
* **Admin Navigation Menu:** Create a menu item record in the `menu` table under the appropriate module folder so the new entity grid appears in the admin sidebar navigation menu.
* **Entity View & Tabs:** Seed records in `entity_view` (e.g. view_code: `{entity_code}_form`) and `entity_view_tab` (e.g. tab_code: `{entity_code}_info`, label: `'General Info'`) so the form and tab metadata are defined in the entity view engine.
* **Column Groups:** Create group records in the `entity_column_group` table (always include a default `'general'` group with position `1.00`).
* **Entity Columns:** Create records in the `entity_column` table mapping all columns, their group mappings, positions, visibility defaults (`is_default_checked`), enable status (`is_enabled`), alignment, and filter input component type (`filter_component`).
* **Mass Actions configuration:** If the entity has mass actions:
  * Seed records in `entity_massaction`.
  * Define fields in `entity_massaction_field` and their options in `entity_massaction_field_option`.
  * Configure dependencies in `entity_massaction_dependency` to manage field interactions dynamically.
* **Table Fields & Options:** If any entity columns reference lists or dropdown selections:
  * Create records in the `table_field` table defining the `ref_code`.
  * Seed corresponding choices in the `table_field_option` table (mapping value, label, and position).

---

## 5. Parent-Child / Hierarchy Concepts (Lineage Pattern)
For any table managing parent-child relationships (e.g. category trees, nested menus, folders, or groups), the model must implement the **Material Path / Lineage Model** matching the implementation in `category` and `menu` tables:

### Columns Needed
* `parent_id` (Integer, Nullable): Points to the primary key of the immediate parent record.
* `path_ids` (String/Varchar, Nullable): Stores the complete ancestry path of primary keys from root to node (separated by `/`, e.g., `1/3/4` or `1`).
* `level_depth` (Integer, default `0`): Tracks the depth level in the hierarchy tree.

### Creation Logic (Sequelize Service Pattern)
1. Insert/create the row first in the database to obtain its auto-increment primary key `id`.
2. Compute `path_ids` and `level_depth`:
   * If there is no parent (`parent_id` is null):
     * `path_ids = String(id)`
     * `level_depth = 0`
   * If a parent exists:
     * `path_ids = parent.path_ids + "/" + id`
     * `level_depth = parent.level_depth + 1`
3. Update the record with the computed `path_ids` and `level_depth`.

### Modification/Update Logic (Sequelize Service Pattern)
If the parent relationship changes (`parent_id` is updated):
1. **Circular Reference Check:** Split the new parent's `path_ids` by `/` and verify it does not contain the current node's `id`. If it does, throw a circular dependency error (e.g., "A category cannot be moved under its own descendant").
2. **Recompute Current Node:**
   * If moved to root:
     * `path_ids = String(id)`
     * `level_depth = 0`
   * If moved under a parent:
     * `path_ids = parent.path_ids + "/" + id`
     * `level_depth = parent.level_depth + 1`
3. **Update Descendants Recursively:**
   * Find all descendants in the database using `Op.like` with `%` query: `path_ids LIKE oldPath/%`.
   * For each descendant, re-calculate the relative path and depth:
     * `relativePath = desc.path_ids.slice(oldPath.length)`
     * `newDescPath = data.path_ids + relativePath`
     * `newDescDepth = data.level_depth + (desc.level_depth - oldLevelDepth)`
     * Update the descendant record.

---

## 6. Frontend Theme & Premium Badges
* **Color Palette:** The styling of all UI elements must align with Tailwind CSS default color tokens (incorporating `indigo`, `orange`, `gray`, `emerald`, `rose`, `blue`, and `amber`).
* **Visual Reference Badges:** Display all Boolean values, Enum values, and reference/lookup columns (pointing to reference tables containing under 10 records) on the grid as pill-shaped badges styled with background, text, and border classes:
  * **Boolean / Status Toggles:**
    * True / Active / Yes / 1: `bg-emerald-50 text-emerald-700 border border-emerald-200`
    * False / Inactive / No / 0: `bg-rose-50 text-rose-700 border border-rose-200` or `bg-gray-100 text-gray-800 border-gray-200`
  * **Ref Lookups:** Use semantic color palettes matching their category or state (e.g., `bg-blue-100 text-blue-800 border-blue-200` for primary status, `bg-amber-100 text-amber-800 border-amber-200` for warnings/retired status).

---

## 7. Grid Column Selector, Filter Panel, and Grouping Rules
* **Grid Sorting Restrictions:** Only render sorting indicator icons and allow sort actions on headers if `Number(col.is_sortable) !== 0`.
* **Rowspan Parent Spanning:** When displaying parent-child data (such as papers with sections) in grouped grids, use `groupBy` and `groupSpanColumns` to merge parent cell heights using `rowspan`.
* **Filter Panel Synchronization:** Every column visible in the column selector must also show in the grid filter panel:
  * Default columns without a `filter_component` database configuration to `'text'` input type.
  * If `is_filtrable` is `0` or `false`, render the filter input visually/interactively disabled with `(Not Filtrable)` text, and delete its filter parameter in the frontend before sending the API request.
* **Sub-level/Child-level Filtration:** When filtering on child columns, use a sub-query to find parent records matching the child criteria, and filter the parent query by those parent IDs.
* **Column Group Display & Ordering:** Column groups must be sorted in ascending order of database position:
  * Parse positions as float numbers.
  * Dynamically resolve and default ungrouped columns to `'general'` group code and position (`1.00`) on the backend.
  * Sort alphabetically by group name as a fallback if positions are equal.

---

## 8. Backend Query Rules (Sequelize `findAndCountAll`)
* **Distinct Primary Key Counts:** Whenever executing `Model.findAndCountAll(...)` in any backend service for data grids, ALWAYS include `distinct: true` if the query includes any `include` array associations (especially 1-to-Many or Many-to-Many joins). This ensures Sequelize executes `COUNT(DISTINCT PrimaryKey)` and prevents joined sub-record rows from inflating the total records count in grid pagination.

---

## 9. Grid Page Selection & Layout Standard Rules
* **Selection Quick-Action Controls (`Select: All | None`, `Visible: All | None`):**
  * Display selection quick-action controls on the left side of the top pagination bar **only when Mass Action mode is open (`massActionOpen`)**.
  * **`Visible: All`**: Merges all currently visible page row IDs (`allRowIds`) into `selectedIds`.
  * **`Visible: None`**: Deselects only the currently visible page row IDs from `selectedIds` (retaining selections from previous pages/searches).
  * **`Select: All`**: Selects all matching records across the full dataset (`isAllSelected = true`).
  * **`Select: None`**: Clears all selections across all pages and searches (`selectedIds = []`, `isAllSelected = false`).
* **Multi-Search & Multi-Page Selection Accumulation:**
  * Do not auto-clear `selectedIds` on page changes or filter/search submissions.
  * Selected IDs must persist and accumulate across consecutive searches and pagination until the user explicitly clicks `Select: None` or closes Mass Action mode.
* **Large Dataset Mass Action Payload:**
  * When `isAllSelected` is `true`, pass `select_all: true` alongside active `filterValues` in the mass action API request body (`callApi`), allowing the backend to process the action directly in SQL over all matching records without transmitting large ID lists.
* **Row ID Sanitization & Deduplication:**
  * `allRowIds` must filter out `undefined`, `null`, and empty string values and deduplicate IDs: `Array.from(new Set(rows.map((r) => r?.id).filter((id) => id !== undefined && id !== null && id !== "")))`.
* **UI Ratio & Layout Container Spacing:**
  * **System Scale Ratio:** Set `zoom: 90%` under `html` in `index.css` for system-wide 90% layout scaling.
  * **Container Padding & Margin Cap:** Cap all primary layout containers (`<main className="w-full p-4">`), Grid card wrappers (`p-4`), Slide-over layers (`Layer` `p-4`), and PageHeaders (`mb-4`) to a maximum of **1rem** (`p-4` / `mb-4`).
  * **Alert Message Box Padding:** Alert message banners must use reduced top and bottom padding (`py-1.5` ~40% reduction).
  * **Mass Action Panel Header:** Do not render duplicate selection count badges inside the Mass Action header panel (the selection badge is displayed in the pagination bar).

---

## 10. Hierarchical Tree Components (`HierarchicalMultiSelect` & `HierarchicalSingleSelect`)
Whenever a hierarchical tree structure, category selector, or nested tree UI is requested, implement the exact concepts established by `HierarchicalMultiSelect` and `HierarchicalSingleSelect`:

### 1. Data Protocol & Ancestry Labels
* **`value`**: Primary key string ID (e.g. `String(category_id)`).
* **`label`**: Full slash-separated lineage label string (e.g. `"Technology / Software / Frontend"`).
* **`path_ids`**: Ancestry path string (e.g. `"1/3/7"`).
* **`position`**: Numeric sorting order (Level 1, Level 2, and Level 3 nodes must be sorted by `position` ASC, falling back to alphabetical `localeCompare`).

### 2. HierarchicalMultiSelect Standard Features
* **Component Path:** [`HierarchicalMultiSelect.jsx`](file:///var/www/html/python_projects/applications/harish-i/frontend/src/components/backend/core/form-elements/HierarchicalMultiSelect.jsx)
* **Collapsible / Expandable Tree:** Chevron icons for toggling Level 1 and Level 2 groups.
* **Top Toolbar Controls:** Quick action buttons for `Select All`, `Clear All`, `Expand All`, and `Collapse All`.
* **Group Checkboxes & Indeterminate States:**
  * Group headers feature checkboxes (`GroupCheckbox`) that calculate `checked` (all children selected) and `indeterminate` (some children selected).
  * Toggling a group checkbox selects or deselects all descendant items under that branch.
* **Selection Count Badges:** Displays selected items count in header dropdown trigger button and group badges (e.g. `3/5`).
* **Visual Hierarchy:** Level 1 (bold header), Level 2 (`ml-[26px]`, subtle left border), Level 3 (`ml-[26px]` under Level 2). Light green background (`bg-emerald-50`) for selected items.

### 3. HierarchicalSingleSelect Standard Features
* **Component Path:** [`HierarchicalSingleSelect.jsx`](file:///var/www/html/python_projects/applications/harish-i/frontend/src/components/backend/core/form-elements/HierarchicalSingleSelect.jsx)
* **Single Value Selection:** State holds a single selected ID `value`.
* **Selectable Root / Group Headers:** Allows selecting root or intermediate group items directly if represented by an option.
* **Item Type Icons:** Dynamically renders icons based on item category or type (e.g., `Folder` icon for folders/groups, `Link` icon for menu actions).
* **Top Toolbar Controls:** Quick action buttons for `Expand All` and `Collapse All`.

