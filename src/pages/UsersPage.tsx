import React, { useState } from 'react';
import { Pencil, Plus, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { FormField, inputClassName } from '../components/common/FormField';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { User, UserRole } from '../types';
import { formatDate } from '../utils/formatters';
import { isValidEmail } from '../utils/validators';

export function UsersPage() {
  const { users, currentUser, addUser, updateUser, toggleUserStatus } = useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const openAdd = () => {
    setEditing(null);
    setName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setRole('staff');
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setName(user.name);
    setUsername(user.username);
    setEmail(user.email);
    setPassword('');
    setRole(user.role);
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Full name is required.';
    if (!username.trim()) errs.username = 'Username is required.';
    if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (!editing && password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const res = editing
      ? await updateUser(editing.userId, { name, username, email, role })
      : await addUser({ name, username, email, password, role });

    if (!res.ok) {
      setErrors({ name: res.error ?? 'Failed to save user.' });
      return;
    }

    setFeedback({
      type: 'success',
      text: editing ? `Updated account "${name.trim()}".` : `Created user "${name.trim()}".`,
    });
    setModalOpen(false);
  };

  const columns: TableColumn<User>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (u) => (
        <div>
          <p className="font-semibold text-light-on-surface">{u.name}</p>
          <p className="text-xs font-mono text-light-outline">@{u.username}</p>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (u) => <span className="text-sm text-light-on-surface-variant">{u.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <StatusBadge
          label={u.role === 'admin' ? 'Admin' : 'Staff'}
          tone={u.role === 'admin' ? 'info' : 'neutral'}
        />
      ),
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (u) => (
        <StatusBadge
          label={u.isActive ? 'Active' : 'Disabled'}
          tone={u.isActive ? 'success' : 'danger'}
        />
      ),
    },
    {
      key: 'created',
      header: 'Created',
      render: (u) => (
        <span className="text-xs tabular-nums text-light-on-surface-variant">
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="inline-flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => openEdit(u)}>
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            variant={u.isActive ? 'danger' : 'secondary'}
            size="sm"
            disabled={u.userId === currentUser?.userId}
            onClick={async () => {
              const res = await toggleUserStatus(u.userId);
              setFeedback(
                res.ok
                  ? {
                      type: 'success',
                      text: `${u.name} is now ${u.isActive ? 'disabled' : 'active'}.`,
                    }
                  : { type: 'error', text: res.error ?? 'Could not change status.' },
              );
            }}
          >
            {u.isActive ? (
              <>
                <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Disable</span>
              </>
            ) : (
              <>
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enable</span>
              </>
            )}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">User Management</h1>
          <p className="text-sm text-light-on-surface-variant">
            Manage Admin and Staff accounts, assign roles, and control access status.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Staff Account</span>
        </Button>
      </div>

      <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 shrink-0 text-brand-blue" aria-hidden="true" />
        <span>
          Only administrators can manage accounts. Disabled accounts are blocked from signing in.
        </span>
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

      <DataTable
        ariaLabel="Registered store users table"
        columns={columns}
        rows={users}
        rowKey={(u) => u.userId}
        minWidthClass="min-w-[820px]"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User Account' : 'Add Staff / Admin Account'}
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <FormField id="usr-name" label="Full Name" required error={errors.name}>
            <input
              id="usr-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClassName}
              autoFocus
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="usr-username" label="Username" required error={errors.username}>
              <input
                id="usr-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`${inputClassName} font-mono`}
              />
            </FormField>
            <FormField id="usr-role" label="Assigned Role" required>
              <select
                id="usr-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={inputClassName}
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </FormField>
          </div>

          <FormField id="usr-email" label="Email Address" required error={errors.email}>
            <input
              id="usr-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          {!editing && (
            <FormField
              id="usr-password"
              label="Initial Password"
              required
              hint="Minimum 6 characters (hashed securely once connected to Supabase Auth)."
              error={errors.password}
            >
              <input
                id="usr-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
              />
            </FormField>
          )}

          <div className="mt-2 flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create User'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
