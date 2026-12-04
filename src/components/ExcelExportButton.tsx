import { useState } from "react";
import { Download, LoaderCircle, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deliverFile } from "@/lib/download";
import { fetchPatientExportDetails } from "@/lib/patient-export-data";
import type { ExportPatient } from "@/lib/patient-export";

export function ExcelExportButton({
  patients,
  names,
  disabled,
}: {
  patients: ExportPatient[];
  names: ReadonlyMap<string, string>;
  disabled: boolean;
}) {
  const [preparing, setPreparing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [prepared, setPrepared] = useState<{
    blob: Blob;
    patients: ExportPatient[];
    names: ReadonlyMap<string, string>;
  } | null>(null);
  const ready = prepared?.patients === patients && prepared.names === names ? prepared : null;

  async function prepare() {
    setPreparing(true);
    setPrepared(null);
    try {
      const [{ createPatientWorkbook }, details] = await Promise.all([
        import("@/lib/patient-export"),
        fetchPatientExportDetails(patients.map((patient) => patient.id)),
      ]);
      const bytes = createPatientWorkbook(patients, details.exams, details.mainSuspicions, names);
      setPrepared({
        blob: new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        patients,
        names,
      });
    } catch {
      toast.error("Não foi possível preparar a planilha completa. Tente novamente.");
    } finally {
      setPreparing(false);
    }
  }

  async function download() {
    if (!ready) return;
    setDownloading(true);
    try {
      await deliverFile(ready.blob, "pacientes-neurovet.xlsx");
    } catch {
      toast.error("Não foi possível baixar a planilha. Tente novamente.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Button
      className="rounded-full"
      disabled={disabled || !patients.length || preparing || downloading}
      onClick={() => (ready ? void download() : void prepare())}
    >
      {preparing ? (
        <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
      ) : ready ? (
        <Download className="size-4" />
      ) : (
        <FileSpreadsheet className="size-4" />
      )}
      {preparing
        ? "Preparando Excel…"
        : ready
          ? `Baixar Excel (${ready.patients.length})`
          : "Exportar Excel"}
    </Button>
  );
}
