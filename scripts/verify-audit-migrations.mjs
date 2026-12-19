/** Tests only a fresh, in-memory database. Never reads a database URL. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const packagePath = process.env.AUDIT_PGLITE_MODULE || "@electric-sql/pglite";
const resolve = createRequire(import.meta.url).resolve;
const modulePath = pathToFileURL(resolve(packagePath));
const loaded = await import(modulePath.href);
const PGlite = loaded.PGlite ?? loaded.default?.PGlite;
const migrations = fileURLToPath(new URL("../supabase/migrations/", import.meta.url));
const sql = (name) => fs.readFileSync(path.join(migrations, name), "utf8");

const baseline = [
  "20260415150000_create_analysis_history_complete.sql",
  "20260417000000_create_quiz_system.sql",
  "20260714_scam_entity_reports.sql",
  "20260716120000_create_api_keys.sql",
  "20260716145628_create_api_key_requests.sql",
  "20260717120000_api_key_requests_fk_set_null.sql",
  "20260727000000_analysis_history_input_type_image_rna.sql",
];
const fixes = [
  "20261219002500_analysis_history_uncertain_risk.sql",
  "20261219002600_backend_privilege_hardening.sql",
  "20261219002700_atomic_api_key_quota.sql",
  "20261219002800_quiz_server_only.sql",
];

async function main() {
  const db = new PGlite(); // No persistent data directory.
  const key = "10000000-0000-4000-8000-000000000001";
  const monthKey = "10000000-0000-4000-8000-000000000002";
  const inactiveKey = "10000000-0000-4000-8000-000000000003";
  const dummyMissingKey = "10000000-0000-4000-8000-000000000004";
  const expiredKey = "10000000-0000-4000-8000-000000000005";
  const value = async (statement, args = []) => (await db.query(statement, args)).rows[0].value;
  const reserve = (id) => value("SELECT public.reserve_api_key_quota($1::uuid) AS value", [id]);

  try {
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'SELECT NULL::uuid';
      CREATE TABLE public.profiles (id uuid PRIMARY KEY, email text, full_name text, role text);
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    `);
    // Reuse the two trigger definitions targeted by the migration, not the unrelated DDL.
    const triggers = sql("20260415110903_remote_schema.sql");
    for (const name of ["handle_new_user", "update_scams_updated_at"]) {
      const start = "CREATE OR REPLACE FUNCTION public." + name + "()";
      const index = triggers.indexOf(start);
      const closing = triggers.indexOf("$function$", triggers.indexOf("$function$", index) + 10);
      assert.ok(index >= 0 && closing > index, "missing original trigger " + name);
      await db.exec(triggers.slice(index, closing + "$function$".length) + ";");
    }

    await db.exec(`
      CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
        FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
    `);
    for (const name of baseline) await db.exec(sql(name));
    await db.exec(`
      -- Model Supabase deployments with grants in addition to the RLS policies.
      GRANT SELECT, INSERT, UPDATE ON public.analysis_history TO service_role;
      GRANT INSERT ON public.api_key_requests TO anon, authenticated;
      GRANT SELECT ON public.scam_entity_reports TO anon, authenticated;
      GRANT SELECT, INSERT ON public.quiz_questions, public.quiz_answers, public.quiz_results TO anon, authenticated;
      GRANT SELECT (explanation) ON public.quiz_questions TO authenticated;
      GRANT SELECT (is_correct) ON public.quiz_answers TO PUBLIC;
      GRANT SELECT (score) ON public.quiz_results TO anon;
      INSERT INTO public.analysis_history (id, input_type, input_value, score, risk)
      VALUES ('fixture-old', 'text', 'fixture publique', 0, 'safe');
    `);
    assert.equal(await value("SELECT has_table_privilege('anon', 'public.api_key_requests', 'INSERT') AS value"), true);
    assert.equal(await value("SELECT has_column_privilege('anon', 'public.quiz_answers', 'is_correct', 'SELECT') AS value"), true);
    for (const name of fixes) {
      await db.exec(sql(name));
      console.log("Migration OK:", name);
    }

    for (const role of ["anon", "authenticated"]) {
      assert.equal(await value("SELECT has_table_privilege($1, 'public.api_key_requests', 'INSERT') AS value", [role]), false);
      assert.equal(await value("SELECT has_table_privilege($1, 'public.scam_entity_reports', 'SELECT') AS value", [role]), false);
      for (const table of ["quiz_questions", "quiz_answers", "quiz_results"]) {
        assert.equal(await value("SELECT has_table_privilege($1, $2, 'SELECT') AS value", [role, "public." + table]), false);
        assert.equal(await value("SELECT has_table_privilege($1, $2, 'INSERT') AS value", [role, "public." + table]), false);
        assert.equal(await value("SELECT has_any_column_privilege($1, $2, 'SELECT') AS value", [role, "public." + table]), false);
      }
      for (const fn of ["increment_scam_entity_report(text,text,bigint)", "reserve_api_key_quota(uuid)", "notify_api_key_request()"]) {
        assert.equal(await value("SELECT has_function_privilege($1, $2, 'EXECUTE') AS value", [role, "public." + fn]), false);
      }
    }
    assert.equal(await value("SELECT has_table_privilege('service_role', 'public.api_key_requests', 'INSERT') AS value"), true);
    for (const fn of ["handle_new_user()", "update_scams_updated_at()", "notify_api_key_request()", "increment_scam_entity_report(text,text,bigint)", "reserve_api_key_quota(uuid)"]) {
      assert.deepEqual(await value("SELECT proconfig AS value FROM pg_proc WHERE oid = $1::regprocedure", ["public." + fn]), ["search_path=pg_catalog, pg_temp"]);
    }
    for (const table of ["api_key_requests", "scam_entity_reports", "quiz_questions", "quiz_answers", "quiz_results"]) {
      assert.equal(await value("SELECT relrowsecurity AS value FROM pg_class WHERE oid = $1::regclass", ["public." + table]), true);
      assert.equal(await value("SELECT count(*)::int AS value FROM pg_policies WHERE schemaname = 'public' AND tablename = $1", [table]), 0);
    }
    const testUser = "20000000-0000-4000-8000-000000000001";
    await db.query("INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, 'user@example.com', '{\"full_name\":\"Compte fictif\"}')", [testUser]);
    assert.equal(await value("SELECT full_name AS value FROM public.profiles WHERE id = $1", [testUser]), "Compte fictif");
    console.log("Droits des rôles, RLS, search_path et trigger profil OK");

    await db.exec("SET ROLE service_role");
    await db.exec(`
      INSERT INTO public.analysis_history (id, input_type, input_value, score, risk)
      VALUES ('fixture-uncertain', 'image', '[contenu non conserve]', 0, 'uncertain');
      INSERT INTO public.api_key_requests (organization_name, contact_name, email, website, use_case)
      VALUES ('Fixture', 'Fixture', 'fixture@example.com', 'https://example.com', 'Recette fictive');
    `);
    assert.equal(await value("SELECT risk AS value FROM public.analysis_history WHERE id = 'fixture-uncertain'"), "uncertain");
    assert.equal(await value("SELECT risk AS value FROM public.analysis_history WHERE id = 'fixture-old'"), "safe");
    assert.equal(await value("SELECT public.increment_scam_entity_report('example.com', 'url', 1) AS value"), 1);
    assert.equal(await value("SELECT public.increment_scam_entity_report('example.com', 'url', 1) AS value"), 1);
    assert.equal(await value("SELECT public.increment_scam_entity_report('example.com', 'url', 2) AS value"), 2);
    const categoryId = await value("INSERT INTO public.quiz_categories (name) VALUES ('Fixture') RETURNING id AS value");
    const quizId = await value("INSERT INTO public.quizzes (category_id, title) VALUES ($1, 'Fixture') RETURNING id AS value", [categoryId]);
    const questionId = await value("INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES ($1, 'Question fictive', 'Explication fictive', 1) RETURNING id AS value", [quizId]);
    const answerId = await value("INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES ($1, 'Choix fictif', true, 1) RETURNING id AS value", [questionId]);
    assert.equal(await value("SELECT is_correct AS value FROM public.quiz_answers WHERE id = $1", [answerId]), true);
    assert.equal(await value("INSERT INTO public.quiz_results (quiz_id, score, total_questions, correct_answers) VALUES ($1, 100, 1, 1) RETURNING score AS value", [quizId]), 100);
    console.log("Historique, formulaire SDK, compteur de signalements et quiz serveur OK");

    for (const [id, daily, monthly, active] of [[key, 2, 4, true], [monthKey, 4, 1, true], [inactiveKey, 2, 2, false], [expiredKey, 2, 2, true]]) {
      await db.query(
        "INSERT INTO public.api_keys (id, name, key_hash, key_prefix, quota_daily, quota_monthly, is_active, expires_at) VALUES ($1,'Fixture',CAST($1::uuid AS text),'fixture',$2,$3,$4,$5)",
        [id, daily, monthly, active, id === expiredKey ? "2000-01-01T00:00:00Z" : null],
      );
    }
    assert.equal(await reserve(key), "reserved");
    assert.equal(await reserve(key), "reserved");
    assert.equal(await reserve(key), "daily_exceeded");
    assert.equal(await reserve(monthKey), "reserved");
    assert.equal(await reserve(monthKey), "monthly_exceeded");
    for (const id of [inactiveKey, expiredKey, dummyMissingKey]) assert.equal(await reserve(id), "unavailable_key");
    for (const table of ["api_key_usage_daily", "api_key_usage_monthly"]) {
      assert.equal(await value("SELECT request_count AS value FROM public." + table + " WHERE api_key_id = $1", [key]), 2);
      assert.equal(await value("SELECT request_count AS value FROM public." + table + " WHERE api_key_id = $1", [monthKey]), 1);
    }
    console.log("Quotas journaliers/mensuels et refus sans consommation OK (séquentiel)");
  } finally {
    await db.close();
  }
}

/** Diagnostic de bootstrap, séparé de la recette ciblée et sans base persistante. */
async function createHistoricalDb() {
  const { pgcrypto } = await import(new URL("./contrib/pgcrypto.js", modulePath));
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb, last_sign_in_at timestamptz);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS 'SELECT ''{}''::jsonb';
      GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
    `);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

const affectedMigration = "20260415110903_remote_schema.sql";
const reportStatusMigration = "20261219002900_allow_admin_report_statuses.sql";
const profilePrivilegeMigration = "20261219003000_profiles_and_maintenance_rpc_privileges.sql";
const staffFixture = "21000000-0000-4000-8000-000000000001";
const memberFixture = "21000000-0000-4000-8000-000000000002";
const legacyReportStatuses = ["nouveau", "en cours", "traité", "archivé"];
const addedReportStatuses = ["confirmed", "replied"];
const legacyAuditColumns = ["admin_id", "message_id", "session_id", "user_agent"];

function migrationForComparison(name, candidate) {
  let statement = sql(name);
  if (name !== affectedMigration) return statement;
  // Dans la matrice seulement : comparer le SQL avant/après les quatre clauses.
  // Le mode --historique rejoue le fichier de travail à l'identique.
  const representations = new Set();
  for (const column of legacyAuditColumns) {
    const before = `alter table "public"."admin_audit_log" drop column "${column}";`;
    const after = `alter table "public"."admin_audit_log" drop column if exists "${column}";`;
    const oldCount = statement.split(before).length - 1;
    const newCount = statement.split(after).length - 1;
    assert.equal(oldCount + newCount, 1, `Instruction attendue : ${column}`);
    representations.add(oldCount === 1 ? "original" : "candidat");
    statement = statement.replace(oldCount === 1 ? before : after, candidate ? after : before);
  }
  assert.equal(representations.size, 1, "Application partielle du diff des quatre clauses");
  return statement;
}

async function snapshot(db) {
  const queries = {
    tables: `
      SELECT c.relname, c.relkind, c.relrowsecurity, c.relforcerowsecurity, c.relacl::text
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm')
      ORDER BY c.relname
    `,
    columns: `
      SELECT table_name, ordinal_position, column_name, udt_name, is_nullable, column_default
      FROM information_schema.columns WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position
    `,
    constraints: `
      SELECT c.relname, p.conname, pg_get_constraintdef(p.oid) AS definition
      FROM pg_constraint p JOIN pg_class c ON c.oid = p.conrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' ORDER BY c.relname, p.conname
    `,
    indexes: `
      SELECT tablename, indexname, indexdef FROM pg_indexes
      WHERE schemaname = 'public' ORDER BY tablename, indexname
    `,
    policies: `
      SELECT tablename, policyname, permissive, roles, cmd, qual, with_check
      FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename, policyname
    `,
    functions: `
      SELECT p.oid::regprocedure::text AS signature, p.proconfig, p.proacl::text,
        pg_get_functiondef(p.oid) AS definition
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.prokind IN ('f', 'p')
      ORDER BY signature
    `,
  };
  return Object.fromEntries(await Promise.all(
    Object.entries(queries).map(async ([name, query]) => [name, (await db.query(query)).rows]),
  ));
}

async function seedLegacyReports(db) {
  // The fake role grants reproduce the server data path on this in-memory database.
  await db.exec("GRANT SELECT, INSERT, UPDATE ON public.reports TO service_role");
  await db.exec("SET ROLE service_role");
  try {
    for (const status of legacyReportStatuses) {
      await db.query(
        "INSERT INTO public.reports (scam_type, incident_date, description, status) VALUES ('other', '2026-01-01', 'Signalement fictif pour exercice', $1)",
        [status],
      );
    }
  } finally {
    await db.exec("RESET ROLE");
  }
}

async function verifyReportStatuses(db) {
  await db.exec("SET ROLE service_role");
  try {
    const rows = (await db.query("SELECT id, status FROM public.reports ORDER BY id")).rows;
    assert.deepEqual(rows.map(({ status }) => status), legacyReportStatuses);
    for (const [index, status] of addedReportStatuses.entries()) {
      const fixtureId = rows[index].id;
      await db.query("UPDATE public.reports SET status = $1 WHERE id = $2", [status, fixtureId]);
      const updated = (await db.query("SELECT status FROM public.reports WHERE id = $1", [fixtureId])).rows[0];
      assert.equal(updated.status, status);
    }
    await assert.rejects(
      () => db.query("UPDATE public.reports SET status = $1 WHERE id = $2", ["inconnu", rows[0].id]),
      { code: "23514" },
    );
    console.log("Signalements : quatre états historiques conservés, confirmed et replied inscrits et relus, état inconnu refusé.");
  } finally {
    await db.exec("RESET ROLE");
  }
}

async function seedProfilePrivileges(db) {
  // Grants fictifs pour représenter l'accès Direct API par défaut possible.
  await db.exec(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon, authenticated;
    GRANT UPDATE (role) ON public.profiles TO authenticated;
    GRANT SELECT ON public.api_keys, public.api_key_usage_daily, public.api_key_usage_monthly TO authenticated;
    GRANT SELECT (key_hash) ON public.api_keys TO PUBLIC;
  `);
  await db.query("INSERT INTO auth.users (id, email) VALUES ($1, 'staff@example.com'), ($2, 'member@example.com')",
    [staffFixture, memberFixture]);
  // Affectation de recette par le propriétaire, comme un parcours d'administration légitime.
  await db.query("UPDATE public.profiles SET role = 'admin' WHERE id = $1", [staffFixture]);
  const { rows } = await db.query(`
    SELECT
      has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE') AS role_grant,
      has_function_privilege('anon', 'public.clean_expired_abuse_logs()', 'EXECUTE') AS maintenance_grant
  `);
  assert.deepEqual(rows, [{ role_grant: true, maintenance_grant: true }]);
}

