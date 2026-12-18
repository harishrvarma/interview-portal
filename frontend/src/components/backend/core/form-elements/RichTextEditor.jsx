import { useRef, useState, useEffect } from "react";
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Image as ImageIcon, Link as LinkIcon, 
  Undo, Redo, Eraser, Heading1, Heading2, Type, X,
  Code, Table
} from "lucide-react";
import { callApi } from "@/lib/api";

export default function RichTextEditor({
  name,
  value = "",
  onChange,
  placeholder = "Write your question body here...",
  disabled = false,
  error = "",
  uploadEndpoint = "/questions/upload-image",
  uploadFieldName = "image",
  questionCode = "",
  minHeightClass = "min-h-[180px]",
  maxHeightClass = "max-h-[400px]",
}) {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [buttonPos, setButtonPos] = useState({ top: 0, left: 0 });
  const [isSourceMode, setIsSourceMode] = useState(false);
  const [sourceHtml, setSourceHtml] = useState("");

  const [activeStyles, setActiveStyles] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
  });

  const onChangeRef = useRef(onChange);
  const nameRef = useRef(name);
  
  useEffect(() => {
    onChangeRef.current = onChange;
    nameRef.current = name;
  }, [onChange, name]);

  const normalizeImageUrls = (html) => {
    if (!html) return "";
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
    const fileServerRoot = API_BASE_URL.replace("/api", "");
    
    let normalized = html;
    // Replace relative media paths with absolute ones using active file server root
    normalized = normalized.replace(/(src=["'])(?!(?:https?:)?\/\/)\/?(public\/question\/media\/[^"'\s]+)(["'])/g, `$1${fileServerRoot}/$2$3`);
    normalized = normalized.replace(/(src=["'])(?!(?:https?:)?\/\/)\/?(public\/question_option\/media\/[^"'\s]+)(["'])/g, `$1${fileServerRoot}/$2$3`);
    // Replace standard localhost/IP:3000 URLs with the active file server root
    normalized = normalized.replace(/https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+):3000/g, fileServerRoot);
    return normalized;
  };

  const mdToHtml = (md) => {
    if (!md) return "";
    let cleanMd = md;
    if (typeof cleanMd === "string") {
      cleanMd = cleanMd.replace(/\\r/g, "").replace(/\\n/g, "");
    }
    // If it already contains HTML tags, return it
    if (/<[a-z][\s\S]*>/i.test(cleanMd)) {
      return normalizeImageUrls(cleanMd);
    }
    let html = cleanMd;
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/__(.*?)__/g, "<strong>$1</strong>");
    html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");
    html = html.replace(/_(.*?)_/g, "<em>$1</em>");
    html = html.replace(/!\[(.*?)\]\((.*?)\)/g, (match, alt, url) => {
      const normUrl = normalizeImageUrls(url);
      return `<img src="${normUrl}" alt="${alt}" class="rounded-lg shadow-sm border border-gray-250 cursor-pointer transition-all hover:shadow-md" style="display: inline-block; max-width: 100%; max-height: 320px; width: auto; height: auto; margin: 12px 0;" />`;
    });
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');
    
    // Replace double newlines with paragraph, single with br
    html = html.split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
    return html;
  };

  // Keep editor content synchronized with external value
  useEffect(() => {
    const normalized = normalizeImageUrls(value || "");
    const htmlContent = mdToHtml(normalized);
    if (editorRef.current) {
      if (editorRef.current.innerHTML !== htmlContent) {
        editorRef.current.innerHTML = htmlContent;
      }
    }
    setSourceHtml(htmlContent);
  }, [value]);

  const triggerChange = () => {
    if (editorRef.current && onChangeRef.current) {
      onChangeRef.current({
        target: {
          name: nameRef.current,
          value: editorRef.current.innerHTML,
        },
      });
    }
  };

  const handleSourceChange = (e) => {
    const val = e.target.value;
    setSourceHtml(val);
    if (onChangeRef.current) {
      onChangeRef.current({
        target: {
          name: nameRef.current,
          value: val,
        },
      });
    }
  };

  const toggleSourceMode = (e) => {
    e.preventDefault();
    if (isSourceMode) {
      setIsSourceMode(false);
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = sourceHtml;
        }
      }, 0);
    } else {
      if (editorRef.current) {
        setSourceHtml(editorRef.current.innerHTML);
      }
      setIsSourceMode(true);
    }
  };

  const handleInsertTable = (e) => {
    e.preventDefault();
    const rows = parseInt(prompt("Enter number of rows:", "3")) || 3;
    const cols = parseInt(prompt("Enter number of columns:", "3")) || 3;
    
    let tableHtml = `<table style="width: 100%; border-collapse: collapse; margin: 12px 0;"><thead><tr style="background: #F8FAFC;">`;
    for (let c = 0; c < cols; c++) {
      tableHtml += `<th style="padding: 10px 16px; border: 1px solid #E2E8F0; font-weight: 700; text-align: left;">Col ${c + 1}</th>`;
    }
    tableHtml += `</tr></thead><tbody>`;
    for (let r = 0; r < rows; r++) {
      tableHtml += `<tr>`;
      for (let c = 0; c < cols; c++) {
        tableHtml += `<td style="padding: 10px 16px; border: 1px solid #E2E8F0;">Cell</td>`;
      }
      tableHtml += `</tr>`;
    }
    tableHtml += `</tbody></table>`;
    
    insertHTMLAtCursor(tableHtml);
  };

  // Setup MutationObserver to watch for all edits (e.g. image deletion/backspace)
  useEffect(() => {
    if (isSourceMode || !editorRef.current) return;

    const observer = new MutationObserver(() => {
      triggerChange();
    });

    observer.observe(editorRef.current, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, [isSourceMode]);

  // Document listener to clear selectedImage when clicking outside editor/image
  useEffect(() => {
    const handleDocumentClick = (e) => {
      if (editorRef.current && !editorRef.current.contains(e.target) && !e.target.closest(".image-delete-btn")) {
        setSelectedImage(null);
      }
    };
    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  }, []);

  // Effect to add/remove selected-img class on images
  useEffect(() => {
    const imgs = editorRef.current?.querySelectorAll("img");
    imgs?.forEach((img) => {
      if (img === selectedImage) {
        img.classList.add("selected-img");
      } else {
        img.classList.remove("selected-img");
      }
    });
  }, [selectedImage]);

  const handleEditorClick = (e) => {
    if (e.target.tagName === "IMG") {
      setSelectedImage(e.target);
      const imgRect = e.target.getBoundingClientRect();
      const editorRect = editorRef.current.getBoundingClientRect();
      setButtonPos({
        top: imgRect.top - editorRect.top,
        left: imgRect.left - editorRect.left + imgRect.width,
      });

      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNode(e.target);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      setSelectedImage(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Backspace" || e.key === "Delete") {
      if (selectedImage) {
        e.preventDefault();
        selectedImage.remove();
        setSelectedImage(null);
        triggerChange();
        return;
      }

      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        if (range.startContainer === range.endContainer && range.startOffset + 1 === range.endOffset) {
          const node = range.startContainer.childNodes[range.startOffset];
          if (node && node.tagName === "IMG") {
            e.preventDefault();
            node.remove();
            setSelectedImage(null);
            triggerChange();
          }
        }
      }
    } else {
      setSelectedImage(null);
    }
  };

  const handleEditorScroll = () => {
    if (selectedImage) {
      const imgRect = selectedImage.getBoundingClientRect();
      const editorRect = editorRef.current.getBoundingClientRect();
      setButtonPos({
        top: imgRect.top - editorRect.top,
        left: imgRect.left - editorRect.left + imgRect.width,
      });
    }
  };

  const handleRemoveSelectedImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (selectedImage) {
      selectedImage.remove();
      setSelectedImage(null);
      triggerChange();
    }
  };

  const executeCommand = (command, value = null) => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    checkActiveStyles();
    triggerChange();
  };

  const checkActiveStyles = () => {
    setActiveStyles({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
    });
  };

  const handleFormat = (command, e) => {
    e.preventDefault();
    executeCommand(command);
  };

  const handleBlockType = (type, e) => {
    e.preventDefault();
    executeCommand("formatBlock", type);
  };

  const handleInsertLink = (e) => {
    e.preventDefault();
    const url = prompt("Enter the URL link:");
    if (url) {
      executeCommand("createLink", url);
    }
  };

  const handlePaste = (e) => {
    if (disabled) return;
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
          if (file.size > MAX_SIZE) {
            alert("Pasted image size is too large. Maximum allowed size is 2 MB.");
            return;
          }

          const reader = new FileReader();
          reader.onload = (event) => {
            const imgHtml = `<img src="${event.target.result}" alt="Pasted Image" class="rounded-lg shadow-sm border border-gray-250 cursor-pointer transition-all hover:shadow-md" style="display: inline-block; max-width: 100%; max-height: 320px; width: auto; height: auto; margin: 12px 0;" />`;
            insertHTMLAtCursor(imgHtml);
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
    if (file.size > MAX_SIZE) {
      alert("Selected image size is too large. Maximum allowed size is 2 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const bodyFormData = new FormData();
    if (questionCode) {
      bodyFormData.append("question_code", questionCode);
    }
    bodyFormData.append(uploadFieldName, file);

    let finalEndpoint = uploadEndpoint;
    if (questionCode) {
      const sep = uploadEndpoint.includes("?") ? "&" : "?";
      finalEndpoint = `${uploadEndpoint}${sep}question_code=${encodeURIComponent(questionCode)}`;
    }

    try {
      setUploading(true);
      const res = await callApi(finalEndpoint, {
        method: "POST",
        body: bodyFormData,
      });

      if (res.success && res.data?.filePath) {
        const imageUrl = res.data.filePath;

        // Insert actual image inline
        const imgHtml = `<img src="${imageUrl}" alt="Uploaded Image" class="rounded-lg shadow-sm border border-gray-250 cursor-pointer transition-all hover:shadow-md" style="display: inline-block; max-width: 100%; max-height: 320px; width: auto; height: auto; margin: 12px 0;" />`;
        insertHTMLAtCursor(imgHtml);
      }
    } catch (err) {
      alert(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const insertHTMLAtCursor = (html) => {
    editorRef.current?.focus();
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return;

    range.deleteContents();

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;

    const fragment = document.createDocumentFragment();
    let node;
    while ((node = tempDiv.firstChild)) {
      fragment.appendChild(node);
    }

    const firstInsertedNode = fragment.firstChild;
    range.insertNode(fragment);

    // Place cursor after inserted content
    if (firstInsertedNode) {
      const newRange = document.createRange();
      newRange.setStartAfter(firstInsertedNode);
      newRange.setEndAfter(firstInsertedNode);
      selection.removeAllRanges();
      selection.addRange(newRange);
    }

    triggerChange();
  };

  return (
    <div className="w-full">
      <div 
        className={`flex flex-col rounded border bg-white overflow-hidden transition-all ${
          error ? "border-red-400 ring-1 ring-red-400" : "border-gray-300 focus-within:ring-2 focus-within:ring-indigo-400 focus-within:border-indigo-400"
        } ${disabled ? "opacity-60 bg-gray-50 cursor-not-allowed" : ""}`}
      >
        {/* Toolbar */}
        <div className="editor-toolbar flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 p-2 select-none">
          {/* Text Formatting */}
          <button
            type="button"
            title="Bold"
            onClick={(e) => handleFormat("bold", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${activeStyles.bold ? "bg-gray-200 text-indigo-600 font-bold" : "text-gray-600"} ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Bold size={16} />
          </button>
          <button
            type="button"
            title="Italic"
            onClick={(e) => handleFormat("italic", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${activeStyles.italic ? "bg-gray-200 text-indigo-600" : "text-gray-600"} ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Italic size={16} />
          </button>
          <button
            type="button"
            title="Underline"
            onClick={(e) => handleFormat("underline", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${activeStyles.underline ? "bg-gray-200 text-indigo-600" : "text-gray-600"} ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Underline size={16} />
          </button>
          <button
            type="button"
            title="Strike Through"
            onClick={(e) => handleFormat("strikeThrough", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${activeStyles.strikeThrough ? "bg-gray-200 text-indigo-600" : "text-gray-600"} ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Strikethrough size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* Block styles */}
          <button
            type="button"
            title="Paragraph"
            onClick={(e) => handleBlockType("<p>", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Type size={16} />
          </button>
          <button
            type="button"
            title="Heading 1"
            onClick={(e) => handleBlockType("<h1>", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Heading1 size={16} />
          </button>
          <button
            type="button"
            title="Heading 2"
            onClick={(e) => handleBlockType("<h2>", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Heading2 size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* Alignments */}
          <button
            type="button"
            title="Align Left"
            onClick={(e) => handleFormat("justifyLeft", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <AlignLeft size={16} />
          </button>
          <button
            type="button"
            title="Align Center"
            onClick={(e) => handleFormat("justifyCenter", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <AlignCenter size={16} />
          </button>
          <button
            type="button"
            title="Align Right"
            onClick={(e) => handleFormat("justifyRight", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <AlignRight size={16} />
          </button>
          <button
            type="button"
            title="Justify"
            onClick={(e) => handleFormat("justifyFull", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <AlignJustify size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* Lists */}
          <button
            type="button"
            title="Bullet List"
            onClick={(e) => handleFormat("insertUnorderedList", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <List size={16} />
          </button>
          <button
            type="button"
            title="Numbered List"
            onClick={(e) => handleFormat("insertOrderedList", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <ListOrdered size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* Links and Images */}
          <button
            type="button"
            title="Insert Link"
            onClick={handleInsertLink}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <LinkIcon size={16} />
          </button>
          <button
            type="button"
            title="Insert Image"
            onClick={() => !disabled && fileInputRef.current?.click()}
            disabled={disabled || uploading || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors relative ${uploading || isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <ImageIcon size={16} />
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center bg-gray-100/50 rounded">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              </span>
            )}
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />

          {/* Table Insertion */}
          <button
            type="button"
            title="Insert Table"
            onClick={handleInsertTable}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Table size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* History & Utils */}
          <button
            type="button"
            title="Undo"
            onClick={(e) => handleFormat("undo", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Undo size={16} />
          </button>
          <button
            type="button"
            title="Redo"
            onClick={(e) => handleFormat("redo", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Redo size={16} />
          </button>
          <button
            type="button"
            title="Clear Formatting"
            onClick={(e) => handleFormat("removeFormat", e)}
            disabled={disabled || isSourceMode}
            className={`p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors ${isSourceMode ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <Eraser size={16} />
          </button>

          <span className="h-4 w-px bg-gray-300 mx-1" />

          {/* HTML Source Toggle */}
          <button
            type="button"
            title="Toggle HTML Source"
            onClick={toggleSourceMode}
            disabled={disabled}
            className={`p-1.5 rounded hover:bg-gray-200 transition-colors ${isSourceMode ? "bg-indigo-100 text-indigo-700 font-bold border border-indigo-300" : "text-gray-600"}`}
          >
            <Code size={16} />
          </button>
        </div>

        {/* Editor Body Wrapper */}
        <div className="relative flex-grow overflow-hidden">
          {isSourceMode ? (
            <textarea
              value={sourceHtml}
              onChange={handleSourceChange}
              disabled={disabled}
              placeholder="Paste or write your raw HTML code here..."
              className={`w-full ${minHeightClass} ${maxHeightClass} p-4 text-sm font-mono focus:outline-none bg-white text-gray-800 resize-y border-none`}
              style={{
                outline: "none",
                display: "block",
              }}
            />
          ) : (
            <div
              ref={editorRef}
              contentEditable={!disabled}
              onInput={triggerChange}
              onKeyUp={checkActiveStyles}
              onMouseUp={checkActiveStyles}
              onClick={handleEditorClick}
              onKeyDown={handleKeyDown}
              onScroll={handleEditorScroll}
              onPaste={handlePaste}
              placeholder={placeholder}
              className={`prose max-w-none w-full ${minHeightClass} ${maxHeightClass} overflow-y-auto p-4 text-sm focus:outline-none bg-white text-gray-800`}
              style={{
                outline: "none",
              }}
            />
          )}
          {!isSourceMode && selectedImage && (
            <button
              type="button"
              onClick={handleRemoveSelectedImage}
              className="image-delete-btn absolute z-10 flex items-center justify-center h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-650 text-white hover:bg-red-700 shadow-md hover:scale-110 active:scale-90 transition-all border-2 border-white"
              style={{
                top: `${buttonPos.top}px`,
                left: `${buttonPos.left}px`,
              }}
              title="Delete Image"
            >
              <X size={12} className="stroke-[3]" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-1">
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}

      {/* Tailwind Prose Styles override to support empty placeholder */}
      <style>{`
        .editor-toolbar {
          scrollbar-width: none;
        }
        .editor-toolbar::-webkit-scrollbar {
          display: none;
        }
        .editor-toolbar > button,
        .editor-toolbar > span {
          flex-shrink: 0 !important;
        }
        .prose:empty:before {
          content: attr(placeholder);
          color: #9ca3af;
          cursor: text;
        }
        .prose img {
          display: inline-block !important;
          max-width: 100% !important;
          width: auto !important;
          height: auto !important;
          max-height: 320px !important;
          border-radius: 0.375rem;
          margin: 12px 0;
          cursor: pointer;
          border: 1px solid #e5e7eb;
          box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
          transition: all 0.2s ease;
        }
        .prose img.selected-img,
        .prose img:focus {
          outline: 3px solid #6366f1 !important; /* Indigo-500 */
          outline-offset: 2px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        }
        .prose h1 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-top: 0.75rem;
          margin-bottom: 0.5rem;
        }
        .prose h2 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 0.75rem;
          margin-bottom: 0.5rem;
        }
        .prose ul {
          list-style-type: disc;
          padding-left: 1.25rem;
          margin-top: 0.5rem;
          margin-bottom: 0.5rem;
        }
        .prose ol {
          list-style-type: decimal;
          padding-left: 1.25rem;
          margin-top: 0.5rem;
          margin-bottom: 0.5rem;
        }
        .prose {
          resize: vertical;
        }
      `}</style>
    </div>
  );
}
