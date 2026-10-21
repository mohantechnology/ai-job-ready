import Modal from "../Modal.jsx";
import AdminUsageView from "./AdminUsageView.jsx";

// Shared token-usage modal for Manage models (opened from an API key or a
// task). The Admin Dashboard can reuse AdminUsageView directly, embedded.
export default function AdminUsageModal({ title, subtitle, filters, onClose }) {
  return (
    <Modal title={title} onClose={onClose} wide>
      {subtitle && <p className="-mt-2 mb-4 text-xs leading-5 text-slate-500">{subtitle}</p>}
      <AdminUsageView
        filters={filters}
        defaultRange="this_month"
        emptyHint={
          filters?.apiKeyId
            ? "No usage for this key in this period yet."
            : filters?.feature
              ? "No usage for this task in this period yet."
              : "No usage in this period yet."
        }
      />
    </Modal>
  );
}
