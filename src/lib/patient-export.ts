import * as XLSX from "xlsx";
import type { AnalyticsPatient } from "./patient-data";

export type ExportPatient = AnalyticsPatient & {
  _regioes: string[];
  _suspeitas: string[];
  _diagnosticos: string[];
};

export type ExportExam = {
  id: string;
  patient_id: string;
  tipo: string;
  status: string;
  data: string | null;
  resultado: string | null;
};

export type MainSuspicion = { patient_id: string; diagnosis_id: string };

const statuses: Record<string, string> = {
  aberto: "Aberto",
  fechado: "Fechado",
  sem_seguimento: "Sem seguimento",
};
const outcomes: Record<string, string> = {
  melhora: "Melhora",
  obito: "Óbito",
  eutanasia: "Eutanásia",
  sem_seguimento: "Sem seguimento",
  em_acompanhamento: "Em acompanhamento",
};

function dateLabel(date: string | null) {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  return year && month && day ? `${day}/${month}/${year}` : date;
}

export function exportRows(
  patients: ExportPatient[],
  exams: ExportExam[],
  mainSuspicions: MainSuspicion[],
  names: ReadonlyMap<string, string>,
) {
  const patientById = new Map(patients.map((patient) => [patient.id, patient]));
  const examsByPatient = new Map<string, ExportExam[]>();
  const mainByPatient = new Map<string, string[]>();
  const selectedExams = exams.filter((exam) => patientById.has(exam.patient_id));
  selectedExams.forEach((exam) => {
    examsByPatient.set(exam.patient_id, [...(examsByPatient.get(exam.patient_id) ?? []), exam]);
  });
  mainSuspicions.forEach((item) => {
    mainByPatient.set(item.patient_id, [
      ...(mainByPatient.get(item.patient_id) ?? []),
      item.diagnosis_id,
    ]);
  });
  const categoryNames = (ids: string[]) =>
    Array.from(
      new Set(
        ids.map((id) => {
          const name = names.get(id);
          if (!name)
            throw new Error(
              "Uma categoria não foi carregada. Atualize o painel e tente novamente.",
            );
          return name;
        }),
      ),
    ).join("; ");
  const examStatus = (status: string) => (status === "realizado" ? "Realizado" : "Solicitado");

  const patientRows = patients.map((patient) => ({
    "Código do caso": patient.codigo_publicacao,
    Paciente: patient.paciente,
    Tutor: patient.tutor ?? "",
    Espécie: patient.especie ?? "",
    Raça: patient.raca ?? "",
    Sexo: patient.sexo ?? "",
    "Idade (meses)": patient.idade_meses ?? "",
    "Categorias de suspeita": categoryNames(patient._suspeitas),
    "Suspeitas principais": categoryNames(mainByPatient.get(patient.id) ?? []),
    "Regiões neurológicas": categoryNames(patient._regioes),
    "Neurolocalização (texto original)": patient.neurolocalizacao_texto ?? "",
    "Suspeitas (texto original)": patient.suspeitas_texto ?? "",
    "Status do diagnóstico": statuses[patient.status_diagnostico] ?? patient.status_diagnostico,
    "Diagnóstico fechado?": patient.status_diagnostico === "fechado" ? "Sim" : "Não",
    "Categorias de diagnóstico": categoryNames(patient._diagnosticos),
    "Diagnóstico (texto livre)": patient.diagnostico_texto_livre ?? "",
    Desfecho: patient.desfecho ? (outcomes[patient.desfecho] ?? patient.desfecho) : "",
    "Data de atendimento": dateLabel(patient.data_atendimento),
    "Data de desfecho": dateLabel(patient.data_desfecho),
    "Exames e resultados": (examsByPatient.get(patient.id) ?? [])
      .map((exam) =>
        [exam.tipo, examStatus(exam.status), dateLabel(exam.data), exam.resultado ?? ""]
          .filter(Boolean)
          .join(" · "),
      )
      .join("\n"),
  }));
  const examRows = selectedExams.map((exam) => {
    const patient = patientById.get(exam.patient_id);
    return {
      "Código do caso": patient?.codigo_publicacao ?? "",
      Paciente: patient?.paciente ?? "",
      Tutor: patient?.tutor ?? "",
      "Tipo de exame": exam.tipo,
      "Status do exame": examStatus(exam.status),
      "Data do exame": dateLabel(exam.data),
      Resultado: exam.resultado ?? "",
    };
  });
  return { patientRows, examRows };
}

