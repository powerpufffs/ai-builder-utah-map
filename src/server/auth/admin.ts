import { and, eq, isNull } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getDb } from "@/server/db/client";
import { workspaceAdmins } from "@/server/db/schema";

export type WorkspaceAdminRole = "owner" | "admin" | "reviewer";

export type CurrentAdmin =
  | {
      isAdmin: true;
      role: WorkspaceAdminRole;
      source: "env" | "workspace";
      user: {
        email: string;
        id: string;
        name: string | null;
      };
    }
  | {
      isAdmin: false;
      reason: "not_authenticated" | "not_authorized";
      user: {
        email: string;
        id: string;
        name: string | null;
      } | null;
    };

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function configuredAdminEmails() {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map(normalizeEmail)
      .filter(Boolean),
  );
}

export async function getCurrentAdmin(headers: Headers): Promise<CurrentAdmin> {
  const session = await auth.api.getSession({ headers });

  if (!session?.user.email) {
    return {
      isAdmin: false,
      reason: "not_authenticated",
      user: null,
    };
  }

  const user = {
    email: normalizeEmail(session.user.email),
    id: session.user.id,
    name: session.user.name ?? null,
  };
  const adminEmails = configuredAdminEmails();

  if (adminEmails.has(user.email)) {
    await getDb()
      .insert(workspaceAdmins)
      .values({
        acceptedAt: new Date(),
        email: user.email,
        name: user.name,
        role: "owner",
        userId: user.id,
      })
      .onConflictDoUpdate({
        set: {
          acceptedAt: new Date(),
          name: user.name,
          revokedAt: null,
          role: "owner",
          updatedAt: new Date(),
          userId: user.id,
        },
        target: workspaceAdmins.email,
      });

    return {
      isAdmin: true,
      role: "owner",
      source: "env",
      user,
    };
  }

  const [workspaceAdmin] = await getDb()
    .select()
    .from(workspaceAdmins)
    .where(
      and(
        eq(workspaceAdmins.email, user.email),
        isNull(workspaceAdmins.revokedAt),
      ),
    )
    .limit(1);

  if (!workspaceAdmin) {
    return {
      isAdmin: false,
      reason: "not_authorized",
      user,
    };
  }

  if (!workspaceAdmin.acceptedAt || workspaceAdmin.userId !== user.id) {
    await getDb()
      .update(workspaceAdmins)
      .set({
        acceptedAt: workspaceAdmin.acceptedAt ?? new Date(),
        name: workspaceAdmin.name ?? user.name,
        updatedAt: new Date(),
        userId: user.id,
      })
      .where(eq(workspaceAdmins.id, workspaceAdmin.id));
  }

  return {
    isAdmin: true,
    role: workspaceAdmin.role,
    source: "workspace",
    user,
  };
}

export async function requireCurrentAdmin(headers: Headers) {
  const admin = await getCurrentAdmin(headers);

  if (!admin.isAdmin) {
    return {
      admin,
      response: Response.json(
        {
          error:
            admin.reason === "not_authenticated"
              ? "Authentication required."
              : "Admin access required.",
        },
        {
          status: admin.reason === "not_authenticated" ? 401 : 403,
        },
      ),
    };
  }

  return {
    admin,
    response: null,
  };
}

export function canManageWorkspace(role: WorkspaceAdminRole) {
  return role === "owner" || role === "admin";
}
