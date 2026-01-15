/**
 * EDGESPARK BACKEND
 *
 * Energy label workflow backend.
 *
 * Conventions:
 * - /api/*          → login required
 * - /api/public/*   → login optional
 */

import { Hono } from "hono";
import type { Client } from "@sdk/server-types";
import { tables, buckets } from "@generated";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";

// -----------------------------------------------------------------------------
// Domain
// -----------------------------------------------------------------------------

type Role = "admin" | "customer" | "inspector" | "support";

type EmployeeStatus = "pending" | "active";

type DossierStatus =
  | "Nieuwe aanvraag"
  | "In behandeling"
  | "Inspectie gepland"
  | "Inspectie uitgevoerd"
  | "Rapportage afgerond"
  | "Energielabel gecertificeerd";

const DOSSIER_FLOW: DossierStatus[] = [
  "Nieuwe aanvraag",
  "In behandeling",
  "Inspectie gepland",
  "Inspectie uitgevoerd",
  "Rapportage afgerond",
  "Energielabel gecertificeerd",
];

const ADMIN_EMAIL = "admin@gmail.com";

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

function plusYearsSec(tsSec: number, years: number) {
  const d = new Date(tsSec * 1000);
  d.setFullYear(d.getFullYear() + years);
  return Math.floor(d.getTime() / 1000);
}

function isDossierStatus(value: unknown): value is DossierStatus {
  return typeof value === "string" && (DOSSIER_FLOW as string[]).includes(value);
}

function nextAllowedStatus(from: DossierStatus) {
  const idx = DOSSIER_FLOW.indexOf(from);
  return idx >= 0 && idx < DOSSIER_FLOW.length - 1 ? DOSSIER_FLOW[idx + 1] : null;
}

// -----------------------------------------------------------------------------
// Auth + Profiles
// -----------------------------------------------------------------------------

async function getOrCreateProfile(edgespark: Client<typeof tables>) {
  const user = edgespark.auth.user!;

  // Email can be null for some OAuth/anonymous; we keep a stable placeholder.
  const email = user.email ?? "";

  const existing = await edgespark.db
    .select()
    .from(tables.profiles)
    .where(eq(tables.profiles.userId, user.id))
    .limit(1);

  if (existing.length > 0) return existing[0];

  const role: Role = email.toLowerCase() === ADMIN_EMAIL ? "admin" : "customer";
  const employeeStatus: EmployeeStatus = role === "admin" ? "active" : "active";

  const inserted = await edgespark.db
    .insert(tables.profiles)
    .values({
      userId: user.id,
      email: email,
      name: user.name ?? null,
      role,
      employeeStatus,
      createdAt: nowSec(),
      updatedAt: nowSec(),
    })
    .returning();

  return inserted[0];
}

function profileIsAdmin(profile: any) {
  return profile.role === "admin";
}

function profileIsEmployee(profile: any) {
  return profile.role === "inspector" || profile.role === "support" || profile.role === "admin";
}

function profileIsActiveEmployee(profile: any) {
  if (profile.role === "admin") return true;
  return profileIsEmployee(profile) && profile.employeeStatus === "active";
}

function requireAdmin(profile: any) {
  if (!profileIsAdmin(profile)) {
    return { ok: false as const, status: 403 as const, message: "Admin access required" };
  }
  return { ok: true as const };
}

function requireActiveEmployee(profile: any) {
  if (!profileIsActiveEmployee(profile)) {
    return { ok: false as const, status: 403 as const, message: "Employee access required" };
  }
  return { ok: true as const };
}

// -----------------------------------------------------------------------------
// Permissions
// -----------------------------------------------------------------------------

