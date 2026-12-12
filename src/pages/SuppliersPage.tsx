import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { FormField, inputClassName } from '../components/common/FormField';
import { Modal } from '../components/common/Modal';
import { useAppState } from '../context/AppStateContext';
import { Supplier } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { isValidPhone } from '../utils/validators';

export function SuppliersPage() {
  const { suppliers, purchases, settings, addSupplier, updateSupplier, deleteSupplier } =
    useAppState();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [viewing, setViewing] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);

  const [supplierName, setSupplierName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !q ||
        s.supplierName.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q),
    );
  }, [suppliers, search]);

  const openAdd = () => {
    setEditing(null);
    setSupplierName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (sup: Supplier) => {
    setEditing(sup);
    setSupplierName(sup.supplierName);
    setPhone(sup.phone);
    setEmail(sup.email ?? '');
    setAddress(sup.address);
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!supplierName.trim()) errs.supplierName = 'Supplier name is required.';
    if (!phone.trim() || !isValidPhone(phone)) {
      errs.phone = 'Enter a valid phone number.';
    }
    if (!address.trim()) errs.address = 'Address is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = { supplierName, phone, email, address };
    const res = editing
      ? await updateSupplier(editing.supplierId, payload)
      : await addSupplier(payload);
    if (!res.ok) {
      setErrors({ supplierName: res.error ?? 'Could not save supplier.' });
      return;
    }

    setFeedback({
      type: 'success',
      text: editing
        ? `Updated supplier "${supplierName.trim()}".`
        : `Added supplier "${supplierName.trim()}".`,
    });
    setModalOpen(false);
  };

  const columns: TableColumn<Supplier>[] = [
    {
      key: 'id',
      header: 'Supplier ID',
      render: (s) => <span className="font-mono text-xs text-light-outline">{s.supplierId}</span>,
    },
    {
      key: 'name',
      header: 'Supplier Name',
      render: (s) => <span className="font-semibold text-light-on-surface">{s.supplierName}</span>,
    },
    {
      key: 'phone',
      header: 'Phone Number',
      render: (s) => <span className="tabular-nums text-sm">{s.phone}</span>,
    },
    {
      key: 'address',
      header: 'Address',
      render: (s) => (
        <span className="text-sm text-light-on-surface-variant">{s.address}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setViewing(s)}
            aria-label={`View ${s.supplierName}`}
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(s)}
            aria-label={`Edit ${s.supplierName}`}
            className="p-1.5 rounded text-brand-blue hover:bg-blue-50"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(s)}
            aria-label={`Delete ${s.supplierName}`}
            className="p-1.5 rounded text-danger hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Supplier Management</h1>
          <p className="text-sm text-light-on-surface-variant">
            Maintain vendor contacts and wholesale supply details.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Supplier</span>
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded border text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-light-error-container border-red-200 text-light-on-error-container'
              : 'bg-success-container border-green-200 text-on-success-container'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier name, phone, or address..."
            aria-label="Search suppliers"
            className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
          />
        </div>
      </div>

      <DataTable
        ariaLabel="Suppliers directory table"
        columns={columns}
        rows={filtered}
        rowKey={(s) => s.supplierId}
        minWidthClass="min-w-[760px]"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
      >
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
          <FormField id="sup-name" label="Supplier Name" required error={errors.supplierName}>
            <input
              id="sup-name"
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className={inputClassName}
              autoFocus
            />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="sup-phone" label="Phone Number" required error={errors.phone}>
              <input
                id="sup-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClassName}
              />
            </FormField>
            <FormField id="sup-email" label="Email (Optional)">
              <input
                id="sup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
              />
            </FormField>
          </div>
          <FormField id="sup-address" label="Address" required error={errors.address}>
            <textarea
              id="sup-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputClassName}
            />
          </FormField>
          <div className="mt-2 flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Supplier' : 'Save Supplier'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Supplier Details & Purchase History"
        size="lg"
      >
        {viewing && (
          <div className="flex flex-col gap-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-light-outline">Supplier Name</dt>
                <dd className="font-semibold mt-0.5">{viewing.supplierName}</dd>
              </div>
              <div>
                <dt className="text-xs text-light-outline">Phone Number</dt>
                <dd className="tabular-nums mt-0.5">{viewing.phone}</dd>
              </div>
              {viewing.email && (
                <div>
                  <dt className="text-xs text-light-outline">Email</dt>
                  <dd className="mt-0.5">{viewing.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-light-outline">Address</dt>
                <dd className="mt-0.5">{viewing.address}</dd>
              </div>
            </dl>

            <div className="border-t border-light-outline-variant pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant mb-2">
                Supplier Purchase History
              </h3>
              {(() => {
                const supPurchases = purchases.filter(
                  (p) => p.supplierId === viewing.supplierId,
                );
                if (supPurchases.length === 0) {
                  return (
                    <p className="text-xs text-light-outline">
                      No purchases recorded from this supplier yet.
                    </p>
                  );
                }
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
                          <th className="py-2 pr-3">Date</th>
                          <th className="py-2 pr-3">Items</th>
                          <th className="py-2 text-right">Total Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {supPurchases.map((p) => (
                          <tr key={p.purchaseId}>
                            <td className="py-2 pr-3 tabular-nums">{formatDate(p.purchaseDate)}</td>
                            <td className="py-2 pr-3">
                              {p.items.map((i) => `${i.productName} (×${i.quantity})`).join(', ')}
                            </td>
                            <td className="py-2 text-right font-semibold tabular-nums">
                              {formatCurrency(p.totalCost, settings.currencySymbol)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deleteSupplier(deleting.supplierId);
          setFeedback(
            res.ok
              ? { type: 'success', text: `Deleted supplier "${deleting.supplierName}".` }
              : { type: 'error', text: res.error ?? 'Could not delete supplier.' },
          );
        }}
        title="Delete Supplier"
        confirmLabel="Delete Supplier"
        message={`Delete "${deleting?.supplierName}"? Suppliers linked to purchase records cannot be deleted.`}
      />
    </div>
  );
}