async function verifyProfilePrivileges(db) {
  const values = async (statement, args = []) => (await db.query(statement, args)).rows[0].value;
  for (const role of ["anon", "authenticated"]) {
    for (const privilege of ["INSERT", "UPDATE", "DELETE", "TRUNCATE"]) {
      assert.equal(await values("SELECT has_table_privilege($1, 'public.profiles', $2) AS value", [role, privilege]), false);
    }
    assert.equal(await values("SELECT has_column_privilege($1, 'public.profiles', 'role', 'UPDATE') AS value", [role]), false);
    for (const table of ["api_keys", "api_key_usage_daily", "api_key_usage_monthly"]) {
      assert.equal(await values("SELECT has_any_column_privilege($1, $2, 'SELECT') AS value", [role, "public." + table]), false);
    }
    for (const fn of ["clean_expired_contacts()", "clean_expired_abuse_logs()", "clean_expired_audit_logs()", "hash_ip(text)"]) {
      assert.equal(await values("SELECT has_function_privilege($1, $2, 'EXECUTE') AS value", [role, "public." + fn]), false);
      assert.equal(await values("SELECT has_function_privilege('service_role', $1, 'EXECUTE') AS value", ["public." + fn]), true);
    }
  }
  assert.equal(await values("SELECT has_table_privilege('anon', 'public.profiles', 'SELECT') AS value"), false);
  assert.equal(await values("SELECT has_column_privilege('service_role', 'public.profiles', 'role', 'UPDATE') AS value"), true);
  assert.equal(await values("SELECT has_function_privilege('anon', 'public.is_admin()', 'EXECUTE') AS value"), false);
  assert.equal(await values("SELECT has_function_privilege('authenticated', 'public.is_admin()', 'EXECUTE') AS value"), true);
  assert.deepEqual((await db.query(`
    SELECT policyname, cmd FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
    ORDER BY policyname
  `)).rows, [{ policyname: "profiles_select_self_or_admin", cmd: "SELECT" }]);

  for (const [id, role, visible] of [[memberFixture, "user", 1], [staffFixture, "admin", 2]]) {
    await db.exec("SET ROLE authenticated");
    try {
      await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id]);
      assert.equal(await values("SELECT role AS value FROM public.profiles WHERE id = $1", [id]), role);
      assert.equal(await values("SELECT count(*)::int AS value FROM public.profiles"), visible);
    } finally {
      await db.exec("RESET ROLE; RESET request.jwt.claim.sub");
    }
  }
  // Vérifie la synchro Auth légitime sans toucher à la valeur de rôle.
  await db.query("UPDATE auth.users SET email = 'staff-updated@example.com' WHERE id = $1", [staffFixture]);
  assert.deepEqual((await db.query("SELECT email, role FROM public.profiles WHERE id = $1", [staffFixture])).rows,
    [{ email: "staff-updated@example.com", role: "admin" }]);
  console.log("Profils et RPC : droits déclarés vérifiés, lectures membre/admin et synchro Auth OK. Aucune purge exécutée.");
}

