import type { PortraitJob } from "./schema";

export function queuePortraitJob(input: {
  pet_id: string;
  owner_id: string;
  source_image_url: string | null;
}): PortraitJob {
  return {
    job_id: `prt_${Math.random().toString(36).slice(2, 10)}`,
    pet_id: input.pet_id,
    owner_id: input.owner_id,
    status: "queued",
    source_image_url: input.source_image_url,
    result_url: null,
    created_at: new Date().toISOString(),
  };
}

// 无 GPU 时回退默认图库 URL
export function completePortraitJob(job: PortraitJob): PortraitJob {
  return {
    ...job,
    status: "done",
    result_url: `https://cdn.micropet.local/default/${job.pet_id}.png`,
  };
}