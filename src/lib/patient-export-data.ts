import { supabase } from "@/integrations/supabase/client";
import type { ExportExam, MainSuspicion } from "./patient-export";

export async function readExportPages<T>(
  read: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await read(start, start + 999);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

export async function fetchPatientExportDetails(patientIds: string[]) {
  const exams: ExportExam[] = [];
  const mainSuspicions: MainSuspicion[] = [];
  // Small ID groups keep request URLs bounded; each group is paginated too.
  for (let start = 0; start < patientIds.length; start += 100) {
    const ids = patientIds.slice(start, start + 100);
    const [examRows, suspicionRows] = await Promise.all([
      readExportPages<ExportExam>((from, to) =>
        supabase
          .from("exams")
          .select("id, patient_id, tipo, status, data, resultado")
          .in("patient_id", ids)
          .order("created_at")
          .order("id")
          .range(from, to),
      ),
      readExportPages<MainSuspicion>((from, to) =>
        supabase
          .from("patient_main_suspicions")
          .select("patient_id, diagnosis_id")
          .in("patient_id", ids)
          .order("patient_id")
          .order("diagnosis_id")
          .range(from, to),
      ),
    ]);
    exams.push(...examRows);
    mainSuspicions.push(...suspicionRows);
  }
  return { exams, mainSuspicions };
}
