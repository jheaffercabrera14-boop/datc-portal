"use client";
import { Document, Page, Text, View, StyleSheet, PDFDownloadLink } from "@react-pdf/renderer";

export type CorData = {
  student: { name: string; idNumber: string; program: string | null };
  term: string;
  subsidized: boolean;
  lines: { code: string; title: string; units: number; days: string; time: string; room: string }[];
};

const s = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#181D18", backgroundColor: "#FAF9F6" },
  head: { backgroundColor: "#386641", color: "#F2E8CF", padding: 12, marginBottom: 12 },
  h1: { fontSize: 14 }, row: { flexDirection: "row", borderBottom: "1 solid #d8d8c8", paddingVertical: 4 },
  c: { flex: 1 }, c2: { flex: 3 }, bold: { fontFamily: "Helvetica-Bold" },
  badge: { marginTop: 12, padding: 8, backgroundColor: "#F2E8CF", color: "#386641" },
});

function CorDocument({ d }: { d: CorData }) {
  const units = d.lines.reduce((n, l) => n + l.units, 0);
  return (
    <Document title={`COR ${d.student.idNumber}`}>
      <Page size="A4" style={s.page}>
        <View style={s.head}><Text style={s.h1}>Doña Amparo Training Center Inc.</Text><Text>Certificate of Registration · {d.term}</Text></View>
        <Text>Name: {d.student.name}</Text><Text>ID No.: {d.student.idNumber}</Text>
        <View style={{ height: 10 }} />
        <View style={[s.row, s.bold]}><Text style={s.c}>Code</Text><Text style={s.c2}>Subject</Text><Text style={s.c}>Units</Text><Text style={s.c}>Days</Text><Text style={s.c}>Time</Text><Text style={s.c}>Room</Text></View>
        {d.lines.map((l) => (
          <View key={l.code} style={s.row}><Text style={s.c}>{l.code}</Text><Text style={s.c2}>{l.title}</Text><Text style={s.c}>{l.units}</Text><Text style={s.c}>{l.days}</Text><Text style={s.c}>{l.time}</Text><Text style={s.c}>{l.room}</Text></View>
        ))}
        <Text style={{ marginTop: 8 }}>Total units: {units}</Text>
        <Text style={s.badge}>{d.subsidized ? `Funding: 100% government subsidy — ${d.student.program}. Tuition payable: PHP 0.00.` : "Funding: self-paid."}</Text>
      </Page>
    </Document>
  );
}

export default function CorDownload({ data }: { data: CorData }) {
  return (
    <PDFDownloadLink document={<CorDocument d={data} />} fileName={`COR-${data.student.idNumber}.pdf`}
      className="inline-flex h-10 items-center rounded-md bg-forest px-4 text-sm font-medium text-white">
      {({ loading }) => (loading ? "Preparing PDF…" : "Download COR (PDF)")}
    </PDFDownloadLink>
  );
}
