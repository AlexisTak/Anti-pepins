#!/bin/bash
# EXECUTE THIS SCRIPT TO DEPLOY THE CORRECTED MIGRATION

set -e

cd "$(dirname "$0")"

echo "════════════════════════════════════════════════════════════════"
echo "  Migration 50000 Deployment Script"
echo "════════════════════════════════════════════════════════════════"
echo ""

# Step 1: Check if Supabase CLI is available
if ! command -v npx &> /dev/null; then
    echo "❌ ERROR: npx/npm not found"
    exit 1
fi

# Step 2: Check if migrations directory exists
if [ ! -d "supabase/migrations" ]; then
    echo "❌ ERROR: supabase/migrations directory not found"
    exit 1
fi

# Step 3: Verify migration file exists
if [ ! -f "supabase/migrations/20260415050000_add_admin_hardening_simple.sql" ]; then
    echo "❌ ERROR: Migration 50000 file not found"
    exit 1
fi

echo "✓ Prerequisites verified"
echo ""

# Step 4: Reset migration if it was partially applied
echo "Step 1: Checking migration status..."
npx supabase migration list 2>/dev/null || echo "⚠ Could not connect to Supabase (may be expected locally)"

echo ""
echo "Step 2: If migration 50000 failed before, resetting it..."
npx supabase migration repair --status reverted 20260415050000 2>/dev/null || echo "⚠ Could not reset (may be already clean)"

echo ""
echo "Step 3: Executing corrected migration..."
echo ""

# Step 5: Execute the migration
npx supabase migration up

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "  ✓ Migration 50000 Deployed Successfully"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo "1. Verify in Supabase Dashboard → SQL Editor"
echo "2. Check tables: chat_sessions, admin_audit_log, chat_messages"
echo "3. Confirm columns were added to admin_audit_log"
echo ""