async function replayHistory({ candidate = false, legacy = false } = {}) {
  const db = await createHistoricalDb();
  const checkpoints = {};
  const runReportChecks = !candidate && !legacy;
  try {
    // Ces scripts historiques non numérotés ne font pas partie de cette chaîne.
    const files = fs.readdirSync(migrations)
      .filter((file) => /^\d+_.*\.sql$/.test(file))
      .sort();
    for (const name of files) {
      if (candidate || legacy) {
        if (name === affectedMigration && legacy) {
          await db.exec(`
            ALTER TABLE public.admin_audit_log ADD COLUMN admin_id uuid,
              ADD COLUMN message_id uuid, ADD COLUMN session_id uuid, ADD COLUMN user_agent text;
            CREATE INDEX idx_admin_audit_log_admin_id ON public.admin_audit_log (admin_id);
            CREATE INDEX idx_admin_audit_log_session_id ON public.admin_audit_log (session_id);
          `);
        }
        if (name === affectedMigration) {
          await db.exec(`INSERT INTO public.admin_audit_log (action, target)
            VALUES ('fixture-audit', 'cible fictive')`);
        }
      }
      if (runReportChecks && name === reportStatusMigration) await seedLegacyReports(db);
      if (runReportChecks && name === profilePrivilegeMigration) await seedProfilePrivileges(db);
      try {
        await db.exec(candidate || legacy ? migrationForComparison(name, candidate) : sql(name));
      } catch (error) {
        throw new Error(`Rejeu arrêté à ${name} : ${error.message}`, { cause: error });
      }
      if (!candidate && !legacy) console.log("Rejeu OK:", name);
      if (runReportChecks && name === reportStatusMigration) await verifyReportStatuses(db);
      if (runReportChecks && name === profilePrivilegeMigration) await verifyProfilePrivileges(db);
      if ((candidate || legacy) && name === affectedMigration) {
        const { rows } = await db.query("SELECT action, target FROM public.admin_audit_log");
        assert.deepEqual(rows, [{ action: "fixture-audit", target: "cible fictive" }]);
        checkpoints.afterRemoteSchema = await snapshot(db);
      }
    }
    if (candidate || legacy) {
      checkpoints.final = await snapshot(db);
      console.log(`Rejeu OK : ${files.length} migrations (${candidate ? "candidat" : "original"}, fixture ${legacy ? "legacy" : "vierge"})`);
    }
    return checkpoints;
  } finally {
    await db.close();
  }
}

async function verifyHistoricalCandidate() {
  const originalLegacy = await replayHistory({ legacy: true });
  const candidateLegacy = await replayHistory({ legacy: true, candidate: true });
  const candidateEmpty = await replayHistory({ candidate: true });
  // Un ancien projet déjà convergé et une base vierge doivent arriver au même schéma.
  assert.deepEqual(candidateLegacy, originalLegacy);
  assert.deepEqual(candidateEmpty, originalLegacy);
  console.log("Schémas comparés : mêmes colonnes, droits, contraintes, index, politiques et fonctions après la migration ciblée et en fin de chaîne.");
}

let run = main;
if (process.argv.includes("--historique")) run = replayHistory;
if (process.argv.includes("--candidat-colonnes-legacy")) run = verifyHistoricalCandidate;
run().catch((error) => { console.error(error.message); process.exitCode = 1; });
