import { z } from 'zod';

const PollOptionSchema = z.object({
  title: z.string(),
  description: z.string().optional()
});

const PollMetadataSchema = z.object({
  owner: z.string(),
  createdAt: z.string(),
  closedAt: z.string().optional(),
  archivedAt: z.string().optional()
});

export const PollSchema = z.object({
  id: z.string(),
  title: z.string(),
  dotsPerVoter: z.number(),
  _status: z.enum(['creating', 'active', 'closed', 'archived']),
  _metadata: PollMetadataSchema,
  options: z.array(PollOptionSchema)
});

const VoteMetadataSchema = z.object({
  userAgent: z.string().optional(),
  createdAt: z.string().optional()
});

export const VoteSchema = z.object({
  votes: z.record(z.string(), z.number().int().min(1)),
  _metadata: VoteMetadataSchema.optional()
});

export type PollOption = z.infer<typeof PollOptionSchema>;
export type PollMetadata = z.infer<typeof PollMetadataSchema>;
export type Poll = z.infer<typeof PollSchema>;
export type Vote = z.infer<typeof VoteSchema>;
