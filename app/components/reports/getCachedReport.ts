import { cache } from "react";
import { getFullReport } from "@/app/reports/[id]/actions";

export const getCachedReport = cache(getFullReport);