// SheetJS builds the workbook; its bundled ZIP utility adds print-independent
// presentation features unsupported by the community worksheet writer.
type ZipContainer = {
  FileIndex: { name: string; content: Uint8Array | null }[];
  FullPaths: string[];
};
type ZipLibrary = {
  read: (bytes: Uint8Array, options: { type: "array" }) => ZipContainer;
  write: (
    zip: ZipContainer,
    options: { type: "array"; fileType: "zip"; compression: boolean },
  ) => Uint8Array;
};

const workbookStyles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

export function createPatientWorkbook(
  patients: ExportPatient[],
  exams: ExportExam[],
  mainSuspicions: MainSuspicion[],
  names: ReadonlyMap<string, string>,
) {
  const { patientRows, examRows } = exportRows(patients, exams, mainSuspicions, names);
  if (!patientRows.length) throw new Error("Nenhum paciente para exportar.");
  const workbook = XLSX.utils.book_new();
  for (const [title, rows, widths] of [
    [
      "Pacientes",
      patientRows,
      [18, 24, 30, 16, 22, 14, 16, 32, 32, 36, 44, 44, 24, 22, 40, 50, 24, 22, 22, 64],
    ],
    ["Exames", examRows, [18, 24, 30, 26, 22, 20, 80]],
  ] as const) {
    const header =
      title === "Pacientes"
        ? Object.keys(patientRows[0] ?? {})
        : [
            "Código do caso",
            "Paciente",
            "Tutor",
            "Tipo de exame",
            "Status do exame",
            "Data do exame",
            "Resultado",
          ];
    const sheet = XLSX.utils.json_to_sheet(rows, { header });
    sheet["!cols"] = widths.map((width) => ({ wch: width }));
    sheet["!autofilter"] = { ref: sheet["!ref"] ?? "A1:G1" };
    sheet["!rows"] = [{ hpt: 36 }];
    XLSX.utils.book_append_sheet(workbook, sheet, title);
  }
  const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  const zipLibrary = XLSX.CFB as ZipLibrary;
  const zip = zipLibrary.read(new Uint8Array(bytes), { type: "array" });
  const decode = new TextDecoder();
  const encode = new TextEncoder();
  zip.FileIndex.forEach((entry, index) => {
    const path = zip.FullPaths[index] ?? "";
    if (!entry.content) return;
    if (path.endsWith("xl/styles.xml")) entry.content = encode.encode(workbookStyles);
    if (/xl\/worksheets\/sheet\d+\.xml$/.test(path)) {
      let xml = decode.decode(entry.content);
      xml = xml.replace(
        /<sheetViews>[\s\S]*?<\/sheetViews>/,
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>',
      );
      xml = xml.replace(
        /(<row\b[^>]*\br="1"[^>]*>)([\s\S]*?)(<\/row>)/,
        (_match: string, start: string, cells: string, end: string) =>
          start +
          cells.replace(
            /<c\b([^>]*)>/g,
            (_cell: string, attrs: string) => `<c${attrs.replace(/\s+s="\d+"/, "")} s="1">`,
          ) +
          end,
      );
      entry.content = encode.encode(xml);
    }
  });
  return new Uint8Array(
    zipLibrary.write(zip, { type: "array", fileType: "zip", compression: true }),
  );
}
