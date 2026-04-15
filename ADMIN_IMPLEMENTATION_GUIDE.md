# Implémentation des Recommandations Admin Audit

Ce fichier documente les changements de code nécessaires pour implémenter les recommandations du rapport `SECURITY_CHAT_ADMIN_AUDIT.md`.

## 1. Rate Limiting sur POST /api/admin/chat/session/[sessionId]/reply

**Changement** : Ajouter un rate limit de 10 req/60s par admin

**Fichier** : `app/api/admin/chat/session/[sessionId]/reply/route.ts`

```typescript
// Avant la validation, ajouter:
const adminId = adminContext.id;
const rl = await checkRateLimit(`admin-reply:${adminId}`, { max: 10, windowMs: 60_000 });
if (!rl.allowed) {
  return json({ error: 'Trop de réponses. Veuillez attendre.' }, 429);
}
```

---

## 2. Pagination sur GET /api/admin/chat/sessions

**Changement** : Limiter la liste à 50 sessions par défaut avec curseur pagination

**Fichier** : `app/api/admin/chat/sessions/route.ts`

```typescript
export async function GET(request: NextRequest): Promise<NextResponse> {
  // ... vérification adminContext ...
  
  // Extraire les paramètres pagination
  const limit = Math.min(parseInt(request.nextUrl.searchParams.get('limit') ?? '50'), 100);
  const cursor = request.nextUrl.searchParams.get('cursor'); // session_id du dernier résultat

  const supabase = createServerSupabaseClient();
  
  let query = supabase
    .from('chat_sessions')
    .select('session_id, created_at, last_activity_at, expires_at', { count: 'exact' })
    .order('last_activity_at', { ascending: false })
    .limit(limit + 1); // +1 pour détecter s'il y a une page suivante

  // Appliquer le curseur si fourni
  if (cursor) {
    // Chercher la session cursor et paginer à partir de là
    // (en production, considérer keyset pagination au lieu offset)
    query = query.lt('last_activity_at', cursor);
  }

  const { data, error, count } = await query;

  if (error) {
    return json({ error: 'Erreur lors du chargement.' }, 500);
  }

  // Détecter s'il y a une page suivante
  const hasMore = (data?.length ?? 0) > limit;
  const sessions = (data ?? []).slice(0, limit);
  const nextCursor = hasMore ? sessions[sessions.length - 1]?.last_activity_at : null;

  return json({
    sessions: sessions.map(s => ({
      sessionId: s.session_id,
      createdAt: s.created_at,
      lastActivityAt: s.last_activity_at,
      expiresAt: s.expires_at,
    })),
    pagination: {
      hasMore,
      nextCursor,
      total: count,
    },
  }, 200);
}
```

---

## 3. Soft-Delete au lieu de Suppression Totale

**Changement** : Marquer les messages comme supprimés au lieu de les effacer

**Fichier** : `app/api/admin/chat/messages/route.ts`

```typescript
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  const adminContext = await getAdminRequestContext();
  if (!adminContext) {
    return json({ error: 'Non autorisé.' }, 401);
  }

  try {
    const supabase = createServerSupabaseClient();

    // Au lieu de DELETE, faire un UPDATE avec deleted_at + deleted_by
    const { error } = await supabase
      .from('chat_messages')
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: adminContext.id,
      })
      .eq('deleted_at', null); // Ne re-tracer que les non-supprimés

    if (error) {
      console.error('[AdminDeleteMessages] Supabase error:', error);
      return json({ error: 'Erreur lors de la suppression.' }, 500);
    }

    // Journaliser dans admin_audit_log
    await logAdminAction({
      admin_id: adminContext.id,
      action: 'delete_all',
      ip_address: getClientIp(request),
      user_agent: request.headers.get('user-agent') ?? undefined,
      details: { timestamp: new Date().toISOString() },
    });

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[AdminDeleteMessages] Unexpected error:', err);
    return json({ error: 'Erreur interne.' }, 500);
  }
}
```

---

## 4. Implémenter la Journalisation d'Audit

**Fonction Utilitaire** : `lib/admin-audit.ts`

