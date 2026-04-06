import { createUploadthing, type FileRouter } from "uploadthing/next";
import { inngest } from "@/lib/inngest";

const f = createUploadthing();

export const ourFileRouter = {
  knowledgeUploader: f({
    pdf: { maxFileSize: "32MB", maxFileCount: 10 },
    image: { maxFileSize: "16MB", maxFileCount: 10 },
    "application/msword": { maxFileSize: "16MB", maxFileCount: 5 },
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
      maxFileSize: "16MB",
      maxFileCount: 5,
    },
    text: { maxFileSize: "4MB", maxFileCount: 10 },
    video: { maxFileSize: "256MB", maxFileCount: 2 },
    audio: { maxFileSize: "64MB", maxFileCount: 5 },
  })
    .middleware(async () => {
      return {};
    })
    .onUploadComplete(async ({ file }) => {
      await inngest.send({
        name: "upload/file.completed",
        data: {
          files: [
            {
              key: file.key,
              name: file.name,
              url: file.ufsUrl,
              size: file.size,
              type: file.type,
            },
          ],
        },
      });
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
