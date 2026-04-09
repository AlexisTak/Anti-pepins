import { defineType, defineField } from 'sanity';

// 🚨 Alerte arnaque
export const alerteArnaqueSchema = defineType({
  name: 'alerteArnaque',
  title: '🚨 Alerte arnaque',
  type: 'object',
  fields: [
    defineField({
      name: 'titre',
      title: 'Titre de l\'alerte',
      type: 'string',
      description: 'Ex : Faux SMS de livraison Colissimo',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'contenu',
      title: 'Description de l\'arnaque',
      type: 'text',
      rows: 4,
      description: 'Décrivez l\'arnaque en détail pour que les lecteurs la reconnaissent.',
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: 'titre', subtitle: 'contenu' },
    prepare({ title, subtitle }: { title: string; subtitle: string }) {
      return { title: `🚨 ${title}`, subtitle };
    },
  },
});

// 🛡️ Comment se protéger
export const commentSeProtegerSchema = defineType({
  name: 'commentSeProteger',
  title: '🛡️ Comment se protéger',
  type: 'object',
  fields: [
    defineField({
      name: 'titre',
      title: 'Titre du bloc',
      type: 'string',
      description: 'Ex : Vérifiez toujours l\'expéditeur',
    }),
    defineField({
      name: 'contenu',
      title: 'Introduction (optionnelle)',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'etapes',
      title: 'Étapes de protection',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'Listez les étapes à suivre pour se protéger.',
    }),
  ],
  preview: {
    select: { title: 'titre' },
    prepare({ title }: { title: string }) {
      return { title: `🛡️ ${title ?? 'Comment se protéger'}` };
    },
  },
});

// 💡 Conseil
export const conseilSchema = defineType({
  name: 'conseil',
  title: '💡 Conseil',
  type: 'object',
  fields: [
    defineField({
      name: 'titre',
      title: 'Titre du conseil',
      type: 'string',
      description: 'Ex : Utilisez un gestionnaire de mots de passe',
    }),
    defineField({
      name: 'contenu',
      title: 'Contenu du conseil',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: 'titre', subtitle: 'contenu' },
    prepare({ title, subtitle }: { title: string; subtitle: string }) {
      return { title: `💡 ${title}`, subtitle };
    },
  },
});

// ─── Export all ───────────────────────────────────────────────────────────────
export const customBlockSchemas = [
  alerteArnaqueSchema,
  commentSeProtegerSchema,
  conseilSchema,
];