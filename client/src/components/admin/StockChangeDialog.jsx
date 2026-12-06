import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { AlertTriangle } from 'lucide-react';

/**
 * Asks the shop owner to confirm a stock change before an inquiry is marked "Delivered"
 * (cartons leave the stock) or moved back from "Delivered" (cartons return to the stock).
 * `change` is { inquiry, status, preview } from the server, or null when closed.
 */
const StockChangeDialog = ({ change, loading, onClose, onConfirm }) => {
  if (!change) return null;
  const { inquiry, preview } = change;
  const taking = preview.action === 'take';
  const shortLines = preview.lines.filter((l) => l.status === 'short');

  return (
    <Modal
      isOpen
      onClose={loading ? () => {} : onClose}
      size="md"
      title={taking ? `Mark ${inquiry.reference} as delivered?` : `Move ${inquiry.reference} back from delivered?`}
    >
      <p className="text-sm text-mojo-gray-600 mb-4">
        {taking
          ? 'The delivered cartons will be taken out of stock:'
          : 'The cartons that were taken when it was delivered will be put back into stock:'}
      </p>

      <ul className="mb-4 divide-y divide-mojo-gray-100 rounded-lg border border-mojo-gray-100">
        {preview.lines.map((line) => (
          <li key={line.product} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block truncate font-medium text-mojo-gray-800">{line.name}</span>
              <span className="text-xs text-mojo-gray-500">
                {taking ? `${line.cartons} carton${line.cartons === 1 ? '' : 's'} delivered` : `${line.give} carton${line.give === 1 ? '' : 's'} returned`}
              </span>
            </span>
            <span className="shrink-0 text-right">
              {line.status === 'missing' && <span className="text-xs text-mojo-gray-500">Product removed, skipped</span>}
              {line.status === 'preorder' && <span className="text-xs text-mojo-gray-500">Pre-order, stock not changed</span>}
              {(line.status === 'ok' || line.status === 'short') && (
                <span className="font-semibold text-mojo-gray-900">
                  {line.stockBefore} → {line.stockAfter}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {taking && shortLines.length > 0 && (
        <div className="mb-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Not enough stock for some products</p>
            <ul className="mt-1 list-disc pl-4 text-xs">
              {shortLines.map((l) => (
                <li key={l.product}>
                  {l.name}: only {l.stockBefore} in stock, {l.short} short. Stock will be set to 0, and only {l.take} will
                  be returned if you undo this.
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <p className="mb-5 text-xs text-mojo-gray-500">Stock is counted in cartons. You can change this back later.</p>

      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={onConfirm} loading={loading}>
          {taking ? 'Confirm delivery' : 'Return to stock and change status'}
        </Button>
      </div>
    </Modal>
  );
};

export default StockChangeDialog;
