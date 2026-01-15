import { createEdgeSpark } from "@edgespark/client";

// Backend base URL (staging will auto-map to production on publish)
const baseUrl =
  import.meta.env.VITE_EDGESPARK_BASE_URL ??
  "https://staging--83jfhgdvn6raidr7i5lo.youbase.cloud";

export const es = createEdgeSpark({ baseUrl });