```typescript
import { createServerSupabaseClient } from './supabase/server';

export interface LogAdminActionParams {
  admin_id: string;
  action: 'reply' | 'delete_all' | 'view_session' | 'view_sessions';
  session_id?: string;
  message_id?: string;
  target_user_id?: string;
  ip_address?: string;
  user_agent?: string;
  details?: Record<string, any>;
}

export async function logAdminAction(params: LogAdminActionParams): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('admin_audit_log')
      .insert({
        admin_id: params.admin_id,
        action: params.action,
        session_id: params.session_id ?? null,
        message_id: params.message_id ?? null,
        target_user_id: params.target_user_id ?? null,
        ip_address: params.ip_address ? 
          (params.ip_address as unknown as any) : null,
        user_agent: params.user_agent ?? null,
        details: params.details ?? null,
      });

    if (error) {
      console.error('[AdminAudit] Failed to log action:', error);
      // Ne pas lever d'erreur : l'audit est un bonus, pas critique
    }
  } catch (err) {
    console.error('[AdminAudit] Unexpected error:', err);
  }
}
```

---

## 5. Tracking des Modifications de Messages

**Changement** : Quand un admin édite son message, incrémenter l'edit_count

**Fichier** : Nouvelle route (à créer)

```
app/api/admin/chat/message/[messageId]/edit/route.ts
```

```typescript
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
): Promise<NextResponse> {
  const adminContext = await getAdminRequestContext();
  if (!adminContext) {
    return json({ error: 'Non autorisé.' }, 401);
  }

  const { messageId } = await params;
  
  // Valider UUID
  if (!UUID_RE.test(messageId)) {
    return json({ error: 'Identifiant invalide.' }, 400);
  }

  try {
    const body: unknown = await request.json();
    if (typeof body !== 'object' || body === null || typeof (body as Record<string, unknown>).text !== 'string') {
      return json({ error: 'Body invalide.' }, 400);
    }

    const { text } = body as { text: string };
    
    // Valider le texte
    const validation = messageTextSchema.safeParse(text);
    if (!validation.success) {
      return json({ error: validation.error.message }, 422);
    }

    const supabase = createServerSupabaseClient();

    // Récupérer le message actuel
    const { data: message, error: selectError } = await supabase
      .from('chat_messages')
      .select('id, session_id, edited_at, edit_count, sender')
      .eq('id', messageId)
      .eq('sender', SENDER_ROLE.ADMIN)
      .single();

    if (selectError || !message) {
      return json({ error: 'Message non trouvé.' }, 404);
    }

    // Protéger contre l'édition multiple (max 5 éditions)
    if ((message.edit_count ?? 0) >= 5) {
      return json({ error: 'Nombre maximum d\'éditions atteint.' }, 403);
    }

    // Mettre à jour le message
    const { error: updateError } = await supabase
      .from('chat_messages')
      .update({
        text: validation.data,
        edited_at: new Date().toISOString(),
        edited_by: adminContext.id,
        edit_count: (message.edit_count ?? 0) + 1,
      })
      .eq('id', messageId);

    if (updateError) {
      console.error('[AdminEditMessage] Supabase error:', updateError);
      return json({ error: 'Erreur lors de la modification.' }, 500);
    }

    // Journaliser
    await logAdminAction({
      admin_id: adminContext.id,
      action: 'reply',
      message_id: messageId,
      session_id: message.session_id,
      ip_address: getClientIp(request),
      user_agent: request.headers.get('user-agent') ?? undefined,
      details: {
        event: 'message_edited',
        edit_count: (message.edit_count ?? 0) + 1,
      },
    });

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[AdminEditMessage] Unexpected error:', err);
    return json({ error: 'Erreur interne.' }, 500);
  }
}
```

---

## 6. Considérer le Chiffrement App-Level (Futur)

**Non implémenté maintenant**, mais placer dans la roadmap :
- Chiffrer les messages avec AES-256-GCM
- Clés par session stockées de manière sécurisée
- Coûts : complexité, latence de décryption, gestion des clés

---

## Checklist d'Implémentation

- [ ] Ajouter les migrations SQL (`20260415_add_chat_sessions_secret.sql` et `20260415_add_admin_hardening.sql`)
- [ ] Implémenter rate limiting sur admin reply POST
- [ ] Implémenter pagination sur admin sessions GET
- [ ] Changer DELETE en soft-delete (UPDATE avec deleted_at)
- [ ] Ajouter logging d'audit via `logAdminAction()`
- [ ] Créer nouvelle route PATCH pour édition admin messages
- [ ] Tester les limites : 5 éditions max, 10 req/min, pagination 50 par défaut
- [ ] Documenter les endpoints admin pour les volontaires
- [ ] Former les admins aux requêtes d'audit SQL
