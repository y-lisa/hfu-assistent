import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest";
import { embedUpload } from "@/inngest/functions/embed-upload";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [embedUpload],
});