async function canAccessDossier(
  edgespark: Client<typeof tables>,
  profile: any,
  dossierId: number
): Promise<boolean> {
  if (profileIsAdmin(profile)) return true;

  if (profile.role === "customer") {
    const own = await edgespark.db
      .select({ id: tables.dossiers.id })
      .from(tables.dossiers)
      .where(and(eq(tables.dossiers.id, dossierId), eq(tables.dossiers.customerUserId, profile.userId)))
      .limit(1);
    return own.length > 0;
  }

  if (!profileIsActiveEmployee(profile)) return false;

  // Inspector/support can access dossier if assigned (or if support role: allow all)
  if (profile.role === "support") return true;

  const assignment = await edgespark.db
    .select({ id: tables.dossierAssignments.id })
    .from(tables.dossierAssignments)
    .where(and(eq(tables.dossierAssignments.dossierId, dossierId), eq(tables.dossierAssignments.inspectorUserId, profile.userId)))
    .limit(1);

  return assignment.length > 0;
}

// -----------------------------------------------------------------------------
// API
// -----------------------------------------------------------------------------

export async function createApp(edgespark: Client<typeof tables>): Promise<Hono> {
  const app = new Hono();

  // Health
  app.get("/api/public/hello", (c) =>
    c.json({ message: "Energy label workflow backend is running." })
  );

  // -------------------------
  // Session + profile
  // -------------------------

  app.get("/api/me", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    return c.json({
      user: {
        id: edgespark.auth.user!.id,
        email: edgespark.auth.user!.email,
        name: edgespark.auth.user!.name,
      },
      profile,
    });
  });

  // Employee requests access (creates/updates profile)
  app.post("/api/employee/request", async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { role?: Role };

    if (body.role !== "inspector" && body.role !== "support") {
      return c.json({ error: "Invalid role" }, 400);
    }

    const profile = await getOrCreateProfile(edgespark);

    if (profileIsAdmin(profile)) {
      return c.json({ error: "Admin cannot request employee access" }, 400);
    }

    const updated = await edgespark.db
      .update(tables.profiles)
      .set({ role: body.role, employeeStatus: "pending", updatedAt: nowSec() })
      .where(eq(tables.profiles.userId, profile.userId))
      .returning();

    return c.json({ profile: updated[0] });
  });

  // -------------------------
  // Admin: employees
  // -------------------------

  app.get("/api/admin/employees", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireAdmin(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    const status = c.req.query("status");
    const where =
      status === "pending" || status === "active"
        ? and(
            inArray(tables.profiles.role, ["inspector", "support"]),
            eq(tables.profiles.employeeStatus, status)
          )
        : inArray(tables.profiles.role, ["inspector", "support"]);

    const employees = await edgespark.db
      .select()
      .from(tables.profiles)
      .where(where)
      .orderBy(desc(tables.profiles.updatedAt));

    return c.json({ data: employees });
  });

  app.post("/api/admin/employees/:userId/approve", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireAdmin(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    const userId = c.req.param("userId");

    const updated = await edgespark.db
      .update(tables.profiles)
      .set({ employeeStatus: "active", updatedAt: nowSec() })
      .where(eq(tables.profiles.userId, userId))
      .returning();

    if (updated.length === 0) return c.json({ error: "User not found" }, 404);

    return c.json({ data: updated[0] });
  });

  // -------------------------
  // Dossiers: customer + staff
  // -------------------------

  app.post("/api/dossiers", async (c) => {
    const profile = await getOrCreateProfile(edgespark);

    // Customers and employees can create dossiers, but by default this is the public customer flow.
    const body = (await c.req.json()) as {
      applicantName: string;
      applicantEmail: string;
      applicantPhone: string;
      address: string;
      propertyType: string;
      serviceType: string;
      remarks?: string;
    };

    const required = [
      body.applicantName,
      body.applicantEmail,
      body.applicantPhone,
      body.address,
      body.propertyType,
      body.serviceType,
    ].every((v) => typeof v === "string" && v.trim().length > 0);

    if (!required) return c.json({ error: "Missing required fields" }, 400);

    const createdAt = nowSec();

    const inserted = await edgespark.db
      .insert(tables.dossiers)
      .values({
        customerUserId: profile.userId,
        applicantName: body.applicantName.trim(),
        applicantEmail: body.applicantEmail.trim(),
        applicantPhone: body.applicantPhone.trim(),
        address: body.address.trim(),
        propertyType: body.propertyType.trim(),
        serviceType: body.serviceType.trim(),
        remarks: body.remarks?.trim() ?? null,
        status: "Nieuwe aanvraag",
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    const dossier = inserted[0];

    // Ensure assignment row exists
    await edgespark.db.insert(tables.dossierAssignments).values({
      dossierId: dossier.id,
      inspectorUserId: null,
      supportUserId: null,
      createdAt,
      updatedAt: createdAt,
    });

    await edgespark.db.insert(tables.dossierStatusHistory).values({
      dossierId: dossier.id,
      fromStatus: null,
      toStatus: dossier.status,
      changedByUserId: profile.userId,
      reason: null,
      createdAt,
    });

    return c.json({ data: dossier }, 201);
  });

  app.get("/api/dossiers/my", async (c) => {
    const profile = await getOrCreateProfile(edgespark);

    const dossiers = await edgespark.db
      .select()
      .from(tables.dossiers)
      .where(eq(tables.dossiers.customerUserId, profile.userId))
      .orderBy(desc(tables.dossiers.createdAt));

    return c.json({ data: dossiers });
  });

  app.get("/api/dossiers/:id", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const id = parseInt(c.req.param("id"));
    if (Number.isNaN(id)) return c.json({ error: "Invalid id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, id);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    const dossier = await edgespark.db
      .select()
      .from(tables.dossiers)
      .where(eq(tables.dossiers.id, id))
      .limit(1);

    if (dossier.length === 0) return c.json({ error: "Not found" }, 404);

    const assignment = await edgespark.db
      .select()
      .from(tables.dossierAssignments)
      .where(eq(tables.dossierAssignments.dossierId, id))
      .limit(1);

    const inspection = await edgespark.db
      .select()
      .from(tables.inspections)
      .where(eq(tables.inspections.dossierId, id))
      .orderBy(desc(tables.inspections.createdAt))
      .limit(1);

    const certification = await edgespark.db
      .select()
      .from(tables.certifications)
      .where(eq(tables.certifications.dossierId, id))
      .limit(1);

    return c.json({
      data: {
        dossier: dossier[0],
        assignment: assignment[0] ?? null,
        inspection: inspection[0] ?? null,
        certification: certification[0] ?? null,
      },
    });
  });

  app.get("/api/dossiers/:id/history", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const id = parseInt(c.req.param("id"));
    if (Number.isNaN(id)) return c.json({ error: "Invalid id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, id);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    const history = await edgespark.db
      .select()
      .from(tables.dossierStatusHistory)
      .where(eq(tables.dossierStatusHistory.dossierId, id))
      .orderBy(desc(tables.dossierStatusHistory.createdAt));

    return c.json({ data: history });
  });

  // -------------------------
  // Notes
  // -------------------------

  app.get("/api/dossiers/:id/notes", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const id = parseInt(c.req.param("id"));
    if (Number.isNaN(id)) return c.json({ error: "Invalid id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, id);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    const visibility = profile.role === "customer" ? "customer" : c.req.query("visibility");

    const where =
      visibility === "internal"
        ? and(eq(tables.dossierNotes.dossierId, id), eq(tables.dossierNotes.visibility, "internal"))
        : and(eq(tables.dossierNotes.dossierId, id), eq(tables.dossierNotes.visibility, "customer"));

    const notes = await edgespark.db
      .select()
      .from(tables.dossierNotes)
      .where(where)
      .orderBy(desc(tables.dossierNotes.createdAt));

    return c.json({ data: notes });
  });

  app.post("/api/dossiers/:id/notes", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const id = parseInt(c.req.param("id"));
    if (Number.isNaN(id)) return c.json({ error: "Invalid id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, id);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    const body = (await c.req.json()) as { content: string; visibility: "customer" | "internal" };
    if (!body.content || !body.visibility) return c.json({ error: "Missing fields" }, 400);

    // Customers can only post customer-visible notes
    const visibility = profile.role === "customer" ? "customer" : body.visibility;

    const inserted = await edgespark.db
      .insert(tables.dossierNotes)
      .values({
        dossierId: id,
        authorUserId: profile.userId,
        visibility,
        content: body.content.trim(),
        createdAt: nowSec(),
      })
      .returning();

    return c.json({ data: inserted[0] }, 201);
  });

  // -------------------------
  // CRM: Dossier management
  // -------------------------

  app.get("/api/crm/dossiers", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireActiveEmployee(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    let dossiers;
    if (profile.role === "inspector") {
      // Inspectors see only assigned dossiers
      dossiers = await edgespark.db
        .select({
          id: tables.dossiers.id,
          address: tables.dossiers.address,
          applicantName: tables.dossiers.applicantName,
          status: tables.dossiers.status,
          createdAt: tables.dossiers.createdAt,
        })
        .from(tables.dossiers)
        .innerJoin(tables.dossierAssignments, eq(tables.dossierAssignments.dossierId, tables.dossiers.id))
        .where(eq(tables.dossierAssignments.inspectorUserId, profile.userId))
        .orderBy(desc(tables.dossiers.createdAt));
    } else {
      // Admin/support see all
      dossiers = await edgespark.db
        .select()
        .from(tables.dossiers)
        .orderBy(desc(tables.dossiers.createdAt));
    }

    return c.json({ data: dossiers });
  });

  app.post("/api/crm/dossiers/:id/assign", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireActiveEmployee(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    if (profile.role !== "admin" && profile.role !== "support") {
      return c.json({ error: "Only admin/support can assign" }, 403);
    }

    const id = parseInt(c.req.param("id"));
    const body = (await c.req.json()) as { inspectorUserId?: string; supportUserId?: string };

    await edgespark.db
      .update(tables.dossierAssignments)
      .set({
        inspectorUserId: body.inspectorUserId ?? null,
        supportUserId: body.supportUserId ?? null,
        updatedAt: nowSec(),
      })
      .where(eq(tables.dossierAssignments.dossierId, id));

    return c.json({ success: true });
  });

  app.post("/api/crm/dossiers/:id/inspection/schedule", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireActiveEmployee(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    if (profile.role !== "admin" && profile.role !== "support") {
      return c.json({ error: "Only admin/support can schedule" }, 403);
    }

    const dossierId = parseInt(c.req.param("id"));
    const body = (await c.req.json()) as {
      scheduledAt: number;
      address: string;
      inspectorUserId: string;
      rescheduleReason?: string;
    };

    if (!body.scheduledAt || !body.address || !body.inspectorUserId) {
      return c.json({ error: "Missing fields" }, 400);
    }

    // Check if already exists
    const existing = await edgespark.db
      .select()
      .from(tables.inspections)
      .where(eq(tables.inspections.dossierId, dossierId))
      .limit(1);

    if (existing.length > 0) {
      if (!body.rescheduleReason) {
        return c.json({ error: "Reschedule reason required" }, 400);
      }
      await edgespark.db
        .update(tables.inspections)
        .set({
          scheduledAt: body.scheduledAt,
          address: body.address,
          inspectorUserId: body.inspectorUserId,
          rescheduleReason: body.rescheduleReason,
          updatedAt: nowSec(),
        })
        .where(eq(tables.inspections.dossierId, dossierId));
    } else {
      await edgespark.db.insert(tables.inspections).values({
        dossierId,
        scheduledAt: body.scheduledAt,
        address: body.address,
        inspectorUserId: body.inspectorUserId,
        createdAt: nowSec(),
        updatedAt: nowSec(),
      });
    }

    // Update dossier status
    await edgespark.db
      .update(tables.dossiers)
      .set({ status: "Inspectie gepland", updatedAt: nowSec() })
      .where(eq(tables.dossiers.id, dossierId));

    // Also update assignment
    await edgespark.db
      .update(tables.dossierAssignments)
      .set({ inspectorUserId: body.inspectorUserId, updatedAt: nowSec() })
      .where(eq(tables.dossierAssignments.dossierId, dossierId));

    return c.json({ success: true });
  });

  app.patch("/api/crm/dossiers/:id/status", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireActiveEmployee(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    const id = parseInt(c.req.param("id"));
    const body = (await c.req.json()) as { toStatus: DossierStatus; reason?: string };

    if (!isDossierStatus(body.toStatus)) return c.json({ error: "Invalid status" }, 400);

    const dossier = await edgespark.db
      .select()
      .from(tables.dossiers)
      .where(eq(tables.dossiers.id, id))
      .limit(1);
    if (dossier.length === 0) return c.json({ error: "Not found" }, 404);

    const fromStatus = dossier[0].status as DossierStatus;

    // Inspectors can only move forward step-by-step
    if (profile.role === "inspector") {
      const allowed = nextAllowedStatus(fromStatus);
      if (body.toStatus !== allowed) {
        return c.json({ error: `Inspector can only move to ${allowed}` }, 403);
      }
    }

    await edgespark.db
      .update(tables.dossiers)
      .set({ status: body.toStatus, updatedAt: nowSec() })
      .where(eq(tables.dossiers.id, id));

    await edgespark.db.insert(tables.dossierStatusHistory).values({
      dossierId: id,
      fromStatus,
      toStatus: body.toStatus,
      changedByUserId: profile.userId,
      reason: body.reason ?? null,
      createdAt: nowSec(),
    });

    return c.json({ success: true });
  });

  app.get("/api/inspections/my", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    if (profile.role !== "inspector" && profile.role !== "admin") {
      return c.json({ error: "Inspector access required" }, 403);
    }

    const inspections = await edgespark.db
      .select()
      .from(tables.inspections)
      .where(eq(tables.inspections.inspectorUserId, profile.userId))
      .orderBy(asc(tables.inspections.scheduledAt));

    return c.json({ data: inspections });
  });

  // -------------------------
  // Documents: presigned upload + download
  // -------------------------

  app.post("/api/dossiers/:id/documents/presign", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const dossierId = parseInt(c.req.param("id"));
    if (Number.isNaN(dossierId)) return c.json({ error: "Invalid dossier id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, dossierId);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    // Only employees can upload documents
    if (!profileIsActiveEmployee(profile)) {
      return c.json({ error: "Only employees can upload documents" }, 403);
    }

    const body = (await c.req.json()) as {
      filename: string;
      docType: "inspection_result" | "report" | "energy_label" | "other";
      title: string;
      visibility: "customer" | "internal";
      contentType?: string;
    };

    if (!body.filename || !body.docType || !body.title || !body.visibility) {
      return c.json({ error: "Missing fields" }, 400);
    }

    // Determine next version per docType
    const latest = await edgespark.db
      .select({ version: tables.dossierDocuments.version })
      .from(tables.dossierDocuments)
      .where(and(eq(tables.dossierDocuments.dossierId, dossierId), eq(tables.dossierDocuments.docType, body.docType)))
      .orderBy(desc(tables.dossierDocuments.version))
      .limit(1);

    const nextVersion = (latest[0]?.version ?? 0) + 1;

    const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `dossier-${dossierId}/${body.docType}/v${nextVersion}-${safeName}`;

    const { uploadUrl, expiresAt } = await edgespark.storage
      .from(buckets.dossierfiles)
      .createPresignedPutUrl(path, 3600, {
        contentType: body.contentType || "application/octet-stream",
      });

    return c.json({ uploadUrl, path, expiresAt, version: nextVersion });
  });

  app.post("/api/dossiers/:id/documents/confirm", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const dossierId = parseInt(c.req.param("id"));
    if (Number.isNaN(dossierId)) return c.json({ error: "Invalid dossier id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, dossierId);
    if (!allowed) return c.json({ error: "Forbidden" }, 403);

    if (!profileIsActiveEmployee(profile)) {
      return c.json({ error: "Only employees can confirm documents" }, 403);
    }

    const body = (await c.req.json()) as {
      path: string;
      docType: "inspection_result" | "report" | "energy_label" | "other";
      title: string;
      visibility: "customer" | "internal";
      version: number;
    };

    if (!body.path || !body.docType || !body.title || !body.visibility || !body.version) {
      return c.json({ error: "Missing fields" }, 400);
    }

    const uri = edgespark.storage.toS3Uri(buckets.dossierfiles, body.path);

    const inserted = await edgespark.db
      .insert(tables.dossierDocuments)
      .values({
        dossierId,
        uploadedByUserId: profile.userId,
        visibility: body.visibility,
        docType: body.docType,
        title: body.title,
        version: body.version,
        fileS3Uri: uri,
        createdAt: nowSec(),
      })
      .returning();

    return c.json({ data: inserted[0] }, 201);
  });

  app.get("/api/dossiers/:id/documents", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const dossierId = parseInt(c.req.param("id"));
    if (Number.isNaN(dossierId)) return c.json({ error: "Invalid dossier id" }, 400);

    const allowed = await canAccessDossier(edgespark, profile, dossierId);
    if (!allowed) {
      console.warn(`[DOCS] Access denied for user ${profile.userId} to dossier ${dossierId}`);
      return c.json({ error: "Forbidden" }, 403);
    }

    const visibility = profile.role === "customer" ? "customer" : (c.req.query("visibility") || "customer");

    console.log(`[DOCS] Fetching docs for dossier ${dossierId}, role: ${profile.role}, visibility: ${visibility}, userId: ${profile.userId}`);

    let where;
    if (profileIsActiveEmployee(profile) && c.req.query("visibility") === "internal") {
      // Staff explicitly asked for internal docs
      where = and(eq(tables.dossierDocuments.dossierId, dossierId), eq(tables.dossierDocuments.visibility, "internal"));
    } else if (profileIsActiveEmployee(profile) && !c.req.query("visibility")) {
      // Staff sees all docs by default
      where = eq(tables.dossierDocuments.dossierId, dossierId);
    } else {
      // Everyone else (including customers) only sees customer-visible docs
      where = and(eq(tables.dossierDocuments.dossierId, dossierId), eq(tables.dossierDocuments.visibility, "customer"));
    }

    const docs = await edgespark.db
      .select()
      .from(tables.dossierDocuments)
      .where(where)
      .orderBy(desc(tables.dossierDocuments.createdAt));

    console.log(`[DOCS] Found ${docs.length} docs`);

    // Attach presigned download URLs
    const out = [] as any[];
    for (const d of docs) {
      const parsed = edgespark.storage.fromS3Uri(d.fileS3Uri);
      const { downloadUrl, expiresAt } = await edgespark.storage
        .from(parsed.bucket)
        .createPresignedGetUrl(parsed.path, 3600);
      out.push({ ...d, downloadUrl, expiresAt });
    }

    return c.json({ data: out });
  });

  // -------------------------
  // Certification
  // -------------------------

  app.post("/api/crm/dossiers/:id/certify", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireActiveEmployee(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    if (profile.role !== "admin" && profile.role !== "support") {
      return c.json({ error: "Only admin/support can certify" }, 403);
    }

    const dossierId = parseInt(c.req.param("id"));
    if (Number.isNaN(dossierId)) return c.json({ error: "Invalid dossier id" }, 400);

    // Find latest energy label doc
    const labelDocs = await edgespark.db
      .select()
      .from(tables.dossierDocuments)
      .where(and(eq(tables.dossierDocuments.dossierId, dossierId), eq(tables.dossierDocuments.docType, "energy_label")))
      .orderBy(desc(tables.dossierDocuments.createdAt))
      .limit(1);

    if (labelDocs.length === 0) {
      return c.json({ error: "Upload an energy label PDF first" }, 400);
    }

    const certifiedAt = nowSec();
    const expiresAt = plusYearsSec(certifiedAt, 10);

    await edgespark.db
      .insert(tables.certifications)
      .values({
        dossierId,
        certifiedAt,
        expiresAt,
        labelDocumentId: labelDocs[0].id,
        createdAt: certifiedAt,
      })
      .onConflictDoUpdate({
        target: tables.certifications.dossierId,
        set: {
          certifiedAt,
          expiresAt,
          labelDocumentId: labelDocs[0].id,
          createdAt: certifiedAt,
        },
      });

    // Move status to certified (admin/support can override step rules)
    const dossier = await edgespark.db
      .select()
      .from(tables.dossiers)
      .where(eq(tables.dossiers.id, dossierId))
      .limit(1);
    if (dossier.length === 0) return c.json({ error: "Dossier not found" }, 404);

    const fromStatus = dossier[0].status as DossierStatus;
    const toStatus: DossierStatus = "Energielabel gecertificeerd";

    await edgespark.db
      .update(tables.dossiers)
      .set({ status: toStatus, updatedAt: certifiedAt })
      .where(eq(tables.dossiers.id, dossierId));

    await edgespark.db.insert(tables.dossierStatusHistory).values({
      dossierId,
      fromStatus,
      toStatus,
      changedByUserId: profile.userId,
      reason: "Certified",
      createdAt: certifiedAt,
    });

    return c.json({ success: true, certifiedAt, expiresAt });
  });

  // -------------------------
  // Admin dashboard stats
  // -------------------------

  app.get("/api/admin/stats", async (c) => {
    const profile = await getOrCreateProfile(edgespark);
    const guard = requireAdmin(profile);
    if (!guard.ok) return c.json({ error: guard.message }, guard.status);

    const total = await edgespark.db.select({ c: count() }).from(tables.dossiers);
    const planned = await edgespark.db
      .select({ c: count() })
      .from(tables.dossiers)
      .where(eq(tables.dossiers.status, "Inspectie gepland"));
    const inspected = await edgespark.db
      .select({ c: count() })
      .from(tables.dossiers)
      .where(eq(tables.dossiers.status, "Inspectie uitgevoerd"));
    const finished = await edgespark.db
      .select({ c: count() })
      .from(tables.dossiers)
      .where(eq(tables.dossiers.status, "Energielabel gecertificeerd"));

    // Per inspector: assignments + avg lead time (created -> now or certified)
    const inspectors = await edgespark.db
      .select()
      .from(tables.profiles)
      .where(eq(tables.profiles.role, "inspector"));

    const perf = [] as any[];
    for (const ins of inspectors) {
      const assigned = await edgespark.db
        .select({ c: count() })
        .from(tables.dossierAssignments)
        .where(eq(tables.dossierAssignments.inspectorUserId, ins.userId));
      perf.push({
        inspectorUserId: ins.userId,
        inspectorEmail: ins.email,
        assignedCount: assigned[0]?.c ?? 0,
      });
    }

    return c.json({
      totals: {
        totalRequests: total[0]?.c ?? 0,
        plannedInspections: planned[0]?.c ?? 0,
        performedInspections: inspected[0]?.c ?? 0,
        completedDossiers: finished[0]?.c ?? 0,
      },
      inspectorPerformance: perf,
    });
  });

  return app;
}
