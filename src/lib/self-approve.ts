import { toast } from "sonner";

import { errorMessage } from "@/lib/utils";

/**
 * Submit a saved staff request straight through. If the push is refused or
 * fails, the row is still pending, so the approvers are pinged and it waits in
 * /approvals. The on/off switch is AUTO_APPROVE_REQUESTS on the server.
 */
export async function selfApprove(
  approve: () => Promise<{ warning?: string } | unknown>,
  approved: string,
  notifyApprovers: () => Promise<unknown>,
): Promise<void> {
  try {
    const res = (await approve()) as { warning?: string } | null;
    if (res?.warning) toast.warning(res.warning);
    else toast.success(approved);
  } catch (e) {
    toast.warning(`Saved, but it needs an admin to approve it: ${errorMessage(e)}`);
    void notifyApprovers().catch(() => {});
  }
}
