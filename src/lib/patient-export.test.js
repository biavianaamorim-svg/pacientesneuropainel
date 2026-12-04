import { describe, expect, test } from "bun:test";
import * as XLSX from "xlsx";
import { createPatientWorkbook, exportRows } from "./patient-export.ts";

const patient = {
  id: "p1",
  codigo_publicacao: "CASO-0001",
  paciente: "Téo",
  tutor: "Márcia",
  especie: "Canina",
  raca: "Poodle",
  sexo: "Macho",
  idade_meses: 24,
  status_diagnostico: "fechado",
  desfecho: "melhora",
  data_atendimento: "2026-12-04",
  data_desfecho: null,
  diagnostico_texto_livre: "=Não é fórmula",
  suspeitas_texto: "Encefalite",
  neurolocalizacao_texto: "Córtex",
  _regioes: ["r1", "r2"],
  _suspeitas: ["s1"],
  _diagnosticos: ["d1"],
};
const names = new Map([
  ["r1", "Cerebelo"],
  ["r2", "Prosencéfalo"],
  ["s1", "Inflamatório/infeccioso"],
  ["d1", "Encefalite"],
]);
const exams = [
  {
    id: "e1",
    patient_id: "p1",
    tipo: "RM",
    status: "realizado",
    data: "2026-12-04",
    resultado: "Lesão no encéfalo",
  },
  { id: "e2", patient_id: "p1", tipo: "LCR", status: "solicitado", data: null, resultado: null },
  {
    id: "e3",
    patient_id: "outside",
    tipo: "TC",
    status: "realizado",
    data: null,
    resultado: "Não exportar",
  },
];

describe("exportação Excel dos pacientes", () => {
  test("mantém uma linha por paciente e todos os exames selecionados", () => {
    const { patientRows, examRows } = exportRows(
      [patient],
      exams,
      [{ patient_id: "p1", diagnosis_id: "d1" }],
      names,
    );
    expect(patientRows).toHaveLength(1);
    expect(examRows).toHaveLength(2);
    expect(examRows.map((row) => row["Código do caso"])).toEqual(["CASO-0001", "CASO-0001"]);
    expect(patientRows[0]?.["Suspeitas principais"]).toBe("Encefalite");
    expect(patientRows[0]?.["Regiões neurológicas"]).toBe("Cerebelo; Prosencéfalo");
    expect(patientRows[0]?.["Exames e resultados"]).toContain("Lesão no encéfalo");
  });
  for (const [status, closed] of [
    ["fechado", "Sim"],
    ["aberto", "Não"],
    ["sem_seguimento", "Não"],
  ]) {
    test(`exporta fechamento pelo status salvo: ${status}`, () => {
      if (!status) throw new Error("Status ausente");
      const { patientRows } = exportRows(
        [{ ...patient, status_diagnostico: status }],
        [],
        [],
        names,
      );
      expect(patientRows[0]?.["Diagnóstico fechado?"]).toBe(closed);
    });
  }
  test("mantém números, acentos, textos como texto e uma aba de exames vazia", () => {
    const bytes = createPatientWorkbook([{ ...patient, tutor: null }], [], [], names);
    const workbook = XLSX.read(bytes, { type: "array", cellStyles: true });
    expect(workbook.SheetNames).toEqual(["Pacientes", "Exames"]);
    const sheet = workbook.Sheets["Pacientes"];
    expect(sheet?.["B2"]?.v).toBe("Téo");
    expect(sheet?.["C2"]?.v).toBe("");
    expect(sheet?.["G2"]?.v).toBe(24);
    expect(sheet?.["P2"]?.v).toBe("=Não é fórmula");
    expect(sheet?.["P2"]?.f).toBeUndefined();
    expect(workbook.Sheets["Exames"]?.["G1"]?.v).toBe("Resultado");
  });
  test("exporta mais de 1.000 pacientes sem truncar", () => {
    const patients = Array.from({ length: 2117 }, (_, index) => ({
      ...patient,
      id: `p${index}`,
      codigo_publicacao: `CASO-${index}`,
    }));
    const workbook = XLSX.read(createPatientWorkbook(patients, [], [], names), { type: "array" });
    const sheet = workbook.Sheets["Pacientes"];
    if (!sheet) throw new Error("Aba ausente");
    expect(XLSX.utils.sheet_to_json(sheet)).toHaveLength(2117);
  });
  test("não entrega exportação incompleta quando falta o nome de uma categoria", () => {
    expect(() => createPatientWorkbook([patient], [], [], new Map())).toThrow();
  });
});
