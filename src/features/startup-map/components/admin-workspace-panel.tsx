"use client";

import { KeyRound, UserMinus, UserPlus } from "lucide-react";
import { type CompanyOwnership, type WorkspaceAdmin } from "./admin-view-api";
import { formatAdminDate } from "./admin-view-parts";

type AdminWorkspacePanelProps = {
  adminEmail: string;
  adminName: string;
  adminRole: WorkspaceAdmin["role"];
  admins: WorkspaceAdmin[];
  canManageWorkspace: boolean;
  isPending: boolean;
  isOwnershipPending: boolean;
  ownershipCompanySlug: string;
  ownershipEmail: string;
  ownershipName: string;
  ownerships: CompanyOwnership[];
  onAdminEmailChange: (value: string) => void;
  onAdminNameChange: (value: string) => void;
  onAdminRoleChange: (value: WorkspaceAdmin["role"]) => void;
  onInviteAdmin: () => void;
  onOwnershipCompanySlugChange: (value: string) => void;
  onOwnershipEmailChange: (value: string) => void;
  onOwnershipNameChange: (value: string) => void;
  onOverrideOwnership: (action: "assign" | "remove") => void;
};

function isWorkspaceRole(value: string): value is WorkspaceAdmin["role"] {
  return value === "owner" || value === "admin" || value === "reviewer";
}

export function AdminWorkspacePanel({
  adminEmail,
  adminName,
  adminRole,
  admins,
  canManageWorkspace,
  isPending,
  isOwnershipPending,
  ownershipCompanySlug,
  ownershipEmail,
  ownershipName,
  ownerships,
  onAdminEmailChange,
  onAdminNameChange,
  onAdminRoleChange,
  onInviteAdmin,
  onOwnershipCompanySlugChange,
  onOwnershipEmailChange,
  onOwnershipNameChange,
  onOverrideOwnership,
}: AdminWorkspacePanelProps) {
  return (
    <aside className="max-lg:hidden">
      <div className="border-b border-white/10 px-5 py-4">
        <p className="font-heading text-sm font-semibold uppercase text-white">
          Workspace admins
        </p>
      </div>

      {canManageWorkspace ? (
        <form
          className="border-b border-white/10 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            onInviteAdmin();
          }}
        >
          <label className="block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Email
            </span>
            <input
              className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
              required
              type="email"
              value={adminEmail}
              onChange={(event) => onAdminEmailChange(event.target.value)}
            />
          </label>
          <label className="mt-3 block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Name
            </span>
            <input
              className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
              value={adminName}
              onChange={(event) => onAdminNameChange(event.target.value)}
            />
          </label>
          <label className="mt-3 block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Role
            </span>
            <select
              className="mt-2 h-10 w-full border border-white/10 bg-[#081522] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
              value={adminRole}
              onChange={(event) => {
                if (isWorkspaceRole(event.target.value)) {
                  onAdminRoleChange(event.target.value);
                }
              }}
            >
              <option value="reviewer">Reviewer</option>
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <button
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 bg-[#5f95c8] px-3 font-mono text-xs font-semibold uppercase text-[#050b12] transition hover:bg-[#8ee8df] disabled:opacity-60"
            disabled={isPending}
            type="submit"
          >
            <UserPlus className="size-4" />
            Add admin
          </button>
        </form>
      ) : (
        <div className="border-b border-white/10 p-5">
          <div className="startup-body-compact border border-white/10 bg-white/[0.025] px-4 py-3 text-slate-400">
            Reviewer access can process submissions. Owner or admin access is
            required to add workspace admins.
          </div>
        </div>
      )}

      <div className="max-h-[500px] overflow-y-auto">
        {admins.map((admin) => (
          <div className="border-b border-white/10 px-5 py-4" key={admin.id}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold text-white">
                  {admin.name ?? admin.email}
                </p>
                <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
                  {admin.email}
                </p>
              </div>
              <span className="border border-white/10 px-2 py-1 font-mono text-[10px] uppercase text-slate-400">
                {admin.role}
              </span>
            </div>
            <p className="mt-3 font-mono text-[10px] uppercase text-slate-500">
              Invited {formatAdminDate(admin.invitedAt)}
            </p>
          </div>
        ))}
      </div>

      <div className="border-y border-white/10 px-5 py-4">
        <p className="font-heading text-sm font-semibold uppercase text-white">
          Profile ownership
        </p>
      </div>

      {canManageWorkspace ? (
        <form
          className="border-b border-white/10 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            onOverrideOwnership("assign");
          }}
        >
          <label className="block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Company slug
            </span>
            <input
              className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 font-mono text-sm text-white outline-none transition focus:border-[#5f95c8]"
              placeholder="example-robotics"
              required
              value={ownershipCompanySlug}
              onChange={(event) =>
                onOwnershipCompanySlugChange(event.target.value)
              }
            />
          </label>
          <label className="mt-3 block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Owner email
            </span>
            <input
              className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
              required
              type="email"
              value={ownershipEmail}
              onChange={(event) => onOwnershipEmailChange(event.target.value)}
            />
          </label>
          <label className="mt-3 block">
            <span className="font-mono text-[10px] uppercase text-slate-500">
              Owner name
            </span>
            <input
              className="mt-2 h-10 w-full border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition focus:border-[#5f95c8]"
              value={ownershipName}
              onChange={(event) => onOwnershipNameChange(event.target.value)}
            />
          </label>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              className="inline-flex h-10 items-center justify-center gap-2 bg-[#5f95c8] px-3 font-mono text-xs font-semibold uppercase text-[#050b12] transition hover:bg-[#8ee8df] disabled:opacity-60"
              disabled={isOwnershipPending}
              type="submit"
            >
              <KeyRound className="size-4" />
              Set owner
            </button>
            <button
              className="inline-flex h-10 items-center justify-center gap-2 border border-[#a9bed3]/60 px-3 font-mono text-xs font-semibold uppercase text-[#a9bed3] transition hover:bg-[#a9bed3]/10 disabled:opacity-60"
              disabled={isOwnershipPending}
              type="button"
              onClick={() => onOverrideOwnership("remove")}
            >
              <UserMinus className="size-4" />
              Remove
            </button>
          </div>
        </form>
      ) : (
        <div className="border-b border-white/10 p-5">
          <div className="startup-body-compact border border-white/10 bg-white/[0.025] px-4 py-3 text-slate-400">
            Owner or admin access is required to change company profile
            ownership.
          </div>
        </div>
      )}

      <div className="max-h-[360px] overflow-y-auto">
        {ownerships.length === 0 ? (
          <div className="p-5 text-sm leading-6 text-slate-400">
            No claimed profiles yet.
          </div>
        ) : null}

        {ownerships.map((ownership) => (
          <div
            className="border-b border-white/10 px-5 py-4"
            key={ownership.id}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold text-white">
                  {ownership.companyName}
                </p>
                <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
                  {ownership.companySlug}
                </p>
              </div>
              <span className="border border-[#5f95c8]/40 bg-[#5f95c8]/10 px-2 py-1 font-mono text-[10px] uppercase text-[#5f95c8]">
                {ownership.role}
              </span>
            </div>
            <p className="mt-3 truncate font-mono text-[10px] text-slate-400">
              {ownership.name ?? ownership.email ?? "Unknown owner"}
            </p>
            <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
              {ownership.email ?? "No email"}
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase text-slate-500">
              Verified {formatAdminDate(ownership.verifiedAt)}
            </p>
          </div>
        ))}
      </div>
    </aside>
  );
}
