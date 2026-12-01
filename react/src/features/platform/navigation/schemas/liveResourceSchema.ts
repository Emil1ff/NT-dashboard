import * as z from 'zod';

export const liveResourceSchema = z.object({
  name: z.string().trim().min(1),
  shortname: z.string(),
  phonecode: z.string(),
  country_id: z.string(),
  state_id: z.string(),
  desc: z.string(),
  status: z.string()
});

export type LiveResourceValues = z.infer<typeof liveResourceSchema>;

export const emptyLiveResource: LiveResourceValues = {
  name: '', shortname: '', phonecode: '', country_id: '', state_id: '', desc: '', status: 'active'
};
