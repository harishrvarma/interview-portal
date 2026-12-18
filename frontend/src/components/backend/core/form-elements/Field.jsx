import Label from "@/components/backend/core/Label";

export default function Field({ label, required, children }) {
  return (
    <div className="w-full">
      {label && (
        <Label>
          {label} {required && <span className="text-red-500">*</span>}
        </Label>
      )}
      {children}
    </div>
  );
}
